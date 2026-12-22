// Junta todas as fontes de poder do herói em um só lugar: atributos e nível,
// talentos gerais, árvore da classe, maestria da arma equipada, Núcleo de
// Alma, selo da especialização predominante e equipamento.
//
// Ordem: (1) soma de todos os StatMods com applyMods (soma das adições, depois
// multiplicação por 1 + soma dos percentuais, com limites); (2) conversões
// calculadas sobre o resultado da etapa 1 e somadas como adições, com os
// mesmos limites; (3) bônus especiais somados e limitados por sumBonuses.
// Só é recalculado quando a progressão muda (nunca a cada passo do combate).
import { CLASSES, MASTERY } from '../data';
import { equippedWeapon } from '../equipment';
import type { GameState } from '../state/state';
import type { SkillFieldMod, StatConvert, StatMod, Stats } from '../types';
import { sumBonuses, type BonusMod, type Bonuses } from './bonuses';
import { classTreeEffects, proficiencyLevel } from './classTree';
import { masteryLevel } from './leveling';
import { predominantSpec, type SpecScore } from './specs';
import { soulEffects } from './soul';
import { applyMods, baseStatsFor, equipmentMods } from './stats';
import { talentEffects } from './talents';

export interface HeroBuild {
  stats: Stats;
  bonus: Bonuses;
  skillMods: SkillFieldMod[];
  weapon: string;
  weaponLevel: number;
  spec?: SpecScore;
}

/** Efeitos da maestria da arma equipada: dano por nível e marcos do estilo. */
export function weaponMasteryEffects(classId: string, weapon: string, xp: number): { mods: StatMod[]; bonuses: BonusMod[]; level: number } {
  const level = Math.min(MASTERY.maxLevel, masteryLevel(xp).level);
  const def = MASTERY.weapons.find((w) => w.id === weapon);
  const physical = classId === 'warrior' || classId === 'archer';
  const mods: StatMod[] = [{ stat: 'accuracy', op: 'add', value: MASTERY.perLevel.accuracy * level }];
  const bonuses: BonusMod[] = [{ key: physical ? 'physDamage' : 'magicDamage', value: MASTERY.perLevel.damage * level }];
  for (const m of def?.milestones ?? []) {
    if (level < m.level) continue;
    mods.push(...m.mods);
    bonuses.push(...(m.bonuses ?? []));
  }
  return { mods, bonuses, level };
}

export function applyConverts(stats: Stats, converts: readonly StatConvert[]): Stats {
  if (!converts.length) return stats;
  const adds: StatMod[] = converts
    .filter((c) => Number.isFinite(c.ratio) && c.ratio > 0)
    .map((c) => ({ stat: c.to, op: 'add', value: Math.max(0, stats[c.from]) * Math.min(1, c.ratio) }));
  return applyMods(stats, adds);
}

/** Origem de um conjunto de modificadores do herói (para a ficha de atributos). */
export interface HeroSource {
  id: 'talents' | 'classTree' | 'mastery' | 'soul' | 'spec' | 'equipment';
  label: string;
  mods: StatMod[];
  converts: StatConvert[];
  bonuses: BonusMod[];
}

/**
 * As fontes de poder do herói, separadas, exatamente como heroBuild as soma.
 * A ficha de atributos lê daqui a origem de cada bônus; nenhuma fórmula nova.
 */
export function heroSources(s: GameState) {
  if (!s.classId) throw new Error('sem classe');
  const c = s.character;
  const cls = CLASSES[s.classId];
  const weapon = equippedWeapon(s.classId, c.equipment);
  const talents = talentEffects(c.talents);
  const tree = classTreeEffects(c.classTree ?? {}, weapon);
  const mastery = weaponMasteryEffects(s.classId, weapon, c.weaponMastery[weapon] ?? 0);
  const soul = soulEffects(s.soul);
  const spec = predominantSpec({ classId: s.classId, classTree: c.classTree ?? {}, weaponMastery: c.weaponMastery, skills: c.skills });
  const seal = spec?.spec.seal;
  const base = baseStatsFor(cls, c.level, c.attributes);
  const sources: HeroSource[] = [
    { id: 'talents', label: 'Talentos', mods: talents.mods, converts: talents.converts, bonuses: talents.bonuses },
    { id: 'classTree', label: 'Árvore da classe', mods: tree.mods, converts: tree.converts, bonuses: tree.bonuses },
    { id: 'mastery', label: 'Maestria da arma', mods: mastery.mods, converts: [], bonuses: mastery.bonuses },
    { id: 'soul', label: 'Núcleo de Alma', mods: soul.mods, converts: [], bonuses: soul.bonuses },
    { id: 'spec', label: 'Selo da especialização', mods: seal?.mods ?? [], converts: [], bonuses: seal?.bonuses ?? [] },
    { id: 'equipment', label: 'Equipamento', mods: equipmentMods(c.equipment), converts: [], bonuses: [] },
  ];
  return { cls, weapon, base, sources, tree, mastery, spec, proficiency: proficiencyLevel(c.classProficiency) };
}

export function heroBuild(s: GameState): HeroBuild {
  const { cls, weapon, base, sources, tree, mastery, spec, proficiency } = heroSources(s);
  const mods = sources.flatMap((source) => source.mods);
  const stats = applyConverts(applyMods(base, mods), sources.flatMap((source) => source.converts));
  const bonus = sumBonuses(sources.flatMap((source) => source.bonuses));
  // proficiencyDamage: o valor total vale com proficiência 30; abaixo, proporcional
  if (bonus.proficiencyDamage > 0) {
    const key = cls.id === 'warrior' || cls.id === 'archer' ? 'physDamage' : 'magicDamage';
    bonus[key] = Math.min(2, bonus[key] + bonus.proficiencyDamage * Math.min(1, proficiency / 30));
  }
  return { stats, bonus, skillMods: tree.skillMods, weapon, weaponLevel: mastery.level, spec };
}
