// Estágio visual de um item (biblioteca de ícones, tools/ui/item-art.ts).
// Sem dependências: usado pelo jogo e pelo gerador de ícones.
export const ITEM_TIERS = ['t1', 't2', 't3', 'l'] as const;
export type ItemTier = (typeof ITEM_TIERS)[number];

export const TIER_INFO: Record<ItemTier, { name: string; rule: string }> = {
  t1: { name: 'Inicial', rule: 'nível 1 a 9' },
  t2: { name: 'Intermediário', rule: 'nível 10 a 19' },
  t3: { name: 'Avançado', rule: 'nível 20 ou mais' },
  l: { name: 'Lendário', rule: 'raridade Lendária, Profana ou Ancestral' },
};

const TOP_RARITIES = new Set(['legendary', 'profane', 'ancestral']);

/** Lendário pela raridade; os demais pelo nível do item. */
export function itemTierFor(level: number, rarity: string): ItemTier {
  if (TOP_RARITIES.has(rarity)) return 'l';
  if (level >= 20) return 't3';
  if (level >= 10) return 't2';
  return 't1';
}

/** Nome do quadro no atlas da interface (ui.json). */
export const itemFrame = (base: string, tier: ItemTier) => `item_${base}_${tier}`;
