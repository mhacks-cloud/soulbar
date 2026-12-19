// Regras da árvore geral de talentos (compartilhada entre classes).
import { TALENTS } from '../data';
import type { StatMod, TalentNode } from '../types';

const byId = new Map(TALENTS.map((t) => [t.id, t]));

export function talentNode(id: string): TalentNode | undefined {
  return byId.get(id);
}

/** Vizinhos (conexões são bidirecionais). */
export function neighbors(id: string, nodes: TalentNode[] = TALENTS): string[] {
  const n = nodes.find((t) => t.id === id);
  const out = new Set(n?.links ?? []);
  for (const t of nodes) if (t.links.includes(id)) out.add(t.id);
  return [...out];
}

export function canAllocate(alloc: Record<string, number>, id: string, points: number, nodes: TalentNode[] = TALENTS): { ok: boolean; reason?: string } {
  const node = nodes.find((t) => t.id === id);
  if (!node) return { ok: false, reason: 'Talento inexistente' };
  const rank = alloc[id] ?? 0;
  if (rank >= node.maxRank) return { ok: false, reason: 'Nível máximo' };
  const cost = node.cost ?? 1;
  if (points < cost) return { ok: false, reason: 'Pontos insuficientes' };
  if (node.start) return { ok: true };
  const reachable = neighbors(id, nodes).some((nb) => (alloc[nb] ?? 0) > 0);
  if (!reachable) return { ok: false, reason: 'Precisa de um talento conectado' };
  return { ok: true };
}

export function talentMods(alloc: Record<string, number>, nodes: TalentNode[] = TALENTS): StatMod[] {
  const out: StatMod[] = [];
  for (const [id, rank] of Object.entries(alloc)) {
    const n = nodes.find((t) => t.id === id);
    if (!n || rank <= 0) continue;
    for (const m of n.mods) out.push({ ...m, value: m.value * rank });
  }
  return out;
}

export function spentTalentPoints(alloc: Record<string, number>, nodes: TalentNode[] = TALENTS) {
  return Object.entries(alloc).reduce((s, [id, r]) => s + (nodes.find((t) => t.id === id)?.cost ?? 1) * r, 0);
}
