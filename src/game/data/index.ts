// Acesso tipado aos conteúdos em JSON (fonte única de verdade dos dados).
import classesJson from './classes.json';
import skillsJson from './skills.json';
import monstersJson from './monsters.json';
import stagesJson from './stages.json';
import talentsJson from './talents.json';
import itemsJson from './items.json';
import classTreesJson from './class-trees.json';
import upgradesJson from './skill-upgrades.json';
import masteriesJson from './masteries.json';
import soulJson from './soul.json';
import journeyJson from './journey.json';
import materialsJson from './materials.json';
import restScene from './scenes/rest_area.json';
import chaos10 from './scenes/chaos_1_0.json';
import type { AffixDef, ClassDef, ClassId, ClassTreeNode, ItemBase, MonsterDef, SkillDef, SkillPathDef, SkillUpgradeDef, SpecDef, StageDef, StatMod, TalentNode, WorldDef, RarityId, SlotId } from '../types';
import type { BonusMod } from '../progression/bonuses';

export const CLASSES = classesJson as unknown as Record<ClassId, ClassDef>;
const UPGRADES = (upgradesJson as unknown as { skills: Record<string, { paths: SkillPathDef[]; upgrades: SkillUpgradeDef[] }> }).skills;
/** Habilidades com os três caminhos de aprimoramento (skill-upgrades.json). */
export const SKILLS = Object.fromEntries(Object.entries(skillsJson as unknown as Record<string, SkillDef>).map(([id, def]) => [
  id, { ...def, upgrades: UPGRADES[id]?.upgrades ?? def.upgrades },
])) as Record<string, SkillDef>;
export const SKILL_PATHS: Record<string, SkillPathDef[]> = Object.fromEntries(Object.entries(UPGRADES).map(([id, u]) => [id, u.paths]));
export const MONSTERS = monstersJson as unknown as Record<string, MonsterDef>;
export const STAGES = stagesJson.stages as unknown as Record<string, StageDef>;
export const WORLDS = stagesJson.worlds as WorldDef[];
export const TALENTS = talentsJson.nodes as unknown as TalentNode[];
export const CLASS_TREE = classTreesJson.nodes as unknown as ClassTreeNode[];
export const SPECS = classTreesJson.specs as unknown as Record<ClassId, SpecDef[]>;

export interface EffectBlock { mods: StatMod[]; bonuses?: BonusMod[]; description: string }
export interface WeaponMasteryDef { id: string; name: string; classId: ClassId; milestones: (EffectBlock & { level: number })[] }
export const MASTERY = masteriesJson as unknown as { maxLevel: number; perLevel: { damage: number; accuracy: number }; weapons: WeaponMasteryDef[] };

export interface SoulFacetDef { id: string; name: string; theme: string; perRank: EffectBlock; seals: (EffectBlock & { rank: number })[] }
export interface AchievementDef { id: string; name: string; description: string; points: number; kind: string; value?: number }
export const SOUL = soulJson as unknown as { firstBossKill: number; regionDiscovered: number; maxRank: number; facets: SoulFacetDef[]; achievements: AchievementDef[] };
/** Camadas da jornada (parallax e decoração) de um estágio. */
export interface JourneyStageDef {
  far: [string, number, 'far' | 'mid'][];
  props: [string, number][];
  /** Multiplicadores das brasas e da névoa da cena. */
  embers?: number;
  fog?: number;
  /** Tom das silhuetas distantes (outro mundo). */
  tint?: string;
}
export const JOURNEY = journeyJson as unknown as { parallax: { far: number; mid: number; ground: number }; period: number; stages: Record<string, JourneyStageDef> };
export const RARITIES = itemsJson.rarities as { id: RarityId; name: string; color: string; statMult: number; sell: number }[];
export const SLOTS = itemsJson.slots as { id: SlotId; name: string }[];
export const ITEM_BASES = itemsJson.bases as ItemBase[];
export const AFFIXES = itemsJson.affixes as AffixDef[];
export const DROP_TABLES = itemsJson.drops as Record<string, { base: string; chance: number }[]>;
/** Materiais de cada estágio (nome, estágio de origem e descrição). */
export interface MaterialDef { id: string; name: string; stage: string; description: string }
export const MATERIALS = materialsJson as Record<string, MaterialDef>;

export interface SceneObject {
  id: string;
  sprite?: string;
  anim?: string;
  x: number;
  y: number;
  z: number;
  scale?: number;
  flip?: boolean;
  glow?: boolean;
  steam?: boolean;
}
export interface SceneEmitter { type: 'petals' | 'embers' | 'fog'; x: number; y: number; w: number; h: number; rate: number; max: number }
export interface SceneDef {
  id: string;
  name: string;
  theme: 'rest' | 'chaos';
  width: number;
  height: number;
  groundY: number;
  ground: { sprite: string; x: number; y: number };
  objects: SceneObject[];
  emitters: SceneEmitter[];
  spawns: { id: string; x: number }[];
  walkArea: { minX: number; maxX: number };
}
export const SCENES: Record<string, SceneDef> = {
  rest_area: restScene as SceneDef,
  chaos_1_0: chaos10 as SceneDef,
};

export const STAGE_W = 570;
export const STAGE_H = 190;
