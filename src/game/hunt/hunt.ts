// Controlador de caçada: ondas, elites/chefes, desbloqueio e avanço automático.
//
// Ritmo da jornada (tudo em passo fixo, independente da taxa de quadros):
//   recompensas -> marcha (o grupo caminha e o cenário rola) -> a onda surge no
//   horizonte e se aproxima -> encontro (o cenário para) -> combate -> ...
// O chefe é anunciado com um aviso antes de surgir. `distance` é o quanto o
// grupo já caminhou no estágio; a renderização usa esse valor no parallax.
import { CombatSim, type Combatant, type CombatEvent } from '../combat/engine';
import { addHero, addMonster } from '../combat/factory';
import { STAGES } from '../data';
import { Emitter } from '../core/emitter';
import type { GameState } from '../state/state';
import type { MonsterVariant, StageDef } from '../types';

export type HuntEvent =
  | { type: 'wave'; stage: string; index: number; size: number }
  | { type: 'march'; stage: string }
  | { type: 'encounter'; stage: string }
  | { type: 'bossIncoming'; stage: string; name: string; seconds: number }
  | { type: 'bossSpawned'; stage: string; name: string }
  | { type: 'kill'; monsterId: string; xp: number; gold: number; elite: boolean; boss: boolean; x: number; flawless?: boolean }
  | { type: 'stageCleared'; stage: string; next: string | null; nextAvailable: boolean }
  | { type: 'stageChanged'; stage: string; worldChanged?: boolean }
  | { type: 'heroDied'; stage: string }
  | { type: 'heroRevived' }
  | { type: 'retreat'; from: string; to: string }
  | { type: 'modeChanged'; mode: HuntMode }
  | { type: 'restRequested' };

export type HuntMode = 'advance' | 'farm' | 'rest';

export interface HuntOptions {
  seed?: number;
  stages?: Record<string, StageDef>;
}

/** Valores padrão da viagem; cada estágio pode trocar em `travel`. */
export const TRAVEL_DEFAULTS = { speed: 42, lead: 1.2, pause: 0.6, bossWarning: 2.4 };
/** Onde os monstros surgem: além da borda direita da faixa (570 px). */
export const SPAWN_X = 596;
/** Distância mínima entre o herói e o inimigo mais próximo para o cenário parar. */
export const ENGAGE_DISTANCE = 110;
/**
 * O cenário também para quando o primeiro inimigo entra inteiro na faixa: dali
 * em diante o grupo se aproxima no passo dos monstros, sem chegar "comprimido".
 */
export const ENGAGE_SCREEN_X = 520;
const MAX_GROWTH = 3;

interface PendingSpawn {
  at: number;
  id: string;
  x: number;
  elite?: boolean;
  variant?: MonsterVariant;
  boss?: boolean;
}

export class Hunt {
  readonly events = new Emitter<HuntEvent>();
  sim!: CombatSim;
  hero!: Combatant;
  stage!: StageDef;
  kills = 0;
  wave = 0;
  bossAlive = false;
  bossDefeated = false;
  /** Pixels percorridos no estágio (para o parallax). */
  distance = 0;
  /** `distance` no passo anterior (interpolação da renderização). */
  prevDistance = 0;
  /** O grupo está em marcha (o cenário rola). */
  marching = false;
  /** Segundos restantes do aviso de chefe (0 sem aviso). */
  bossWarning = 0;
  /** Tempo do estágio (s). */
  time = 0;
  private pause = 0;
  private pending: PendingSpawn[] = [];
  private bossQueued = false;
  private reviveIn = 0;
  private consecutiveDeaths = 0;
  private fellDuringBoss = false;
  private completed = false;
  private unsub: (() => void) | null = null;
  readonly simEvents = new Emitter<CombatEvent>();
  private readonly stages: Record<string, StageDef>;
  private seed: number;

  constructor(private state: () => GameState, stageId: string, public mode: HuntMode, opts: HuntOptions = {}) {
    this.stages = opts.stages ?? STAGES;
    this.seed = opts.seed ?? 77;
    this.enter(stageId);
  }

  get travel() {
    return { ...TRAVEL_DEFAULTS, ...this.stage.travel };
  }

  /** Entra em um estágio (reinicia a simulação de combate). */
  enter(stageId: string) {
    const st = this.stages[stageId];
    if (!st) throw new Error(`estágio inexistente: ${stageId}`);
    const worldChanged = !!this.stage && this.stage.world !== st.world;
    this.unsub?.();
    this.stage = st;
    this.sim = new CombatSim({ seed: this.seed++, minX: 14, maxX: 640, heroMaxX: 300 });
    this.unsub = this.sim.events.on((e) => this.onSim(e));
    this.hero = addHero(this.sim, this.state());
    this.kills = 0;
    this.wave = 0;
    this.bossAlive = false;
    this.bossDefeated = false;
    this.bossQueued = false;
    this.bossWarning = 0;
    this.pending = [];
    this.distance = 0;
    this.prevDistance = 0;
    this.time = 0;
    this.pause = 0;
    this.reviveIn = 0;
    this.consecutiveDeaths = 0;
    this.completed = false;
    this.setMarch(false);
    this.events.emit({ type: 'stageChanged', stage: st.id, ...(worldChanged ? { worldChanged } : {}) });
  }

  get progress() {
    return Math.min(1, this.kills / this.stage.killsToBoss);
  }

  private onSim(e: CombatEvent) {
    this.simEvents.emit(e);
    if (e.type === 'death') {
      const u = this.sim.get(e.id);
      if (!u) return;
      if (u.side === 'enemy') {
        this.kills++;
        this.events.emit({ type: 'kill', monsterId: u.monsterId!, xp: u.xp, gold: u.gold, elite: u.isElite, boss: u.isBoss, x: u.x, ...(u.isBoss ? { flawless: !this.fellDuringBoss } : {}) });
        if (u.isBoss) {
          this.bossAlive = false;
          this.bossDefeated = true;
          this.consecutiveDeaths = 0;
          const next = this.stage.next;
          const nextAvailable = !!next && !!this.stages[next]?.available;
          this.events.emit({ type: 'stageCleared', stage: this.stage.id, next, nextAvailable });
          this.pause = 2.5;
        }
      } else {
        this.consecutiveDeaths++;
        if (this.bossAlive) this.fellDuringBoss = true;
        this.reviveIn = 3 * (1 - (this.hero.bonus?.reviveSpeed ?? 0));
        this.events.emit({ type: 'heroDied', stage: this.stage.id });
      }
    }
  }

  private heroes() {
    return this.sim.units.filter((u) => u.side === 'hero' && u.state !== 'dead' && !u.removed);
  }

  private setMarch(on: boolean) {
    if (this.marching === on && this.sim.march === on) return;
    this.marching = on;
    this.sim.march = on;
    this.events.emit(on ? { type: 'march', stage: this.stage.id } : { type: 'encounter', stage: this.stage.id });
  }

  /** Programa a próxima onda para surgir no horizonte daqui a `delay` segundos. */
  private queueWave(delay: number) {
    const st = this.stage;
    const w = st.waves[this.wave % st.waves.length];
    const list: { id: string; variant?: MonsterVariant }[] = [];
    for (const [id, count, variant] of w.monsters)
      for (let i = 0; i < count; i++) list.push({ id, ...(variant ? { variant } : {}) });
    const extra = Math.min(MAX_GROWTH, Math.floor(Math.max(0, st.difficulty - 1) * (w.growth ?? 0)));
    for (let i = 0; i < extra && w.monsters.length; i++) list.push({ id: w.monsters[0][0] });
    const elite = w.elite ?? this.wave % 4 === 2;
    const stagger = Math.max(0, w.stagger ?? 0);
    const spacing = Math.max(14, w.spacing ?? 26);
    list.forEach((m, i) => {
      this.pending.push({
        at: this.time + delay + i * stagger,
        id: m.id,
        x: SPAWN_X + (stagger > 0 ? 0 : i * spacing),
        ...(i === 0 && elite ? { elite: true } : {}),
        ...(m.variant ? { variant: m.variant } : {}),
      });
    });
    this.events.emit({ type: 'wave', stage: st.id, index: this.wave, size: list.length });
    this.wave++;
  }

  private queueBoss() {
    const warning = Math.max(0.5, this.travel.bossWarning);
    this.bossQueued = true;
    this.bossWarning = warning;
    this.pending.push({ at: this.time + warning, id: this.stage.boss, x: SPAWN_X + 14, boss: true });
    this.events.emit({ type: 'bossIncoming', stage: this.stage.id, name: this.stage.boss, seconds: warning });
  }

  private spawnPending() {
    if (!this.pending.length) return;
    const st = this.stage;
    const due = this.pending.filter((p) => p.at <= this.time + 1e-9);
    if (!due.length) return;
    this.pending = this.pending.filter((p) => p.at > this.time + 1e-9);
    for (const p of due) {
      const u = addMonster(this.sim, p.id, p.x, st.difficulty, { boss: p.boss, elite: p.elite || p.variant === 'elite', tough: p.variant === 'tough' });
      if (p.boss) {
        this.bossAlive = true;
        this.bossQueued = false;
        this.bossWarning = 0;
        this.fellDuringBoss = false;
        this.events.emit({ type: 'bossSpawned', stage: st.id, name: u.name });
      }
    }
    this.sim.waveStart(this.hero);
  }

  /** O inimigo mais próximo chegou ao alcance de algum herói (ou alguém já está agindo). */
  private engaged(heroes: Combatant[]) {
    let nearest = Infinity;
    for (const u of this.sim.units) if (u.side === 'enemy' && u.state !== 'dead' && !u.removed) nearest = Math.min(nearest, u.x);
    if (nearest === Infinity) return false;
    if (nearest <= ENGAGE_SCREEN_X) return true;
    for (const h of heroes) {
      if (h.action) return true;
      const reach = Math.max(ENGAGE_DISTANCE, this.sim.reachOf(h) + 12);
      if (nearest - h.x <= reach) return true;
    }
    return false;
  }

  /** O cenário rola enquanto o grupo inteiro está em posição de marcha. */
  private scroll(dt: number, heroes: Combatant[]) {
    // aguardar: quem ficou para trás da formação alcança o grupo antes de seguir viagem
    for (const h of heroes) if (h.x < h.homeX - 6) return;
    const speed = Math.max(0, this.travel.speed);
    const dx = speed * dt;
    this.distance += dx;
    this.sim.shiftWorld(dx);
  }

  step(dt: number) {
    if (this.completed) return;
    this.prevDistance = this.distance;
    this.time += dt;
    if (this.bossWarning > 0) this.bossWarning = Math.max(0, this.bossWarning - dt);
    this.sim.step(dt);
    // morte do herói: revive e recomeça a onda; evita travar em estágios difíceis
    if (this.hero.state === 'dead') {
      this.setMarch(false);
      this.reviveIn -= dt;
      if (this.reviveIn <= 0) {
        for (const u of this.sim.alive('enemy')) u.removed = true;
        this.pending = [];
        this.bossQueued = false;
        this.bossWarning = 0;
        this.sim.revive(this.hero, 1);
        this.bossAlive = false;
        this.events.emit({ type: 'heroRevived' });
        if (this.consecutiveDeaths >= 3 && this.mode === 'advance') {
          const prev = Object.values(this.stages).find((s) => s.next === this.stage.id && s.available);
          if (prev) {
            this.events.emit({ type: 'retreat', from: this.stage.id, to: prev.id });
            this.mode = 'farm';
            this.enter(prev.id);
            return;
          }
          this.setMode('farm');
        }
        this.pause = 1.5;
      }
      return;
    }
    this.spawnPending();
    const heroes = this.heroes();
    if (this.sim.hasEnemies()) {
      if (this.marching) {
        if (this.engaged(heroes)) this.setMarch(false);
        else this.scroll(dt, heroes);
      }
      return;
    }
    if (this.pending.length) {
      // a onda ainda vai surgir: o grupo segue caminhando
      if (!this.marching) this.setMarch(true);
      this.scroll(dt, heroes);
      return;
    }
    // onda vencida: pausa para as recompensas e decide o próximo passo
    if (this.marching) {
      // a onda acabou ainda durante a marcha (nada mais a caminho)
      this.setMarch(false);
      this.pause = this.travel.pause;
    }
    {
      this.pause -= dt;
      if (this.pause > 0) return;
      if (this.bossDefeated) {
        if (this.mode === 'rest') {
          this.completed = true;
          this.events.emit({ type: 'restRequested' });
          return;
        }
        const next = this.stage.next;
        if (this.mode === 'advance') {
          if (next && this.stages[next]?.available) {
            this.enter(next);
            return;
          }
          this.setMode('farm');
        }
        this.bossDefeated = false;
        this.kills = 0;
      }
      const lead = Math.max(0, this.travel.lead);
      if (this.kills >= this.stage.killsToBoss && !this.bossAlive && !this.bossQueued) this.queueBoss();
      else this.queueWave(lead);
      this.pause = this.travel.pause;
      this.setMarch(true);
    }
    this.scroll(dt, heroes);
  }

  private setMode(mode: HuntMode) {
    this.mode = mode;
    this.events.emit({ type: 'modeChanged', mode });
  }

  dispose() {
    this.unsub?.();
    this.events.clear();
    this.simEvents.clear();
  }
}
