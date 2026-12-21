// Gera src/game/data/class-trees.json: a árvore de habilidades de cada classe,
// com seis ramificações (uma por especialização) de cinco degraus. Uso: npm run talents
//
// Degraus: 1 e 2 têm 3 níveis (1 ponto cada); 3 e 4 têm 2 níveis (2 pontos);
// o 5 é o ápice, com 1 nível de 3 pontos. Cada degrau exige o anterior, e os
// degraus 3, 4 e 5 exigem proficiência de classe 2, 4 e 7.
import { writeFileSync } from 'node:fs';
import { describeEffects } from '../../src/game/progression/describe';
import type { BonusKey, BonusMod } from '../../src/game/progression/bonuses';
import type { ClassId, ClassTreeNode, Element, SkillFieldMod, SpecDef, StatConvert, StatKey, StatMod } from '../../src/game/types';
import skills from '../../src/game/data/skills.json';

type Effect = { mods?: StatMod[]; bonuses?: BonusMod[]; skillMods?: SkillFieldMod[]; converts?: StatConvert[]; weapons?: string[] };
const st = (stat: StatKey, value: number, op: 'add' | 'mul' = 'add'): Effect => ({ mods: [{ stat, op, value }] });
const bo = (key: BonusKey, value: number): Effect => ({ bonuses: [{ key, value }] });
const sk = (skill: string, field: string, value: number, op: 'add' | 'mul' = field === 'power' || field === 'mpCost' ? 'mul' : 'add', behavior?: string): Effect =>
  ({ skillMods: [{ skill, field, op, value, ...(behavior ? { behavior } : {}) }] });
const only = (weapons: string[], e: Effect): Effect => ({ ...e, weapons });
const and = (...e: Effect[]): Effect => ({
  mods: e.flatMap((x) => x.mods ?? []),
  bonuses: e.flatMap((x) => x.bonuses ?? []),
  skillMods: e.flatMap((x) => x.skillMods ?? []),
  converts: e.flatMap((x) => x.converts ?? []),
  weapons: e.find((x) => x.weapons)?.weapons,
});

interface Tier { name: string; effect: Effect; icon: string }
interface SpecSpec extends Omit<SpecDef, 'seal'> { seal: { text: string; effect: Effect }; tiers: [Tier, Tier, Tier, Tier, Tier] }

const T = (name: string, icon: string, effect: Effect): Tier => ({ name, icon, effect });
const ELEMENTS: StatKey[] = ['resFire', 'resFrost', 'resEarth', 'resWind', 'resStorm', 'resArcane', 'resHoly'];

const TREES: Record<ClassId, SpecSpec[]> = {
  warrior: [
    { id: 'knight', name: 'Cavaleiro', focus: 'Espada e escudo', description: 'Bloqueio, defesa, proteção do grupo e contra-ataques.',
      weapons: ['sword_shield'], skills: ['w_guard', 'w_reprisal', 'w_taunt', 'w_stance'],
      seal: { text: 'Bloquear cura e pode devolver o golpe.', effect: and(bo('blockHeal', 0.01), bo('counterChance', 0.1)) },
      tiers: [
        T('Guarda Alta', 'shield', st('def', 0.04, 'mul')),
        T('Escudo Erguido', 'buckler', only(['sword_shield'], st('block', 0.02))),
        T('Muralha Disciplinada', 'shield', and(sk('w_guard', 'duration', 0.5), sk('w_stance', 'effectPower', 0.1))),
        T('Revide do Paladino', 'buckler', only(['sword_shield'], and(bo('counterChance', 0.1), bo('blockHeal', 0.006)))),
        T('Juramento do Cavaleiro', 'aegis', and(bo('damageReduction', 0.06), bo('thorns', 0.1), sk('w_taunt', 'cooldown', -2))),
      ] },
    { id: 'berserker', name: 'Berserker', focus: 'Duas espadas', description: 'Velocidade de ataque, golpes seguidos e dano físico em troca de defesa.',
      weapons: ['dual_swords'], skills: ['w_cleave', 'w_warcry', 'w_heavy'],
      seal: { text: 'A fúria alimenta o corpo.', effect: and(bo('frenzy', 0.01), bo('lifeSteal', 0.01)) },
      tiers: [
        T('Sangue Fervente', 'wind', st('haste', 0.02)),
        T('Golpes Gêmeos', 'sword', only(['dual_swords'], bo('basicDamage', 0.05))),
        T('Fúria Crescente', 'wind', bo('frenzy', 0.007)),
        T('Talho Voraz', 'fang', and(sk('w_cleave', 'power', 0.12), bo('lifeSteal', 0.008))),
        T('Ira Sem Fim', 'skull', and(st('atk', 0.08, 'mul'), st('haste', 0.05), st('def', -0.1, 'mul'))),
      ] },
    { id: 'swordsman', name: 'Espadachim', focus: 'Espada longa', description: 'Crítico, cortes amplos e golpes que terminam lutas.',
      weapons: ['longsword'], skills: ['w_cleave', 'w_crush', 'w_heavy'],
      seal: { text: 'Cada corte encontra uma brecha.', effect: and(st('crit', 0.03), st('critDmg', 0.1)) },
      tiers: [
        T('Postura Longa', 'eye', st('crit', 0.01)),
        T('Gume Preciso', 'star', only(['longsword'], st('critDmg', 0.08))),
        T('Corte Amplo', 'burst', and(sk('w_cleave', 'aoe', 6), sk('w_crush', 'power', 0.1))),
        T('Lâmina Veloz', 'wind', only(['longsword'], and(st('haste', 0.03), st('crit', 0.01)))),
        T('Corte Definitivo', 'skull', and(bo('executeDamage', 0.2), st('crit', 0.04))),
      ] },
    { id: 'lancer', name: 'Lanceiro', focus: 'Lança e alabarda', description: 'Alcance aumentado, perfuração e controle de inimigos.',
      weapons: ['spear', 'halberd'], skills: ['w_spear', 'w_charge'],
      seal: { text: 'A ponta chega antes do inimigo.', effect: and(bo('rangeBonus', 8), st('penetration', 0.05)) },
      tiers: [
        T('Haste Firme', 'pierce', st('penetration', 0.015)),
        T('Alcance de Lança', 'arrow', only(['spear', 'halberd'], bo('rangeBonus', 3))),
        T('Estocada Profunda', 'pierce', and(sk('w_spear', 'power', 0.12), sk('w_spear', 'cooldown', -0.5))),
        T('Muralha de Pontas', 'thorns', and(bo('ccDuration', 0.1), sk('w_charge', 'cooldown', -1.5))),
        T('Perfuração Total', 'pierce', only(['spear', 'halberd'], and(st('penetration', 0.08), bo('singleDamage', 0.1), bo('rangeBonus', 6)))),
      ] },
    { id: 'colossus', name: 'Colosso', focus: 'Machado e martelo', description: 'Vida, golpes pesados, atordoamento e dano contra chefes.',
      weapons: ['axe', 'hammer'], skills: ['w_crush', 'w_heavy', 'w_stance'],
      seal: { text: 'Inabalável como uma montanha.', effect: and(st('maxHp', 0.06, 'mul'), bo('ccDuration', 0.15)) },
      tiers: [
        T('Corpo de Pedra', 'heart', st('maxHp', 0.03, 'mul')),
        T('Peso do Aço', 'sword', only(['axe', 'hammer'], bo('physDamage', 0.05))),
        T('Terremoto', 'burst', and(sk('w_crush', 'aoe', 8), bo('ccDuration', 0.1))),
        T('Inabalável', 'shield', and(bo('damageReduction', 0.02), st('hpRegen', 1))),
        T('Golpe Titânico', 'crown', and(bo('bossDamage', 0.1), sk('w_heavy', 'power', 0.15), st('haste', -0.05))),
      ] },
    { id: 'duelist', name: 'Duelista', focus: 'Espada de uma mão', description: 'Esquiva, contra-ataque e golpes iniciais decisivos.',
      weapons: ['one_hand_sword'], skills: ['w_reprisal', 'w_heavy', 'w_charge'],
      seal: { text: 'Lê o golpe antes dele acontecer.', effect: and(st('dodge', 0.03), bo('counterChance', 0.1)) },
      tiers: [
        T('Pés Leves', 'feather', st('dodge', 0.01)),
        T('Esgrima', 'eye', only(['one_hand_sword'], and(st('accuracy', 0.01), st('crit', 0.008)))),
        T('Riposte', 'buckler', bo('counterChance', 0.1)),
        T('Finta', 'feather', and(sk('w_reprisal', 'reflect', 0.15), st('dodge', 0.01))),
        T('Duelo Mortal', 'skull', and(bo('firstStrike', 0.3), bo('singleDamage', 0.1), st('dodge', 0.03))),
      ] },
  ],
  mage: [
    { id: 'pyromancer', name: 'Piromante', focus: 'Fogo', description: 'Queimaduras, explosões, dano contínuo e em área.', element: 'fire',
      weapons: ['fire'], skills: ['m_fireball', 'm_meteor'],
      seal: { text: 'O fogo não se apaga.', effect: and(bo('dotDamage', 0.15), bo('aoeDamage', 0.05)) },
      tiers: [
        T('Chama Interior', 'flame', st('matk', 0.03, 'mul')),
        T('Combustível', 'flame', bo('dotDamage', 0.06)),
        T('Bola Incandescente', 'flame', and(sk('m_fireball', 'power', 0.12), sk('m_fireball', 'aoe', 4))),
        T('Inferno', 'burst', and(sk('m_meteor', 'cooldown', -2), sk('m_meteor', 'power', 0.1))),
        T('Coração Vulcânico', 'flame', and(bo('dotDamage', 0.25), bo('aoeDamage', 0.1), bo('elementalDamage', 0.05))),
      ] },
    { id: 'cryomancer', name: 'Criomante', focus: 'Água e gelo', description: 'Lentidão, congelamento, controle e proteção.', element: 'frost',
      weapons: ['water_ice'], skills: ['m_frostnova', 'm_ice'],
      seal: { text: 'O frio protege quem o domina.', effect: and(bo('ccDuration', 0.15), bo('damageReduction', 0.04)) },
      tiers: [
        T('Pele Fria', 'ward', st('res', 0.04, 'mul')),
        T('Toque Glacial', 'elements', bo('ccDuration', 0.06)),
        T('Lança Cortante', 'pierce', and(sk('m_ice', 'power', 0.12), sk('m_ice', 'cooldown', -0.5))),
        T('Nevasca', 'burst', and(sk('m_frostnova', 'aoe', 8), sk('m_frostnova', 'cooldown', -1))),
        T('Inverno Eterno', 'elements', and(bo('ccDuration', 0.25), bo('damageReduction', 0.05), bo('executeDamage', 0.1))),
      ] },
    { id: 'geomancer', name: 'Geomante', focus: 'Terra', description: 'Defesa, impactos, controle do terreno e proteção de pedra.', element: 'earth',
      weapons: ['earth'], skills: ['m_earth', 'm_stoneguard'],
      seal: { text: 'A pedra sustenta o conjurador.', effect: and(st('def', 0.1, 'mul'), bo('shieldPower', 0.1)) },
      tiers: [
        T('Raiz de Pedra', 'shield', st('def', 0.05, 'mul')),
        T('Pele de Rocha', 'aegis', bo('shieldPower', 0.06)),
        T('Abalo', 'burst', and(sk('m_earth', 'power', 0.12), sk('m_earth', 'aoe', 6))),
        T('Fortaleza', 'aegis', and(sk('m_stoneguard', 'effectPower', 0.15), sk('m_stoneguard', 'cooldown', -1.5))),
        T('Coração da Montanha', 'heart', and(st('maxHp', 0.1, 'mul'), bo('damageReduction', 0.05), bo('ccDuration', 0.1))),
      ] },
    { id: 'aeromancer', name: 'Aeromante', focus: 'Ar e tempestades', description: 'Velocidade, tempestades, ataques seguidos e controle.', element: 'storm',
      weapons: ['air_storm'], skills: ['m_wind', 'm_storm'],
      seal: { text: 'O vento empurra cada feitiço.', effect: and(st('cdr', 0.04), st('moveSpeed', 4)) },
      tiers: [
        T('Brisa', 'wind', st('cdr', 0.008)),
        T('Corrente Ascendente', 'boot', and(st('moveSpeed', 3), st('cdr', 0.004))),
        T('Lâmina Dupla', 'wind', and(sk('m_wind', 'maxTargets', 1), sk('m_wind', 'power', 0.08))),
        T('Olho do Furacão', 'burst', and(sk('m_storm', 'aoe', 10), sk('m_storm', 'cooldown', -2))),
        T('Tempestade Viva', 'elements', and(st('cdr', 0.05), bo('skillDamage', 0.1), bo('extraTargets', 1))),
      ] },
    { id: 'arcanist', name: 'Arcanista', focus: 'Arcano', description: 'Manipulação de mana, projéteis arcanos, escudos mágicos e conjuração eficiente.', element: 'arcane',
      weapons: ['arcane'], skills: ['m_arcanebolt', 'm_manashield'],
      seal: { text: 'A mana nunca falta a quem a entende.', effect: and(bo('manaCost', 0.08), st('mpRegen', 0.1, 'mul'), bo('skillDamage', 0.08)) },
      tiers: [
        T('Mente Arcana', 'drop', st('maxMp', 0.05, 'mul')),
        T('Eficiência', 'drop', and(bo('manaCost', 0.03), bo('magicDamage', 0.03))),
        T('Dardo Duplo', 'orb', and(sk('m_arcanebolt', 'power', 0.15), sk('m_arcanebolt', 'cooldown', -0.3))),
        T('Escudo Vivo', 'manaShield', and(sk('m_manashield', 'effectPower', 0.15), bo('shieldPower', 0.05))),
        T('Domínio Arcano', 'orb', and({ converts: [{ from: 'maxMp', to: 'matk', ratio: 0.05 }] }, bo('manaOnKill', 0.02), bo('skillDamage', 0.12))),
      ] },
    { id: 'elementalist', name: 'Elementalista', focus: 'Os quatro elementos', description: 'Combina fogo, gelo, terra e tempestade em reações e sinergias.',
      weapons: [], skills: ['m_fireball', 'm_frostnova', 'm_earth', 'm_storm', 'm_ice', 'm_wind', 'm_meteor'],
      seal: { text: 'Cada elemento prepara o próximo.', effect: and(bo('elementalReaction', 0.15), bo('elementalDamage', 0.05)) },
      tiers: [
        T('Afinidade', 'elements', bo('elementalDamage', 0.03)),
        T('Reação', 'elements', bo('elementalReaction', 0.08)),
        T('Ciclo Elemental', 'hourglass', and(st('cdr', 0.01), bo('elementalDamage', 0.03))),
        T('Harmonia', 'elements', and(bo('elementalReaction', 0.12), bo('aoeRadius', 0.05))),
        T('Quatro Pilares', 'elements', and(bo('elementalDamage', 0.1), bo('elementalReaction', 0.2), ...ELEMENTS.map((k) => st(k, 0.05)))),
      ] },
  ],
  archer: [
    { id: 'marksman', name: 'Atirador', focus: 'Precisão e crítico', description: 'Tiros precisos e críticos devastadores.',
      weapons: ['longbow'], skills: ['a_precision', 'a_piercing'],
      seal: { text: 'Nenhum tiro desperdiçado.', effect: and(st('crit', 0.03), st('accuracy', 0.02)) },
      tiers: [
        T('Olho Treinado', 'eye', and(st('accuracy', 0.01), st('crit', 0.006))),
        T('Mira Firme', 'star', only(['longbow'], st('critDmg', 0.08))),
        T('Tiro Certeiro', 'arrow', sk('a_precision', 'power', 0.15)),
        T('Flecha Rompe-Couraça', 'pierce', and(sk('a_piercing', 'power', 0.12), st('penetration', 0.03))),
        T('Tiro Mortal', 'skull', and(st('crit', 0.05), st('critDmg', 0.2), bo('singleDamage', 0.08))),
      ] },
    { id: 'hunter', name: 'Caçador', focus: 'Disparos múltiplos', description: 'Rajadas, chuva de flechas e marcas. Preparado para companheiros animais no futuro.',
      weapons: ['shortbow'], skills: ['a_multishot', 'a_rain', 'a_mark'],
      companion: { reserved: true, note: 'Companheiros animais virão em uma fase futura. Nenhum bônus depende deles hoje.' },
      seal: { text: 'Muitas flechas, muitos alvos.', effect: and(bo('aoeDamage', 0.08), st('haste', 0.04)) },
      tiers: [
        T('Aljava Cheia', 'wind', st('haste', 0.02)),
        T('Disparo Rápido', 'arrow', only(['shortbow'], bo('basicDamage', 0.05))),
        T('Rajada Ampla', 'burst', sk('a_multishot', 'maxTargets', 1)),
        T('Chuva Densa', 'burst', and(sk('a_rain', 'aoe', 10), sk('a_rain', 'power', 0.1))),
        T('Matilha de Flechas', 'arrow', and(bo('aoeDamage', 0.15), bo('extraTargets', 1), sk('a_mark', 'cooldown', -2))),
      ] },
    { id: 'crossbowman', name: 'Besteiro', focus: 'Ataques pesados', description: 'Virotes pesados que quebram defesas e chefes.',
      weapons: ['crossbow'], skills: ['a_piercing', 'a_precision'],
      seal: { text: 'Cada virote pesa como um martelo.', effect: and(bo('bossDamage', 0.08), st('penetration', 0.04)) },
      tiers: [
        T('Corda Tensa', 'sword', st('atk', 0.03, 'mul')),
        T('Virote Pesado', 'pierce', only(['crossbow'], bo('physDamage', 0.05))),
        T('Recarga Treinada', 'hourglass', sk('a_piercing', 'cooldown', -1)),
        T('Impacto', 'crown', and(bo('ccDuration', 0.08), bo('bossDamage', 0.06))),
        T('Balestra de Cerco', 'crown', and(bo('bossDamage', 0.15), st('penetration', 0.06), st('haste', -0.05))),
      ] },
    { id: 'tracker', name: 'Rastreador', focus: 'Armadilhas e controle', description: 'Armadilhas, marcas e inimigos presos no lugar.',
      weapons: [], skills: ['a_trap', 'a_mark', 'a_icearrow'],
      seal: { text: 'A presa nunca escapa.', effect: and(bo('ccDuration', 0.15), bo('eliteDamage', 0.08)) },
      tiers: [
        T('Leitor de Rastros', 'eye', bo('eliteDamage', 0.04)),
        T('Laço', 'thorns', bo('ccDuration', 0.06)),
        T('Espinhos Afiados', 'thorns', and(sk('a_trap', 'power', 0.15), sk('a_trap', 'cooldown', -1.5))),
        T('Marca Profunda', 'eye', and(sk('a_mark', 'effectDuration', 0.25), sk('a_mark', 'cooldown', -2))),
        T('Senhor das Armadilhas', 'thorns', and(bo('ccDuration', 0.2), bo('executeDamage', 0.1), sk('a_trap', 'aoe', 10))),
      ] },
    { id: 'ranger', name: 'Patrulheiro', focus: 'Mobilidade', description: 'Esquiva, deslocamento e combate em movimento.',
      weapons: [], skills: ['a_evade', 'a_multishot'],
      seal: { text: 'Sempre um passo à frente.', effect: and(st('dodge', 0.03), st('moveSpeed', 5)) },
      tiers: [
        T('Passo Ágil', 'boot', st('moveSpeed', 3)),
        T('Instinto', 'feather', st('dodge', 0.01)),
        T('Salto Treinado', 'feather', sk('a_evade', 'cooldown', -1.5)),
        T('Corrida', 'wind', and(st('haste', 0.03), st('dodge', 0.01))),
        T('Vento nos Pés', 'boot', and(st('dodge', 0.04), bo('firstStrike', 0.2), bo('waveRecovery', 0.3))),
      ] },
    { id: 'mystic_archer', name: 'Arqueiro Místico', focus: 'Flechas elementais', description: 'Flechas de fogo e gelo com reações elementais.',
      weapons: ['mystic_bow'], skills: ['a_firearrow', 'a_icearrow'],
      seal: { text: 'As flechas carregam o elemento.', effect: and(bo('elementalDamage', 0.08), bo('elementalReaction', 0.08)) },
      tiers: [
        T('Ponta Rúnica', 'elements', bo('elementalDamage', 0.03)),
        T('Seta Flamejante', 'flame', and(sk('a_firearrow', 'power', 0.1), bo('dotDamage', 0.05))),
        T('Seta Gélida', 'elements', sk('a_icearrow', 'power', 0.12)),
        T('Reação Mística', 'elements', only(['mystic_bow'], bo('elementalReaction', 0.1))),
        T('Arqueiro Arcano', 'elements', and(bo('elementalDamage', 0.12), bo('elementalReaction', 0.15), bo('aoeRadius', 0.05))),
      ] },
  ],
  healer: [
    { id: 'priest', name: 'Sacerdote', focus: 'Cura direta e em área', description: 'Curas fortes, rápidas e que viram proteção.',
      weapons: ['holy_staff'], skills: ['h_heal', 'h_groupheal'],
      seal: { text: 'A luz responde com força.', effect: and(bo('healPower', 0.12), bo('overhealShield', 0.05)) },
      tiers: [
        T('Prece', 'cross', bo('healPower', 0.04)),
        T('Mãos de Luz', 'cross', sk('h_heal', 'power', 0.1)),
        T('Onda Abençoada', 'cross', and(sk('h_groupheal', 'power', 0.12), sk('h_groupheal', 'cooldown', -1))),
        T('Milagre', 'heart', and(bo('healTaken', 0.05), bo('overhealShield', 0.05))),
        T('Santo Remédio', 'cross', and(bo('healPower', 0.2), sk('h_heal', 'cooldown', -1))),
      ] },
    { id: 'oracle', name: 'Oráculo', focus: 'Bênçãos e purificação', description: 'Bênçãos longas, purificação ágil e recargas curtas.',
      weapons: ['tome'], skills: ['h_bless', 'h_purify'],
      seal: { text: 'O futuro favorece o grupo.', effect: and(bo('buffDuration', 0.15), st('cdr', 0.03)) },
      tiers: [
        T('Visão', 'hourglass', st('cdr', 0.008)),
        T('Presságio', 'sun', bo('buffDuration', 0.06)),
        T('Alvorada', 'sun', and(sk('h_bless', 'cooldown', -3), sk('h_bless', 'effectPower', 0.15))),
        T('Purificação Ágil', 'cross', and(sk('h_purify', 'cooldown', -3), bo('healTaken', 0.04))),
        T('Profecia', 'sun', and(bo('buffDuration', 0.25), st('cdr', 0.04), bo('skillDamage', 0.06))),
      ] },
    { id: 'inquisitor', name: 'Inquisidor', focus: 'Magia sagrada ofensiva', description: 'Troca parte da cura por dano sagrado direto e em área.',
      weapons: ['holy_staff'], skills: ['h_smite', 'h_judgment'],
      seal: { text: 'A fé vira lâmina.', effect: and(bo('magicDamage', 0.1), bo('undeadDamage', 0.08)) },
      tiers: [
        T('Fé Armada', 'orb', st('matk', 0.03, 'mul')),
        T('Clarão Intenso', 'sun', sk('h_smite', 'power', 0.1)),
        T('Julgamento Veloz', 'burst', and(sk('h_judgment', 'cooldown', -2), sk('h_judgment', 'power', 0.08))),
        T('Zelo', 'burst', and(bo('aoeDamage', 0.06), bo('magicDamage', 0.04))),
        T('Martelo dos Céus', 'crown', and(bo('magicDamage', 0.12), bo('aoeDamage', 0.12), bo('healPower', -0.15))),
      ] },
    { id: 'divine_guardian', name: 'Guardião Divino', focus: 'Escudos', description: 'Escudos fortes, proteção a cada onda e redução de dano.',
      weapons: ['censer'], skills: ['h_barrier', 'h_aegis'],
      seal: { text: 'Nenhum golpe passa inteiro.', effect: and(bo('shieldPower', 0.12), bo('damageReduction', 0.03)) },
      tiers: [
        T('Fé Sólida', 'shield', and(st('def', 0.03, 'mul'), st('res', 0.03, 'mul'))),
        T('Barreira', 'aegis', bo('shieldPower', 0.06)),
        T('Égide Ampliada', 'aegis', sk('h_barrier', 'effectPower', 0.15)),
        T('Escudo Partilhado', 'aegis', and(sk('h_aegis', 'cooldown', -2), bo('shieldPower', 0.05))),
        T('Guardião', 'aegis', and(bo('shieldPower', 0.2), bo('waveShield', 0.05), bo('damageReduction', 0.04))),
      ] },
    { id: 'druid', name: 'Druida', focus: 'Regeneração', description: 'Curas contínuas, regeneração e recuperação entre ondas.',
      weapons: ['nature_staff'], skills: ['h_renew', 'h_groupheal'],
      seal: { text: 'A vida volta sozinha.', effect: and(st('hpRegen', 0.2, 'mul'), bo('waveRecovery', 0.3)) },
      tiers: [
        T('Raiz Viva', 'heart', and(st('hpRegen', 0.05, 'mul'), st('hpRegen', 0.5))),
        T('Seiva', 'heart', sk('h_renew', 'effectPower', 0.15)),
        T('Florescer', 'cross', bo('healPower', 0.06)),
        T('Bosque Sagrado', 'wave', and(bo('waveRecovery', 0.2), st('hpRegen', 1))),
        T('Ciclo da Vida', 'fang', and(bo('healPower', 0.1), st('hpRegen', 0.3, 'mul'), bo('lifeSteal', 0.02))),
      ] },
    { id: 'exorcist', name: 'Exorcista', focus: 'Dano contínuo e purificação', description: 'Chama sagrada contínua, banimento de mortos-vivos e purificação.',
      weapons: ['censer'], skills: ['h_bolt', 'h_smite', 'h_purify'],
      seal: { text: 'Nada profano resiste à chama.', effect: and(bo('dotDamage', 0.15), bo('undeadDamage', 0.1)) },
      tiers: [
        T('Incenso', 'sun', bo('undeadDamage', 0.05)),
        T('Selo Sagrado', 'orb', sk('h_bolt', 'power', 0.1)),
        T('Chama Sagrada', 'flame', sk('h_bolt', 'dot', 0.3, 'add', 'burn')),
        T('Expurgo', 'flame', and(bo('dotDamage', 0.1), sk('h_purify', 'cooldown', -2))),
        T('Banimento', 'skull', and(bo('undeadDamage', 0.25), bo('dotDamage', 0.2), bo('executeDamage', 0.08))),
      ] },
  ],
};

const RANKS = [3, 3, 2, 2, 1];
const COSTS = [1, 1, 2, 2, 3];
const PROFICIENCY = [0, 0, 2, 4, 7];
const SKILL_IDS = new Set(Object.keys(skills));

const out: { specs: Record<string, SpecDef[]>; nodes: ClassTreeNode[] } = { specs: {}, nodes: [] };
const names = new Set<string>();
for (const [classId, specs] of Object.entries(TREES) as [ClassId, SpecSpec[]][]) {
  out.specs[classId] = [];
  for (const spec of specs) {
    for (const s of spec.skills) if (!SKILL_IDS.has(s) || !s.startsWith(classId[0])) throw new Error(`${spec.id}: habilidade inválida ${s}`);
    const { tiers, seal, ...def } = spec;
    out.specs[classId].push({ ...def, seal: { text: seal.text, mods: seal.effect.mods ?? [], ...(seal.effect.bonuses?.length ? { bonuses: seal.effect.bonuses } : {}) } });
    tiers.forEach((t, i) => {
      if (names.has(t.name)) throw new Error(`nome repetido: ${t.name}`);
      names.add(t.name);
      for (const m of t.effect.skillMods ?? []) if (!spec.skills.includes(m.skill) && !SKILL_IDS.has(m.skill)) throw new Error(`habilidade ${m.skill}`);
      const lines = describeEffects(t.effect);
      for (const m of t.effect.skillMods ?? []) {
        const name = (skills as Record<string, { name: string }>)[m.skill].name;
        const label: Record<string, string> = { power: 'potência', cooldown: 'recarga', aoe: 'área', duration: 'duração', maxTargets: 'alvos', reflect: 'reflexo',
          effectPower: 'força dos efeitos', effectDuration: 'duração dos efeitos', dot: 'dano contínuo', mpCost: 'custo de mana' };
        const v = m.op === 'mul' || ['effectPower', 'effectDuration', 'reflect', 'dot'].includes(m.field)
          ? `${m.value < 0 ? '−' : '+'}${Math.round(Math.abs(m.value) * 100)}%` : `${m.value < 0 ? '−' : '+'}${Math.abs(m.value).toLocaleString('pt-BR')}${m.field === 'cooldown' || m.field === 'duration' ? ' s' : ''}`;
        lines.push(`${name}: ${v} ${label[m.field] ?? m.field}${m.behavior === 'burn' ? ' (queimadura sagrada)' : ''}`);
      }
      const weaponNote = t.effect.weapons ? ` Só com ${spec.focus.toLowerCase()}.` : '';
      out.nodes.push({
        id: `${classId[0]}_${spec.id}_${i + 1}`,
        name: t.name,
        description: `${RANKS[i] > 1 ? 'Por nível: ' : ''}${lines.join('; ')}.${weaponNote}`,
        icon: t.icon,
        classId,
        spec: spec.id,
        tier: i + 1,
        maxRank: RANKS[i],
        cost: COSTS[i],
        requires: { ...(i ? { node: `${classId[0]}_${spec.id}_${i}` } : {}), ...(PROFICIENCY[i] ? { proficiency: PROFICIENCY[i] } : {}) },
        ...(t.effect.weapons ? { weapons: t.effect.weapons } : {}),
        mods: t.effect.mods ?? [],
        ...(t.effect.bonuses?.length ? { bonuses: t.effect.bonuses } : {}),
        ...(t.effect.skillMods?.length ? { skillMods: t.effect.skillMods } : {}),
        ...(t.effect.converts?.length ? { converts: t.effect.converts } : {}),
      });
    });
  }
}
writeFileSync('src/game/data/class-trees.json', `${JSON.stringify({ note: 'Gerado por tools/content/build-class-trees.ts (npm run talents).', ...out }, null, 1)}\n`);
console.log(`class-trees.json: ${out.nodes.length} nós em ${Object.values(out.specs).flat().length} especializações`);
export type { Element };
