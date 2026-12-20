// Tipos do domínio do jogo. Nada aqui depende de renderização, DOM ou Tauri.

export type ClassId = 'warrior' | 'mage' | 'archer' | 'healer';
export const CLASS_IDS: ClassId[] = ['warrior', 'mage', 'archer', 'healer'];

export type Row = 'front' | 'mid' | 'back';
export type Element = 'fire' | 'frost' | 'earth' | 'wind' | 'storm' | 'arcane' | 'holy';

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
  resFire: number;
  resFrost: number;
  resEarth: number;
  resWind: number;
  resStorm: number;
  resArcane: number;
  resHoly: number;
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
  element?: Element;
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

export type SkillEffect =
  | { kind: 'burn' | 'bleed' | 'regen' | 'shield' | 'slow' | 'freeze' | 'stun' | 'mark' | 'taunt' | 'attackUp' | 'evade' | 'guard'; duration: number; value: number; reflect?: number }
  | { kind: 'purify' }
  | { kind: 'dash' | 'retreat' | 'undeadBonus'; value: number }
  | { kind: 'pierce'; value: number; carry?: number }
  | { kind: 'trap'; duration: number; radius: number };

export interface ActionSkillDef {
  id: string;
  name: string;
  description: string;
  kind: 'damage' | 'heal' | 'buff' | 'defend';
  target: 'enemy' | 'enemies' | 'self' | 'ally' | 'allies';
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
  element?: Element;
  effects?: SkillEffect[];
  priority?: number;
  windup?: number;
  heavy?: boolean;
}

export interface SkillDef extends ActionSkillDef {
  classId: ClassId;
  weapons: string[];
  effects: SkillEffect[];
  priority: number;
  unlockLevel: number;
  upgrades: SkillUpgradeDef[];
}

/** Habilidade com aprimoramentos aplicados (valores efetivos). */
export interface EffectiveSkill extends ActionSkillDef {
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
  skills?: ActionSkillDef[];
  elites?: EliteDef[];
}

export interface EliteDef {
  name: string;
  stats: StatMod[];
  skills?: ActionSkillDef[];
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

export interface SkillEffectMod {
  field: 'power' | 'cooldown' | 'mpCost' | 'range';
  op: 'add' | 'mul';
  value: number;
}

export interface ItemBase {
  id: string;
  name: string;
  description: string;
  slot: SlotId;
  minLevel?: number;
  classes?: ClassId[];
  mods: StatMod[];
  secondaryMods?: StatMod[];
  weapon?: { id: string; attack?: Partial<BasicAttackDef> };
  skillMods?: { skill: string; mod: SkillEffectMod }[];
}

export interface AffixDef {
  id: string;
  name: string;
  slots?: SlotId[];
  mods: StatMod[];
}

export interface ItemInstance {
  uid: string;
  base: string;
  name: string;
  slot: SlotId;
  rarity: RarityId;
  level: number;
  mods: StatMod[];
  affixes?: string[];
  favorite?: boolean;
}

/** O que fazer com os achados quando a mochila está cheia. Tudo desligado por padrão. */
export interface LootRules {
  sellRarities: RarityId[];
  replaceInferior: boolean;
}

/** `sold`: vendido. `replaced`: saiu da mochila para dar lugar a um melhor. `lost`: achado que não coube. */
export type LootAction = 'sold' | 'replaced' | 'lost';

export interface LootReportEntry {
  action: LootAction;
  name: string;
  rarity: RarityId;
  level: number;
  gold?: number;
}

export interface LootReport {
  since: number;
  sold: number;
  gold: number;
  replaced: number;
  lost: number;
  /** Totais por raridade: a lista curta de itens não mostraria a perda de um raro horas atrás. */
  rarities: Record<LootAction, Partial<Record<RarityId, number>>>;
  /** Os mais recentes ficam no fim. */
  entries: LootReportEntry[];
}

export type EquipmentMap = Partial<Record<SlotId, ItemInstance | null>>;
export type EquipmentPreset = Partial<Record<SlotId, string | null>>;

/** Regras de prioridade configuráveis pelo jogador. */
export type PriorityCondition =
  | { type: 'always' }
  | { type: 'selfHpBelow'; value: number }
  | { type: 'allyHpBelow'; value: number }
  | { type: 'enemiesAtLeast'; value: number }
  | { type: 'targetIsBoss' }
  | { type: 'targetIsNormal' }
  | { type: 'bossCasting' }
  | { type: 'targetHpBelow'; value: number };

export interface PriorityRule {
  skill: string;
  condition: PriorityCondition;
  enabled: boolean;
  context?: 'all' | 'boss' | 'normal';
}

export interface CombatSettings {
  /** Fração da mana máxima que o modo automático deve preservar. */
  manaReserve: number;
  targeting: 'nearest' | 'weakest' | 'boss';
}

export type BuildPurpose = 'solo' | 'farm' | 'boss' | 'defense' | 'support' | 'area';

export interface Build {
  id: string;
  name: string;
  talents: Record<string, number>;
  skills: Record<string, { rank: number; upgrades: Record<string, number> }>;
  priorities: PriorityRule[];
  attributes: Attributes;
  purpose?: BuildPurpose;
  equipment?: EquipmentPreset;
  activeSkills?: string[];
  combatSettings?: CombatSettings;
  huntMode?: import('./hunt/hunt').HuntMode;
}
