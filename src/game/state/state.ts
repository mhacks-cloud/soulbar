// Estado persistente do jogo + criação, migração e (de)serialização com checksum.
import { CLASSES, SKILLS } from '../data';
import type { Attributes, Build, ClassId, ItemInstance, PriorityRule, SlotId } from '../types';
import type { SkillProgress } from '../progression/skills';

export const SAVE_VERSION = 1;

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
    skills: Record<string, SkillProgress>;
    weaponMastery: Record<string, number>;
    classProficiency: number;
    equipment: Partial<Record<SlotId, ItemInstance | null>>;
    inventory: ItemInstance[];
    materials: Record<string, number>;
    priorities: PriorityRule[];
    builds: Build[];
  };
  soul: { points: number; milestones: string[] };
  world: {
    location: 'rest' | 'hunt';
    stage: string;
    unlocked: string[];
    cleared: string[];
    discovered: string[];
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

export function defaultPriorities(classId: ClassId): PriorityRule[] {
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
      talents: {}, skills: {}, weaponMastery: {}, classProficiency: 0,
      equipment: {}, inventory: [], materials: {}, priorities: [], builds: [],
    },
    soul: { points: 0, milestones: [] },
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
    character: { ...s.character, skills, priorities: defaultPriorities(classId), talents: { root: 1 } },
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

export function deserialize(text: string): GameState {
  let env: { v: number; sum: string; body: string };
  try {
    env = JSON.parse(text);
  } catch {
    throw new SaveCorruptError('JSON inválido');
  }
  if (!env || typeof env.body !== 'string' || checksum(env.body) !== env.sum) throw new SaveCorruptError('checksum inválido');
  return migrate(JSON.parse(env.body));
}

/** Migra saves antigos para o formato atual, preenchendo campos novos. */
export function migrate(raw: Partial<GameState> & { version?: number }): GameState {
  const base = newGame(raw.createdAt ?? Date.now());
  const s: GameState = {
    ...base,
    ...raw,
    character: { ...base.character, ...(raw.character ?? {}) },
    soul: { ...base.soul, ...(raw.soul ?? {}) },
    world: { ...base.world, ...(raw.world ?? {}) },
    stats: { ...base.stats, ...(raw.stats ?? {}) },
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings ?? {}) },
    version: SAVE_VERSION,
  };
  if (!s.world.unlocked.includes('1.0')) s.world.unlocked.push('1.0');
  return s;
}
