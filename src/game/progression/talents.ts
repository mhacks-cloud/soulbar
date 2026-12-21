// Regras da árvore geral de talentos (compartilhada entre as classes).
//
// Invariantes que toda distribuição válida respeita:
// - o Núcleo (`root`) tem exatamente 1 ponto;
// - todo talento investido está ligado ao Núcleo por talentos investidos;
// - nenhum nível passa do máximo e nenhum valor é negativo ou fracionário;
// - requisitos de categoria e nível continuam valendo depois de qualquer remoção;
// - talentos exclusivos nunca coexistem.
import { TALENTS } from '../data';
import type { StatConvert, StatMod, TalentCategory, TalentNode } from '../types';
import type { BonusMod } from './bonuses';

export const ROOT_TALENT = 'root';
const byId = new Map(TALENTS.map((t) => [t.id, t]));
const adjacency = new Map<string, string[]>();
for (const t of TALENTS) {
  for (const l of t.links) {
    adjacency.set(t.id, [...(adjacency.get(t.id) ?? []), l]);
    adjacency.set(l, [...(adjacency.get(l) ?? []), t.id]);
  }
}

export type TalentAlloc = Record<string, number>;
export interface Check { ok: boolean; reason?: string }

export function talentNode(id: string): TalentNode | undefined {
  return byId.get(id);
}

/** Vizinhos (as conexões valem nos dois sentidos). */
export function neighbors(id: string): string[] {
  return adjacency.get(id) ?? [];
}

/** Pontos de talento ganhos até o nível: 1 por nível e 1 extra a cada 10 níveis. */
export function talentPointsTotal(level: number): number {
  const lv = Math.max(1, Math.min(100, Math.floor(Number.isFinite(level) ? level : 1)));
  return lv + Math.floor(lv / 10);
}

const rankOf = (alloc: TalentAlloc, id: string) => {
  const r = alloc[id];
  return Number.isInteger(r) && r > 0 ? r : 0;
};

export function categoryPoints(alloc: TalentAlloc, category: TalentCategory, except?: string): number {
  let sum = 0;
  for (const id of Object.keys(alloc)) {
    const n = byId.get(id);
    if (n && n.category === category && id !== except) sum += n.cost * rankOf(alloc, id);
  }
  return sum;
}

export function spentTalentPoints(alloc: TalentAlloc): number {
  let sum = 0;
  for (const id of Object.keys(alloc)) sum += (byId.get(id)?.cost ?? 0) * rankOf(alloc, id);
  return sum;
}

function requirementsMet(alloc: TalentAlloc, n: TalentNode, level: number): Check {
  const req = n.requires;
  if (!req) return { ok: true };
  if (req.level && level < req.level) return { ok: false, reason: `Requer nível ${req.level}` };
  if (req.categoryPoints && categoryPoints(alloc, n.category, n.id) < req.categoryPoints) {
    return { ok: false, reason: `Requer ${req.categoryPoints} pontos nesta ramificação` };
  }
  for (const other of req.nodes ?? []) if (rankOf(alloc, other) < 1) return { ok: false, reason: `Requer ${byId.get(other)?.name ?? other}` };
  return { ok: true };
}

function exclusiveTaken(alloc: TalentAlloc, n: TalentNode): TalentNode | undefined {
  for (const other of n.exclusive ?? []) if (rankOf(alloc, other) > 0) return byId.get(other);
  return undefined;
}

export function canAllocate(alloc: TalentAlloc, id: string, points: number, level = 100): Check {
  const node = byId.get(id);
  if (!node) return { ok: false, reason: 'Talento inexistente' };
  const rank = rankOf(alloc, id);
  if (rank >= node.maxRank) return { ok: false, reason: 'Nível máximo' };
  if (!Number.isFinite(points) || points < node.cost) return { ok: false, reason: 'Pontos insuficientes' };
  if (node.start) return { ok: true };
  if (rankOf(alloc, ROOT_TALENT) < 1) return { ok: false, reason: 'Desperte o Núcleo primeiro' };
  if (rank === 0 && !neighbors(id).some((nb) => rankOf(alloc, nb) > 0)) return { ok: false, reason: 'Precisa de um talento conectado' };
  const taken = exclusiveTaken(alloc, node);
  if (taken) return { ok: false, reason: `Não combina com ${taken.name}` };
  return requirementsMet(alloc, node, level);
}

/** Talentos investidos que chegam ao Núcleo por outros talentos investidos. */
function connected(alloc: TalentAlloc): Set<string> {
  const seen = new Set<string>();
  if (rankOf(alloc, ROOT_TALENT) < 1) return seen;
  const queue = [ROOT_TALENT];
  seen.add(ROOT_TALENT);
  while (queue.length) {
    const id = queue.pop()!;
    for (const nb of neighbors(id)) {
      if (!seen.has(nb) && rankOf(alloc, nb) > 0) {
        seen.add(nb);
        queue.push(nb);
      }
    }
  }
  return seen;
}

/** Confere a distribuição inteira. `points` é o total ganho, para impedir duplicação. */
export function validateAllocation(alloc: TalentAlloc, level: number, totalPoints = talentPointsTotal(level)): Check {
  if (rankOf(alloc, ROOT_TALENT) !== 1 && Object.keys(alloc).some((id) => rankOf(alloc, id) > 0)) return { ok: false, reason: 'Núcleo ausente' };
  const linked = connected(alloc);
  for (const [id, r] of Object.entries(alloc)) {
    if (r === 0) continue;
    const n = byId.get(id);
    if (!n) return { ok: false, reason: `Talento inexistente: ${id}` };
    if (!Number.isInteger(r) || r < 0 || r > n.maxRank) return { ok: false, reason: `Nível inválido em ${n.name}` };
    if (!linked.has(id)) return { ok: false, reason: `${n.name} ficaria desconectado do Núcleo` };
    const req = requirementsMet(alloc, n, level);
    if (!req.ok) return { ok: false, reason: `${n.name}: ${req.reason}` };
    const taken = exclusiveTaken(alloc, n);
    if (taken) return { ok: false, reason: `${n.name} não combina com ${taken.name}` };
  }
  if (spentTalentPoints(alloc) > totalPoints) return { ok: false, reason: 'Mais pontos investidos do que o personagem possui' };
  return { ok: true };
}

/** Remove um nível sem quebrar dependências: quem sustenta outros talentos só sai depois deles. */
export function canRemove(alloc: TalentAlloc, id: string, level: number): Check {
  const n = byId.get(id);
  if (!n) return { ok: false, reason: 'Talento inexistente' };
  if (n.start) return { ok: false, reason: 'O Núcleo não pode ser removido' };
  if (rankOf(alloc, id) < 1) return { ok: false, reason: 'Nenhum ponto neste talento' };
  const next = { ...alloc, [id]: rankOf(alloc, id) - 1 };
  if (next[id] === 0) delete next[id];
  const check = validateAllocation(next, level, Infinity);
  return check.ok ? check : { ok: false, reason: `Remova antes os talentos que dependem deste (${check.reason})` };
}

export interface TalentEffects {
  mods: StatMod[];
  bonuses: BonusMod[];
  converts: StatConvert[];
}

export function talentEffects(alloc: TalentAlloc): TalentEffects {
  const out: TalentEffects = { mods: [], bonuses: [], converts: [] };
  for (const id of Object.keys(alloc)) {
    const n = byId.get(id);
    const rank = n ? Math.min(n.maxRank, rankOf(alloc, id)) : 0;
    if (!n || rank <= 0) continue;
    for (const m of n.mods) out.mods.push({ ...m, value: m.value * rank });
    for (const b of n.bonuses ?? []) out.bonuses.push({ key: b.key, value: b.value * rank });
    for (const c of n.converts ?? []) out.converts.push({ ...c, ratio: c.ratio * rank });
  }
  return out;
}

export function talentMods(alloc: TalentAlloc): StatMod[] {
  return talentEffects(alloc).mods;
}

/** Ouro para devolver pontos na Área de Descanso: barato no começo e proporcional depois. */
export function respecCost(points: number, level: number): number {
  if (!Number.isFinite(points) || points <= 0) return 0;
  const lv = Math.max(1, Math.min(100, Math.floor(level)));
  return Math.ceil(points * (5 + 1.5 * lv));
}

/** Caminho mais curto (em pontos) dos talentos investidos até o alvo, para destacar a rota na árvore. */
export function pathTo(alloc: TalentAlloc, target: string): string[] {
  if (!byId.has(target)) return [];
  if (rankOf(alloc, target) > 0) return [];
  const start = [...connected(alloc)];
  if (!start.length) start.push(ROOT_TALENT);
  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  const open: string[] = [];
  for (const id of start) {
    dist.set(id, 0);
    open.push(id);
  }
  while (open.length) {
    open.sort((a, b) => dist.get(b)! - dist.get(a)!);
    const id = open.pop()!;
    if (id === target) break;
    for (const nb of neighbors(id)) {
      if (rankOf(alloc, nb) > 0) continue;
      const d = dist.get(id)! + (byId.get(nb)?.cost ?? 1);
      if (d < (dist.get(nb) ?? Infinity)) {
        dist.set(nb, d);
        prev.set(nb, id);
        if (!open.includes(nb)) open.push(nb);
      }
    }
  }
  const path: string[] = [];
  for (let cur: string | undefined = target; cur && rankOf(alloc, cur) === 0 && !(cur === ROOT_TALENT && !prev.has(cur)); cur = prev.get(cur)) {
    path.unshift(cur);
    if (cur === ROOT_TALENT) break;
  }
  return prev.has(target) || target === ROOT_TALENT ? path : [];
}

/** Remove talentos desconhecidos ou inválidos (saves antigos). Os pontos voltam pelo total do nível. */
export function sanitizeTalents(alloc: Record<string, unknown> | undefined): TalentAlloc {
  const clean: TalentAlloc = {};
  for (const [id, raw] of Object.entries(alloc ?? {})) {
    const n = byId.get(id);
    const r = typeof raw === 'number' && Number.isFinite(raw) ? Math.floor(raw) : 0;
    if (!n || r <= 0) continue;
    clean[id] = Math.min(n.maxRank, r);
  }
  if (Object.keys(clean).length) clean[ROOT_TALENT] = 1;
  // desconectados ou sem requisito saem até a distribuição ficar válida
  for (let guard = 0; guard < 300; guard++) {
    const linked = connected(clean);
    const bad = Object.keys(clean).find((id) => {
      const n = byId.get(id)!;
      return !linked.has(id) || !requirementsMet(clean, n, 100).ok || !!exclusiveTaken(clean, n);
    });
    if (!bad) break;
    delete clean[bad];
  }
  return clean;
}
