// Camada de aplicação: une estado persistente, simulação (descanso/caçada),
// recompensas e salvamento. UI e renderização apenas observam esta classe.
import { FixedStepClock } from './core/clock';
import { Emitter } from './core/emitter';
import { Rng } from './core/rng';
import { CLASSES, SCENES, SKILLS, SLOTS, STAGES } from './data';
import { Hunt, type HuntEvent, type HuntMode } from './hunt/hunt';
import { RestSim } from './rest/restSim';
import { gainXp, SOUL_SOURCES } from './progression/leveling';
import { canAllocate, canRemove, respecCost, sanitizeTalents, spentTalentPoints, talentNode, talentPointsTotal, validateAllocation } from './progression/talents';
import { canDowngrade, canUpgrade, sanitizeUpgrades } from './progression/skills';
import { canAllocateNode, canRemoveNode, classTreeNode, sanitizeTree, skillPointsTotal, spentTreePoints, spentUpgradePoints } from './progression/classTree';
import { canRaiseFacet, pendingAchievements } from './progression/soul';
import { heroBuild, type HeroBuild } from './progression/build';
import { hybridSpecs, predominantSpec } from './progression/specs';
import { heroStats, refreshHeroLoadout } from './combat/factory';
import { comparisonScore, equippedItems, equipmentPreset, equippedWeapon, INVENTORY_CAPACITY, planEquipment, slotsFor, statChanges, type EquipmentComparison } from './equipment';
import { rollDrops } from './loot';
import { newLootReport, normalizeLootRules, protectedUids, recordLoot, resolveFullBag, sellPrice } from './autoLoot';
import { chooseClass, newGame, normalizeCombatSettings, type GameState, type Settings } from './state/state';
import { masteryLevel } from './progression/leveling';

const masteryLevelOf = (xp: number) => masteryLevel(xp).level;
import type { AttributeKey, Build, BuildPurpose, ClassId, CombatSettings, EquipmentPreset, ItemInstance, LootRules, PriorityRule, SlotId } from './types';
import type { SaveManager } from '../persistence/saveManager';

export type Toast = { id: number; text: string; kind: 'info' | 'level' | 'loot' | 'stage' | 'warn'; item?: Pick<ItemInstance, 'base' | 'rarity' | 'level'> };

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
  /** Segundos caçando sem cair (Ritmo de Caçada). Não é salvo. */
  private streakSeconds = 0;
  private buildCache: { version: number; build: HeroBuild } | null = null;
  version = 0;

  constructor(state: GameState = newGame(), private saver?: SaveManager) {
    this.state = state;
    this.rest = this.buildRest();
    this.mode = state.classId ? 'rest' : 'select';
    // conquistas retroativas: quem já tinha progresso recebe os marcos de uma vez
    if (state.classId) this.checkAchievements(false);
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

  toast(text: string, kind: Toast['kind'] = 'info', item?: Toast['item']) {
    this.toasts.emit(item ? { id: ++this.toastId, text, kind, item } : { id: ++this.toastId, text, kind });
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
    if (this.mode === 'hunt' && this.hunt) {
      this.hunt.step(dt);
      this.streakSeconds += dt;
    } else this.rest.step(dt);
  }

  /** Cálculo completo do herói (cacheado até a próxima mudança). */
  heroBuild(): HeroBuild | undefined {
    if (!this.state.classId) return undefined;
    if (this.buildCache?.version !== this.version) this.buildCache = { version: this.version, build: heroBuild(this.state) };
    return this.buildCache.build;
  }

  /** Pilhas do Ritmo de Caçada: uma a cada 10 minutos sem cair, até 10. */
  get streakStacks() {
    return Math.min(10, Math.floor(this.streakSeconds / 600));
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
    // maestria de habilidade: só usos válidos (acertou, curou ou protegeu em combate)
    this.hunt.simEvents.on((e) => {
      if (e.type !== 'skillUse' || e.id !== this.hunt?.hero.id) return;
      const skill = this.state.character.skills[e.skill];
      if (!skill) return;
      const before = skill.masteryXp;
      skill.masteryXp += 1 + Math.max(0, this.hunt.hero.stats.masteryGain);
      this.dirty = true;
      if (Math.floor(before) !== Math.floor(skill.masteryXp)) this.onMasteryXp(e.skill, before);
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
        // lacaios invocados não dão XP, ouro, maestria nem loot
        if (e.summon) break;
        const hero = this.hunt!.hero;
        const stats = hero.stats;
        const bonus = hero.bonus;
        const challenge = e.boss || e.elite;
        const streak = 1 + this.streakStacks * (bonus?.streakGain ?? 0);
        const xp = Math.round(e.xp * (1 + stats.xpGain) * (challenge ? 1 + (bonus?.challengeXp ?? 0) : 1) * streak);
        const gold = Math.round(e.gold * (1 + stats.goldGain) * (challenge ? 1 + (bonus?.challengeGold ?? 0) : 1) * streak);
        c.gold += gold;
        this.state.stats.kills++;
        const mastery = (e.boss ? 5 : e.elite ? 3 : 1) * (1 + Math.max(0, stats.masteryGain));
        c.classProficiency += mastery;
        // maestria de arma: só abates com a arma equipada contam (equipar e desequipar não dá XP)
        const weapon = equippedWeapon(this.state.classId!, c.equipment);
        c.weaponMastery[weapon] = (c.weaponMastery[weapon] ?? 0) + mastery;
        const lv = gainXp(c, xp);
        if (lv > 0) {
          this.toast(`Nível ${c.level}! Novos pontos de atributo, talento e habilidade.`, 'level');
          this.unlockSkillsForLevel();
        }
        const drops = rollDrops(this.hunt!.stage.id, this.rng, c.level, e.boss ? 'boss' : e.elite ? 'elite' : 'normal', bonus?.dropRarity ?? 0);
        for (const d of drops) this.addItem(d, false);
        const materialChance = 1 + (bonus?.materialFind ?? 0);
        for (const m of this.hunt!.stage.materials) {
          if (e.boss || this.rng.chance(Math.min(1, (e.elite ? 0.55 : 0.25) * materialChance))) c.materials[m] = (c.materials[m] ?? 0) + (e.boss ? 2 : 1);
        }
        if (e.boss) {
          this.state.stats.bossKills++;
          const key = `boss:${this.hunt!.stage.id}`;
          if (!this.state.soul.milestones.includes(key)) this.addSoul(SOUL_SOURCES.firstBossKill, key);
        }
        this.checkAchievements(true, !!(e.boss && e.flawless));
        if (lv > 0) this.refreshHeroStats();
        break;
      }
      case 'stageCleared': {
        const w = this.state.world;
        if (!w.cleared.includes(e.stage)) w.cleared.push(e.stage);
        if (e.next && STAGES[e.next] && !w.unlocked.includes(e.next)) w.unlocked.push(e.next);
        // melhor tempo do estágio (da entrada ou do recomeço do ciclo até vencer o chefe)
        if (Number.isFinite(e.seconds) && e.seconds > 0) {
          const time = Math.round(e.seconds * 10) / 10;
          const best = w.bestTimes?.[e.stage];
          if (best === undefined || time < best) w.bestTimes = { ...w.bestTimes, [e.stage]: time };
        }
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
        this.streakSeconds = 0;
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

  private addSoul(points: number, milestone: string, name?: string) {
    if (this.state.soul.milestones.includes(milestone)) return;
    this.state.soul.points += points;
    this.state.soul.milestones.push(milestone);
    this.toast(name ? `Núcleo de Alma +${points}: ${name}` : `Núcleo de Alma +${points}`, 'level');
  }

  private onMasteryXp(skillId: string, before: number) {
    const prog = this.state.character.skills[skillId];
    const lvBefore = masteryLevelOf(before);
    const lvAfter = masteryLevelOf(prog.masteryXp);
    if (lvAfter > lvBefore) {
      this.toast(`Maestria de ${SKILLS[skillId]?.name ?? skillId}: nível ${lvAfter}`, 'level');
      this.checkAchievements(true);
      this.refreshHeroStats();
      this.notify();
    }
  }

  /** Concede as conquistas do Núcleo de Alma ainda não registradas (nunca em dobro). */
  checkAchievements(announce = true, flawlessBoss = false) {
    const { classId, character: c, stats, soul } = this.state;
    if (!classId) return 0;
    const specInput = { classId, classTree: c.classTree, weaponMastery: c.weaponMastery, skills: c.skills };
    const earned = pendingAchievements({
      classId, level: c.level, gold: c.gold, classProficiency: c.classProficiency, weaponMastery: c.weaponMastery, skills: c.skills,
      talents: c.talents, items: [...c.inventory, ...equippedItems(c.equipment)], stats, autoSold: c.lootReport.sold,
      keystones: Object.keys(c.talents).filter((id) => talentNode(id)?.size === 'keystone' && id !== 'root').length,
      specRecognized: !!predominantSpec(specInput), hybrid: hybridSpecs(specInput).length > 0, flawlessBoss,
    }, soul.milestones);
    if (!earned.length) return 0;
    for (const a of earned) {
      soul.points += a.points;
      soul.milestones.push(a.key);
    }
    const total = earned.reduce((sum, a) => sum + a.points, 0);
    if (announce) this.toast(earned.length === 1 ? `Núcleo de Alma +${total}: ${earned[0].name}` : `Núcleo de Alma +${total} (${earned.length} conquistas)`, 'level');
    this.dirty = true;
    return total;
  }

  raiseFacet(id: string) {
    const chk = canRaiseFacet(this.state.soul, id);
    if (!chk.ok) {
      this.toast(chk.reason!, 'warn');
      return false;
    }
    this.state.soul.facets[id] = (this.state.soul.facets[id] ?? 0) + 1;
    this.refreshHeroStats();
    this.notify();
    return true;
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
    this.toast(`Item: ${item.name}`, 'loot', { base: item.base, rarity: item.rarity, level: item.level });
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

  /** Redistribuir pontos só é permitido na Área de Descanso. */
  private requireRest(what: string) {
    if (this.mode === 'rest') return true;
    this.toast(`${what} só na Área de Descanso.`, 'warn');
    return false;
  }

  allocateTalent(id: string) {
    const c = this.state.character;
    const chk = canAllocate(c.talents, id, c.talentPoints, c.level);
    if (!chk.ok) {
      this.toast(chk.reason!, 'warn');
      return false;
    }
    c.talentPoints -= talentNode(id)?.cost ?? 1;
    c.talents[id] = (c.talents[id] ?? 0) + 1;
    this.afterProgression();
    return true;
  }

  /** Custo em ouro para devolver `points` pontos (talentos, árvore da classe ou aprimoramentos). */
  refundCost(points: number) {
    return respecCost(points, this.state.character.level);
  }

  private payRefund(points: number) {
    const cost = this.refundCost(points);
    const c = this.state.character;
    if (c.gold < cost) {
      this.toast(`Ouro insuficiente: a redistribuição custa ${cost}.`, 'warn');
      return false;
    }
    c.gold -= cost;
    return true;
  }

  removeTalent(id: string) {
    if (!this.requireRest('Redistribuir talentos')) return false;
    const c = this.state.character;
    const chk = canRemove(c.talents, id, c.level);
    if (!chk.ok) {
      this.toast(chk.reason!, 'warn');
      return false;
    }
    const cost = talentNode(id)!.cost;
    if (!this.payRefund(cost)) return false;
    c.talents[id] -= 1;
    if (c.talents[id] <= 0) delete c.talents[id];
    c.talentPoints += cost;
    this.afterProgression();
    return true;
  }

  /** Devolve todos os pontos da árvore geral (o Núcleo permanece). */
  respecTalents() {
    if (!this.requireRest('Redistribuir talentos')) return false;
    const c = this.state.character;
    const spent = spentTalentPoints(c.talents);
    if (spent <= 0) return false;
    if (!this.payRefund(spent)) return false;
    c.talents = { root: 1 };
    c.talentPoints = talentPointsTotal(c.level);
    this.toast(`Talentos redistribuídos: ${spent} pontos devolvidos.`, 'info');
    this.afterProgression();
    return true;
  }

  allocateClassNode(id: string) {
    const { classId, character: c } = this.state;
    if (!classId) return false;
    const chk = canAllocateNode(c.classTree, classId, id, c.skillPoints, c.classProficiency);
    if (!chk.ok) {
      this.toast(chk.reason!, 'warn');
      return false;
    }
    c.skillPoints -= classTreeNode(id)!.cost;
    c.classTree[id] = (c.classTree[id] ?? 0) + 1;
    this.afterProgression();
    return true;
  }

  removeClassNode(id: string) {
    if (!this.requireRest('Redistribuir a árvore da classe')) return false;
    const c = this.state.character;
    const chk = canRemoveNode(c.classTree, id);
    if (!chk.ok) {
      this.toast(chk.reason!, 'warn');
      return false;
    }
    const cost = classTreeNode(id)!.cost;
    if (!this.payRefund(cost)) return false;
    c.classTree[id] -= 1;
    if (c.classTree[id] <= 0) delete c.classTree[id];
    c.skillPoints += cost;
    this.afterProgression();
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
    this.afterProgression();
    return true;
  }

  downgradeSkill(skillId: string, upgradeId: string) {
    if (!this.requireRest('Redistribuir aprimoramentos')) return false;
    const c = this.state.character;
    const prog = c.skills[skillId];
    if (!prog) return false;
    const chk = canDowngrade(SKILLS[skillId], prog, upgradeId);
    if (!chk.ok) {
      this.toast(chk.reason!, 'warn');
      return false;
    }
    if (!this.payRefund(1)) return false;
    prog.upgrades[upgradeId] -= 1;
    if (prog.upgrades[upgradeId] <= 0) delete prog.upgrades[upgradeId];
    c.skillPoints += 1;
    this.afterProgression();
    return true;
  }

  /** Devolve todos os pontos de habilidade (árvore da classe e aprimoramentos). */
  respecSkills() {
    if (!this.requireRest('Redistribuir habilidades')) return false;
    const c = this.state.character;
    const spent = spentUpgradePoints(c.skills) + spentTreePoints(c.classTree);
    if (spent <= 0) return false;
    if (!this.payRefund(spent)) return false;
    c.classTree = {};
    for (const prog of Object.values(c.skills)) prog.upgrades = {};
    c.skillPoints = skillPointsTotal(c.level);
    this.toast(`Habilidades redistribuídas: ${spent} pontos devolvidos.`, 'info');
    this.afterProgression();
    return true;
  }

  private afterProgression() {
    this.refreshHeroStats();
    this.checkAchievements(true);
    this.notify();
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

  /** Por que o item não pode ser vendido (protegido ou usado numa build salva). */
  sellBlock(item: ItemInstance): string | undefined {
    if (item.favorite) return 'Item protegido. Remova a proteção para vendê-lo.';
    if (protectedUids(this.state.character.builds).has(item.uid)) return 'Usado numa build salva. Atualize ou exclua a build para vendê-lo.';
  }

  /** Preço de venda com o bônus de venda do personagem (mesma regra do loot automático). */
  sellValue(item: ItemInstance): number {
    return sellPrice(item, this.state.classId ? heroStats(this.state).sellValue : 0);
  }

  /** Orçamento de uma venda: só entram itens da mochila que podem sair. */
  sellQuote(uids: Iterable<string>): { items: ItemInstance[]; gold: number; blocked: number } {
    const wanted = new Set(uids);
    const items: ItemInstance[] = [];
    let blocked = 0;
    for (const item of this.state.character.inventory) {
      if (!wanted.has(item.uid)) continue;
      if (this.sellBlock(item)) blocked++;
      else items.push(item);
    }
    return { items, gold: items.reduce((sum, item) => sum + this.sellValue(item), 0), blocked };
  }

  /** Vende itens da mochila. Protegidos, equipados e reservados por builds nunca saem. */
  sellItems(uids: Iterable<string>): { sold: number; gold: number } {
    const c = this.state.character;
    const { items, gold } = this.sellQuote(uids);
    if (!items.length) {
      this.toast('Nenhum item vendável na seleção.', 'warn');
      return { sold: 0, gold: 0 };
    }
    const leaving = new Set(items.map((item) => item.uid));
    c.inventory = c.inventory.filter((item) => !leaving.has(item.uid));
    c.gold += gold;
    this.bagNotices.clear();
    this.toast(items.length === 1 ? `${items[0].name} vendido por ${gold} de ouro.` : `${items.length} itens vendidos por ${gold} de ouro.`, 'info');
    this.notify();
    return { sold: items.length, gold };
  }

  /** Aplica só o equipamento de uma build salva (preset de equipamento). */
  applyEquipmentPreset(id: string): boolean {
    const b = this.state.character.builds.find((build) => build.id === id);
    if (!b?.equipment || !this.applyEquipment(b.equipment)) return false;
    this.refreshHeroStats();
    this.notify();
    this.toast(`Equipamento de "${b.name}" aplicado.`, 'info');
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
      classTree: { ...c.classTree },
      spec: this.heroBuild()?.spec?.spec.id,
      skills: Object.fromEntries(Object.entries(c.skills).map(([k, v]) => [k, { rank: v.rank, upgrades: { ...v.upgrades } }])),
      priorities: c.priorities.map((p) => ({ ...p, condition: { ...p.condition } })),
      attributes: { ...c.attributes },
    };
    c.builds.push(b);
    this.notify();
    return b;
  }

  /** Pontos que deixariam de estar investidos ao trocar `from` por `to`. */
  private static removedPoints(from: Record<string, number>, to: Record<string, number>, cost: (id: string) => number) {
    let sum = 0;
    for (const [id, r] of Object.entries(from)) sum += Math.max(0, r - (to[id] ?? 0)) * cost(id);
    return sum;
  }

  /** O que mudaria ao aplicar a build: pontos devolvidos e custo em ouro. */
  buildPlan(id: string): { ok: boolean; reason?: string; refunded: number; cost: number; points: boolean } {
    const { classId, character: c } = this.state;
    const b = c.builds.find((build) => build.id === id);
    if (!b || !classId) return { ok: false, reason: 'Build inexistente', refunded: 0, cost: 0, points: false };
    const talents = { ...sanitizeTalents(b.talents), root: 1 };
    const tree = sanitizeTree(b.classTree ?? {}, classId);
    const upgrades = Object.fromEntries(Object.keys(c.skills).map((k) => [k, sanitizeUpgrades(SKILLS[k], b.skills?.[k]?.upgrades)]));
    const curUp = Object.fromEntries(Object.entries(c.skills).map(([k, v]) => [k, v.upgrades]));
    const same = JSON.stringify([c.talents, c.classTree, curUp]) === JSON.stringify([talents, tree, upgrades]);
    if (same) return { ok: true, refunded: 0, cost: 0, points: false };
    const check = validateAllocation(talents, c.level);
    if (!check.ok) return { ok: false, reason: `Talentos da build inválidos: ${check.reason}`, refunded: 0, cost: 0, points: true };
    const skillSpent = spentTreePoints(tree) + Object.values(upgrades).reduce((sum, u) => sum + Object.values(u).reduce((a, r) => a + r, 0), 0);
    if (skillSpent > skillPointsTotal(c.level)) return { ok: false, reason: 'A build usa mais pontos de habilidade do que o seu nível permite.', refunded: 0, cost: 0, points: true };
    const refunded = GameSession.removedPoints(c.talents, talents, (k) => talentNode(k)?.cost ?? 0)
      + GameSession.removedPoints(c.classTree, tree, (k) => classTreeNode(k)?.cost ?? 0)
      + Object.keys(c.skills).reduce((sum, k) => sum + GameSession.removedPoints(curUp[k], upgrades[k], () => 1), 0);
    const cost = this.refundCost(refunded);
    if (c.gold < cost) return { ok: false, reason: `Ouro insuficiente: trocar a distribuição custa ${cost}.`, refunded, cost, points: true };
    return { ok: true, refunded, cost, points: true };
  }

  /**
   * Aplica equipamento, prioridades e habilidades ativas em qualquer lugar.
   * Talentos, árvore da classe e aprimoramentos só mudam na Área de Descanso,
   * pagando a redistribuição dos pontos removidos.
   */
  loadBuild(id: string): boolean {
    const c = this.state.character;
    const b = c.builds.find((build) => build.id === id);
    if (!b) return false;
    const plan = this.buildPlan(id);
    const swapPoints = plan.points && this.mode === 'rest';
    if (swapPoints && !plan.ok) {
      this.toast(plan.reason!, 'warn');
      return false;
    }
    if (b.equipment && !this.applyEquipment(b.equipment)) return false;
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
    if (swapPoints) {
      c.gold -= plan.cost;
      c.talents = { ...sanitizeTalents(b.talents), root: 1 };
      c.classTree = sanitizeTree(b.classTree ?? {}, this.state.classId);
      for (const [k, prog] of Object.entries(c.skills)) prog.upgrades = sanitizeUpgrades(SKILLS[k], b.skills?.[k]?.upgrades);
      c.talentPoints = talentPointsTotal(c.level) - spentTalentPoints(c.talents);
      c.skillPoints = skillPointsTotal(c.level) - spentUpgradePoints(c.skills) - spentTreePoints(c.classTree);
    }
    this.refreshHeroStats();
    this.notify();
    if (plan.points && !swapPoints) this.toast(`Build "${b.name}" aplicada sem talentos e habilidades: troque-os na Área de Descanso.`, 'info');
    else this.toast(plan.cost ? `Build "${b.name}" aplicada (${plan.cost} de ouro).` : `Build "${b.name}" aplicada.`, 'info');
    return true;
  }

  /** Aplica só a automação de uma build: prioridades, habilidades ativas e política de combate. */
  applyAutomationPreset(id: string): boolean {
    const c = this.state.character;
    const b = c.builds.find((build) => build.id === id);
    if (!b) return false;
    this.setPriorities(b.priorities.filter((rule) => SKILLS[rule.skill]?.classId === this.state.classId).map((rule) => ({ ...rule, condition: { ...rule.condition } })));
    if (b.activeSkills) this.setActiveSkills([...new Set(b.activeSkills.filter((skill) => SKILLS[skill]?.classId === this.state.classId && !!c.skills[skill]))]);
    if (b.combatSettings) this.setCombatSettings(normalizeCombatSettings(b.combatSettings));
    this.toast(`Combate automático de "${b.name}" aplicado.`, 'info');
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
    const hours = 8 + heroBuild(s).bonus.offlineHours;
    const seconds = Math.min(hours * 3600, Math.max(0, (now - s.lastSeen) / 1000));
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
