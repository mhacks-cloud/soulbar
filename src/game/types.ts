// Tipos do domínio do jogo. Nada aqui depende de renderização, DOM ou Tauri.

export type ClassId = 'warrior' | 'mage' | 'archer' | 'healer';
export const CLASS_IDS: ClassId[] = ['warrior', 'mage', 'archer', 'healer'];

export type Row = 'front' | 'mid' | 'back';

export interface Stats {
  maxHp: number;
  maxMp: number;
  atk: number;
  matk: number;
  def: number;
  res: number;
  crit: number;
  critDmg: number;
  haste: number;
  accuracy: number;
  dodge: number;
  block: number;
  hpRegen: number;
  mpRegen: number;
  moveSpeed: number;
  /** Estatísticas secundárias (talentos/equipamentos). */
  penetration: number;
  cdr: number;
  xpGain: number;
  goldGain: number;
  masteryGain: number;
  offlineGain: number;
  potionEff: number;
  sellValue: number;
}
export type StatKey = keyof Stats;

export interface StatMod {
  stat: StatKey;
  op: 'add' | 'mul';
  value: number;
}

export type AttributeKey = 'str' | 'dex' | 'int' | 'vit' | 'wis';
export type Attributes = Record<AttributeKey, number>;

export interface BasicAttackDef {
  range: number;
  cooldown: number;
  power: number;
  kind: 'melee' | 'projectile' | 'magic';
  projectile?: string;
  windup: number;
  aoe?: number;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  title: string;
  description: string;
  row: Row;
  base: Partial<Stats>;
  perLevel: Partial<Stats>;
  attributeScaling: Partial<Record<AttributeKey, Partial<Record<StatKey, number>>>>;
  basicAttack: BasicAttackDef;
  skills: string[];
  weapons: string[];
  specializations: { id: string; name: string; focus: string }[];
}

export interface SkillUpgradeDef {
  id: string;
  name: string;
  description: string;
  maxRank: number;
  requires?: string[];
  mods: { field: string; op: 'add' | 'mul'; value: number }[];
  /** Mudança de comportamento (não apenas numérica). */
  behavior?: string;
}

export interface SkillDef {
  id: string;
  classId: ClassId;
  name: string;
  description: string;
  kind: 'damage' | 'heal' | 'buff' | 'defend';
  target: 'enemy' | 'enemies' | 'self' | 'ally';
  range: number;
  aoe?: number;
  maxTargets?: number;
  cooldown: number;
  mpCost: number;
  power: number;
  duration?: number;
  scaling: 'atk' | 'matk' | 'def';
  anim: 'attack' | 'cast' | 'defend';
  projectile?: string;
  effect?: string;
  unlockLevel: number;
  upgrades: SkillUpgradeDef[];
}

/** Habilidade com aprimoramentos aplicados (valores efetivos). */
export interface EffectiveSkill extends SkillDef {
  dot: number;
  secondary: number;
  reflect: number;
  vsUndead: number;
  behaviors: string[];
  rank: number;
}

export interface MonsterDef {
  id: string;
  name: string;
  sprite: string;
  tags: string[];
  flying?: number;
  stats: Partial<Stats>;
  attack: BasicAttackDef;
  xp: number;
  gold: number;
  width: number;
}

export interface StageDef {
  id: string;
  world: string;
  name: string;
  scene: string;
  available: boolean;
  level: number;
  difficulty: number;
  waves: { monsters: [string, number][] }[];
  killsToBoss: number;
  boss: string;
  materials: string[];
  next: string | null;
}

export interface WorldDef {
  id: string;
  name: string;
  description: string;
  stages: string[];
}

export interface TalentNode {
  id: string;
  name: string;
  category: 'core' | 'combat' | 'defense' | 'experience' | 'economy' | 'utility';
  size: 'minor' | 'notable' | 'keystone';
  x: number;
  y: number;
  maxRank: number;
  cost?: number;
  links: string[];
  mods: StatMod[];
  start?: boolean;
}

export type SlotId = 'mainHand' | 'offHand' | 'head' | 'chest' | 'hands' | 'legs' | 'feet' | 'neck' | 'ring1' | 'ring2' | 'artifact';

export type RarityId = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'profane' | 'ancestral';

export interface ItemInstance {
  uid: string;
  base: string;
  name: string;
  slot: SlotId;
  rarity: RarityId;
  level: number;
  mods: StatMod[];
}

/** Regras de prioridade configuráveis pelo jogador. */
export type PriorityCondition =
  | { type: 'always' }
  | { type: 'selfHpBelow'; value: number }
  | { type: 'allyHpBelow'; value: number }
  | { type: 'enemiesAtLeast'; value: number }
  | { type: 'targetIsBoss' }
  | { type: 'bossCasting' }
  | { type: 'targetHpBelow'; value: number };

export interface PriorityRule {
  skill: string;
  condition: PriorityCondition;
  enabled: boolean;
}

export interface Build {
  id: string;
  name: string;
  talents: Record<string, number>;
  skills: Record<string, { rank: number; upgrades: Record<string, number> }>;
  priorities: PriorityRule[];
  attributes: Attributes;
}
