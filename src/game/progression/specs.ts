// Reconhecimento automático de especializações. Não há subclasse: a
// especialização é só o retrato do investimento (ramificação da árvore da
// classe, maestria das armas do estilo, maestria e aprimoramentos das
// habilidades do estilo). O título nunca bloqueia nada e muda quando o
// investimento muda.
import { SPECS } from '../data';
import type { ClassId, SpecDef } from '../types';
import { branchPoints, type TreeAlloc } from './classTree';
import { masteryLevel } from './leveling';
import type { SkillProgress } from './skills';

export interface SpecInput {
  classId: ClassId;
  classTree: TreeAlloc;
  weaponMastery: Record<string, number>;
  skills: Record<string, SkillProgress>;
}

export interface SpecScore {
  spec: SpecDef;
  score: number;
  /** 0 a 1: quanto falta para a especialização estar completa. */
  progress: number;
  branch: number;
}

/** Pontuação em que a especialização é reconhecida. */
export const SPEC_RECOGNIZED = 12;
/** Pontuação de uma especialização completa. */
export const SPEC_COMPLETE = 90;
const ELEMENTAL = ['pyromancer', 'cryomancer', 'geomancer', 'aeromancer'];

/**
 * Pontos = 3 × pontos da ramificação + maior maestria entre as armas do estilo
 * + metade da soma das maestrias das habilidades do estilo + metade dos níveis
 * de aprimoramento dessas habilidades (com teto de 30 para as habilidades).
 */
export function specScores(input: SpecInput): SpecScore[] {
  const specs = SPECS[input.classId] ?? [];
  const raw = specs.map((spec) => {
    const branch = branchPoints(input.classTree, input.classId, spec.id);
    const weapon = Math.max(0, ...spec.weapons.map((w) => masteryLevel(input.weaponMastery[w] ?? 0).level));
    let skill = 0;
    for (const id of spec.skills) {
      const p = input.skills[id];
      if (!p) continue;
      skill += masteryLevel(p.masteryXp).level / 2;
      skill += Object.values(p.upgrades).reduce((s, r) => s + (Number.isFinite(r) ? Math.max(0, r) : 0), 0) / 2;
    }
    return { spec, branch, base: 3 * branch + weapon + Math.min(30, skill) };
  });
  // Elementalista: só cresce com as quatro escolas equilibradas (a menor
  // precisa ter ao menos 50% da maior) e soma 40% do total delas.
  const elemental = raw.filter((r) => ELEMENTAL.includes(r.spec.id));
  const out = raw.map((r) => {
    let score = r.base;
    if (r.spec.id === 'elementalist' && elemental.length === 4) {
      const values = elemental.map((e) => e.base);
      const max = Math.max(...values);
      const balanced = max > 0 && Math.min(...values) >= max * 0.5;
      score = 3 * r.branch + (balanced ? 0.4 * values.reduce((a, b) => a + b, 0) : 0);
    }
    return { spec: r.spec, branch: r.branch, score: Math.round(score * 10) / 10, progress: Math.min(1, score / SPEC_COMPLETE) };
  });
  return out.sort((a, b) => b.score - a.score);
}

/** Especialização predominante (se alguma passou do limite de reconhecimento). */
export function predominantSpec(input: SpecInput): SpecScore | undefined {
  const [first] = specScores(input);
  return first && first.score >= SPEC_RECOGNIZED ? first : undefined;
}

/** Híbrido: duas ou mais especializações reconhecidas com pelo menos 60% da principal. */
export function hybridSpecs(input: SpecInput): SpecScore[] {
  const scores = specScores(input);
  const top = scores[0]?.score ?? 0;
  if (top < SPEC_RECOGNIZED) return [];
  const list = scores.filter((s) => s.score >= SPEC_RECOGNIZED && s.score >= top * 0.6);
  return list.length >= 2 ? list : [];
}
