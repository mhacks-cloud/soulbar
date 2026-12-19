// Camada de aplicação: une estado persistente, simulação (descanso/caçada),
// recompensas e salvamento. UI e renderização apenas observam esta classe.
import { FixedStepClock } from './core/clock';
import { Emitter } from './core/emitter';
import { Rng } from './core/rng';
import { CLASSES, SCENES, SKILLS, STAGES } from './data';
import { Hunt, type HuntEvent, type HuntMode } from './hunt/hunt';
import { RestSim } from './rest/restSim';
import { gainXp, SOUL_SOURCES } from './progression/leveling';
import { canAllocate, talentNode } from './progression/talents';
import { canUpgrade } from './progression/skills';
import { heroStats } from './combat/factory';
import { rollDrops } from './loot';
import { chooseClass, newGame, type GameState, type Settings } from './state/state';
import type { AttributeKey, Build, ClassId, ItemInstance, PriorityRule, SlotId } from './types';
import type { SaveManager } from '../persistence/saveManager';

export type Toast = { id: number; text: string; kind: 'info' | 'level' | 'loot' | 'stage' | 'warn' };

export type SessionMode = 'select' | 'rest' | 'hunt';

export class GameSession {
  state: GameState;
  mode: SessionMode;
  hunt: Hunt | null = null;
  rest: RestSim;
  readonly clock = new FixedStepClock(1 / 20, 2);
  readonly changed = new Emitter<void>();
  readonly modeChanged = new Emitter<SessionMode>();
  readonly toasts = new Emitter<Toast>();
  readonly huntEvents = new Emitter<HuntEvent>();
  private toastId = 0;
  private rng = new Rng(Date.now() & 0xffff);
  private dirty = false;
  private saveTimer = 0;
  private playAcc = 0;
  version = 0;

  constructor(state: GameState = newGame(), private saver?: SaveManager) {
    this.state = state;
    this.rest = this.buildRest();
    this.mode = state.classId ? 'rest' : 'select';
    if (state.classId && state.world.location === 'hunt') this.startHunt(state.world.stage);
  }

  // ---------------------------------------------------------------- notificação

  notify() {
    this.version++;
    this.dirty = true;
    this.changed.emit();
  }

  toast(text: string, kind: Toast['kind'] = 'info') {
    this.toasts.emit({ id: ++this.toastId, text, kind });
  }

  // ---------------------------------------------------------------- loop

  /** Avança o relógio de parede; a simulação roda em passos fixos de 50 ms. */
  update(dtSec: number) {
    const steps = this.clock.advance(dtSec);
    for (let i = 0; i < steps; i++) this.step(this.clock.stepSec);
    this.playAcc += dtSec;
    if (this.playAcc >= 1) {
      this.state.stats.playSeconds += Math.floor(this.playAcc);
      this.playAcc -= Math.floor(this.playAcc);
    }
    this.saveTimer += dtSec;
    if (this.saveTimer > 30 && this.dirty) void this.save();
    return steps;
  }

  step(dt: number) {
    if (this.mode === 'hunt' && this.hunt) this.hunt.step(dt);
    else this.rest.step(dt);
  }

  /** Impede novas gravações (usado ao apagar o progresso). */
  lockSaves() {
    this.saver = undefined;
  }

  async save() {
    this.saveTimer = 0;
    this.dirty = false;
    this.state.lastSeen = Date.now();
    await this.saver?.save(this.state);
  }

  // ---------------------------------------------------------------- descanso

  private buildRest() {
    const scene = SCENES.rest_area;
    const sim = new RestSim(scene.walkArea.minX, scene.walkArea.maxX);
    const cls = this.state.classId;
    const spawn = (id: string) => scene.spawns.find((s) => s.id === id)!.x;
    if (cls) sim.add('player', cls, spawn('hero'), true, 'rest');
    // outros aventureiros (NPCs ambientais — futuro centro social)
    const others = (['mage', 'healer', 'archer', 'warrior'] as ClassId[]).filter((c) => c !== cls).slice(0, 3);
    others.forEach((c, i) => sim.add(`npc_${i + 1}`, c, spawn(`npc_${i + 1}`), false, i === 2 ? 'rest' : 'idle'));
    return sim;
  }

  // ---------------------------------------------------------------- classe

  selectClass(classId: ClassId) {
    this.state = chooseClass(this.state, classId);
    this.rest = this.buildRest();
    this.setMode('rest');
    this.toast(`Você despertou como ${CLASSES[classId].name}.`, 'level');
    this.notify();
    void this.save();
  }

  private setMode(m: SessionMode) {
    this.mode = m;
    this.modeChanged.emit(m);
  }

  // ---------------------------------------------------------------- caçada

  startHunt(stageId: string) {
    const st = STAGES[stageId];
    if (!st || !st.available || !this.state.world.unlocked.includes(stageId)) {
      this.toast('Estágio bloqueado.', 'warn');
      return;
    }
    this.hunt?.dispose();
    const mode: HuntMode = this.state.settings.autoAdvance ? 'advance' : 'farm';
    this.hunt = new Hunt(() => this.state, stageId, mode, { seed: this.rng.int(1, 1e6) });
    this.hunt.events.on((e) => this.onHunt(e));
    this.state.world.location = 'hunt';
    this.state.world.stage = stageId;
    if (!this.state.world.discovered.includes(stageId)) {
      this.state.world.discovered.push(stageId);
      this.addSoul(SOUL_SOURCES.regionDiscovered, `discover:${stageId}`);
    }
    this.setMode('hunt');
    this.notify();
  }

  returnToRest() {
    this.hunt?.dispose();
    this.hunt = null;
    this.state.world.location = 'rest';
    this.rest = this.buildRest();
    this.setMode('rest');
    this.notify();
    void this.save();
  }

  setAutoAdvance(on: boolean) {
    this.state.settings.autoAdvance = on;
    if (this.hunt) this.hunt.mode = on ? 'advance' : 'farm';
    this.notify();
  }

  private onHunt(e: HuntEvent) {
    this.huntEvents.emit(e);
    const c = this.state.character;
    switch (e.type) {
      case 'kill': {
        const stats = heroStats(this.state);
        const xp = Math.round(e.xp * (1 + stats.xpGain));
        const gold = Math.round(e.gold * (1 + stats.goldGain));
        c.gold += gold;
        this.state.stats.kills++;
        c.classProficiency += 1;
        const weapon = CLASSES[this.state.classId!].weapons[0];
        c.weaponMastery[weapon] = (c.weaponMastery[weapon] ?? 0) + 1;
        const lv = gainXp(c, xp);
        if (lv > 0) {
          this.toast(`Nível ${c.level}! +${lv * 3} atributos, +${lv} talento, +${lv} habilidade`, 'level');
          this.unlockSkillsForLevel();
          this.refreshHeroStats();
        }
        const drops = rollDrops(this.hunt!.stage.id, this.rng, c.level, e.elite || e.boss);
        for (const d of drops) this.addItem(d);
        for (const m of this.hunt!.stage.materials) if (this.rng.chance(0.25)) c.materials[m] = (c.materials[m] ?? 0) + 1;
        if (e.boss) {
          this.state.stats.bossKills++;
          const key = `boss:${this.hunt!.stage.id}`;
          if (!this.state.soul.milestones.includes(key)) this.addSoul(SOUL_SOURCES.firstBossKill, key);
        }
        break;
      }
      case 'stageCleared': {
        const w = this.state.world;
        if (!w.cleared.includes(e.stage)) w.cleared.push(e.stage);
        if (e.next && STAGES[e.next] && !w.unlocked.includes(e.next)) w.unlocked.push(e.next);
        if (e.nextAvailable) this.toast(`${e.stage} concluído! ${e.next} desbloqueado.`, 'stage');
        else this.toast(`${e.stage} concluído! O estágio ${e.next ?? '—'} chega na Fase 4 — continuando a coleta.`, 'stage');
        void this.save();
        break;
      }
      case 'stageChanged':
        this.state.world.stage = e.stage;
        break;
      case 'heroDied':
        this.state.stats.deaths++;
        this.toast('Você caiu... reerguendo em 3s.', 'warn');
        break;
      case 'retreat':
        this.toast(`Dificuldade alta: recuando para ${e.to} (modo coleta).`, 'warn');
        this.state.settings.autoAdvance = false;
        break;
      case 'bossSpawned':
        this.toast(`Chefe: ${e.name}!`, 'warn');
        break;
    }
    this.notify();
  }

  private unlockSkillsForLevel() {
    const cls = this.state.classId!;
    for (const id of CLASSES[cls].skills) {
      if (!this.state.character.skills[id] && SKILLS[id].unlockLevel <= this.state.character.level) {
        this.state.character.skills[id] = { rank: 1, upgrades: {}, masteryXp: 0 };
        this.toast(`Nova habilidade: ${SKILLS[id].name}`, 'level');
      }
    }
  }

  /** Reaplica estatísticas ao herói em combate após mudanças de progressão. */
  refreshHeroStats() {
    if (!this.hunt) return;
    const h = this.hunt.hero;
    const frac = h.hp / h.stats.maxHp;
    h.stats = heroStats(this.state);
    h.hp = Math.max(1, h.stats.maxHp * frac);
  }

  private addSoul(points: number, milestone: string) {
    this.state.soul.points += points;
    this.state.soul.milestones.push(milestone);
    this.toast(`Núcleo de Alma +${points}`, 'level');
  }

  addItem(item: ItemInstance) {
    this.state.character.inventory.push(item);
    if (this.state.character.inventory.length > 60) this.state.character.inventory.shift();
    this.toast(`Item: ${item.name}`, 'loot');
  }

  // ---------------------------------------------------------------- progressão (ações da UI)

  spendAttribute(attr: AttributeKey) {
    const c = this.state.character;
    if (c.attrPoints <= 0) return false;
    c.attrPoints--;
    c.attributes[attr]++;
    this.refreshHeroStats();
    this.notify();
    return true;
  }

  allocateTalent(id: string) {
    const c = this.state.character;
    const chk = canAllocate(c.talents, id, c.talentPoints);
    if (!chk.ok) {
      this.toast(chk.reason!, 'warn');
      return false;
    }
    c.talentPoints -= talentNode(id)?.cost ?? 1;
    c.talents[id] = (c.talents[id] ?? 0) + 1;
    this.refreshHeroStats();
    this.notify();
    return true;
  }

  upgradeSkill(skillId: string, upgradeId: string) {
    const c = this.state.character;
    const prog = c.skills[skillId];
    if (!prog) return false;
    const chk = canUpgrade(SKILLS[skillId], prog, upgradeId, c.skillPoints);
    if (!chk.ok) {
      this.toast(chk.reason!, 'warn');
      return false;
    }
    c.skillPoints--;
    prog.upgrades[upgradeId] = (prog.upgrades[upgradeId] ?? 0) + 1;
    this.notify();
    return true;
  }

  setPriorities(rules: PriorityRule[]) {
    this.state.character.priorities = rules;
    if (this.hunt) this.hunt.hero.priorities = rules;
    this.notify();
  }

  equip(uid: string) {
    const c = this.state.character;
    const idx = c.inventory.findIndex((i) => i.uid === uid);
    if (idx < 0) return;
    const item = c.inventory[idx];
    const slot: SlotId = item.slot === 'ring1' && c.equipment.ring1 ? 'ring2' : item.slot;
    const prev = c.equipment[slot];
    c.inventory.splice(idx, 1);
    if (prev) c.inventory.push(prev);
    c.equipment[slot] = item;
    this.refreshHeroStats();
    this.notify();
  }

  unequip(slot: SlotId) {
    const c = this.state.character;
    const it = c.equipment[slot];
    if (!it) return;
    c.inventory.push(it);
    c.equipment[slot] = null;
    this.refreshHeroStats();
    this.notify();
  }

  saveBuild(name: string): Build {
    const c = this.state.character;
    const b: Build = {
      id: `b${Date.now().toString(36)}`,
      name,
      talents: { ...c.talents },
      skills: Object.fromEntries(Object.entries(c.skills).map(([k, v]) => [k, { rank: v.rank, upgrades: { ...v.upgrades } }])),
      priorities: c.priorities.map((p) => ({ ...p, condition: { ...p.condition } })),
      attributes: { ...c.attributes },
    };
    c.builds.push(b);
    this.notify();
    return b;
  }

  /** Aplica as prioridades de uma build salva (talentos/atributos exigem redistribuição — Fase 3). */
  loadBuild(id: string) {
    const b = this.state.character.builds.find((x) => x.id === id);
    if (!b) return;
    this.setPriorities(b.priorities.map((p) => ({ ...p, condition: { ...p.condition } })));
    this.toast(`Build "${b.name}" aplicada (prioridades).`, 'info');
  }

  deleteBuild(id: string) {
    this.state.character.builds = this.state.character.builds.filter((b) => b.id !== id);
    this.notify();
  }

  updateSettings(patch: Partial<Settings>) {
    Object.assign(this.state.settings, patch);
    this.notify();
  }

  /** Progresso offline simples: estimativa de abates enquanto o jogo esteve fechado. */
  applyOffline(now = Date.now()): { seconds: number; kills: number; xp: number; gold: number } | null {
    const s = this.state;
    if (!s.classId || s.world.location !== 'hunt') return null;
    const seconds = Math.min(8 * 3600, Math.max(0, (now - s.lastSeen) / 1000));
    if (seconds < 120) return null;
    const st = STAGES[s.world.stage] ?? STAGES['1.0'];
    const eff = 0.35 * (1 + heroStats(s).offlineGain);
    const kills = Math.floor((seconds / 4) * eff);
    const xp = Math.round(kills * 15 * st.difficulty);
    const gold = Math.round(kills * 5 * st.difficulty);
    gainXp(s.character, xp);
    s.character.gold += gold;
    s.stats.kills += kills;
    this.unlockSkillsForLevel();
    this.notify();
    return { seconds, kills, xp, gold };
  }
}
