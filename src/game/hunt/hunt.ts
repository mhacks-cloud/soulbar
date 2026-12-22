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
  | { type: 'kill'; monsterId: string; xp: number; gold: number; elite: boolean; boss: boolean; x: number; flawless?: boolean; summon?: boolean }
  | { type: 'stageCleared'; stage: string; next: string | null; nextAvailable: boolean; seconds: number }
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
export const TRAVEL_DEFAULTS = { speed: 42, lead: 1.2, pause: 1.4, bossWarning: 2.4 };
/** Onde os monstros surgem: além da borda direita da faixa (570 px). */
/** Retorno suave à vaga durante a caminhada: velocidade extra = min(max, rate × distância). */
export const CATCH_UP = { rate: 1.6, max: 46, accel: 160 };
/** Aceleração e frenagem da caminhada (px/s²). */
export const TRAVEL_ACCEL = 140;
export const TRAVEL_DECEL = 220;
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

/** Aproxima `v` de `target` no máximo `up` (subindo) ou `down` (descendo). */
function approach(v: number, target: number, up: number, down: number) {
  return v < target ? Math.min(target, v + up) : Math.max(target, v - down);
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
  /** Início da volta atual (entrada no estágio ou recomeço da coleta), para o melhor tempo. */
  runStart = 0;
  private pause = 0;
  /** Velocidade atual da caminhada (px/s), com aceleração. */
  scrollV = 0;
  /** Velocidade atual da câmera ao recentralizar o grupo (px/s). */
  panV = 0;
  private pending: PendingSpawn[] = [];
  private bossQueued = false;
  private reviveIn = 0;
  private consecutiveDeaths = 0;
  /** Depois de um recuo automático: nível a partir do qual o avanço volta sozinho. */
  private resume: { stage: string; level: number } | null = null;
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
    this.sim.summoner = (src, id, count) => this.summon(src, id, count);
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
    this.runStart = 0;
    this.pause = 0;
    this.scrollV = 0;
    this.panV = 0;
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
        if (!u.isSummon) this.kills++;
        this.events.emit({ type: 'kill', monsterId: u.monsterId!, xp: u.xp, gold: u.gold, elite: u.isElite, boss: u.isBoss, x: u.x, ...(u.isBoss ? { flawless: !this.fellDuringBoss } : {}), ...(u.isSummon ? { summon: true } : {}) });
        if (u.isBoss) {
          this.bossAlive = false;
          this.bossDefeated = true;
          this.consecutiveDeaths = 0;
          const next = this.stage.next;
          const nextAvailable = !!next && !!this.stages[next]?.available;
          this.events.emit({ type: 'stageCleared', stage: this.stage.id, next, nextAvailable, seconds: this.time - this.runStart });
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

  /** Lacaios de uma habilidade de invocação: surgem ao lado de quem invoca e não dão recompensa. */
  private summon(src: Combatant, id: string, count: number) {
    const n = Math.max(0, Math.min(this.sim.maxSummons, Math.floor(count)));
    for (let i = 0; i < n; i++) {
      const x = Math.min(SPAWN_X, src.x + 18 + i * 16);
      const u = addMonster(this.sim, id, x, this.stage.difficulty);
      u.isSummon = true;
      u.summonedBy = src.id;
      u.xp = 0;
      u.gold = 0;
    }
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
    // Duas partes, ambas com aceleração (sem saltos de velocidade):
    // - caminhada: o grupo anda a `speed` e o chão corre sob os pés na mesma velocidade;
    // - câmera: se alguém está à frente da vaga e ninguém está lutando, a câmera
    //   recentraliza o grupo (o chão e o herói se movem juntos na tela; ele não
    //   escorrega nem dá meia-volta), freando ao chegar (desaceleração exponencial).
    let target = this.marching ? Math.max(0, this.travel.speed) : 0;
    // aguardar: quem ficou para trás da formação alcança o grupo antes de seguir viagem
    for (const h of heroes) if (h.x < h.homeX - 6) target = 0;
    this.scrollV = approach(this.scrollV, target, TRAVEL_ACCEL * dt, TRAVEL_DECEL * dt);
    let lead = 0;
    if (!this.fighting(heroes)) for (const h of heroes) lead = Math.max(lead, h.x - h.homeX);
    this.panV = approach(this.panV, Math.min(CATCH_UP.max, lead * CATCH_UP.rate), CATCH_UP.accel * dt, CATCH_UP.accel * dt);
    const step = this.scrollV * dt;
    const dx = step + this.panV * dt;
    if (dx <= 0) return;
    this.distance += dx;
    this.sim.shiftWorld(dx, step);
  }

  /** Alguém está em luta: um inimigo vivo a menos de 140 px de um herói. */
  private fighting(heroes: Combatant[]) {
    for (const e of this.sim.units) {
      if (e.side !== 'enemy' || e.state === 'dead' || e.removed) continue;
      for (const h of heroes) if (Math.abs(e.x - h.x) < 140) return true;
    }
    return false;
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
      this.scrollV = 0;
      this.panV = 0;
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
            const level = this.state().character.level;
            this.resume = { stage: this.stage.id, level: Math.max(level + 2, this.stage.level) };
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
      if (this.marching && this.engaged(heroes)) this.setMarch(false);
    } else if (this.pending.length) {
      // a onda ainda vai surgir: o grupo segue caminhando
      if (!this.marching) this.setMarch(true);
    } else if (!this.afterWave(dt)) return;
    this.scroll(dt, heroes);
  }

  /** Onda vencida. Devolve false quando a caçada mudou de estágio ou terminou. */
  private afterWave(dt: number): boolean {
    // onda vencida. Depois do chefe (ou de reviver) o grupo para um instante,
    // sem recuar; entre ondas comuns ele segue andando e a próxima chega pela borda.
    if (this.pause > 0) {
      if (this.marching) this.setMarch(false);
      this.pause -= dt;
      if (this.pause > 0) return true;
    }
    if (this.bossDefeated) {
      if (this.mode === 'rest') {
        this.completed = true;
        this.events.emit({ type: 'restRequested' });
        return false;
      }
      const next = this.stage.next;
      // recuou por dificuldade: volta a avançar quando o herói tiver subido de nível
      if (this.mode === 'farm' && this.resume && this.state().character.level >= this.resume.level) {
        this.resume = null;
        this.setMode('advance');
      }
      if (this.mode === 'advance') {
        if (next && this.stages[next]?.available) {
          this.enter(next);
          return false;
        }
        this.setMode('farm');
      }
      this.bossDefeated = false;
      this.kills = 0;
      this.runStart = this.time;
    }
    // a próxima onda surge depois de `lead + pause` segundos de caminhada
    const delay = Math.max(0, this.travel.lead) + Math.max(0, this.travel.pause);
    if (this.kills >= this.stage.killsToBoss && !this.bossAlive && !this.bossQueued) this.queueBoss();
    else this.queueWave(delay);
    this.setMarch(true);
    return true;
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
