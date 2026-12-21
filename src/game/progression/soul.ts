// Núcleo de Alma: progressão permanente, independente de nível, talentos,
// habilidades, maestrias e equipamentos. Pontos vêm de marcos (primeiro chefe
// de cada estágio, regiões descobertas e conquistas); cada marco tem uma chave
// única em `soul.milestones`, então nenhuma recompensa se repete. Não existe
// renascimento: nada é apagado para evoluir o Núcleo.
import { RARITIES, SKILLS, SOUL } from '../data';
import type { ClassId, ItemInstance, StatMod } from '../types';
import type { BonusMod } from './bonuses';
import { masteryLevel } from './leveling';
import type { SkillProgress } from './skills';

export const FACET_COST = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5];

export interface SoulState {
  points: number;
  milestones: string[];
  facets: Record<string, number>;
}

export function facetRank(soul: SoulState, id: string): number {
  const r = soul.facets[id];
  return Number.isInteger(r) && r > 0 ? Math.min(SOUL.maxRank, r) : 0;
}

export function spentSoulPoints(soul: SoulState): number {
  let sum = 0;
  for (const f of SOUL.facets) for (let i = 0; i < facetRank(soul, f.id); i++) sum += FACET_COST[i];
  return sum;
}

export function availableSoulPoints(soul: SoulState): number {
  return Math.max(0, Math.floor(soul.points) - spentSoulPoints(soul));
}

export function canRaiseFacet(soul: SoulState, id: string): { ok: boolean; reason?: string; cost?: number } {
  if (!SOUL.facets.some((f) => f.id === id)) return { ok: false, reason: 'Faceta inexistente' };
  const rank = facetRank(soul, id);
  if (rank >= SOUL.maxRank) return { ok: false, reason: 'Faceta completa' };
  const cost = FACET_COST[rank];
  if (availableSoulPoints(soul) < cost) return { ok: false, reason: `Requer ${cost} ponto(s) de Alma`, cost };
  return { ok: true, cost };
}

export function soulEffects(soul: SoulState): { mods: StatMod[]; bonuses: BonusMod[] } {
  const mods: StatMod[] = [];
  const bonuses: BonusMod[] = [];
  for (const f of SOUL.facets) {
    const r = facetRank(soul, f.id);
    if (!r) continue;
    for (const m of f.perRank.mods) mods.push({ ...m, value: m.value * r });
    for (const b of f.perRank.bonuses ?? []) bonuses.push({ key: b.key, value: b.value * r });
    for (const seal of f.seals) {
      if (r < seal.rank) continue;
      mods.push(...seal.mods);
      bonuses.push(...(seal.bonuses ?? []));
    }
  }
  return { mods, bonuses };
}

export interface AchievementInput {
  classId: ClassId | null;
  level: number;
  gold: number;
  classProficiency: number;
  weaponMastery: Record<string, number>;
  skills: Record<string, SkillProgress>;
  talents: Record<string, number>;
  items: ItemInstance[];
  stats: { kills: number; bossKills: number };
  autoSold: number;
  keystones: number;
  specRecognized: boolean;
  hybrid: boolean;
  flawlessBoss: boolean;
}

export interface Earned { key: string; points: number; name: string }

const RARE = new Set(RARITIES.slice(RARITIES.findIndex((x) => x.id === 'legendary')).map((r) => r.id));

/** Conquistas ainda não registradas. Pura: quem chama grava as chaves. */
export function pendingAchievements(input: AchievementInput, milestones: readonly string[]): Earned[] {
  const have = new Set(milestones);
  const out: Earned[] = [];
  const add = (key: string, points: number, name: string) => {
    if (!have.has(key)) {
      have.add(key);
      out.push({ key, points, name });
    }
  };
  for (const a of SOUL.achievements) {
    const v = a.value ?? 0;
    switch (a.kind) {
      case 'level': if (input.level >= v) add(a.id, a.points, a.name); break;
      case 'kills': if (input.stats.kills >= v) add(a.id, a.points, a.name); break;
      case 'bossKills': if (input.stats.bossKills >= v) add(a.id, a.points, a.name); break;
      case 'proficiency': if (masteryLevel(input.classProficiency).level >= v) add(a.id, a.points, a.name); break;
      case 'weaponMastery':
        for (const [w, xp] of Object.entries(input.weaponMastery)) if (masteryLevel(xp).level >= v) add(`${a.id}:${w}`, a.points, `${a.name} (${w})`);
        break;
      case 'skillMastery':
        for (const [id, p] of Object.entries(input.skills)) {
          if (masteryLevel(p.masteryXp).level >= v) add(`${a.id}:${id}`, a.points, `${a.name}: ${SKILLS[id]?.name ?? id}`);
        }
        break;
      case 'keystone': if (input.keystones > 0) add(a.id, a.points, a.name); break;
      case 'spec': if (input.specRecognized) add(a.id, a.points, a.name); break;
      case 'hybrid': if (input.hybrid) add(a.id, a.points, a.name); break;
      case 'capstone':
        if (Object.entries(input.skills).some(([id, p]) => SKILLS[id]?.upgrades.some((u) => u.tier === 3 && (p.upgrades[u.id] ?? 0) > 0))) add(a.id, a.points, a.name);
        break;
      case 'allSkills':
        if (input.classId && Object.values(SKILLS).filter((s) => s.classId === input.classId).every((s) => input.skills[s.id])) add(a.id, a.points, a.name);
        break;
      case 'gold': if (input.gold >= v) add(a.id, a.points, a.name); break;
      case 'legendary': if (input.items.some((i) => RARE.has(i.rarity))) add(a.id, a.points, a.name); break;
      case 'flawless': if (input.flawlessBoss) add(a.id, a.points, a.name); break;
      case 'autoLoot': if (input.autoSold >= v) add(a.id, a.points, a.name); break;
    }
  }
  return out;
}
