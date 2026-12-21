// Bônus especiais: efeitos que não são atributos e que o motor, a caçada e a
// economia leem diretamente. Talentos, árvore da classe, maestrias e Núcleo de
// Alma somam valores aqui; o resultado é limitado para não gerar mana infinita,
// invulnerabilidade, recargas negativas ou multiplicadores descontrolados.

export interface BonusDef {
  /** Limite superior do total somado de todas as fontes. */
  cap: number;
  /** Limite inferior (contrapartidas negativas). */
  min?: number;
  label: string;
  /** Valor exibido como número absoluto, não porcentagem. */
  flat?: string;
  integer?: boolean;
}

export const BONUS_DEFS = {
  physDamage: { cap: 2, label: 'dano físico' },
  magicDamage: { cap: 2, label: 'dano mágico' },
  aoeDamage: { cap: 1, label: 'dano em área' },
  singleDamage: { cap: 1.5, label: 'dano em alvo único' },
  basicDamage: { cap: 1.5, label: 'dano do ataque básico' },
  skillDamage: { cap: 1.5, label: 'dano de habilidades' },
  dotDamage: { cap: 1, label: 'dano de queimadura e sangramento' },
  bossDamage: { cap: 1, label: 'dano contra chefes' },
  eliteDamage: { cap: 1.5, label: 'dano contra elites' },
  executeDamage: { cap: 0.6, label: 'dano contra alvos abaixo de 35% de vida' },
  undeadDamage: { cap: 1, label: 'dano contra mortos-vivos' },
  elementalDamage: { cap: 1.5, label: 'dano elemental' },
  elementalReaction: { cap: 0.5, label: 'dano das reações elementais' },
  firstStrike: { cap: 1, label: 'dano do primeiro golpe em alvo com vida cheia' },
  frenzy: { cap: 0.04, label: 'velocidade de ataque por golpe seguido no mesmo alvo (até 5)' },
  lifeSteal: { cap: 0.12, label: 'do dano causado volta como vida' },
  sharedLifeSteal: { cap: 0.08, label: 'do dano causado cura o aliado mais ferido' },
  manaOnKill: { cap: 0.15, label: 'da mana máxima ao derrotar um inimigo' },
  hpOnKill: { cap: 0.1, label: 'da vida máxima ao derrotar um inimigo' },
  cdOnKill: { cap: 1.5, label: 'de recarga a menos ao derrotar um inimigo', flat: 's' },
  manaCost: { cap: 0.4, label: 'de custo de mana a menos' },
  healPower: { cap: 2, min: -0.5, label: 'cura realizada' },
  healTaken: { cap: 1, label: 'cura recebida' },
  shieldPower: { cap: 2, label: 'força dos escudos' },
  overhealShield: { cap: 0.3, label: 'da cura excedente vira escudo' },
  buffDuration: { cap: 1, label: 'duração de bênçãos, guardas e escudos' },
  ccDuration: { cap: 1, label: 'duração de atordoar, congelar, lentidão e provocação' },
  damageReduction: { cap: 0.3, label: 'de redução do dano recebido' },
  bossDamageTaken: { cap: 0.4, label: 'de redução do dano recebido de chefes' },
  lowHpGuard: { cap: 0.5, label: 'de redução do dano abaixo de 30% de vida' },
  manaShield: { cap: 0.5, label: 'do dano recebido é pago com mana' },
  thorns: { cap: 0.5, label: 'do dano corpo a corpo recebido é devolvido' },
  blockHeal: { cap: 0.05, label: 'da vida máxima ao bloquear' },
  counterChance: { cap: 0.5, label: 'de chance de contra-atacar ao bloquear' },
  waveShield: { cap: 0.5, label: 'da vida máxima como escudo no início de cada onda' },
  reviveSpeed: { cap: 0.6, label: 'do tempo para se reerguer a menos' },
  waveRecovery: { cap: 3, label: 'regeneração entre ondas' },
  rangeBonus: { cap: 40, label: 'de alcance', flat: ' px' },
  aoeRadius: { cap: 0.5, label: 'raio das áreas' },
  extraTargets: { cap: 2, label: 'alvo extra em habilidades de vários alvos', flat: '', integer: true },
  dropRarity: { cap: 1, label: 'chance de raridade maior nos drops' },
  materialFind: { cap: 1, label: 'chance de materiais' },
  challengeXp: { cap: 2, label: 'XP de elites e chefes' },
  challengeGold: { cap: 2, label: 'ouro de elites e chefes' },
  offlineHours: { cap: 8, label: 'no limite de progresso offline', flat: ' h' },
  streakGain: { cap: 0.05, label: 'XP e ouro a cada 10 min de caçada sem cair (até 10 vezes)' },
  proficiencyDamage: { cap: 0.25, label: 'dano por proficiência de classe' },
} satisfies Record<string, BonusDef>;

export type BonusKey = keyof typeof BONUS_DEFS;
export type Bonuses = Record<BonusKey, number>;
export const BONUS_KEYS = Object.keys(BONUS_DEFS) as BonusKey[];

export interface BonusMod {
  key: BonusKey;
  value: number;
}

export function zeroBonuses(): Bonuses {
  return Object.fromEntries(BONUS_KEYS.map((k) => [k, 0])) as Bonuses;
}

export function isBonusKey(key: string): key is BonusKey {
  return Object.hasOwn(BONUS_DEFS, key);
}

/** Soma e limita. Valores inválidos são descartados. */
export function sumBonuses(mods: readonly BonusMod[]): Bonuses {
  const out = zeroBonuses();
  for (const m of mods) {
    if (!isBonusKey(m.key) || !Number.isFinite(m.value)) continue;
    out[m.key] += m.value;
  }
  for (const k of BONUS_KEYS) {
    const def: BonusDef = BONUS_DEFS[k];
    const v = Math.min(def.cap, Math.max(def.min ?? -0.5, out[k]));
    out[k] = def.integer ? Math.floor(v) : v;
  }
  return out;
}

const fmt = (n: number, digits = 1) => (Math.round(n * 10 ** digits) / 10 ** digits).toLocaleString('pt-BR');

export function describeBonus(m: BonusMod): string {
  const def: BonusDef = BONUS_DEFS[m.key];
  const sign = m.value < 0 ? '−' : '+';
  const abs = Math.abs(m.value);
  if (def.flat !== undefined) return `${sign}${fmt(abs, 2)}${def.flat} ${def.label}`;
  return `${sign}${fmt(abs * 100)}% ${def.label}`;
}
