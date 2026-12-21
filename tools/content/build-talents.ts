// Gera src/game/data/talents.json: a árvore geral com 240 talentos em 8
// ramificações ao redor do Núcleo. Uso: npm run talents
//
// A disposição é radial. Cada ramificação tem uma entrada e três trilhas que
// terminam em um talento principal. Trilhas vizinhas se ligam por pontes, e
// a trilha da direita de uma categoria se liga à da esquerda da seguinte, o
// que permite builds híbridas sem atalhos baratos.
import { writeFileSync } from 'node:fs';
import { describeEffects } from '../../src/game/progression/describe';
import type { BonusKey, BonusMod } from '../../src/game/progression/bonuses';
import type { StatConvert, StatKey, StatMod, TalentCategory, TalentNode } from '../../src/game/types';

type Effect = { mods?: StatMod[]; bonuses?: BonusMod[]; converts?: StatConvert[] };
const st = (stat: StatKey, value: number, op: 'add' | 'mul' = 'add'): Effect => ({ mods: [{ stat, op, value }] });
const bo = (key: BonusKey, value: number): Effect => ({ bonuses: [{ key, value }] });
const and = (...e: Effect[]): Effect => ({
  mods: e.flatMap((x) => x.mods ?? []),
  bonuses: e.flatMap((x) => x.bonuses ?? []),
  converts: e.flatMap((x) => x.converts ?? []),
});

interface Special { name: string; effect: Effect; text?: string; icon?: string }
interface CategorySpec {
  id: Exclude<TalentCategory, 'core'>;
  short: string;
  /** Nomes dos talentos menores: entrada, depois trilha 0, 1 e 2. */
  minors: string[];
  lanes: [Effect[], Effect[], Effect[]];
  notables: Special[];
  keystones: [Special, Special, Special];
}

const CATS: CategorySpec[] = [
  {
    id: 'physical', short: 'phy',
    minors: ['Golpe Firme', 'Punho de Ferro', 'Fio Rubro', 'Lâmina Atenta', 'Corte Preciso', 'Aço Temperado', 'Mão Certeira', 'Gume Profano',
      'Ímpeto', 'Braço Incansável', 'Golpe Ligeiro', 'Fúria Contida', 'Sangue Quente', 'Passo de Guerra', 'Investida Firme',
      'Olho do Carrasco', 'Ponta Afiada', 'Golpe Perfurante', 'Marca do Ferro', 'Golpe Pesado', 'Ira Silenciosa'],
    lanes: [
      [st('atk', 0.03, 'mul'), st('crit', 0.008), st('critDmg', 0.05), bo('physDamage', 0.03)],
      [st('haste', 0.02), bo('basicDamage', 0.04), and(st('atk', 0.02, 'mul'), st('haste', 0.01))],
      [st('penetration', 0.015), bo('executeDamage', 0.04), bo('eliteDamage', 0.04), bo('bossDamage', 0.03)],
    ],
    notables: [
      { name: 'Lâmina Faminta', effect: and(bo('lifeSteal', 0.015), st('atk', 0.04, 'mul')) },
      { name: 'Precisão Carmesim', effect: and(st('crit', 0.02), st('critDmg', 0.1)) },
      { name: 'Ritmo de Batalha', effect: and(st('haste', 0.04), bo('basicDamage', 0.06)) },
      { name: 'Sede de Combate', effect: and(bo('frenzy', 0.006), st('atk', 0.03, 'mul')) },
      { name: 'Quebra-Armaduras', effect: and(st('penetration', 0.04), bo('eliteDamage', 0.06)) },
      { name: 'Golpe de Misericórdia', effect: and(bo('executeDamage', 0.1), bo('bossDamage', 0.05)) },
    ],
    keystones: [
      { name: 'Juramento de Aço', icon: 'sword', text: 'A armadura vira arma: parte da defesa física soma ao ataque, ao custo de vida máxima.',
        effect: and({ converts: [{ from: 'def', to: 'atk', ratio: 0.25 }] }, st('maxHp', -0.08, 'mul')) },
      { name: 'Frenesi Rubro', icon: 'wind', text: 'Cada golpe seguido no mesmo alvo acelera o próximo. Não combina com Muralha Inabalável.',
        effect: and(bo('frenzy', 0.02), st('haste', 0.05), st('def', -0.12, 'mul')) },
      { name: 'Carrasco do Caos', icon: 'skull', text: 'Termina o que começou. Não combina com Tempestade Interior.',
        effect: and(bo('executeDamage', 0.3), bo('bossDamage', 0.08), bo('aoeDamage', -0.1)) },
    ],
  },
  {
    id: 'magical', short: 'mag',
    minors: ['Faísca Interior', 'Brasa Viva', 'Mente Ardente', 'Chama Paciente', 'Sopro Gélido', 'Pedra Rúnica', 'Sussurro Elemental', 'Runa Gravada',
      'Pulso Arcano', 'Fluxo Rúnico', 'Canalização', 'Selo Menor', 'Conjuração Ágil', 'Foco Sereno', 'Tinta de Mana',
      'Eco Arcano', 'Vento Cortante', 'Trovão Distante', 'Corrente Mística', 'Véu Estelar', 'Gota de Éter'],
    lanes: [
      [st('matk', 0.03, 'mul'), bo('dotDamage', 0.05), bo('elementalDamage', 0.03)],
      [st('maxMp', 0.04, 'mul'), st('mpRegen', 0.05, 'mul'), st('cdr', 0.008), bo('manaCost', 0.02)],
      [bo('aoeDamage', 0.03), bo('magicDamage', 0.03), bo('aoeRadius', 0.02), bo('elementalReaction', 0.04)],
    ],
    notables: [
      { name: 'Pacto Ígneo', effect: and(bo('dotDamage', 0.15), bo('elementalDamage', 0.05)) },
      { name: 'Fúria Elemental', effect: and(bo('elementalDamage', 0.08), st('crit', 0.015)) },
      { name: 'Biblioteca Interior', effect: and(st('maxMp', 0.1, 'mul'), st('mpRegen', 0.1, 'mul')) },
      { name: 'Conjuração Fluida', effect: and(st('cdr', 0.03), bo('manaCost', 0.05)) },
      { name: 'Olho da Tempestade', effect: and(bo('aoeDamage', 0.08), bo('aoeRadius', 0.06)) },
      { name: 'Ressonância', effect: and(bo('elementalReaction', 0.15), bo('magicDamage', 0.04)) },
    ],
    keystones: [
      { name: 'Coração de Mana', icon: 'drop', text: 'A reserva de mana alimenta os feitiços: parte dela soma ao ataque mágico.',
        effect: and({ converts: [{ from: 'maxMp', to: 'matk', ratio: 0.08 }] }, st('maxHp', -0.1, 'mul')) },
      { name: 'Convergência Elemental', icon: 'elements', text: 'Elementos diferentes no mesmo alvo reagem com mais força.',
        effect: and(bo('elementalReaction', 0.35), bo('elementalDamage', 0.08)) },
      { name: 'Tempestade Interior', icon: 'burst', text: 'Tudo explode, mas o foco se perde. Não combina com Carrasco do Caos.',
        effect: and(bo('aoeDamage', 0.32), bo('aoeRadius', 0.15), bo('singleDamage', -0.15)) },
    ],
  },
  {
    id: 'utility', short: 'uti',
    minors: ['Mente Clara', 'Respiração Lenta', 'Fonte Interior', 'Gota de Orvalho', 'Calma Profunda', 'Eco da Alma', 'Brisa Fresca', 'Sono Leve',
      'Fluxo Arcano', 'Pensamento Rápido', 'Recarga Breve', 'Ritmo Constante', 'Engrenagem Mental', 'Pulso Ágil', 'Sangria Lenta',
      'Passo Leve', 'Botas Gastas', 'Caminho Curto', 'Olhar Distante', 'Braço Longo', 'Fôlego Renovado'],
    lanes: [
      [st('mpRegen', 0.05, 'mul'), bo('manaOnKill', 0.004)],
      [st('cdr', 0.006), bo('cdOnKill', 0.04)],
      [st('moveSpeed', 2), bo('rangeBonus', 1.5), st('hpRegen', 0.4), bo('waveRecovery', 0.06)],
    ],
    notables: [
      { name: 'Fonte Eterna', effect: and(st('mpRegen', 0.15, 'mul'), bo('manaOnKill', 0.008)) },
      { name: 'Mente Veloz', effect: st('cdr', 0.035) },
      { name: 'Colheita de Almas', effect: and(bo('hpOnKill', 0.008), bo('manaOnKill', 0.008)) },
      { name: 'Relógio de Areia', effect: and(bo('cdOnKill', 0.15), st('cdr', 0.015)) },
      { name: 'Alcance Ampliado', effect: bo('rangeBonus', 6) },
      { name: 'Segundo Fôlego', effect: and(bo('waveRecovery', 0.3), st('hpRegen', 1.5)) },
    ],
    keystones: [
      { name: 'Fluxo Eterno', icon: 'drop', text: 'Cada inimigo derrotado devolve mana.',
        effect: and(bo('manaOnKill', 0.06), st('mpRegen', 0.1, 'mul')) },
      { name: 'Mente Acelerada', icon: 'hourglass', text: 'Derrotar inimigos adianta todas as recargas, mas a reserva de mana encolhe.',
        effect: and(bo('cdOnKill', 0.8), st('maxMp', -0.1, 'mul')) },
      { name: 'Vigor Incessante', icon: 'wave', text: 'Entre uma onda e outra o corpo se recompõe muito mais rápido.',
        effect: and(bo('waveRecovery', 1), st('hpRegen', 0.25, 'mul')) },
    ],
  },
  {
    id: 'idle', short: 'idl',
    minors: ['Descanso Profundo', 'Sonho Vigilante', 'Relógio Interno', 'Lanterna Acesa', 'Guarda Noturna', 'Paciência', 'Tempo Bem Gasto', 'Vigia do Caos',
      'Levantar-se', 'Cicatrização', 'Fôlego de Volta', 'Teimosia', 'Pele Calejada', 'Retorno Firme', 'Marcha Lenta',
      'Caçada Longa', 'Ritmo Firme', 'Trilha Conhecida', 'Rotina', 'Constância', 'Hábito'],
    lanes: [
      [st('offlineGain', 0.03), bo('offlineHours', 0.2)],
      [bo('reviveSpeed', 0.04), bo('waveShield', 0.008)],
      [bo('streakGain', 0.002), and(st('xpGain', 0.01), st('goldGain', 0.01))],
    ],
    notables: [
      { name: 'Sentinela do Sono', effect: st('offlineGain', 0.1) },
      { name: 'Noite Longa', effect: bo('offlineHours', 1) },
      { name: 'Reerguer Imediato', effect: bo('reviveSpeed', 0.12) },
      { name: 'Pele de Vigília', effect: bo('waveShield', 0.03) },
      { name: 'Marcha Constante', effect: bo('streakGain', 0.005) },
      { name: 'Trilha Dominada', effect: and(st('xpGain', 0.03), st('goldGain', 0.03), bo('waveRecovery', 0.1)) },
    ],
    keystones: [
      { name: 'Sentinela Incansável', icon: 'moon', text: 'O personagem continua caçando com mais eficiência enquanto você está longe.',
        effect: and(st('offlineGain', 0.4), bo('offlineHours', 2)) },
      { name: 'Ritmo de Caçada', icon: 'flag', text: 'Quanto mais tempo caçando sem cair, maiores as recompensas.',
        effect: bo('streakGain', 0.025) },
      { name: 'Retorno Imediato', icon: 'ankh', text: 'Cai e levanta quase de imediato, já protegido.',
        effect: and(bo('reviveSpeed', 0.45), bo('waveShield', 0.08)) },
    ],
  },
  {
    id: 'economy', short: 'eco',
    minors: ['Bolsos Fundos', 'Moeda Achada', 'Olho de Avaro', 'Faro de Ouro', 'Bolsa Pesada', 'Contagem Rápida', 'Lucro Modesto', 'Sorte do Errante',
      'Balança Justa', 'Pechincha', 'Rota Comercial', 'Selo de Guilda', 'Preço Firme', 'Negócio Fechado', 'Mercador Astuto',
      'Mapa Rasgado', 'Baú Escondido', 'Pó de Relíquia', 'Garimpo', 'Lanterna de Busca', 'Relíquia Menor'],
    lanes: [
      [st('goldGain', 0.025)],
      [st('sellValue', 0.04)],
      [bo('dropRarity', 0.015), bo('materialFind', 0.05)],
    ],
    notables: [
      { name: 'Cofre Carmesim', effect: st('goldGain', 0.08) },
      { name: 'Caçador de Recompensas', effect: bo('challengeGold', 0.15) },
      { name: 'Negociante Nato', effect: st('sellValue', 0.15) },
      { name: 'Leilão Sombrio', effect: and(st('sellValue', 0.08), st('goldGain', 0.04)) },
      { name: 'Olho de Joalheiro', effect: bo('dropRarity', 0.06) },
      { name: 'Pilhagem Fina', effect: and(bo('materialFind', 0.15), bo('dropRarity', 0.03)) },
    ],
    keystones: [
      { name: 'Mão de Midas', icon: 'coin', text: 'Ouro em tudo que toca, menos força em cada golpe. Não combina com Erudito da Alma.',
        effect: and(st('goldGain', 0.3), st('atk', -0.05, 'mul'), st('matk', -0.05, 'mul')) },
      { name: 'Caçador de Tesouros', icon: 'gem', text: 'Encontra itens mais raros e muito mais materiais.',
        effect: and(bo('dropRarity', 0.2), bo('materialFind', 0.4)) },
      { name: 'Pilhagem de Chefe', icon: 'crown', text: 'Elites e chefes pagam muito melhor.',
        effect: and(bo('challengeGold', 0.8), bo('bossDamage', 0.05)) },
    ],
  },
  {
    id: 'experience', short: 'exp',
    minors: ['Aprendiz Atento', 'Caderno de Campo', 'Memória Afiada', 'Olhar Curioso', 'Leitura Noturna', 'Lição Aprendida', 'Mente Aberta', 'Relato Heroico',
      'Prática Diária', 'Repetição', 'Mão Treinada', 'Foco do Mestre', 'Disciplina Férrea', 'Exercício Constante', 'Postura Correta',
      'Desafio Aceito', 'Troféu de Caça', 'Coragem Testada', 'Olho no Chefe', 'Glória Menor', 'Cicatriz Instrutiva'],
    lanes: [
      [st('xpGain', 0.02)],
      [st('masteryGain', 0.04)],
      [bo('challengeXp', 0.05)],
    ],
    notables: [
      { name: 'Mestre das Lições', effect: and(st('xpGain', 0.05), st('masteryGain', 0.05)) },
      { name: 'Diário do Caçador', effect: st('xpGain', 0.08) },
      { name: 'Disciplina do Aço', effect: st('masteryGain', 0.12) },
      { name: 'Ensinamento Antigo', effect: and(st('masteryGain', 0.06), st('xpGain', 0.03)) },
      { name: 'Caçador de Elites', effect: and(bo('challengeXp', 0.15), bo('eliteDamage', 0.04)) },
      { name: 'Rival dos Chefes', effect: and(bo('challengeXp', 0.12), bo('bossDamage', 0.04)) },
    ],
    keystones: [
      { name: 'Erudito da Alma', icon: 'book', text: 'Aprende com cada luta, mas deixa ouro para trás. Não combina com Mão de Midas.',
        effect: and(st('xpGain', 0.25), st('goldGain', -0.12)) },
      { name: 'Disciplina Perpétua', icon: 'anvil', text: 'Armas, habilidades e classe evoluem muito mais rápido.',
        effect: st('masteryGain', 0.4) },
      { name: 'Lições do Abismo', icon: 'trophy', text: 'Elites e chefes ensinam muito mais.',
        effect: and(bo('challengeXp', 0.6), st('xpGain', 0.04)) },
    ],
  },
  {
    id: 'support', short: 'sup',
    minors: ['Mãos Serenas', 'Toque Morno', 'Luz Gentil', 'Prece Curta', 'Vigília', 'Lume Sagrado',
      'Escudo de Fé', 'Véu Dourado', 'Barreira Leve', 'Selo Protetor', 'Incenso Puro',
      'Canto Breve', 'Bênção Menor', 'Graça Duradoura', 'Chama Votiva', 'Voto Sereno'],
    lanes: [
      [bo('healPower', 0.04), bo('healTaken', 0.02), st('hpRegen', 0.04, 'mul')],
      [bo('shieldPower', 0.04), bo('waveShield', 0.008)],
      [bo('buffDuration', 0.04), bo('undeadDamage', 0.04), st('matk', 0.02, 'mul')],
    ],
    notables: [
      { name: 'Fonte de Vida', effect: and(bo('healPower', 0.12), bo('healTaken', 0.05)) },
      { name: 'Graça Contínua', effect: and(bo('healPower', 0.06), bo('buffDuration', 0.1)) },
      { name: 'Escudo de Prata', effect: bo('shieldPower', 0.15) },
      { name: 'Muralha da Fé', effect: and(bo('shieldPower', 0.08), bo('waveShield', 0.03)) },
      { name: 'Hino de Batalha', effect: and(bo('buffDuration', 0.15), st('atk', 0.03, 'mul'), st('matk', 0.03, 'mul')) },
      { name: 'Juízo Sagrado', effect: and(bo('undeadDamage', 0.12), bo('magicDamage', 0.04)) },
    ],
    keystones: [
      { name: 'Transbordar da Luz', icon: 'cross', text: 'A cura além da vida máxima não se perde: vira escudo.',
        effect: and(bo('healPower', 0.3), bo('overhealShield', 0.2)) },
      { name: 'Égide Radiante', icon: 'aegis', text: 'Escudos muito mais fortes e proteção a cada nova onda, com cura um pouco menor.',
        effect: and(bo('shieldPower', 0.4), bo('waveShield', 0.08), bo('healPower', -0.1)) },
      { name: 'Vínculo Sagrado', icon: 'fang', text: 'Parte do dano causado cura o aliado mais ferido. Sozinho, cura o próprio personagem.',
        effect: and(bo('sharedLifeSteal', 0.05), bo('healTaken', 0.12), bo('buffDuration', 0.15)) },
    ],
  },
  {
    id: 'defense', short: 'def',
    minors: ['Pele de Ferro', 'Postura Firme', 'Escudo Erguido', 'Couraça', 'Placas Seladas', 'Guarda Alta', 'Espinhos de Ferro', 'Raízes Fundas', 'Muro Vivo', 'Elmo Selado',
      'Vigor', 'Sangue Firme', 'Fôlego Longo', 'Corpo Curtido', 'Pulso Calmo', 'Cicatrizes', 'Sobrevivente', 'Fé Inabalável',
      'Reflexos', 'Passo Lateral', 'Véu Protetor', 'Selo de Prata', 'Pele de Brasa', 'Manto de Neve', 'Pedra Viva', 'Mente Blindada'],
    lanes: [
      [st('def', 0.04, 'mul'), st('block', 0.008), bo('thorns', 0.03), bo('damageReduction', 0.006)],
      [st('maxHp', 0.03, 'mul'), st('hpRegen', 0.6), bo('lowHpGuard', 0.03), bo('healTaken', 0.02)],
      [st('res', 0.04, 'mul'), st('dodge', 0.006), and(st('resFire', 0.02), st('resFrost', 0.02), st('resHoly', 0.02)),
        and(st('resEarth', 0.02), st('resWind', 0.02), st('resStorm', 0.02), st('resArcane', 0.02)), bo('bossDamageTaken', 0.02)],
    ],
    notables: [
      { name: 'Bastião', effect: and(st('block', 0.035), bo('blockHeal', 0.008)) },
      { name: 'Contragolpe', effect: and(bo('counterChance', 0.12), bo('thorns', 0.06)) },
      { name: 'Coração Resistente', effect: and(st('maxHp', 0.07, 'mul'), st('hpRegen', 1.5)) },
      { name: 'Instinto de Sobrevivência', effect: and(bo('lowHpGuard', 0.1), bo('healTaken', 0.06)) },
      { name: 'Égide Elemental', effect: and(...(['resFire', 'resFrost', 'resEarth', 'resWind', 'resStorm', 'resArcane', 'resHoly'] as StatKey[]).map((k) => st(k, 0.035))) },
      { name: 'Proteção Rúnica', effect: and(st('res', 0.08, 'mul'), bo('damageReduction', 0.015)) },
    ],
    keystones: [
      { name: 'Égide de Mana', icon: 'manaShield', text: 'A mana vira proteção: parte do dano recebido é paga com mana.',
        effect: and(bo('manaShield', 0.3), st('maxMp', 0.15, 'mul'), st('mpRegen', -0.1, 'mul')) },
      { name: 'Muralha Inabalável', icon: 'shield', text: 'Quase impossível de derrubar, mas lento. Não combina com Frenesi Rubro.',
        effect: and(bo('damageReduction', 0.12), st('def', 0.12, 'mul'), st('haste', -0.08), st('moveSpeed', -0.15, 'mul')) },
      { name: 'Última Resistência', icon: 'heartCrack', text: 'Quanto mais perto da queda, mais difícil de abater.',
        effect: and(bo('lowHpGuard', 0.32), bo('bossDamageTaken', 0.08)) },
    ],
  },
];

const EXCLUSIVE: [string, string][] = [
  ['Frenesi Rubro', 'Muralha Inabalável'],
  ['Erudito da Alma', 'Mão de Midas'],
  ['Tempestade Interior', 'Carrasco do Caos'],
];

const ICON_BY_EFFECT: Record<string, string> = {
  atk: 'sword', physDamage: 'sword', basicDamage: 'sword', crit: 'eye', critDmg: 'star', haste: 'wind', frenzy: 'wind',
  penetration: 'pierce', executeDamage: 'skull', bossDamage: 'crown', eliteDamage: 'crown', matk: 'orb', magicDamage: 'orb',
  skillDamage: 'orb', dotDamage: 'flame', elementalDamage: 'elements', elementalReaction: 'elements', maxMp: 'drop', mpRegen: 'drop',
  manaOnKill: 'drop', manaCost: 'drop', cdr: 'hourglass', cdOnKill: 'hourglass', aoeDamage: 'burst', aoeRadius: 'burst',
  def: 'shield', damageReduction: 'shield', block: 'buckler', blockHeal: 'buckler', counterChance: 'buckler', thorns: 'thorns',
  maxHp: 'heart', hpRegen: 'heart', hpOnKill: 'heart', healTaken: 'heart', lowHpGuard: 'heartCrack', res: 'ward',
  resFire: 'ward', resEarth: 'ward', bossDamageTaken: 'ward', dodge: 'feather', manaShield: 'manaShield', healPower: 'cross',
  overhealShield: 'cross', shieldPower: 'aegis', waveShield: 'aegis', buffDuration: 'sun', undeadDamage: 'sun', xpGain: 'book',
  masteryGain: 'anvil', challengeXp: 'trophy', challengeGold: 'trophy', goldGain: 'coin', sellValue: 'scales', dropRarity: 'gem',
  materialFind: 'ore', moveSpeed: 'boot', rangeBonus: 'arrow', waveRecovery: 'wave', offlineGain: 'moon', offlineHours: 'moon',
  reviveSpeed: 'ankh', streakGain: 'flag', lifeSteal: 'fang', sharedLifeSteal: 'fang',
};

function iconFor(e: Effect): string {
  const key = e.converts?.[0]?.to ?? e.mods?.[0]?.stat ?? e.bonuses?.[0]?.key ?? 'core';
  const icon = ICON_BY_EFFECT[key];
  if (!icon) throw new Error(`sem ícone para ${key}`);
  return icon;
}

const deg = (d: number) => (d * Math.PI) / 180;
const round = (n: number) => Math.round(n);
const at = (angle: number, r: number) => ({ x: round(Math.cos(deg(angle)) * r), y: round(Math.sin(deg(angle)) * r) });

function laneSizes(m: number): [number, number, number] {
  const a = Math.ceil(m / 3);
  const b = Math.ceil((m - a) / 2);
  return [a, b, m - a - b];
}

const nodes: TalentNode[] = [];
const byName = new Map<string, TalentNode>();
const link = (a: TalentNode, b: TalentNode) => {
  if (!a.links.includes(b.id) && !b.links.includes(a.id)) a.links.push(b.id);
};

function push(n: Omit<TalentNode, 'description' | 'links' | 'mods'> & { text?: string; effect: Effect }): TalentNode {
  const { text, effect, ...rest } = n;
  const lines = describeEffects(effect);
  const effects = `${rest.maxRank > 1 ? 'Por nível: ' : ''}${lines.join('; ')}.`;
  const node: TalentNode = {
    ...rest,
    description: text ? `${text} ${effects}` : effects,
    links: [],
    mods: effect.mods ?? [],
    ...(effect.bonuses?.length ? { bonuses: effect.bonuses } : {}),
    ...(effect.converts?.length ? { converts: effect.converts } : {}),
  };
  if (byName.has(node.name)) throw new Error(`nome repetido: ${node.name}`);
  byName.set(node.name, node);
  nodes.push(node);
  return node;
}

const root = push({ id: 'root', name: 'Despertar da Alma', icon: 'core', category: 'core', size: 'keystone', x: 0, y: 0, maxRank: 1, cost: 0, start: true,
  text: 'O núcleo da árvore. Todo caminho começa aqui e precisa continuar ligado a ele.', effect: {} });
root.description = 'O núcleo da árvore. Todo caminho começa aqui e precisa continuar ligado a ele.';

const laneNodes: TalentNode[][][] = [];
CATS.forEach((cat, k) => {
  const total = cat.minors.length;
  const theta = -90 + 45 * k;
  const entry = push({ id: `${cat.short}_e`, name: cat.minors[0], icon: iconFor(cat.lanes[0][0]), category: cat.id, size: 'minor',
    ...at(theta, 72), maxRank: 3, cost: 1, effect: cat.lanes[0][0] });
  link(root, entry);
  const sizes = [0, 1, 2].map((i) => Math.floor((total - 1) / 3) + (i < (total - 1) % 3 ? 1 : 0));
  let nameIndex = 1;
  const lanes: TalentNode[][] = [];
  for (let lane = 0; lane < 3; lane++) {
    const [a, b, c] = laneSizes(sizes[lane]);
    const pattern = [...Array(a).fill('m'), 'N', ...Array(b).fill('m'), 'N', ...Array(c).fill('m'), 'K'];
    const list: TalentNode[] = [];
    let minorIdx = 0;
    pattern.forEach((kind, i) => {
      const offset = lane === 1 ? 0 : (lane === 0 ? -1 : 1) * (11 + 0.9 * i);
      const pos = at(theta + offset, 112 + 36 * i);
      const id = `${cat.short}_${lane}_${i}`;
      let n: TalentNode;
      if (kind === 'm') {
        const effect = cat.lanes[lane][minorIdx++ % cat.lanes[lane].length];
        n = push({ id, name: cat.minors[nameIndex++], icon: iconFor(effect), category: cat.id, size: 'minor', ...pos, maxRank: 3, cost: 1, effect });
      } else if (kind === 'N') {
        const spec = cat.notables[lane * 2 + (list.some((x) => x.size === 'notable') ? 1 : 0)];
        n = push({ id, name: spec.name, icon: spec.icon ?? iconFor(spec.effect), category: cat.id, size: 'notable', ...pos, maxRank: 2, cost: 2,
          requires: { categoryPoints: 3 }, effect: spec.effect });
      } else {
        const spec = cat.keystones[lane];
        n = push({ id, name: spec.name, icon: spec.icon ?? iconFor(spec.effect), category: cat.id, size: 'keystone', ...pos, maxRank: 1, cost: 4,
          requires: { categoryPoints: 10 }, text: spec.text, effect: spec.effect });
      }
      link(list.at(-1) ?? entry, n);
      list.push(n);
    });
    lanes.push(list);
  }
  if (nameIndex !== total) throw new Error(`${cat.id}: ${total} nomes, ${nameIndex} usados`);
  // pontes entre as trilhas da mesma categoria, logo depois do primeiro intermediário
  const bridge = (l: TalentNode[]) => l[l.findIndex((n) => n.size === 'notable') + 1];
  link(bridge(lanes[0]), bridge(lanes[1]));
  link(bridge(lanes[1]), bridge(lanes[2]));
  laneNodes.push(lanes);
});

// pontes entre categorias vizinhas, depois do segundo intermediário
CATS.forEach((_, k) => {
  const right = laneNodes[k][2];
  const left = laneNodes[(k + 1) % CATS.length][0];
  const after = (l: TalentNode[]) => l[l.map((n) => n.size).lastIndexOf('notable') + 1];
  link(after(right), after(left));
});

for (const [a, b] of EXCLUSIVE) {
  const na = byName.get(a)!, nb = byName.get(b)!;
  na.exclusive = [nb.id];
  nb.exclusive = [na.id];
}

const talents = nodes.filter((n) => n.category !== 'core');
const count = (size: string) => talents.filter((n) => n.size === size).length;
if (talents.length !== 240 || count('minor') !== 168 || count('notable') !== 48 || count('keystone') !== 24) {
  throw new Error(`contagem errada: ${talents.length} (${count('minor')}/${count('notable')}/${count('keystone')})`);
}

const out = {
  note: 'Gerado por tools/content/build-talents.ts (npm run talents). Edite o gerador, não este arquivo.',
  nodes,
};
writeFileSync('src/game/data/talents.json', `${JSON.stringify(out, null, 1)}\n`);
console.log(`talents.json: ${talents.length} talentos + núcleo`);
