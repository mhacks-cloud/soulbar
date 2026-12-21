// Textos em pt-BR para efeitos de progressão (talentos, árvore da classe,
// maestrias e Núcleo de Alma). Usado pela interface e pelo gerador de dados.
import type { StatConvert, StatKey, StatMod } from '../types';
import { describeBonus, type BonusMod } from './bonuses';

export const STAT_LABEL: Record<StatKey, string> = {
  maxHp: 'vida máxima', maxMp: 'mana máxima', atk: 'ataque físico', matk: 'ataque mágico', def: 'defesa física', res: 'defesa mágica',
  crit: 'chance de crítico', critDmg: 'dano crítico', haste: 'velocidade de ataque', accuracy: 'precisão', dodge: 'esquiva', block: 'bloqueio',
  hpRegen: 'regeneração de vida', mpRegen: 'regeneração de mana', moveSpeed: 'velocidade de movimento',
  resFire: 'resistência a fogo', resFrost: 'resistência a gelo', resEarth: 'resistência a terra', resWind: 'resistência a vento',
  resStorm: 'resistência a tempestade', resArcane: 'resistência arcana', resHoly: 'resistência sagrada',
  penetration: 'penetração de defesa', cdr: 'redução de recarga', xpGain: 'XP', goldGain: 'ouro', masteryGain: 'ganho de maestria',
  offlineGain: 'eficiência offline', potionEff: 'eficiência de poções', sellValue: 'valor de venda',
};

/** Atributos cujo valor aditivo é uma fração (exibida em %). */
const FRACTION: ReadonlySet<StatKey> = new Set<StatKey>([
  'crit', 'critDmg', 'haste', 'accuracy', 'dodge', 'block', 'resFire', 'resFrost', 'resEarth', 'resWind', 'resStorm', 'resArcane', 'resHoly',
  'penetration', 'cdr', 'xpGain', 'goldGain', 'masteryGain', 'offlineGain', 'potionEff', 'sellValue',
]);

const num = (n: number, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('pt-BR');

export function describeStatMod(m: StatMod, rank = 1): string {
  const v = m.value * rank;
  const sign = v < 0 ? '−' : '+';
  const abs = Math.abs(v);
  if (m.op === 'mul' || FRACTION.has(m.stat)) return `${sign}${num(abs * 100)}% ${STAT_LABEL[m.stat]}`;
  return `${sign}${num(abs)} ${STAT_LABEL[m.stat]}${m.stat.endsWith('Regen') ? '/s' : ''}`;
}

export function describeConvert(c: StatConvert, rank = 1): string {
  return `Ganha ${num(c.ratio * rank * 100)}% da ${STAT_LABEL[c.from]} como ${STAT_LABEL[c.to]}`;
}

export interface EffectSet {
  mods?: readonly StatMod[];
  bonuses?: readonly BonusMod[];
  converts?: readonly StatConvert[];
}

export function describeEffects(e: EffectSet, rank = 1): string[] {
  return [
    ...(e.converts ?? []).map((c) => describeConvert(c, rank)),
    ...(e.mods ?? []).map((m) => describeStatMod(m, rank)),
    ...(e.bonuses ?? []).map((b) => describeBonus({ key: b.key, value: b.value * rank })),
  ];
}
