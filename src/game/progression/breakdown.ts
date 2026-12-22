// Origem dos atributos do herói para a ficha do personagem. Só lê as mesmas
// fontes que heroBuild soma (heroSources): nenhuma fórmula nova.
import type { GameState } from '../state/state';
import type { StatKey } from '../types';
import { BONUS_DEFS, type BonusKey } from './bonuses';
import { applyConverts, heroBuild, heroSources } from './build';
import { applyMods, statCap } from './stats';

export interface StatLine {
  label: string;
  /** Soma das adições desta fonte. */
  add: number;
  /** Soma dos percentuais desta fonte (0,1 = +10%). */
  mul: number;
}

export interface StatBreakdown {
  key: StatKey;
  /** Classe, nível e atributos básicos. */
  base: number;
  lines: StatLine[];
  /** Conversões (ex.: parte da defesa vira dano), já em valor absoluto. */
  converts: { label: string; value: number }[];
  final: number;
  /** O total esbarrou no limite do atributo. */
  capped: boolean;
}

export function statBreakdown(s: GameState, key: StatKey): StatBreakdown {
  const { base, sources } = heroSources(s);
  const lines: StatLine[] = [];
  for (const source of sources) {
    let add = 0, mul = 0;
    for (const m of source.mods) {
      if (m.stat !== key || !Number.isFinite(m.value)) continue;
      if (m.op === 'add') add += m.value;
      else mul += m.value;
    }
    if (add || mul) lines.push({ label: source.label, add, mul });
  }
  const stage1 = applyMods(base, sources.flatMap((source) => source.mods));
  const converts: StatBreakdown['converts'] = [];
  for (const source of sources) {
    const value = applyConverts(stage1, source.converts.filter((c) => c.to === key))[key] - stage1[key];
    if (Math.abs(value) > 1e-9) converts.push({ label: source.label, value });
  }
  const final = heroBuild(s).stats[key];
  const [min, max] = statCap(key);
  const addSum = lines.reduce((t, l) => t + l.add, 0);
  const mulSum = lines.reduce((t, l) => t + l.mul, 0);
  const raw = (base[key] + addSum) * Math.max(0, 1 + mulSum) + converts.reduce((t, c) => t + c.value, 0);
  return { key, base: base[key], lines, converts, final, capped: (raw > max + 1e-9 && final >= max - 1e-9) || (raw < min - 1e-9 && final <= min + 1e-9) };
}

export interface BonusBreakdown {
  key: BonusKey;
  lines: { label: string; value: number }[];
  total: number;
  cap: number;
}

/** Bônus especiais por fonte (talentos, árvore, maestria, alma, selo). */
export function bonusBreakdown(s: GameState, key: BonusKey): BonusBreakdown {
  const { sources } = heroSources(s);
  const lines = sources
    .map((source) => ({ label: source.label, value: source.bonuses.filter((b) => b.key === key).reduce((t, b) => t + b.value, 0) }))
    .filter((line) => line.value !== 0);
  const total = heroBuild(s).bonus[key];
  const rest = total - lines.reduce((t, line) => t + line.value, 0);
  // proficiencyDamage vira dano físico ou mágico em heroBuild; o limite do bônus também entra aqui
  if (Math.abs(rest) > 1e-9) lines.push({ label: rest > 0 ? 'Proficiência de classe' : 'Limite do bônus', value: rest });
  return { key, lines, total, cap: BONUS_DEFS[key].cap };
}
