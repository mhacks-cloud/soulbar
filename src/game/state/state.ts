// Estado persistente do jogo + criação, migração e (de)serialização com checksum.
import { CLASSES, SKILLS } from '../data';
import { newLootReport, normalizeLootReport, normalizeLootRules } from '../autoLoot';
import { CLASS_IDS, type Attributes, type Build, type ClassId, type CombatSettings, type ItemInstance, type LootReport, type LootRules, type PriorityRule, type SlotId } from '../types';
import type { HuntMode } from '../hunt/hunt';
import { sanitizeUpgrades, type SkillProgress } from '../progression/skills';
import { sanitizeTalents, spentTalentPoints, talentPointsTotal } from '../progression/talents';
import { sanitizeTree, skillPointsTotal, spentTreePoints, spentUpgradePoints } from '../progression/classTree';
import { spentSoulPoints, type SoulState } from '../progression/soul';
import { SOUL } from '../data';

export const SAVE_VERSION = 3;

export interface Settings {
  /** Escala do jogo (multiplica 570x190 em px lógicos). */
  scale: number;
  monitor: number | null;
  alwaysOnTop: boolean;
  showInTaskbar: boolean;
  fps: number;
  /** Âncora salva: canto inferior direito, em px físicos. */
  anchor: [number, number] | null;
  showDamageNumbers: boolean;
  reducedEffects: boolean;
  autoAdvance: boolean;
}

export interface GameState {
  version: number;
  createdAt: number;
  updatedAt: number;
  lastSeen: number;
  classId: ClassId | null;
  name: string;
  character: {
    level: number;
    xp: number;
    gold: number;
    attrPoints: number;
    talentPoints: number;
    skillPoints: number;
    attributes: Attributes;
    talents: Record<string, number>;
    /** Árvore de habilidades da classe (nó → nível). */
    classTree: Record<string, number>;
    skills: Record<string, SkillProgress>;
    weaponMastery: Record<string, number>;
    classProficiency: number;
    equipment: Partial<Record<SlotId, ItemInstance | null>>;
    inventory: ItemInstance[];
    materials: Record<string, number>;
    priorities: PriorityRule[];
    activeSkills?: string[];
    combatSettings?: CombatSettings;
    huntMode?: HuntMode;
    lootRules: LootRules;
    lootReport: LootReport;
    builds: Build[];
  };
  soul: SoulState;
  world: {
    location: 'rest' | 'hunt';
    stage: string;
    unlocked: string[];
    cleared: string[];
    discovered: string[];
    /** Melhor tempo (s) de cada estágio, da entrada (ou do recomeço da coleta) até o chefe cair. */
    bestTimes?: Record<string, number>;
  };
  stats: { kills: number; bossKills: number; deaths: number; playSeconds: number };
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  scale: 1,
  monitor: null,
  alwaysOnTop: true,
  showInTaskbar: false,
  fps: 30,
  anchor: null,
  showDamageNumbers: true,
  reducedEffects: false,
  autoAdvance: true,
};

export function normalizeCombatSettings(settings?: Partial<CombatSettings>): CombatSettings {
  const reserve = settings?.manaReserve;
  return {
    manaReserve: typeof reserve === 'number' && Number.isFinite(reserve) ? Math.max(0, Math.min(1, reserve)) : 0,
    targeting: settings?.targeting === 'weakest' || settings?.targeting === 'boss' ? settings.targeting : 'nearest',
  };
}

function signaturePriorities(classId: ClassId): PriorityRule[] {
  switch (classId) {
    case 'warrior':
      return [
        { skill: 'w_guard', condition: { type: 'bossCasting' }, enabled: true },
        { skill: 'w_guard', condition: { type: 'selfHpBelow', value: 0.35 }, enabled: true },
        { skill: 'w_warcry', condition: { type: 'targetIsBoss' }, enabled: true },
        { skill: 'w_cleave', condition: { type: 'enemiesAtLeast', value: 2 }, enabled: true },
        { skill: 'w_charge', condition: { type: 'always' }, enabled: true },
        { skill: 'w_cleave', condition: { type: 'always' }, enabled: true },
      ];
    case 'mage':
      return [
        { skill: 'm_frostnova', condition: { type: 'selfHpBelow', value: 0.5 }, enabled: true },
        { skill: 'm_meteor', condition: { type: 'enemiesAtLeast', value: 3 }, enabled: true },
        { skill: 'm_fireball', condition: { type: 'always' }, enabled: true },
        { skill: 'm_arcanebolt', condition: { type: 'always' }, enabled: true },
      ];
    case 'archer':
      return [
        { skill: 'a_evade', condition: { type: 'selfHpBelow', value: 0.4 }, enabled: true },
        { skill: 'a_rain', condition: { type: 'enemiesAtLeast', value: 3 }, enabled: true },
        { skill: 'a_multishot', condition: { type: 'enemiesAtLeast', value: 2 }, enabled: true },
        { skill: 'a_piercing', condition: { type: 'always' }, enabled: true },
      ];
    case 'healer':
      return [
        { skill: 'h_heal', condition: { type: 'allyHpBelow', value: 0.4 }, enabled: true },
        { skill: 'h_barrier', condition: { type: 'bossCasting' }, enabled: true },
        { skill: 'h_barrier', condition: { type: 'selfHpBelow', value: 0.6 }, enabled: true },
        { skill: 'h_judgment', condition: { type: 'enemiesAtLeast', value: 3 }, enabled: true },
        { skill: 'h_smite', condition: { type: 'always' }, enabled: true },
        { skill: 'h_heal', condition: { type: 'allyHpBelow', value: 0.75 }, enabled: true },
      ];
  }
}

export function defaultPriorities(classId: ClassId): PriorityRule[] {
  const signature = signaturePriorities(classId);
  const covered = new Set(signature.map((rule) => rule.skill));
  const remaining = CLASSES[classId].skills
    .map((id) => SKILLS[id])
    .filter((skill) => !covered.has(skill.id))
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
  const custom = remaining.map((skill): PriorityRule => {
    if (skill.kind === 'heal') return { skill: skill.id, condition: { type: 'allyHpBelow', value: 0.45 }, enabled: true };
    if (skill.kind === 'defend') return { skill: skill.id, condition: { type: 'selfHpBelow', value: 0.35 }, enabled: true };
    if (skill.id === 'h_purify') return { skill: skill.id, condition: { type: 'always' }, enabled: true };
    if (skill.kind === 'buff') return { skill: skill.id, condition: { type: 'targetIsBoss' }, enabled: false };
    if (skill.target === 'enemies') return {
      skill: skill.id, condition: { type: 'enemiesAtLeast', value: Math.min(3, skill.maxTargets ?? 3) }, enabled: true,
    };
    return { skill: skill.id, condition: { type: 'always' }, enabled: true };
  });
  const fallback = signature.findIndex((rule) => rule.condition.type === 'always');
  return [...signature.slice(0, fallback), ...custom, ...signature.slice(fallback)];
}

/**
 * Saves anteriores à v2 não têm regras para as habilidades novas, e sem regra o
 * combate automático nunca as usa. Quem não mexeu nas regras recebe o padrão
 * atual; quem personalizou mantém tudo e ganha as novas no fim da lista.
 */
function upgradePriorities(classId: ClassId, rules: PriorityRule[]): PriorityRule[] {
  const key = (list: PriorityRule[]) => JSON.stringify(list.map((r) => [r.skill, r.condition.type, 'value' in r.condition ? r.condition.value : null, r.enabled]));
  if (key(rules) === key(signaturePriorities(classId))) return defaultPriorities(classId);
  const covered = new Set(rules.map((rule) => rule.skill));
  // regras antigas removidas de propósito não voltam: só entram habilidades que a v0.0.1 não tinha
  const previous = new Set(signaturePriorities(classId).map((rule) => rule.skill));
  return [...rules, ...defaultPriorities(classId).filter((rule) => !covered.has(rule.skill) && !previous.has(rule.skill))];
}

export function newGame(now = Date.now()): GameState {
  return {
    version: SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    lastSeen: now,
    classId: null,
    name: 'Alma Errante',
    character: {
      level: 1, xp: 0, gold: 0, attrPoints: 0, talentPoints: 1, skillPoints: 1,
      attributes: { str: 0, dex: 0, int: 0, vit: 0, wis: 0 },
      talents: {}, classTree: {}, skills: {}, weaponMastery: {}, classProficiency: 0,
      equipment: {}, inventory: [], materials: {}, priorities: [], builds: [],
      combatSettings: normalizeCombatSettings(),
      lootRules: normalizeLootRules(),
      lootReport: newLootReport(now),
    },
    soul: { points: 0, milestones: [], facets: {} },
    world: { location: 'rest', stage: '1.0', unlocked: ['1.0'], cleared: [], discovered: ['rest_area'] },
    stats: { kills: 0, bossKills: 0, deaths: 0, playSeconds: 0 },
    settings: { ...DEFAULT_SETTINGS },
  };
}

/** Escolha permanente da classe (uma por personagem). */
export function chooseClass(s: GameState, classId: ClassId): GameState {
  if (s.classId) throw new Error('A classe já foi escolhida e é permanente.');
  const skills: Record<string, SkillProgress> = {};
  for (const id of CLASSES[classId].skills) if (SKILLS[id].unlockLevel <= 1) skills[id] = { rank: 1, upgrades: {}, masteryXp: 0 };
  return {
    ...s,
    classId,
    character: {
      ...s.character,
      skills,
      priorities: defaultPriorities(classId),
      combatSettings: normalizeCombatSettings({
        ...s.character.combatSettings,
        targeting: classId === 'archer' ? 'weakest' : 'nearest',
      }),
      talents: { root: 1 },
    },
  };
}

// ---------------------------------------------------------------- serialização

/** FNV-1a 32 bits — detecção de saves corrompidos/truncados. */
export function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function serialize(s: GameState): string {
  const body = JSON.stringify(s);
  return JSON.stringify({ v: SAVE_VERSION, sum: checksum(body), body });
}

export class SaveCorruptError extends Error {}

export function deserializeRecord(text: string): { state: GameState; version: number } {
  let env: { v: number; sum: string; body: string };
  try {
    env = JSON.parse(text);
    if (!env || !Number.isInteger(env.v) || env.v < 0 || env.v > SAVE_VERSION
      || typeof env.body !== 'string' || checksum(env.body) !== env.sum) {
      throw new Error('Versão ou checksum inválido');
    }
    const raw = JSON.parse(env.body);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)
      || (raw.classId != null && !CLASS_IDS.includes(raw.classId))) {
      throw new Error('Estado inválido');
    }
    return { state: migrate(raw), version: env.v };
  } catch {
    throw new SaveCorruptError('Formato, versão ou checksum de save inválido');
  }
}

export function deserialize(text: string): GameState {
  return deserializeRecord(text).state;
}

/** Migra saves antigos para o formato atual, preenchendo campos novos. */
export function migrate(raw: Partial<GameState> & { version?: number }): GameState {
  const base = newGame(raw.createdAt ?? Date.now());
  const s: GameState = {
    ...base,
    ...raw,
    character: {
      ...base.character,
      ...raw.character,
      attributes: { ...base.character.attributes, ...raw.character?.attributes },
      skills: { ...raw.character?.skills },
      combatSettings: normalizeCombatSettings(raw.character?.combatSettings),
      lootRules: normalizeLootRules(raw.character?.lootRules),
      lootReport: normalizeLootReport(raw.character?.lootReport, Date.now()),
    },
    soul: { ...base.soul, ...(raw.soul ?? {}) },
    world: { ...base.world, ...(raw.world ?? {}) },
    stats: { ...base.stats, ...(raw.stats ?? {}) },
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings ?? {}) },
    version: SAVE_VERSION,
  };
  s.world.unlocked = Array.from(new Set(['1.0', ...s.world.unlocked]));
  const c = s.character;
  if (c.huntMode !== 'advance' && c.huntMode !== 'farm' && c.huntMode !== 'rest') {
    c.huntMode = s.settings.autoAdvance ? 'advance' : 'farm';
  }
  s.settings.autoAdvance = c.huntMode === 'advance';
  if (s.classId) {
    if ((raw.version ?? 0) < 2) c.priorities = upgradePriorities(s.classId, c.priorities);
    for (const id of CLASSES[s.classId].skills) {
      if (!c.skills[id] && SKILLS[id].unlockLevel <= c.level) c.skills[id] = { rank: 1, upgrades: {}, masteryXp: 0 };
    }
  }
  if (c.activeSkills) c.activeSkills = [...new Set(c.activeSkills.filter((id) => s.classId === SKILLS[id]?.classId && !!c.skills[id]))];
  reconcileProgression(s);
  return s;
}

const finite = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

/**
 * Fase 3 (save v3): talentos da amostra antiga que não existem mais, níveis
 * inválidos e nós de outra classe são descartados e os pontos voltam ao saldo.
 * O saldo é sempre recalculado como total ganho até o nível menos o gasto, o
 * que devolve qualquer investimento removido e impede pontos duplicados.
 */
export function reconcileProgression(s: GameState) {
  const c = s.character;
  c.level = Math.max(1, Math.min(100, Math.floor(finite(c.level, 1))));
  c.gold = Math.max(0, finite(c.gold));
  c.attrPoints = Math.max(0, Math.floor(finite(c.attrPoints)));
  c.weaponMastery = Object.fromEntries(Object.entries(c.weaponMastery ?? {}).filter(([, v]) => finite(v, -1) >= 0)) as Record<string, number>;
  c.classProficiency = Math.max(0, finite(c.classProficiency));
  if (!s.classId) {
    c.talents = {};
    c.classTree = {};
    c.talentPoints = 1;
    c.skillPoints = 1;
  } else {
    c.talents = { ...sanitizeTalents(c.talents ?? {}), root: 1 };
    if (spentTalentPoints(c.talents) > talentPointsTotal(c.level)) c.talents = { root: 1 };
    c.talentPoints = Math.max(0, talentPointsTotal(c.level) - spentTalentPoints(c.talents));
    for (const [id, prog] of Object.entries(c.skills)) {
      if (!SKILLS[id] || SKILLS[id].classId !== s.classId) {
        delete c.skills[id];
        continue;
      }
      c.skills[id] = {
        rank: Math.max(1, Math.min(20, Math.floor(finite(prog?.rank, 1)))),
        upgrades: sanitizeUpgrades(SKILLS[id], prog?.upgrades),
        masteryXp: Math.max(0, finite(prog?.masteryXp)),
      };
    }
    c.classTree = sanitizeTree(c.classTree, s.classId);
    const total = skillPointsTotal(c.level);
    if (spentUpgradePoints(c.skills) + spentTreePoints(c.classTree) > total) {
      c.classTree = {};
      for (const prog of Object.values(c.skills)) prog.upgrades = {};
    }
    c.skillPoints = Math.max(0, total - spentUpgradePoints(c.skills) - spentTreePoints(c.classTree));
  }
  const soul = s.soul;
  soul.points = Math.max(0, Math.floor(finite(soul.points)));
  soul.milestones = Array.isArray(soul.milestones) ? [...new Set(soul.milestones.filter((m) => typeof m === 'string'))] : [];
  const facets: Record<string, number> = {};
  for (const f of SOUL.facets) {
    const r = Math.floor(finite(soul.facets?.[f.id]));
    if (r > 0) facets[f.id] = Math.min(SOUL.maxRank, r);
  }
  soul.facets = facets;
  if (spentSoulPoints(soul) > soul.points) soul.facets = {};
}
