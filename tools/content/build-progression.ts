// Gera src/game/data/masteries.json (maestria de armas) e soul.json (Núcleo de
// Alma e conquistas). Uso: npm run talents
import { writeFileSync } from 'node:fs';
import { describeEffects } from '../../src/game/progression/describe';
import type { BonusKey, BonusMod } from '../../src/game/progression/bonuses';
import type { ClassId, StatKey, StatMod } from '../../src/game/types';

type Effect = { mods?: StatMod[]; bonuses?: BonusMod[] };
const st = (stat: StatKey, value: number, op: 'add' | 'mul' = 'add'): Effect => ({ mods: [{ stat, op, value }] });
const bo = (key: BonusKey, value: number): Effect => ({ bonuses: [{ key, value }] });
const and = (...e: Effect[]): Effect => ({ mods: e.flatMap((x) => x.mods ?? []), bonuses: e.flatMap((x) => x.bonuses ?? []) });
const pack = (e: Effect) => ({ mods: e.mods ?? [], ...(e.bonuses?.length ? { bonuses: e.bonuses } : {}), description: describeEffects(e).join('; ') });

// ---------------------------------------------------------------- maestria de armas
// Por nível (máximo 50): +0,5% de dano do tipo da classe e +0,05% de precisão.
// Marcos nos níveis 10, 25 e 50 dão o efeito próprio do estilo da arma.
const WEAPONS: [string, string, ClassId, Effect, Effect, Effect][] = [
  ['sword_shield', 'Espada e escudo', 'warrior', st('block', 0.02), bo('counterChance', 0.08), bo('damageReduction', 0.05)],
  ['dual_swords', 'Espadas duplas', 'warrior', st('haste', 0.04), bo('frenzy', 0.005), bo('lifeSteal', 0.02)],
  ['longsword', 'Espada longa', 'warrior', st('critDmg', 0.1), st('crit', 0.03), bo('aoeDamage', 0.08)],
  ['spear', 'Lança', 'warrior', bo('rangeBonus', 4), st('penetration', 0.05), bo('singleDamage', 0.1)],
  ['halberd', 'Alabarda', 'warrior', bo('rangeBonus', 3), bo('aoeRadius', 0.08), bo('aoeDamage', 0.1)],
  ['axe', 'Machado', 'warrior', bo('dotDamage', 0.1), bo('executeDamage', 0.1), bo('lifeSteal', 0.02)],
  ['hammer', 'Martelo', 'warrior', bo('ccDuration', 0.1), bo('bossDamage', 0.08), st('maxHp', 0.08, 'mul')],
  ['one_hand_sword', 'Espada de uma mão', 'warrior', st('crit', 0.02), st('dodge', 0.02), bo('firstStrike', 0.2)],
  ['fire', 'Foco de fogo', 'mage', bo('dotDamage', 0.08), bo('elementalDamage', 0.06), bo('aoeDamage', 0.08)],
  ['water_ice', 'Foco de água e gelo', 'mage', bo('ccDuration', 0.08), st('res', 0.08, 'mul'), bo('executeDamage', 0.1)],
  ['earth', 'Foco de terra', 'mage', bo('shieldPower', 0.08), st('def', 0.08, 'mul'), bo('damageReduction', 0.04)],
  ['air_storm', 'Foco de ar e tempestade', 'mage', st('cdr', 0.02), bo('aoeRadius', 0.08), bo('skillDamage', 0.08)],
  ['arcane', 'Foco arcano', 'mage', st('maxMp', 0.06, 'mul'), bo('manaCost', 0.05), bo('manaOnKill', 0.02)],
  ['shortbow', 'Arco curto', 'archer', st('haste', 0.04), bo('basicDamage', 0.08), bo('extraTargets', 1)],
  ['longbow', 'Arco longo', 'archer', bo('rangeBonus', 4), st('critDmg', 0.12), bo('singleDamage', 0.1)],
  ['crossbow', 'Besta', 'archer', st('penetration', 0.03), bo('bossDamage', 0.08), bo('physDamage', 0.1)],
  ['mystic_bow', 'Arco místico', 'archer', bo('elementalDamage', 0.05), bo('elementalReaction', 0.08), bo('elementalDamage', 0.1)],
  ['holy_staff', 'Cajado sagrado', 'healer', bo('healPower', 0.06), bo('undeadDamage', 0.08), bo('healTaken', 0.08)],
  ['censer', 'Incensário', 'healer', bo('dotDamage', 0.08), bo('undeadDamage', 0.1), bo('magicDamage', 0.08)],
  ['tome', 'Tomo', 'healer', bo('buffDuration', 0.08), st('cdr', 0.02), bo('skillDamage', 0.06)],
  ['nature_staff', 'Cajado natural', 'healer', st('hpRegen', 0.1, 'mul'), bo('healPower', 0.08), bo('waveRecovery', 0.3)],
];

const masteries = {
  note: 'Gerado por tools/content/build-progression.ts (npm run talents).',
  maxLevel: 50,
  perLevel: { damage: 0.005, accuracy: 0.0005 },
  weapons: WEAPONS.map(([id, name, classId, m10, m25, m50]) => ({
    id, name, classId,
    milestones: [{ level: 10, ...pack(m10) }, { level: 25, ...pack(m25) }, { level: 50, ...pack(m50) }],
  })),
};
writeFileSync('src/game/data/masteries.json', `${JSON.stringify(masteries, null, 1)}\n`);

// ---------------------------------------------------------------- Núcleo de Alma
const FACETS: [string, string, string, Effect, Effect, Effect][] = [
  ['combat', 'Fúria da Alma', 'Combate', and(st('atk', 0.01, 'mul'), st('matk', 0.01, 'mul')), bo('bossDamage', 0.05), st('critDmg', 0.1)],
  ['survival', 'Vigor da Alma', 'Sobrevivência', and(st('maxHp', 0.015, 'mul'), st('def', 0.005, 'mul'), st('res', 0.005, 'mul')), bo('waveShield', 0.03), bo('reviveSpeed', 0.15)],
  ['exploration', 'Olhar da Alma', 'Exploração', and(st('goldGain', 0.02), bo('dropRarity', 0.005)), bo('materialFind', 0.1), bo('challengeGold', 0.2)],
  ['mastery', 'Memória da Alma', 'Maestria', st('masteryGain', 0.03), bo('challengeXp', 0.1), st('masteryGain', 0.1)],
  ['efficiency', 'Ritmo da Alma', 'Eficiência geral', and(st('xpGain', 0.015), st('offlineGain', 0.02)), bo('offlineHours', 1), bo('streakGain', 0.005)],
];

type Ach = { id: string; name: string; description: string; points: number; kind: string; value?: number; target?: string };
const achievements: Ach[] = [];
const levels: [number, number][] = [[5, 1], [10, 1], [15, 1], [20, 2], [30, 2], [40, 2], [50, 3], [60, 3], [70, 3], [80, 3], [90, 4], [100, 5]];
for (const [lv, pts] of levels) achievements.push({ id: `level:${lv}`, name: `Marco do nível ${lv}`, description: `Alcançar o nível ${lv}.`, points: pts, kind: 'level', value: lv });
for (const [n, pts] of [[100, 1], [1000, 2], [5000, 3], [20000, 4], [100000, 5]] as const) {
  achievements.push({ id: `kills:${n}`, name: `${n.toLocaleString('pt-BR')} abates`, description: `Derrotar ${n.toLocaleString('pt-BR')} inimigos.`, points: pts, kind: 'kills', value: n });
}
for (const [n, pts] of [[10, 2], [50, 3], [200, 4]] as const) {
  achievements.push({ id: `bosses:${n}`, name: `Caçador de chefes ${n}`, description: `Derrotar ${n} chefes.`, points: pts, kind: 'bossKills', value: n });
}
for (const [n, pts] of [[5, 1], [10, 2], [20, 3], [30, 4]] as const) {
  achievements.push({ id: `proficiency:${n}`, name: `Proficiência ${n}`, description: `Proficiência de classe nível ${n}.`, points: pts, kind: 'proficiency', value: n });
}
for (const [n, pts] of [[10, 1], [25, 2], [50, 3]] as const) {
  achievements.push({ id: `weapon:${n}`, name: `Maestria de arma ${n}`, description: `Cada arma que chegar à maestria ${n} rende ${pts} ponto(s), uma única vez.`, points: pts, kind: 'weaponMastery', value: n });
}
for (const [n, pts] of [[5, 1], [15, 2]] as const) {
  achievements.push({ id: `skill:${n}`, name: `Maestria de habilidade ${n}`, description: `Cada habilidade que chegar à maestria ${n} rende ${pts} ponto(s), uma única vez.`, points: pts, kind: 'skillMastery', value: n });
}
achievements.push(
  { id: 'special:keystone', name: 'Pilar da Alma', description: 'Investir em um talento principal.', points: 2, kind: 'keystone' },
  { id: 'special:spec', name: 'Caminho Reconhecido', description: 'Ter uma especialização predominante reconhecida.', points: 2, kind: 'spec' },
  { id: 'special:hybrid', name: 'Duas Naturezas', description: 'Ter duas especializações com progresso de pelo menos 60% da principal.', points: 2, kind: 'hybrid' },
  { id: 'special:capstone', name: 'Ápice', description: 'Aprender o ápice de qualquer habilidade.', points: 1, kind: 'capstone' },
  { id: 'special:allskills', name: 'Arsenal Completo', description: 'Aprender todas as habilidades da classe.', points: 2, kind: 'allSkills' },
  { id: 'special:gold10k', name: 'Cofre Cheio', description: 'Ter 10.000 de ouro.', points: 1, kind: 'gold', value: 10000 },
  { id: 'special:gold100k', name: 'Tesouro da Alma', description: 'Ter 100.000 de ouro.', points: 2, kind: 'gold', value: 100000 },
  { id: 'special:legendary', name: 'Relíquia', description: 'Possuir um item lendário ou mais raro.', points: 2, kind: 'legendary' },
  { id: 'special:flawless', name: 'Sem Cair', description: 'Derrotar um chefe sem cair durante a luta.', points: 2, kind: 'flawless' },
  { id: 'special:looter', name: 'Mochila Organizada', description: 'O loot automático vender 100 itens.', points: 1, kind: 'autoLoot', value: 100 },
);

const soul = {
  note: 'Gerado por tools/content/build-progression.ts (npm run talents). Chefes e regiões usam as chaves boss:<estágio> e discover:<estágio>.',
  firstBossKill: 3,
  regionDiscovered: 1,
  maxRank: 10,
  facets: FACETS.map(([id, name, theme, perRank, r5, r10]) => ({
    id, name, theme, perRank: pack(perRank), seals: [{ rank: 5, ...pack(r5) }, { rank: 10, ...pack(r10) }],
  })),
  achievements,
};
writeFileSync('src/game/data/soul.json', `${JSON.stringify(soul, null, 1)}\n`);
console.log(`masteries.json: ${WEAPONS.length} armas; soul.json: ${FACETS.length} facetas e ${achievements.length} conquistas`);
