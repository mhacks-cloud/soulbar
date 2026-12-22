// Folha visual e catálogo da biblioteca de itens (gerados por `npm run ui`):
//   docs/items/galeria-itens.png   todos os ícones, por categoria, tipo, estágio e raridade
//   docs/ITEM_CATALOG.md           cada item do banco ligado ao seu recurso visual
// Os rótulos usam uma fonte bitmap 3x5 própria (sem fontes de terceiros).
import { mkdirSync, writeFileSync } from 'node:fs';
import { P } from '../sprites/palette';
import { savePng } from '../sprites/png';
import { Canvas, hex, type RGBA } from '../sprites/raster';
import itemsData from '../../src/game/data/items.json';
import stagesData from '../../src/game/data/stages.json';
import { ITEM_ART, ITEM_FAMILY, ITEM_TIERS, MATERIAL_ART, TIER_INFO, itemFrame, renderIcon, type ItemTier } from './item-art';

const FONT: Record<string, string> = {
  A: '.#.#.#####.##.#',
  B: '##.#.###.#.###.',
  C: '.###..#..#...##',
  D: '##.#.##.##.###.',
  E: '####..##.#..###',
  F: '####..##.#..#..',
  G: '.###..#.##.#.##',
  H: '#.##.#####.##.#',
  I: '###.#..#..#.###',
  J: '..#..#..##.#.#.',
  K: '#.##.###.#.##.#',
  L: '#..#..#..#..###',
  M: '#.########.##.#',
  N: '##.#.##.##.##.#',
  O: '.#.#.##.##.#.#.',
  P: '##.#.###.#..#..',
  Q: '.#.#.##.###..##',
  R: '##.#.###.#.##.#',
  S: '.###...#...###.',
  T: '###.#..#..#..#.',
  U: '#.##.##.##.####',
  V: '#.##.##.##.#.#.',
  W: '#.##.########.#',
  X: '#.##.#.#.#.##.#',
  Y: '#.##.#.#..#..#.',
  Z: '###..#.#.#..###',
  '0': '####.##.##.####',
  '1': '.#.##..#..#.###',
  '2': '##...#.#.#..###',
  '3': '##...#.#...###.',
  '4': '#.##.####..#..#',
  '5': '####..##...###.',
  '6': '.###..####.####',
  '7': '###..#.#..#..#.',
  '8': '####.#####.####',
  '9': '####.####..###.',
  '_': '............###',
  '-': '......###......',
  '.': '.............#.',
  ':': '....#.....#....',
  '/': '..#..#.#.#..#..',
  '+': '....#.###.#....',
  '(': '.#.#..#..#...#.',
  ')': '.#...#..#..#.#.',
  ',': '..........#.#..',
  '%': '#.#..#.#.#..#.#',
};

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

export function text(c: Canvas, s: string, x: number, y: number, col: RGBA, k = 2) {
  let cx = x;
  for (const ch of plain(s)) {
    const g = FONT[ch];
    if (g) for (let i = 0; i < 15; i++) if (g[i] === '#') c.rect(cx + (i % 3) * k, y + Math.floor(i / 3) * k, k, k, col);
    cx += 4 * k;
  }
  return cx;
}

const RARITY_COLOR = Object.fromEntries(itemsData.rarities.map((r) => [r.id, hex(r.color)])) as Record<string, RGBA>;
const CELL_BG = hex('#120c0f');
const CELL_EDGE = hex('#4a444a');

function cell(c: Canvas, icon: Canvas, x: number, y: number, edge: RGBA, k = 4) {
  const s = 16 * k + 8;
  c.rect(x, y, s, s, P.ink);
  c.rect(x + 1, y + 1, s - 2, s - 2, edge);
  c.rect(x + 3, y + 3, s - 6, s - 6, CELL_BG);
  c.blit(icon.scaled(k), x + 4, y + 4);
}

const CLASS_NAME: Record<string, string> = { warrior: 'Guerreiro', mage: 'Mago', archer: 'Arqueiro', healer: 'Curandeiro' };
const SLOT_NAME = Object.fromEntries(itemsData.slots.map((s) => [s.id, s.name])) as Record<string, string>;
const SECTIONS: { title: string; slots: string[] }[] = [
  { title: 'Armas', slots: ['mainHand'] },
  { title: 'Secundarias e escudos', slots: ['offHand'] },
  { title: 'Armaduras', slots: ['head', 'chest', 'hands', 'legs', 'feet'] },
  { title: 'Acessorios', slots: ['neck', 'ring1', 'ring2', 'artifact'] },
];
type Base = (typeof itemsData.bases)[number] & { minLevel?: number; classes?: string[] };
const BASES = itemsData.bases as Base[];
const classesOf = (b: Base) => (b.classes?.length ? b.classes.map((c) => CLASS_NAME[c] ?? c).join(', ') : 'Todas');

function materials(): string[] {
  const set = new Set<string>();
  for (const st of Object.values(stagesData.stages) as { materials: string[] }[]) for (const m of st.materials) set.add(m);
  return [...set];
}

const MATERIAL_NAME: Record<string, string> = { cinza_profana: 'Cinza Profana', osso_rachado: 'Osso Rachado', seiva_negra: 'Seiva Negra' };

function gallery(): Canvas {
  const LABEL = 300, COL = 84, M = 16, ROW = 82, HEAD = 30;
  const W = M * 2 + LABEL + COL * 4;
  const rows = BASES.length + materials().length + 3;
  const H = M * 2 + 70 + (SECTIONS.length + 2) * HEAD + rows * ROW;
  const c = new Canvas(W, H);
  c.rect(0, 0, W, H, hex('#1b1316'));
  text(c, 'SOULBAR - biblioteca de itens', M, M, P.white0, 3);
  text(c, `${BASES.length} bases x 4 estagios + ${materials().length} materiais - icones 16x16 ampliados 4x`, M, M + 22, P.silver2, 2);
  let y = M + 48;
  ITEM_TIERS.forEach((t, i) => {
    text(c, t === 'l' ? 'Lendario' : TIER_INFO[t].name.slice(0, 8), M + LABEL + i * COL, y, P.crimson3, 2);
    text(c, t === 'l' ? 'rar. lend+' : t === 't3' ? 'nv 20+' : t === 't2' ? 'nv 10-19' : 'nv 1-9', M + LABEL + i * COL, y + 12, P.silver2, 2);
  });
  y += 30;
  for (const sec of SECTIONS) {
    c.rect(M, y + HEAD - 8, W - M * 2, 1, P.crimson1);
    text(c, sec.title, M, y + 6, P.white0, 2);
    y += HEAD;
    for (const slot of sec.slots) for (const b of BASES.filter((x) => x.slot === slot)) {
      text(c, b.name, M, y + 14, P.white0, 2);
      text(c, b.id, M, y + 30, P.silver2, 2);
      text(c, `${ITEM_FAMILY[b.id]}`, M, y + 46, P.gold1, 2);
      text(c, `${classesOf(b)}`, M, y + 62, P.silver3, 2);
      ITEM_TIERS.forEach((t, i) => cell(c, renderIcon(ITEM_ART[b.id][t]), M + LABEL + i * COL, y, t === 'l' ? RARITY_COLOR.legendary : CELL_EDGE));
      y += ROW;
    }
  }
  c.rect(M, y + HEAD - 8, W - M * 2, 1, P.crimson1);
  text(c, 'Materiais (sem nivel)', M, y + 6, P.white0, 2);
  y += HEAD;
  for (const m of materials()) {
    text(c, MATERIAL_NAME[m] ?? m, M, y + 14, P.white0, 2);
    text(c, m, M, y + 30, P.silver2, 2);
    cell(c, renderIcon(MATERIAL_ART[m]), M + LABEL, y, CELL_EDGE);
    y += ROW;
  }
  c.rect(M, y + HEAD - 8, W - M * 2, 1, P.crimson1);
  text(c, 'Raridades: a moldura muda, o desenho nao', M, y + 6, P.white0, 2);
  y += HEAD;
  const show: [string, ItemTier, string[]][] = [
    ['rusted_blade', 't2', ['common', 'uncommon', 'rare', 'epic']],
    ['rusted_blade', 'l', ['legendary', 'profane', 'ancestral']],
    ['crimson_charm', 't3', ['common', 'uncommon', 'rare', 'epic']],
  ];
  for (const [base, tier, rars] of show) {
    text(c, `${BASES.find((b) => b.id === base)!.name}`, M, y + 14, P.white0, 2);
    text(c, `estagio ${tier}`, M, y + 30, P.silver2, 2);
    rars.forEach((r, i) => {
      cell(c, renderIcon(ITEM_ART[base][tier]), M + LABEL + i * COL, y, RARITY_COLOR[r]);
      text(c, itemsData.rarities.find((x) => x.id === r)!.name.slice(0, 9), M + LABEL + i * COL, y + 74, RARITY_COLOR[r], 1);
    });
    y += ROW;
  }
  return c;
}

function catalog(): string {
  const drops = itemsData.drops as Record<string, { base: string; chance: number }[]>;
  const dropText = (id: string) => Object.entries(drops).flatMap(([st, list]) => list.filter((d) => d.base === id).map((d) => `${st} (${(d.chance * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%)`)).join(', ') || '—';
  const pct = (n: number, t: number) => `${n}/${t}`;
  const lines: string[] = [
    '# Catálogo de itens e recursos visuais',
    '',
    '> Gerado por `npm run ui` (`tools/ui/gallery.ts`). Não edite à mão.',
    '',
    `Cobertura: **${pct(BASES.filter((b) => ITEM_TIERS.every((t) => ITEM_ART[b.id]?.[t])).length, BASES.length)} bases** com os quatro estágios, **${pct(materials().filter((m) => MATERIAL_ART[m]).length, materials().length)} materiais**. Folha visual: [docs/items/galeria-itens.png](items/galeria-itens.png).`,
    '',
    'Todos os ícones têm 16x16 px (área útil 14x14 com contorno), ficam no atlas `public/assets/ui.png` e são identificados por ID em `public/assets/ui.json` (`frames` e o manifesto `items`).',
    '',
    '## Estágios visuais',
    '',
    '| Estágio | Quadro | Quando aparece |',
    '|---|---|---|',
    ...ITEM_TIERS.map((t) => `| ${TIER_INFO[t].name} | \`item_<id>_${t}\` | ${TIER_INFO[t].rule} |`),
    '',
    'A raridade continua na moldura e na cor do nome; o estágio só troca o desenho. Raridades: ' +
      itemsData.rarities.map((r) => `${r.name} (\`${r.id}\`)`).join(', ') + '.',
    '',
  ];
  for (const sec of SECTIONS) {
    lines.push(`## ${sec.title === 'Secundarias e escudos' ? 'Secundárias e escudos' : sec.title === 'Acessorios' ? 'Acessórios' : sec.title}`, '');
    lines.push('| ID | Nome | Tipo | Slot | Arma (motor) | Nível mín. | Classes | Cai em | Quadros |', '|---|---|---|---|---|---|---|---|---|');
    for (const slot of sec.slots) for (const b of BASES.filter((x) => x.slot === slot)) {
      const weapon = (b as { weapon?: { id: string } }).weapon?.id ?? '—';
      lines.push(`| \`${b.id}\` | ${b.name} | ${ITEM_FAMILY[b.id]} | ${SLOT_NAME[b.slot]} | ${weapon === '—' ? '—' : `\`${weapon}\``} | ${b.minLevel ?? 1} | ${classesOf(b)} | ${dropText(b.id)} | ${ITEM_TIERS.map((t) => `\`${itemFrame(b.id, t)}\``).join(' ')} |`);
    }
    lines.push('');
  }
  lines.push('## Materiais', '', '| ID | Nome | Estágios onde cai | Quadro |', '|---|---|---|---|');
  for (const m of materials()) {
    const where = (Object.values(stagesData.stages) as { id: string; materials: string[] }[]).filter((s) => s.materials.includes(m)).map((s) => s.id).join(', ');
    lines.push(`| \`${m}\` | ${MATERIAL_NAME[m] ?? m} | ${where} | \`mat_${m}\` |`);
  }
  lines.push('', '## Silhuetas dos slots vazios', '', 'Cada slot vazio mostra `sil_<slot>`, o contorno do desenho inicial da base típica do slot, em cinza-escuro. Um slot com silhueta está **vazio** (nenhum item equipado); não é falha de carregamento.', '');
  return `${lines.join('\n')}\n`;
}

export function writeItemDocs() {
  mkdirSync('docs/items', { recursive: true });
  savePng(gallery(), 'docs/items/galeria-itens.png');
  writeFileSync('docs/ITEM_CATALOG.md', catalog());
}
