// Acesso tipado aos conteúdos em JSON (fonte única de verdade dos dados).
import classesJson from './classes.json';
import skillsJson from './skills.json';
import monstersJson from './monsters.json';
import stagesJson from './stages.json';
import talentsJson from './talents.json';
import itemsJson from './items.json';
import restScene from './scenes/rest_area.json';
import chaos10 from './scenes/chaos_1_0.json';
import type { AffixDef, ClassDef, ClassId, ItemBase, MonsterDef, SkillDef, StageDef, TalentNode, WorldDef, RarityId, SlotId } from '../types';

export const CLASSES = classesJson as unknown as Record<ClassId, ClassDef>;
export const SKILLS = skillsJson as unknown as Record<string, SkillDef>;
export const MONSTERS = monstersJson as unknown as Record<string, MonsterDef>;
export const STAGES = stagesJson.stages as unknown as Record<string, StageDef>;
export const WORLDS = stagesJson.worlds as WorldDef[];
export const TALENTS = talentsJson.nodes as unknown as TalentNode[];
export const RARITIES = itemsJson.rarities as { id: RarityId; name: string; color: string; statMult: number; sell: number }[];
export const SLOTS = itemsJson.slots as { id: SlotId; name: string }[];
export const ITEM_BASES = itemsJson.bases as ItemBase[];
export const AFFIXES = itemsJson.affixes as AffixDef[];
export const DROP_TABLES = itemsJson.drops as Record<string, { base: string; chance: number }[]>;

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
