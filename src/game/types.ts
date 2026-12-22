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
  /** Efeitos extras aplicados ao alvo (só nos aprimoramentos finais). */
  addEffects?: SkillEffect[];
  /** Caminho (a, b ou c) e degrau (1 a 3) na árvore da habilidade. */
  path?: 'a' | 'b' | 'c';
  tier?: 1 | 2 | 3;
  /** Nível de maestria da habilidade exigido. */
  mastery?: number;
  /** Ápices que não podem coexistir com este. */
  exclusive?: string[];
}

export interface SkillPathDef {
  id: 'a' | 'b' | 'c';
  name: string;
  description: string;
}

/** Modificador de uma habilidade vindo da árvore da classe. */
export interface SkillFieldMod {
  skill: string;
  field: string;
  op: 'add' | 'mul';
  value: number;
  behavior?: string;
}

export interface ClassTreeNode {
  id: string;
  name: string;
  description: string;
  icon: string;
  classId: ClassId;
  spec: string;
  tier: number;
  maxRank: number;
  cost: number;
  requires: { node?: string; proficiency?: number };
  /** Só vale com uma destas armas equipada. */
  weapons?: string[];
  mods: StatMod[];
  bonuses?: import('./progression/bonuses').BonusMod[];
  skillMods?: SkillFieldMod[];
  converts?: StatConvert[];
}

export interface SpecDef {
  id: string;
  name: string;
  focus: string;
  description: string;
  weapons: string[];
  skills: string[];
  /** Selo: bônus da especialização predominante. */
  seal: { text: string; mods: StatMod[]; bonuses?: import('./progression/bonuses').BonusMod[] };
  /** Espaço reservado para companheiros animais (sem sistema nesta versão). */
  companion?: { reserved: true; note: string };
  /** Escola elemental, para reconhecer o Elementalista. */
  element?: Element;
}

export type SkillEffect =
  | { kind: 'burn' | 'bleed' | 'regen' | 'shield' | 'slow' | 'freeze' | 'stun' | 'mark' | 'taunt' | 'attackUp' | 'evade' | 'guard'; duration: number; value: number; reflect?: number }
  | { kind: 'purify' }
  | { kind: 'dash' | 'retreat' | 'undeadBonus'; value: number }
  | { kind: 'pierce'; value: number; carry?: number }
  | { kind: 'trap'; duration: number; radius: number }
  /** Invoca lacaios ao lado de quem conjura (só inimigos; os lacaios não dão recompensa). */
  | { kind: 'summon'; monster: string; count: number };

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
  /** Dano extra contra alvos abaixo de 35% de vida. */
  execute: number;
  /** Fração do dano causado que volta como vida. */
  lifesteal: number;
  /** Fração do custo devolvida ao derrotar com a habilidade. */
  manaRefund: number;
  /** Saltos extras para inimigos próximos (60% da potência). */
  chain: number;
  /** Escudo no conjurador, em múltiplos do atributo de escala. */
  shieldSelf: number;
  /** Fração da vida máxima curada no conjurador ao usar. */
  healSelf: number;
  /** Fração da cura que vira escudo no alvo. */
  healShield: number;
  bossBonus: number;
  critBonus: number;
  /** Segundo golpe no alvo principal, como fração da potência. */
  extraHit: number;
  /** Segundos de recarga devolvidos ao derrotar com a habilidade. */
  cdOnKill: number;
  /** Multiplicadores de duração e de força dos efeitos aplicados. */
  effectDuration: number;
  effectPower: number;
  behaviors: string[];
  rank: number;
  /** Nível de maestria da habilidade. */
  mastery: number;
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
  /** Altura da barra de vida acima do chão, em pixels (sem o campo, o padrão do motor). */
  height?: number;
  /** Habilidades que todo exemplar usa (os chefes usam só estas). */
  skills?: ActionSkillDef[];
  elites?: EliteDef[];
  /** Descrição curta para o bestiário. */
  lore?: string;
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
  waves: WaveDef[];
  killsToBoss: number;
  /** Viagem entre as ondas (o cenário rola enquanto o grupo avança). */
  travel?: TravelDef;
  boss: string;
  materials: string[];
  next: string | null;
}

/**
 * Monstro de uma onda: [id, quantidade] ou [id, quantidade, variante].
 * `tough` (resistente): mais vida e defesa, mais lento. `elite`: elite comum.
 */
export type WaveEntry = [string, number] | [string, number, MonsterVariant];
export type MonsterVariant = 'tough' | 'elite';

export interface WaveDef {
  monsters: WaveEntry[];
  /** Força (true) ou impede (false) o elite da onda. Sem o campo: um elite a cada 4 ondas. */
  elite?: boolean;
  /** Segundos entre a chegada de cada monstro do grupo (0 = todos juntos). */
  stagger?: number;
  /** Distância entre os monstros na chegada, em pixels. */
  spacing?: number;
  /** Monstros extras do primeiro tipo por ponto de dificuldade acima de 1 (no máximo 3). */
  growth?: number;
}

export interface TravelDef {
  /** Velocidade do avanço, em pixels por segundo. */
  speed?: number;
  /** Segundos de caminhada antes de a próxima onda surgir no horizonte. */
  lead?: number;
  /** Pausa para as recompensas depois da última morte da onda. */
  pause?: number;
  /** Aviso antes de o chefe surgir, em segundos. */
  bossWarning?: number;
}

export interface WorldDef {
  id: string;
  name: string;
  description: string;
  stages: string[];
}

export type TalentCategory = 'core' | 'physical' | 'magical' | 'defense' | 'support' | 'experience' | 'economy' | 'utility' | 'idle';
export type TalentSize = 'minor' | 'notable' | 'keystone';

/** Converte parte do valor final de um atributo em outro (sem remover o original). */
export interface StatConvert {
  from: StatKey;
  to: StatKey;
  ratio: number;
}

export interface TalentRequirements {
  /** Pontos já investidos na mesma categoria. */
  categoryPoints?: number;
  level?: number;
  /** Talentos que precisam ter ao menos um ponto. */
  nodes?: string[];
}

export interface TalentNode {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: TalentCategory;
  size: TalentSize;
  x: number;
  y: number;
  maxRank: number;
  /** Custo em pontos de talento por nível. */
  cost: number;
  links: string[];
  requires?: TalentRequirements;
  /** Talentos principais que não podem coexistir com este. */
  exclusive?: string[];
  /** Efeitos por nível. */
  mods: StatMod[];
  bonuses?: import('./progression/bonuses').BonusMod[];
  converts?: StatConvert[];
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
  /** Base do item (para o ícone); entradas antigas não têm. */
  base?: string;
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

export type BuildPurpose = 'solo' | 'farm' | 'gold' | 'xp' | 'boss' | 'defense' | 'support' | 'area';

export interface Build {
  id: string;
  name: string;
  talents: Record<string, number>;
  /** Árvore da classe (a partir da v0.0.3). */
  classTree?: Record<string, number>;
  /** Especialização predominante quando a build foi salva (só referência). */
  spec?: string;
  skills: Record<string, { rank: number; upgrades: Record<string, number> }>;
  priorities: PriorityRule[];
  attributes: Attributes;
  purpose?: BuildPurpose;
  equipment?: EquipmentPreset;
  activeSkills?: string[];
  combatSettings?: CombatSettings;
  huntMode?: import('./hunt/hunt').HuntMode;
}
