// Controlador de caçada: ondas, elites/chefes, desbloqueio e avanço automático.
import { CombatSim, type Combatant, type CombatEvent } from '../combat/engine';
import { addHero, addMonster } from '../combat/factory';
import { STAGES } from '../data';
import { Emitter } from '../core/emitter';
import type { GameState } from '../state/state';
import type { StageDef } from '../types';

export type HuntEvent =
  | { type: 'wave'; stage: string; index: number }
  | { type: 'bossSpawned'; stage: string; name: string }
  | { type: 'kill'; monsterId: string; xp: number; gold: number; elite: boolean; boss: boolean; x: number; flawless?: boolean }
  | { type: 'stageCleared'; stage: string; next: string | null; nextAvailable: boolean }
  | { type: 'stageChanged'; stage: string }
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

export class Hunt {
  readonly events = new Emitter<HuntEvent>();
  sim!: CombatSim;
  hero!: Combatant;
  stage!: StageDef;
  kills = 0;
  wave = 0;
  bossAlive = false;
  bossDefeated = false;
  private waveDelay = 0;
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

  /** Entra em um estágio (reinicia a simulação de combate). */
  enter(stageId: string) {
    const st = this.stages[stageId];
    if (!st) throw new Error(`estágio inexistente: ${stageId}`);
    this.unsub?.();
    this.stage = st;
    this.sim = new CombatSim({ seed: this.seed++, minX: 14, maxX: 640, heroMaxX: 300 });
    this.unsub = this.sim.events.on((e) => this.onSim(e));
    this.hero = addHero(this.sim, this.state());
    this.kills = 0;
    this.wave = 0;
    this.bossAlive = false;
    this.bossDefeated = false;
    this.waveDelay = 1.2;
    this.reviveIn = 0;
    this.consecutiveDeaths = 0;
    this.completed = false;
    this.events.emit({ type: 'stageChanged', stage: st.id });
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
          this.waveDelay = 2.5;
        }
      } else {
        this.consecutiveDeaths++;
        if (this.bossAlive) this.fellDuringBoss = true;
        this.reviveIn = 3 * (1 - (this.hero.bonus?.reviveSpeed ?? 0));
        this.events.emit({ type: 'heroDied', stage: this.stage.id });
      }
    }
  }

  private spawnWave() {
    const st = this.stage;
    const w = st.waves[this.wave % st.waves.length];
    let x = 600;
    let first = true;
    for (const [id, count] of w.monsters)
      for (let i = 0; i < count; i++) {
        const elite = this.wave % 4 === 2 && first;
        addMonster(this.sim, id, x, st.difficulty, { elite });
        first = false;
        x += 26;
      }
    this.sim.waveStart(this.hero);
    this.events.emit({ type: 'wave', stage: st.id, index: this.wave });
    this.wave++;
  }

  step(dt: number) {
    if (this.completed) return;
    this.sim.step(dt);
    // morte do herói: revive e recomeça a onda; evita travar em estágios difíceis
    if (this.hero.state === 'dead') {
      this.reviveIn -= dt;
      if (this.reviveIn <= 0) {
        for (const u of this.sim.alive('enemy')) u.removed = true;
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
        this.waveDelay = 1.5;
      }
      return;
    }
    if (this.sim.hasEnemies()) return;
    this.waveDelay -= dt;
    if (this.waveDelay > 0) return;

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
    if (this.kills >= this.stage.killsToBoss && !this.bossAlive) {
      const boss = addMonster(this.sim, this.stage.boss, 610, this.stage.difficulty, { boss: true });
      this.bossAlive = true;
      this.fellDuringBoss = false;
      this.sim.waveStart(this.hero);
      this.events.emit({ type: 'bossSpawned', stage: this.stage.id, name: boss.name });
    } else this.spawnWave();
    this.waveDelay = 1.4;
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
