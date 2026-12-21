// Gera src/game/data/skill-upgrades.json: três caminhos de aprimoramento para
// cada uma das 39 habilidades. Uso: npm run talents
//
// Cada caminho tem três degraus: o 1º com 3 níveis, o 2º com 2 níveis (exige
// maestria 2) e o ápice com 1 nível (exige maestria 5). Só um ápice por
// habilidade: escolher um bloqueia os outros dois. Cada nível custa 1 ponto de
// habilidade. Os identificadores da v0.0.2 (dmg, wide, bleed...) foram mantidos.
import { writeFileSync } from 'node:fs';
import skills from '../../src/game/data/skills.json';
import type { SkillEffect, SkillPathDef, SkillUpgradeDef } from '../../src/game/types';

type Mod = SkillUpgradeDef['mods'][number];
const ADD_FIELDS = new Set(['aoe', 'range', 'duration', 'maxTargets', 'cooldown', 'dot', 'secondary', 'reflect', 'vsUndead', 'execute', 'lifesteal', 'manaRefund',
  'chain', 'shieldSelf', 'healSelf', 'healShield', 'bossBonus', 'critBonus', 'extraHit', 'cdOnKill', 'effectDuration', 'effectPower']);
const m = (field: string, value: number): Mod => ({ field, op: ADD_FIELDS.has(field) ? 'add' : 'mul', value });

interface Step { id?: string; mods: Mod[]; behavior?: string }
interface Cap extends Step { name: string; addEffects?: SkillEffect[] }
interface Path { name: string; t1: Step; t2: Step; cap: Cap }
type Def = [Path, Path, Path];

const P = (name: string, t1: Step | Mod, t2: Step | Mod, cap: Cap): Path => ({
  name, t1: 'field' in t1 ? { mods: [t1] } : t1, t2: 'field' in t2 ? { mods: [t2] } : t2, cap,
});
const C = (name: string, ...mods: Mod[]): Cap => ({ name, mods });
const fx = (name: string, effect: SkillEffect, ...mods: Mod[]): Cap => ({ name, mods, addEffects: [effect] });
const id = (key: string, step: Step | Mod): Step => ({ ...('field' in step ? { mods: [step] } : step), id: key });

const DEFS: Record<string, Def> = {
  // ---------------------------------------------------------------- Guerreiro
  w_cleave: [
    P('Lâmina Rubra', id('dmg', m('power', 0.1)), { mods: [m('power', 0.08), m('critBonus', 0.05)] }, C('Corte Executor', m('execute', 0.4))),
    P('Arco Largo', id('wide', m('aoe', 6)), { mods: [m('aoe', 6), m('mpCost', -0.1)] }, C('Ciclone de Aço', m('extraHit', 0.5))),
    P('Sangria', id('bleed', { mods: [m('dot', 0.15)], behavior: 'bleed' }), { mods: [m('dot', 0.12), m('lifesteal', 0.03)] }, C('Sede de Sangue', m('lifesteal', 0.1))),
  ],
  w_guard: [
    P('Postura', id('long', m('duration', 0.5)), m('cooldown', -1), C('Fortaleza Viva', m('shieldSelf', 1.2))),
    P('Contragolpe', id('reflect', { mods: [m('reflect', 0.1)], behavior: 'reflect' }), m('reflect', 0.1), { name: 'Espinhos de Prata', mods: [m('reflect', 0.3)], behavior: 'reflect' }),
    P('Recomposição', m('mpCost', -0.12), m('healSelf', 0.03), fx('Bastião Restaurador', { kind: 'regen', duration: 4, value: 0.15 })),
  ],
  w_warcry: [
    P('Brado Longo', m('effectDuration', 0.12), m('cooldown', -1.5), C('Couraça do Grito', m('shieldSelf', 0.8))),
    P('Ira', m('effectPower', 0.1), m('effectPower', 0.08), fx('Sede de Batalha', { kind: 'regen', duration: 6, value: 0.12 })),
    P('Fôlego', m('mpCost', -0.15), m('cooldown', -1), C('Segundo Vento', m('healSelf', 0.1))),
  ],
  w_charge: [
    P('Impacto', m('power', 0.1), m('critBonus', 0.06), C('Aríete', m('extraHit', 0.6))),
    P('Atordoar', m('effectDuration', 0.12), m('cooldown', -1), C('Choque', m('aoe', 25))),
    P('Ímpeto', m('range', 8), m('mpCost', -0.12), C('Avanço Protegido', m('shieldSelf', 1))),
  ],
  w_heavy: [
    P('Ruptura', m('power', 0.1), { mods: [m('power', 0.08), m('execute', 0.1)] }, fx('Esmagar Defesas', { kind: 'mark', duration: 4, value: 0.15 })),
    P('Golpe Rápido', m('cooldown', -0.6), m('mpCost', -0.12), C('Duplo Impacto', m('extraHit', 0.5))),
    P('Golpe Faminto', m('lifesteal', 0.03), m('bossBonus', 0.1), C('Ruína de Chefes', m('bossBonus', 0.35))),
  ],
  w_reprisal: [
    P('Retaliação', m('reflect', 0.08), m('effectDuration', 0.15), C('Ira Refletida', m('reflect', 0.4))),
    P('Prontidão', m('cooldown', -0.8), m('mpCost', -0.12), C('Postura Eterna', m('effectDuration', 0.5))),
    P('Reflexo Curativo', m('healSelf', 0.02), m('healSelf', 0.02), C('Sangue por Sangue', m('shieldSelf', 1))),
  ],
  w_taunt: [
    P('Voz de Ferro', m('effectDuration', 0.12), m('maxTargets', 1), C('Desafio Total', m('maxTargets', 3))),
    P('Ameaça', m('cooldown', -1), m('mpCost', -0.15), C('Provocação Protetora', m('shieldSelf', 1.2))),
    P('Intimidação', m('range', 8), m('healSelf', 0.02), fx('Medo', { kind: 'slow', duration: 3, value: 0.3 })),
  ],
  w_stance: [
    P('Postura Longa', m('effectDuration', 0.1), m('cooldown', -1.5), C('Muralha Eterna', m('effectDuration', 0.4))),
    P('Raízes', m('effectPower', 0.08), m('effectPower', 0.06), C('Bastião Vivo', m('healSelf', 0.12))),
    P('Economia', m('mpCost', -0.12), m('cooldown', -1), { name: 'Espinhos do Bastião', mods: [m('reflect', 0.3)], behavior: 'reflect' }),
  ],
  w_spear: [
    P('Perfurar', m('power', 0.1), m('critBonus', 0.06), C('Lança Fantasma', m('chain', 2))),
    P('Alcance', m('range', 6), m('cooldown', -0.6), C('Varredura de Haste', m('aoe', 24))),
    P('Golpe Preciso', m('execute', 0.08), m('bossBonus', 0.1), fx('Empalar', { kind: 'stun', duration: 1, value: 1 })),
  ],
  w_crush: [
    P('Peso', m('power', 0.1), m('aoe', 6), C('Terremoto de Aço', m('extraHit', 0.4))),
    P('Tontura', m('effectDuration', 0.15), m('cooldown', -1), fx('Abalo Sísmico', { kind: 'slow', duration: 3, value: 0.4 })),
    P('Fúria Pesada', m('mpCost', -0.12), m('lifesteal', 0.03), C('Golpe de Titã', m('bossBonus', 0.3))),
  ],
  // ---------------------------------------------------------------- Mago
  m_fireball: [
    P('Incinerar', id('dmg', m('power', 0.1)), id('cd', m('cooldown', -0.3)), C('Núcleo Solar', m('power', 0.25), m('execute', 0.15))),
    P('Combustão', id('area', m('aoe', 6)), id('mana', m('mpCost', -0.08)), { id: 'explode', name: 'Explosões Secundárias', mods: [m('secondary', 2)], behavior: 'secondary' }),
    P('Fogo Eterno', id('burn', { mods: [m('dot', 0.2)], behavior: 'burn' }), m('effectDuration', 0.25), C('Chama Perpétua', m('dot', 0.4))),
  ],
  m_frostnova: [
    P('Gelo Profundo', m('effectDuration', 0.12), m('cooldown', -0.8), C('Zero Absoluto', m('effectDuration', 0.5))),
    P('Onda Ampla', m('aoe', 6), m('range', 6), C('Avalanche', m('power', 0.6))),
    P('Escudo Gélido', m('mpCost', -0.1), m('shieldSelf', 0.4), C('Armadura de Gelo', m('shieldSelf', 1.5))),
  ],
  m_arcanebolt: [
    P('Poder Arcano', m('power', 0.1), m('critBonus', 0.05), C('Dardo Perfurante', m('chain', 2))),
    P('Fluxo', m('mpCost', -0.12), m('manaRefund', 0.3), C('Ciclo Arcano', m('manaRefund', 0.8))),
    P('Rajada', m('cooldown', -0.2), m('extraHit', 0.2), C('Dardo Gêmeo', m('extraHit', 0.6))),
  ],
  m_meteor: [
    P('Impacto Ígneo', m('power', 0.1), m('aoe', 6), fx('Cratera', { kind: 'burn', duration: 4, value: 0.15 })),
    P('Chuva de Brasas', m('cooldown', -1.5), m('mpCost', -0.1), C('Meteoros Gêmeos', m('extraHit', 0.5))),
    P('Cometa', m('bossBonus', 0.08), m('execute', 0.1), C('Estrela Cadente', m('critBonus', 0.3))),
  ],
  m_ice: [
    P('Lança Afiada', m('power', 0.1), m('critBonus', 0.06), C('Estilhaçar', m('execute', 0.4))),
    P('Congelamento', m('effectDuration', 0.12), m('cooldown', -0.6), fx('Prisão Glacial', { kind: 'slow', duration: 4, value: 0.5 })),
    P('Gelo Perfurante', m('range', 8), m('mpCost', -0.1), C('Lança Tripla', m('chain', 2))),
  ],
  m_earth: [
    P('Erupção', m('power', 0.1), m('aoe', 6), C('Fissura', m('extraHit', 0.4))),
    P('Tremor', m('effectDuration', 0.15), m('cooldown', -1), fx('Terra Viva', { kind: 'slow', duration: 3, value: 0.35 })),
    P('Rocha Protetora', m('mpCost', -0.1), m('shieldSelf', 0.3), C('Muralha de Pedra', m('shieldSelf', 1.2))),
  ],
  m_stoneguard: [
    P('Pedra Densa', m('effectPower', 0.08), m('effectPower', 0.06), C('Granito', m('effectPower', 0.3))),
    P('Pedra Ligeira', m('cooldown', -1), m('mpCost', -0.12), C('Fortaleza Rápida', m('cooldown', -3))),
    P('Pele de Lava', m('effectDuration', 0.1), m('healSelf', 0.03), fx('Espinhos de Pedra', { kind: 'guard', duration: 3, value: 0.25, reflect: 0.3 })),
  ],
  m_wind: [
    P('Gume do Vento', m('power', 0.1), m('critBonus', 0.05), C('Ciclone', m('maxTargets', 2))),
    P('Rajada Contínua', m('cooldown', -0.4), m('mpCost', -0.1), C('Vento Incessante', m('cdOnKill', 2.5))),
    P('Vendaval', m('range', 8), m('bossBonus', 0.08), fx('Corte do Vazio', { kind: 'slow', duration: 2, value: 0.4 })),
  ],
  m_storm: [
    P('Trovoada', m('power', 0.1), m('aoe', 8), C('Fúria dos Céus', m('extraHit', 0.4))),
    P('Nuvem Pesada', m('effectDuration', 0.12), m('effectPower', 0.1), fx('Tempestade Paralisante', { kind: 'stun', duration: 0.6, value: 1 })),
    P('Céu Aberto', m('cooldown', -1.2), m('mpCost', -0.1), C('Olho do Ciclone', m('cdOnKill', 3))),
  ],
  m_manashield: [
    P('Barreira Densa', m('effectPower', 0.08), m('effectPower', 0.06), C('Muralha Arcana', m('effectPower', 0.3))),
    P('Fluxo Protetor', m('cooldown', -1), m('mpCost', -0.12), fx('Recuperação Arcana', { kind: 'regen', duration: 5, value: 0.1 })),
    P('Escudo Reativo', m('effectDuration', 0.1), m('healSelf', 0.02), fx('Escudo Refletor', { kind: 'guard', duration: 3, value: 0.2, reflect: 0.5 })),
  ],
  // ---------------------------------------------------------------- Arqueiro
  a_multishot: [
    P('Flechas Afiadas', id('dmg', m('power', 0.1)), m('critBonus', 0.05), C('Rajada Mortal', m('execute', 0.3))),
    P('Mais Flechas', id('more', m('maxTargets', 1)), m('mpCost', -0.1), C('Leque de Flechas', m('maxTargets', 2))),
    P('Ritmo', m('cooldown', -0.4), m('lifesteal', 0.02), C('Rajada Sem Fim', m('cdOnKill', 2))),
  ],
  a_piercing: [
    P('Ponta de Aço', m('power', 0.1), m('bossBonus', 0.08), C('Matadora de Gigantes', m('bossBonus', 0.35))),
    P('Atravessar', m('range', 8), m('cooldown', -0.6), C('Flecha Transpassante', m('chain', 2))),
    P('Ponto Cego', m('critBonus', 0.04), m('execute', 0.08), fx('Ponto Fraco', { kind: 'mark', duration: 5, value: 0.15 })),
  ],
  a_evade: [
    P('Salto Longo', m('effectDuration', 0.12), m('cooldown', -1), C('Fantasma', m('effectPower', 0.4))),
    P('Cobertura', m('shieldSelf', 0.3), m('healSelf', 0.03), C('Recuo Protegido', m('shieldSelf', 1.2))),
    P('Contra-disparo', m('mpCost', -0.12), m('cooldown', -0.6), fx('Tiro em Fuga', { kind: 'attackUp', duration: 4, value: 0.2 })),
  ],
  a_rain: [
    P('Chuva Densa', m('power', 0.1), m('aoe', 8), C('Dilúvio de Aço', m('extraHit', 0.5))),
    P('Chuva Rápida', m('cooldown', -1.2), m('mpCost', -0.1), C('Tempestade de Flechas', m('cdOnKill', 2.5))),
    P('Pontas Farpadas', { mods: [m('dot', 0.1)], behavior: 'bleed' }, m('dot', 0.08), fx('Chão Cravejado', { kind: 'slow', duration: 3, value: 0.3 })),
  ],
  a_precision: [
    P('Mira', m('power', 0.1), m('critBonus', 0.06), C('Tiro na Cabeça', m('execute', 0.45))),
    P('Rapidez', m('cooldown', -0.4), m('mpCost', -0.12), C('Duplo Disparo', m('extraHit', 0.5))),
    P('Distância', m('range', 8), m('bossBonus', 0.08), C('Olho de Águia', m('critBonus', 0.25))),
  ],
  a_trap: [
    P('Espinhos', m('power', 0.1), m('aoe', 6), C('Armadilha Explosiva', m('aoe', 20), m('power', 0.3))),
    P('Mecanismo', m('cooldown', -1), m('effectDuration', 0.15), fx('Laço de Ferro', { kind: 'slow', duration: 4, value: 0.5 })),
    P('Veneno', { mods: [m('dot', 0.12)], behavior: 'bleed' }, m('dot', 0.1), C('Toxina', m('dot', 0.4))),
  ],
  a_mark: [
    P('Marca Profunda', m('effectPower', 0.08), m('effectDuration', 0.12), C('Presa Condenada', m('effectPower', 0.35))),
    P('Caça Rápida', m('cooldown', -1), m('mpCost', -0.15), fx('Marca do Predador', { kind: 'slow', duration: 4, value: 0.25 })),
    P('Faro', m('range', 10), m('healSelf', 0.02), fx('Sangue Exposto', { kind: 'bleed', duration: 5, value: 0.12 })),
  ],
  a_firearrow: [
    P('Brasa', m('power', 0.1), m('aoe', 6), C('Flecha Solar', m('extraHit', 0.4))),
    P('Queima Lenta', { mods: [m('dot', 0.1)], behavior: 'burn' }, m('effectDuration', 0.2), C('Incêndio', m('dot', 0.35))),
    P('Pavio Curto', m('cooldown', -0.6), m('mpCost', -0.1), { name: 'Chuva de Fagulhas', mods: [m('secondary', 2)], behavior: 'secondary' }),
  ],
  a_icearrow: [
    P('Gelo Cortante', m('power', 0.1), m('critBonus', 0.05), C('Estilhaço', m('execute', 0.35))),
    P('Frio', m('effectDuration', 0.15), m('effectPower', 0.1), fx('Congelamento Súbito', { kind: 'freeze', duration: 0.8, value: 1 })),
    P('Ventania', m('cooldown', -0.6), m('range', 8), C('Flecha Ricochete', m('chain', 2))),
  ],
  // ---------------------------------------------------------------- Healer
  h_heal: [
    P('Luz Forte', id('pow', m('power', 0.1)), m('cooldown', -0.4), C('Milagre Restaurador', m('power', 0.35))),
    P('Renovação', id('hot', { mods: [m('dot', 0.2)], behavior: 'regen' }), m('effectDuration', 0.2), C('Florescer Sagrado', m('dot', 0.4))),
    P('Luz Protetora', m('healShield', 0.1), m('mpCost', -0.12), { name: 'Graça Purificadora', mods: [m('healShield', 0.3)], behavior: 'cleanse' }),
  ],
  h_smite: [
    P('Clarão', id('dmg', m('power', 0.1)), m('aoe', 6), fx('Clarão Ofuscante', { kind: 'stun', duration: 0.6, value: 1 })),
    P('Contra Mortos', id('undead', m('vsUndead', 0.1)), m('execute', 0.1), C('Purgar', m('vsUndead', 0.4))),
    P('Luz Ofensiva', m('cooldown', -0.4), m('lifesteal', 0.03), C('Luz que Fere e Cura', m('lifesteal', 0.12))),
  ],
  h_barrier: [
    P('Égide Densa', m('effectPower', 0.08), m('effectPower', 0.06), C('Égide Sagrada', m('effectPower', 0.3))),
    P('Fé Rápida', m('cooldown', -1), m('mpCost', -0.12), C('Barreira Constante', m('cooldown', -3))),
    P('Retribuição', m('effectDuration', 0.1), m('healSelf', 0.03), fx('Espelho Divino', { kind: 'guard', duration: 3, value: 0.2, reflect: 0.5 })),
  ],
  h_judgment: [
    P('Sentença', m('power', 0.1), m('aoe', 8), C('Juízo Final', m('extraHit', 0.4))),
    P('Veredito Rápido', m('cooldown', -1.5), m('mpCost', -0.1), C('Tribunal', m('cdOnKill', 3))),
    P('Condenação', { mods: [m('dot', 0.1)], behavior: 'burn' }, m('vsUndead', 0.1), C('Chama Divina', m('dot', 0.35))),
  ],
  h_groupheal: [
    P('Graça Ampla', m('power', 0.1), m('cooldown', -0.8), C('Coro Celestial', m('power', 0.35))),
    P('Proteção Coletiva', m('healShield', 0.1), m('mpCost', -0.12), C('Escudo Coletivo', m('healShield', 0.35))),
    P('Purificação Serena', { mods: [m('dot', 0.12)], behavior: 'regen' }, m('effectDuration', 0.2), { name: 'Onda Purificadora', mods: [m('dot', 0.2)], behavior: 'cleanse' }),
  ],
  h_renew: [
    P('Seiva Viva', m('effectPower', 0.1), m('effectDuration', 0.12), C('Fonte Perene', m('effectPower', 0.4))),
    P('Brotar', m('cooldown', -1), m('mpCost', -0.12), C('Casca Viva', m('healShield', 0.25))),
    P('Raízes Profundas', m('power', 0.15), m('power', 0.1), fx('Árvore da Vida', { kind: 'guard', duration: 4, value: 0.15 })),
  ],
  h_purify: [
    P('Toque Puro', m('cooldown', -1.2), m('mpCost', -0.15), C('Pureza Constante', m('cooldown', -4))),
    P('Bênção Curativa', m('healSelf', 0.03), m('healSelf', 0.02), fx('Purificação Restauradora', { kind: 'regen', duration: 5, value: 0.15 })),
    P('Proteção Pura', m('shieldSelf', 0.3), m('shieldSelf', 0.2), fx('Imunidade Breve', { kind: 'guard', duration: 3, value: 0.25 })),
  ],
  h_bless: [
    P('Bênção Forte', m('effectPower', 0.1), m('effectPower', 0.08), C('Fervor', m('effectPower', 0.4))),
    P('Bênção Longa', m('effectDuration', 0.12), m('cooldown', -1.5), C('Aurora Perene', m('effectDuration', 0.5))),
    P('Bênção Protetora', m('mpCost', -0.12), m('healSelf', 0.02), C('Bênção Blindada', m('shieldSelf', 1))),
  ],
  h_bolt: [
    P('Dardo Ardente', m('power', 0.1), m('critBonus', 0.05), C('Dardo Penitente', m('chain', 2))),
    P('Fé Veloz', m('cooldown', -0.2), m('mpCost', -0.12), C('Fluxo Sagrado', m('manaRefund', 0.8))),
    P('Expiação', m('lifesteal', 0.02), m('vsUndead', 0.1), C('Lança Consagrada', m('execute', 0.35))),
  ],
  h_aegis: [
    P('Égide Forte', m('effectPower', 0.08), m('effectPower', 0.06), C('Bastião Sagrado', m('effectPower', 0.3))),
    P('Égide Ágil', m('cooldown', -1), m('mpCost', -0.12), C('Égide Contínua', m('cooldown', -3))),
    P('Égide Curativa', m('effectDuration', 0.1), m('healSelf', 0.02), fx('Égide Vital', { kind: 'regen', duration: 6, value: 0.12 })),
  ],
};

const LABEL: Record<string, [string, 'pct' | 'flat' | 's' | 'px' | 'int']> = {
  power: ['potência', 'pct'], cooldown: ['recarga', 's'], mpCost: ['custo de mana', 'pct'], range: ['alcance', 'px'], aoe: ['área', 'px'],
  duration: ['duração', 's'], maxTargets: ['alvos', 'int'], dot: ['dano ou cura contínua', 'pct'], secondary: ['explosões secundárias', 'int'],
  reflect: ['do dano bloqueado refletido', 'pct'], vsUndead: ['dano contra mortos-vivos', 'pct'], execute: ['dano contra alvos abaixo de 35% de vida', 'pct'],
  lifesteal: ['do dano vira vida', 'pct'], manaRefund: ['do custo devolvido ao derrotar', 'pct'], chain: ['saltos para inimigos próximos', 'int'],
  shieldSelf: ['escudo ao usar (× atributo)', 'flat'], healSelf: ['da vida máxima curada ao usar', 'pct'], healShield: ['da cura vira escudo', 'pct'],
  bossBonus: ['dano contra chefes', 'pct'], critBonus: ['chance de crítico', 'pct'], extraHit: ['segundo golpe (da potência)', 'pct'],
  cdOnKill: ['de recarga devolvida ao derrotar', 's'], effectDuration: ['duração dos efeitos', 'pct'], effectPower: ['força dos efeitos', 'pct'],
};
const BEHAVIOR: Record<string, string> = {
  bleed: 'Aplica sangramento.', burn: 'Aplica queimadura.', regen: 'A cura continua por alguns segundos.', secondary: 'Gera explosões secundárias.',
  reflect: 'Reflete o dano bloqueado.', cleanse: 'Também remove efeitos negativos.',
};
const EFFECT: Record<string, string> = {
  regen: 'regeneração', slow: 'lentidão', stun: 'atordoamento', freeze: 'congelamento', mark: 'marca (dano recebido maior)', burn: 'queimadura',
  bleed: 'sangramento', guard: 'guarda', attackUp: 'bônus de ataque', shield: 'escudo',
};

function describe(mods: Mod[], behavior?: string, addEffects?: SkillEffect[]): string {
  const parts = mods.map((x) => {
    const [label, kind] = LABEL[x.field] ?? [x.field, 'flat'];
    const sign = x.value < 0 ? '−' : '+';
    const abs = Math.abs(x.value);
    const n = kind === 'pct' ? `${Math.round(abs * 100)}%` : kind === 's' ? `${abs.toLocaleString('pt-BR')} s` : kind === 'px' ? `${abs}` : abs.toLocaleString('pt-BR');
    return `${sign}${n} ${label}`;
  });
  for (const e of addEffects ?? []) parts.push(`aplica ${EFFECT[e.kind] ?? e.kind}${'duration' in e ? ` por ${e.duration.toLocaleString('pt-BR')} s` : ''}`);
  const text = parts.length ? `${parts.join('; ')}.` : '';
  return behavior ? `${text} ${BEHAVIOR[behavior] ?? ''}`.trim() : text;
}

const PATH_IDS = ['a', 'b', 'c'] as const;
const out: Record<string, { paths: SkillPathDef[]; upgrades: SkillUpgradeDef[] }> = {};
const allSkills = Object.keys(skills);
for (const skillId of allSkills) {
  const def = DEFS[skillId];
  if (!def) throw new Error(`sem aprimoramentos: ${skillId}`);
  const paths: SkillPathDef[] = [];
  const upgrades: SkillUpgradeDef[] = [];
  def.forEach((path, i) => {
    const p = PATH_IDS[i];
    const caps = PATH_IDS.filter((other) => other !== p).map((other) => def[PATH_IDS.indexOf(other)].cap.id ?? `${other}3`);
    const ids = [path.t1.id ?? `${p}1`, path.t2.id ?? `${p}2`, path.cap.id ?? `${p}3`];
    paths.push({ id: p, name: path.name, description: `${describe(path.t1.mods)} Ápice: ${path.cap.name}.` });
    const steps: [Step, number, string, number | undefined][] = [[path.t1, 3, `${path.name} I`, undefined], [path.t2, 2, `${path.name} II`, 2], [path.cap, 1, path.cap.name, 5]];
    steps.forEach(([step, maxRank, name, mastery], t) => {
      const cap = t === 2 ? (step as Cap) : undefined;
      upgrades.push({
        id: ids[t],
        name,
        description: `${maxRank > 1 ? 'Por nível: ' : ''}${describe(step.mods, step.behavior, cap?.addEffects)}${cap ? ' Ápice: bloqueia os outros dois ápices desta habilidade.' : ''}`,
        maxRank,
        ...(t ? { requires: [ids[t - 1]] } : {}),
        mods: step.mods,
        ...(step.behavior ? { behavior: step.behavior } : {}),
        ...(cap?.addEffects ? { addEffects: cap.addEffects } : {}),
        path: p,
        tier: (t + 1) as 1 | 2 | 3,
        ...(mastery ? { mastery } : {}),
        ...(cap ? { exclusive: caps } : {}),
      } as SkillUpgradeDef);
    });
  });
  const seen = new Set<string>();
  for (const u of upgrades) {
    if (seen.has(u.id)) throw new Error(`${skillId}: id repetido ${u.id}`);
    seen.add(u.id);
  }
  out[skillId] = { paths, upgrades };
}
for (const key of Object.keys(DEFS)) if (!allSkills.includes(key)) throw new Error(`habilidade inexistente: ${key}`);
writeFileSync('src/game/data/skill-upgrades.json', `${JSON.stringify({ note: 'Gerado por tools/content/build-skill-upgrades.ts (npm run talents).', skills: out }, null, 1)}\n`);
console.log(`skill-upgrades.json: ${allSkills.length} habilidades, ${Object.values(out).reduce((s, x) => s + x.upgrades.length, 0)} aprimoramentos`);
