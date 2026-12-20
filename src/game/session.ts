// Camada de aplicação: une estado persistente, simulação (descanso/caçada),
// recompensas e salvamento. UI e renderização apenas observam esta classe.
import { FixedStepClock } from './core/clock';
import { Emitter } from './core/emitter';
import { Rng } from './core/rng';
import { CLASSES, SCENES, SKILLS, SLOTS, STAGES } from './data';
import { Hunt, type HuntEvent, type HuntMode } from './hunt/hunt';
import { RestSim } from './rest/restSim';
import { gainXp, SOUL_SOURCES } from './progression/leveling';
import { canAllocate, talentNode } from './progression/talents';
import { canUpgrade } from './progression/skills';
import { heroStats, refreshHeroLoadout } from './combat/factory';
import { comparisonScore, equippedItems, equipmentPreset, equippedWeapon, INVENTORY_CAPACITY, planEquipment, slotsFor, statChanges, type EquipmentComparison } from './equipment';
import { rollDrops } from './loot';
import { newLootReport, normalizeLootRules, protectedUids, recordLoot, resolveFullBag, sellPrice } from './autoLoot';
import { chooseClass, newGame, normalizeCombatSettings, type GameState, type Settings } from './state/state';
import type { AttributeKey, Build, BuildPurpose, ClassId, CombatSettings, EquipmentPreset, ItemInstance, LootRules, PriorityRule, SlotId } from './types';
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
  private rng = new Rng(Date.now() >>> 0);
  private dirty = false;
  private saveTimer = 0;
  private playAcc = 0;
  /** Avisos já dados desde que a mochila encheu: repetir a cada item cobriria a tela em caçadas longas. */
  private bagNotices = new Set<'auto' | 'lost'>();
  version = 0;

  constructor(state: GameState = newGame(), private saver?: SaveManager) {
    this.state = state;
    this.rest = this.buildRest();
    this.mode = state.classId ? 'rest' : 'select';
    if (state.classId && state.world.location === 'hunt') {
      this.startHunt(state.world.stage, false);
      if (!this.hunt) state.world.location = 'rest';
    }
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
    if (!Number.isFinite(dtSec) || dtSec <= 0) return 0;
    const steps = this.clock.advance(dtSec);
    for (let i = 0; i < steps; i++) this.step(this.clock.stepSec);
    this.playAcc += dtSec;
    if (this.playAcc >= 1) {
      this.state.stats.playSeconds += Math.floor(this.playAcc);
      this.playAcc -= Math.floor(this.playAcc);
    }
    this.saveTimer += dtSec;
    if (this.saveTimer > 30 && this.dirty) this.saveInBackground();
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
    try {
      await this.saver?.save(this.state);
    } catch (error) {
      this.dirty = true;
      throw error;
    }
  }

  private saveInBackground() {
    void this.save().catch(() => this.toast('Falha ao salvar. O jogo tentará novamente.', 'warn'));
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
    this.saveInBackground();
  }

  private setMode(m: SessionMode) {
    this.mode = m;
    this.modeChanged.emit(m);
  }

  // ---------------------------------------------------------------- caçada

  startHunt(stageId: string, persist = true) {
    const st = STAGES[stageId];
    if (!this.state.classId || !st || !st.available || !this.state.world.unlocked.includes(stageId)) {
      this.toast('Estágio bloqueado.', 'warn');
      return;
    }
    this.hunt?.dispose();
    const mode = this.state.character.huntMode ?? (this.state.settings.autoAdvance ? 'advance' : 'farm');
    this.hunt = new Hunt(() => this.state, stageId, mode, { seed: this.rng.int(1, 1e6) });
    this.hunt.events.on((e) => this.onHunt(e));
    this.hunt.simEvents.on((e) => {
      if (e.type !== 'action' || e.id !== this.hunt?.hero.id || !e.skill) return;
      const skill = this.state.character.skills[e.skill];
      if (!skill) return;
      skill.masteryXp += 1 + this.hunt.hero.stats.masteryGain;
      this.dirty = true;
    });
    this.state.world.location = 'hunt';
    this.state.world.stage = stageId;
    if (!this.state.world.discovered.includes(stageId)) {
      this.state.world.discovered.push(stageId);
      this.addSoul(SOUL_SOURCES.regionDiscovered, `discover:${stageId}`);
    }
    this.setMode('hunt');
    this.notify();
    if (persist) this.saveInBackground();
  }

  returnToRest() {
    this.hunt?.dispose();
    this.hunt = null;
    this.state.world.location = 'rest';
    this.rest = this.buildRest();
    this.setMode('rest');
    this.notify();
    this.saveInBackground();
  }

  setAutoAdvance(on: boolean) {
    this.setHuntMode(on ? 'advance' : 'farm');
  }

  setHuntMode(mode: HuntMode) {
    this.state.character.huntMode = mode;
    this.state.settings.autoAdvance = mode === 'advance';
    if (this.hunt) this.hunt.mode = mode;
    this.notify();
  }

  private onHunt(e: HuntEvent) {
    const c = this.state.character;
    switch (e.type) {
      case 'kill': {
        const stats = this.hunt!.hero.stats;
        const xp = Math.round(e.xp * (1 + stats.xpGain));
        const gold = Math.round(e.gold * (1 + stats.goldGain));
        c.gold += gold;
        this.state.stats.kills++;
        const mastery = (e.boss ? 5 : e.elite ? 3 : 1) * (1 + stats.masteryGain);
        c.classProficiency += mastery;
        const weapon = equippedWeapon(this.state.classId!, c.equipment);
        c.weaponMastery[weapon] = (c.weaponMastery[weapon] ?? 0) + mastery;
        const lv = gainXp(c, xp);
        if (lv > 0) {
          this.toast(`Nível ${c.level}! +${lv * 3} atributos, +${lv} talento, +${lv} habilidade`, 'level');
          this.unlockSkillsForLevel();
          this.refreshHeroStats();
        }
        const drops = rollDrops(this.hunt!.stage.id, this.rng, c.level, e.boss ? 'boss' : e.elite ? 'elite' : 'normal');
        for (const d of drops) this.addItem(d, false);
        for (const m of this.hunt!.stage.materials) {
          if (e.boss || this.rng.chance(e.elite ? 0.55 : 0.25)) c.materials[m] = (c.materials[m] ?? 0) + (e.boss ? 2 : 1);
        }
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
        else this.toast(`${e.stage} concluído!`, 'stage');
        this.saveInBackground();
        break;
      }
      case 'stageChanged':
        this.state.world.stage = e.stage;
        if (!this.state.world.discovered.includes(e.stage)) {
          this.state.world.discovered.push(e.stage);
          this.addSoul(SOUL_SOURCES.regionDiscovered, `discover:${e.stage}`);
        }
        this.saveInBackground();
        break;
      case 'heroDied':
        this.state.stats.deaths++;
        this.toast('Você caiu... reerguendo em 3s.', 'warn');
        break;
      case 'retreat':
        this.toast(`Dificuldade alta: recuando para ${e.to} (modo coleta).`, 'warn');
        this.setHuntMode('farm');
        break;
      case 'modeChanged':
        this.setHuntMode(e.mode);
        break;
      case 'restRequested':
        this.returnToRest();
        break;
      case 'bossSpawned':
        this.toast(`Chefe: ${e.name}!`, 'warn');
        break;
    }
    this.huntEvents.emit(e);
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
    refreshHeroLoadout(this.hunt.hero, this.state);
  }

  private addSoul(points: number, milestone: string) {
    this.state.soul.points += points;
    this.state.soul.milestones.push(milestone);
    this.toast(`Núcleo de Alma +${points}`, 'level');
  }

  addItem(item: ItemInstance, publish = true) {
    const c = this.state.character;
    if ([...c.inventory, ...equippedItems(c.equipment)].some((owned) => owned.uid === item.uid)) return false;
    if (c.inventory.length >= INVENTORY_CAPACITY) {
      if (!this.makeRoom(item)) {
        if (publish) this.notify();
        return false;
      }
    } else this.bagNotices.clear();
    c.inventory.push(item);
    this.toast(`Item: ${item.name}`, 'loot');
    if (publish) this.notify();
    return true;
  }

  /** Aplica as regras de loot na mochila cheia. Retorna se o achado pode entrar. */
  private makeRoom(item: ItemInstance): boolean {
    const { classId, character: c } = this.state;
    const { action, removed } = resolveFullBag(classId, c.inventory, item, c.lootRules, protectedUids(c.builds));
    const gold = action === 'sold' ? sellPrice(removed, classId ? heroStats(this.state).sellValue : 0) : undefined;
    if (gold) c.gold += gold;
    recordLoot(c.lootReport, action, removed, gold);
    if (removed !== item) c.inventory.splice(c.inventory.indexOf(removed), 1);
    const notice = action === 'lost' ? 'lost' : 'auto';
    if (!this.bagNotices.has(notice)) {
      this.bagNotices.add(notice);
      if (notice === 'lost') this.toast('A mochila está cheia e itens estão sendo perdidos. Libere espaço ou ajuste o loot automático.', 'warn');
      else this.toast('Mochila cheia: loot automático em ação. Veja o relatório no Inventário.', 'info');
    }
    return removed !== item;
  }

  setLootRules(rules: Partial<LootRules>) {
    const c = this.state.character;
    c.lootRules = normalizeLootRules({ ...c.lootRules, ...rules });
    this.notify();
  }

  clearLootReport() {
    this.state.character.lootReport = newLootReport(Date.now());
    this.notify();
  }

  // ---------------------------------------------------------------- progressão (ações da UI)

  spendAttribute(attr: AttributeKey) {
    const c = this.state.character;
    if (!Object.hasOwn(c.attributes, attr) || c.attrPoints <= 0 || c.attributes[attr] >= 300) return false;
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
    this.refreshHeroStats();
    this.notify();
    return true;
  }

  setPriorities(rules: PriorityRule[]) {
    this.state.character.priorities = rules
      .filter((rule) => SKILLS[rule.skill]?.classId === this.state.classId)
      .map((rule) => ({ ...rule, condition: { ...rule.condition } }));
    this.refreshHeroStats();
    this.notify();
  }

  setCombatSettings(settings: CombatSettings) {
    this.state.character.combatSettings = normalizeCombatSettings(settings);
    this.refreshHeroStats();
    this.notify();
  }

  setActiveSkills(ids: string[] | undefined) {
    const c = this.state.character;
    c.activeSkills = ids ? [...new Set(ids.filter((id) => SKILLS[id]?.classId === this.state.classId && !!c.skills[id]))] : undefined;
    this.refreshHeroStats();
    this.notify();
  }

  useSkill(id: string): boolean {
    return this.hunt?.sim.useSkill(this.hunt.hero, id) ?? false;
  }

  private compareSlot(state: GameState, item: ItemInstance, slot: SlotId): EquipmentComparison {
    const c = state.character;
    const previous = c.equipment[slot] ?? null;
    const plan = planEquipment(state.classId!, c.level, c.equipment, c.inventory, { [slot]: item.uid });
    if (!plan.ok) return { slot, item, previous, changes: {}, reason: plan.reason };
    const after = { ...state, character: { ...c, equipment: plan.equipment } };
    return { slot, item, previous, changes: statChanges(heroStats(state), heroStats(after)) };
  }

  compareEquipment(uid: string, slot?: SlotId): EquipmentComparison | undefined {
    const { classId, character } = this.state;
    const item = character.inventory.find((candidate) => candidate.uid === uid);
    if (!classId || !item) return;
    const options = (slot ? [slot] : slotsFor(item)).map((id) => this.compareSlot(this.state, item, id));
    const available = options.filter((option) => !option.reason);
    return available.find((option) => !option.previous)
      ?? available.sort((a, b) => comparisonScore(classId, b) - comparisonScore(classId, a))[0]
      ?? options[0];
  }

  private applyEquipment(requested: EquipmentPreset): boolean {
    const { classId, character: c } = this.state;
    if (!classId) return false;
    const plan = planEquipment(classId, c.level, c.equipment, c.inventory, requested);
    if (!plan.ok) {
      this.toast(plan.reason, 'warn');
      return false;
    }
    c.equipment = plan.equipment;
    c.inventory = plan.inventory;
    return true;
  }

  equip(uid: string, slot?: SlotId): boolean {
    const comparison = this.compareEquipment(uid, slot);
    if (!comparison || !this.applyEquipment({ [comparison.slot]: uid })) return false;
    this.refreshHeroStats();
    this.notify();
    return true;
  }

  unequip(slot: SlotId): boolean {
    if (!this.state.character.equipment[slot] || !this.applyEquipment({ [slot]: null })) return false;
    this.refreshHeroStats();
    this.notify();
    return true;
  }

  toggleFavorite(uid: string): boolean {
    const c = this.state.character;
    const item = [...c.inventory, ...equippedItems(c.equipment)].find((owned) => owned.uid === uid);
    if (!item) return false;
    item.favorite = !item.favorite;
    this.notify();
    return true;
  }

  discardItem(uid: string): boolean {
    const { inventory } = this.state.character;
    const index = inventory.findIndex((item) => item.uid === uid);
    if (index < 0) return false;
    if (inventory[index].favorite) {
      this.toast('Remova a proteção do item antes de descartá-lo.', 'warn');
      return false;
    }
    inventory.splice(index, 1);
    this.notify();
    return true;
  }

  equipBest(slot?: SlotId): boolean {
    const { classId, character } = this.state;
    if (!classId) return false;
    let changed = false;
    let staged = character;
    for (const id of slot ? [slot] : SLOTS.map((entry) => entry.id)) {
      if (staged.equipment[id]?.favorite) continue;
      const working = { ...this.state, character: staged };
      let best: EquipmentComparison | undefined;
      let bestScore = 0;
      for (const item of staged.inventory) {
        if (!slotsFor(item).includes(id)) continue;
        const candidate = this.compareSlot(working, item, id);
        if (candidate.reason) continue;
        const score = comparisonScore(classId, candidate);
        if (score > bestScore) {
          best = candidate;
          bestScore = score;
        }
      }
      if (!best) continue;
      const plan = planEquipment(classId, staged.level, staged.equipment, staged.inventory, { [id]: best.item.uid });
      if (!plan.ok) continue;
      staged = { ...staged, equipment: plan.equipment, inventory: plan.inventory };
      changed = true;
    }
    if (!changed) {
      this.toast('Nenhuma melhoria compatível disponível.', 'info');
      return false;
    }
    // O estado temporário já distribuiu cada item uma única vez, inclusive entre os dois anéis.
    character.equipment = staged.equipment;
    character.inventory = staged.inventory;
    this.refreshHeroStats();
    this.notify();
    return true;
  }

  saveBuild(name: string, purpose?: BuildPurpose): Build {
    const c = this.state.character;
    const baseId = `b${Date.now().toString(36)}`;
    let suffix = c.builds.length;
    while (c.builds.some((candidate) => candidate.id === `${baseId}-${suffix}`)) suffix++;
    const b: Build = {
      id: `${baseId}-${suffix}`,
      name: name.trim().slice(0, 24) || `Build ${c.builds.length + 1}`,
      purpose,
      equipment: equipmentPreset(c.equipment),
      activeSkills: [...(c.activeSkills ?? Object.keys(c.skills))],
      combatSettings: normalizeCombatSettings(c.combatSettings),
      huntMode: c.huntMode ?? (this.state.settings.autoAdvance ? 'advance' : 'farm'),
      talents: { ...c.talents },
      skills: Object.fromEntries(Object.entries(c.skills).map(([k, v]) => [k, { rank: v.rank, upgrades: { ...v.upgrades } }])),
      priorities: c.priorities.map((p) => ({ ...p, condition: { ...p.condition } })),
      attributes: { ...c.attributes },
    };
    c.builds.push(b);
    this.notify();
    return b;
  }

  /** Talentos, atributos e ranks ficam como referência da distribuição ao salvar. */
  loadBuild(id: string): boolean {
    const c = this.state.character;
    const b = c.builds.find((build) => build.id === id);
    if (!b || (b.equipment && !this.applyEquipment(b.equipment))) return false;
    c.priorities = b.priorities
      .filter((rule) => SKILLS[rule.skill]?.classId === this.state.classId)
      .map((rule) => ({ ...rule, condition: { ...rule.condition } }));
    if (b.activeSkills) c.activeSkills = [...new Set(b.activeSkills.filter((skill) => SKILLS[skill]?.classId === this.state.classId && !!c.skills[skill]))];
    if (b.combatSettings) c.combatSettings = normalizeCombatSettings(b.combatSettings);
    if (b.huntMode) {
      c.huntMode = b.huntMode;
      this.state.settings.autoAdvance = b.huntMode === 'advance';
      if (this.hunt) this.hunt.mode = b.huntMode;
    }
    this.refreshHeroStats();
    this.notify();
    this.toast(`Build "${b.name}" aplicada.`, 'info');
    return true;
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
    if (!s.classId || s.world.location !== 'hunt' || !Number.isFinite(now)) return null;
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
    s.lastSeen = now;
    this.unlockSkillsForLevel();
    this.refreshHeroStats();
    this.notify();
    return { seconds, kills, xp, gold };
  }
}
