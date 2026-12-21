// Progressões independentes: nível, pontos de atributo/talento/habilidade,
// maestrias (habilidade e arma), proficiência de classe e Núcleo de Alma.

export const MAX_LEVEL = 100;
export const ATTR_POINTS_PER_LEVEL = 3;
/** 1 ponto de talento por nível e 1 extra a cada 10 níveis. */
export const TALENT_POINTS_PER_LEVEL = 1;
/** Pontos de habilidade: aprimoramentos das habilidades e árvore da classe. */
export const SKILL_POINTS_PER_LEVEL = 2;

export function xpToNext(level: number): number {
  const safeLevel = Number.isFinite(level) ? Math.min(MAX_LEVEL, Math.max(1, Math.trunc(level))) : 1;
  return Math.round(40 * Math.pow(safeLevel, 1.6) + 20);
}

export interface LevelState {
  level: number;
  xp: number;
  attrPoints: number;
  talentPoints: number;
  skillPoints: number;
}

/** Aplica XP e retorna quantos níveis foram ganhos (mutando o estado). */
export function gainXp(s: LevelState, amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (!Number.isFinite(s.level) || !Number.isFinite(s.xp) || s.level < 1 || s.xp < 0) return 0;
  s.xp += amount;
  let gained = 0;
  while (s.level < MAX_LEVEL && s.xp >= xpToNext(s.level)) {
    s.xp -= xpToNext(s.level);
    s.level++;
    gained++;
    s.attrPoints += ATTR_POINTS_PER_LEVEL;
    s.talentPoints += TALENT_POINTS_PER_LEVEL + (s.level % 10 === 0 ? 1 : 0);
    s.skillPoints += SKILL_POINTS_PER_LEVEL;
  }
  if (s.level >= MAX_LEVEL) s.xp = 0;
  return gained;
}

/** Maestria (habilidade, arma, proficiência de classe): nível a partir do XP acumulado. */
export function masteryLevel(xp: number): { level: number; into: number; need: number } {
  let level = 0, rest = Number.isFinite(xp) ? Math.max(0, xp) : 0;
  for (;;) {
    const need = Math.round(30 * Math.pow(level + 1, 1.45));
    if (rest < need || level >= 50) return { level, into: rest, need };
    rest -= need;
    level++;
  }
}

/** Núcleo de Alma: progressão permanente baseada em marcos. */
export const SOUL_SOURCES = {
  firstBossKill: 3,
  regionDiscovered: 1,
  achievement: 1,
  masteryMilestone: 1,
} as const;

export function soulLevel(points: number): number {
  return Number.isFinite(points) && points > 0 ? Math.floor(Math.sqrt(points) * Math.SQRT2) : 0;
}
