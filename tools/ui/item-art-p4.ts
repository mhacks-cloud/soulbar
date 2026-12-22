// Ícones das bases e materiais da Fase 4 (Mundo do Caos 1.1–1.9). As grades 14×14
// são desenhadas por código com os caracteres da paleta de item-art.ts e saem no
// mesmo formato de ITEM_ART; cada estágio muda a silhueta, não só a cor.
//   t1 madeira e ferro · t2 aço trabalhado · t3 metal sombrio e carmesim · l prata, ouro e carmesim
import type { ItemTier } from '../../src/app/ui/itemTier';

type Grid = string[][];
const N = 14;
const grid = (): Grid => Array.from({ length: N }, () => Array<string>(N).fill('.'));
function put(g: Grid, x: number, y: number, ch: string) {
  x = Math.round(x); y = Math.round(y);
  if (x >= 0 && y >= 0 && x < N && y < N) g[y][x] = ch;
}
function line(g: Grid, x0: number, y0: number, x1: number, y1: number, ch: string) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    put(g, x0, y0, ch);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
const rect = (g: Grid, x: number, y: number, w: number, h: number, ch: string) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j, ch); };
function disc(g: Grid, cx: number, cy: number, r: number, ch: string) {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= (r + 0.3) ** 2) put(g, x, y, ch);
}
/** Recorta as bordas vazias (renderIcon centraliza a grade). */
function rows(g: Grid): string[] {
  const used = (r: string[]) => r.some((c) => c !== '.');
  let top = 0, bottom = N - 1, left = 0, right = N - 1;
  while (top < N && !used(g[top])) top++;
  while (bottom > top && !used(g[bottom])) bottom--;
  const col = (x: number) => g.some((r) => r[x] !== '.');
  while (left < N && !col(left)) left++;
  while (right > left && !col(right)) right--;
  return g.slice(top, bottom + 1).map((r) => r.slice(left, right + 1).join(''));
}

/** Cores por estágio: metal claro, metal escuro, detalhe, cabo. */
const MAT: Record<ItemTier, { hi: string; lo: string; acc: string; grip: string }> = {
  t1: { hi: 'a', lo: 'z', acc: 'A', grip: 'U' },
  t2: { hi: 'L', lo: 'k', acc: 'S', grip: 'v' },
  t3: { hi: 'K', lo: 'I', acc: 'x', grip: 'i' },
  l: { hi: 's', lo: 'S', acc: 'G', grip: 'R' },
};
const rank = { t1: 0, t2: 1, t3: 2, l: 3 } as const;

// ------------------------------------------------------------ armas

function woodsmanAxe(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  line(g, 2, 13, 9, 3, t === 't1' ? 'u' : m.grip); line(g, 3, 13, 10, 3, 'V');
  if (r === 0) { rect(g, 8, 1, 4, 4, m.hi); put(g, 12, 2, m.lo); put(g, 12, 3, m.lo); }
  if (r === 1) { rect(g, 8, 0, 3, 6, m.hi); line(g, 11, 0, 13, 2, m.lo); line(g, 11, 5, 13, 3, m.lo); line(g, 13, 2, 13, 3, m.lo); put(g, 9, 2, 'S'); }
  if (r >= 2) {
    rect(g, 8, 1, 3, 4, m.hi);
    line(g, 11, 0, 13, 0, m.lo); line(g, 11, 5, 13, 6, m.lo); line(g, 13, 0, 13, 6, m.acc); rect(g, 11, 1, 2, 4, m.hi);
    line(g, 7, 1, 5, 0, m.lo); line(g, 7, 4, 5, 5, m.lo); line(g, 5, 0, 5, 5, m.acc);
  }
  if (r === 3) { put(g, 10, 0, 'G'); put(g, 9, 2, 'r'); put(g, 1, 13, 'G'); put(g, 9, 6, 'G'); }
  return rows(g);
}

function boneWand(t: ItemTier) {
  const g = grid(), r = rank[t];
  line(g, 3, 12, 9, 5, r === 2 ? 'i' : 'W'); line(g, 4, 12, 9, 6, r === 2 ? 'I' : 'Y');
  if (r >= 1) { put(g, 5, 10, 'g'); put(g, 6, 10, 'g'); }
  if (r === 0) { disc(g, 10, 4, 1.5, 'Y'); put(g, 10, 4, 'w'); }
  if (r === 1) { disc(g, 10, 3, 2, 'Y'); put(g, 9, 3, 'X'); put(g, 11, 3, 'X'); put(g, 10, 5, 'W'); }
  if (r >= 2) {
    disc(g, 10, 3, 2.5, 'Y'); put(g, 9, 3, 'X'); put(g, 11, 3, 'X'); line(g, 9, 5, 11, 5, 'W');
    put(g, 9, 3, r === 3 ? 'p' : 'r'); put(g, 11, 3, r === 3 ? 'p' : 'r');
    if (r === 2) { line(g, 8, 1, 7, 0, 'I'); line(g, 12, 1, 13, 0, 'I'); put(g, 7, 8, 'x'); }
  }
  if (r === 3) { line(g, 8, 0, 12, 0, 'G'); put(g, 8, 1, 'G'); put(g, 10, 0, 'g'); put(g, 12, 1, 'G'); put(g, 13, 3, 'F'); put(g, 7, 2, 'F'); put(g, 3, 13, 'G'); }
  return rows(g);
}

function hunterCrossbow(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  const wood = t === 't1' ? 'u' : m.grip;
  // coronha em diagonal, com a soleira larga embaixo
  line(g, 2, 12, 9, 5, wood); line(g, 3, 12, 10, 5, 'V'); rect(g, 1, 11, 2, 3, wood);
  // arco curto perpendicular e corda em triângulo até o gatilho
  const s = 2 + Math.round(r * 0.7);
  const a = { x: 9 - s, y: 4 - s }, b = { x: 9 + s + 1, y: 4 + s + 1 };
  line(g, 9, 4, a.x, a.y, m.hi); line(g, 10, 5, b.x, b.y, m.hi);
  put(g, a.x - 1, a.y + 1, m.lo); put(g, b.x + 1, b.y - 1, m.lo);
  line(g, a.x, a.y + 1, 6, 8, 'W'); line(g, b.x - 1, b.y, 6, 8, 'W');
  line(g, 10, 3, 12, 1, 'k'); put(g, 13, 0, 'S');
  if (r >= 1) { put(g, 4, 10, m.acc); put(g, 5, 10, m.acc); }
  if (r >= 2) { put(g, a.x - 1, a.y, m.acc); put(g, b.x, b.y + 1, m.acc); }
  if (r === 3) { put(g, 9, 4, 'p'); put(g, 0, 13, 'G'); put(g, 1, 10, 'G'); }
  return rows(g);
}

function towerShield(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  const w = 8 + (r >= 2 ? 1 : 0), x0 = Math.floor((N - w) / 2);
  rect(g, x0, 1, w, 11, t === 't1' ? 'U' : m.lo);
  rect(g, x0 + 1, 2, w - 2, 9, t === 't1' ? 'u' : m.hi);
  line(g, x0 + 1, 12, x0 + w - 2, 12, t === 't1' ? 'U' : m.lo); put(g, x0 + Math.floor(w / 2), 13, m.lo);
  if (r === 0) for (let k = 1; k < w - 1; k += 2) line(g, x0 + k, 2, x0 + k, 10, 'U');
  if (r >= 1) { disc(g, x0 + w / 2 - 0.5, 6, 1.5, m.acc); line(g, x0 + w / 2 - 0.5, 2, x0 + w / 2 - 0.5, 10, m.lo); put(g, x0 - 1, 6, m.lo); put(g, x0 + w, 6, m.lo); }
  if (r >= 2) { put(g, x0 - 1, 3, m.lo); put(g, x0 + w, 3, m.lo); put(g, x0 - 1, 8, m.lo); put(g, x0 + w, 8, m.lo); put(g, x0 + Math.floor(w / 2), 0, m.lo); }
  if (r === 3) { line(g, x0, 1, x0 + w - 1, 1, 'G'); put(g, x0 - 2, 1, 'G'); put(g, x0 + w + 1, 1, 'G'); put(g, x0 + Math.floor(w / 2) - 1, 6, 'p'); }
  return rows(g);
}

function skinningKnife(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  const len = 5 + r;
  line(g, 3, 11, 5, 9, t === 't1' ? 'U' : m.grip); line(g, 4, 11, 5, 10, 'V');
  line(g, 6, 8, 6 + len - 1, 9 - len, m.hi); line(g, 7, 8, 6 + len, 9 - len, m.lo);
  if (r >= 1) line(g, 4, 7, 7, 10, m.acc);
  if (r === 2) for (let k = 0; k < len; k += 2) put(g, 8 + k, 8 - k, 'I');
  if (r === 3) { put(g, 2, 12, 'G'); put(g, 5, 8, 'p'); put(g, 6 + len, 8 - len, 'G'); line(g, 3, 6, 8, 11, 'G'); }
  return rows(g);
}

function votiveLantern(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  line(g, 5, 0, 8, 0, m.lo); put(g, 4, 1, m.lo); put(g, 9, 1, m.lo);
  rect(g, 4, 3, 6, 2, m.lo);
  rect(g, 4, 5, 6, 6, m.lo); rect(g, 5, 6, 4, 4, t === 't3' ? 'x' : 'F'); rect(g, 6, 7, 2, 2, t === 't3' ? 'p' : 'y');
  rect(g, 3, 11, 8, 2, m.lo);
  if (r >= 1) { line(g, 6, 5, 6, 10, m.hi); line(g, 7, 5, 7, 10, m.hi); put(g, 6, 7, 'F'); put(g, 7, 8, 'y'); put(g, 3, 7, m.lo); put(g, 10, 7, m.lo); }
  if (r >= 2) { put(g, 3, 4, m.acc); put(g, 10, 4, m.acc); put(g, 2, 12, m.lo); put(g, 11, 12, m.lo); put(g, 6, 13, m.lo); put(g, 7, 13, m.lo); }
  if (r === 3) { line(g, 2, 2, 2, 7, 'G'); line(g, 11, 2, 11, 7, 'G'); put(g, 6, 2, 'G'); put(g, 7, 2, 'G'); put(g, 1, 4, 'F'); put(g, 12, 4, 'F'); }
  return rows(g);
}

function crimsonGreatsword(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  line(g, 4, 9, 12, 1, m.hi); line(g, 5, 9, 13, 1, m.lo); line(g, 4, 8, 11, 1, m.hi);
  if (r >= 1) line(g, 5, 8, 11, 2, t === 't2' ? 'S' : 'x');
  line(g, 1, 12, 3, 10, t === 't1' ? 'U' : m.grip); put(g, 0, 13, m.acc);
  if (r === 0) line(g, 2, 8, 5, 11, 'z');
  else line(g, 1, 7, 6, 12, m.acc);
  if (r >= 2) { put(g, 8, 3, 'I'); put(g, 10, 3, 'I'); put(g, 7, 6, 'I'); put(g, 13, 0, m.acc); }
  if (r === 3) { put(g, 0, 6, 'G'); put(g, 7, 13, 'G'); put(g, 3, 11, 'p'); line(g, 6, 7, 12, 1, 'p'); }
  return rows(g);
}

function crimsonOrb(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  const orb = r === 0 ? 'Q' : 'x';
  disc(g, 6.5, 5.5, 3.5 + (r >= 2 ? 0.5 : 0), r === 0 ? 'J' : 'R');
  disc(g, 6.5, 5.5, 2.5, orb); put(g, 5, 4, r === 0 ? 'j' : 'p'); put(g, 6, 3, 'w');
  rect(g, 4, 10, 6, 2, m.lo); rect(g, 5, 12, 4, 1, m.hi);
  if (r >= 1) { put(g, 2, 9, m.hi); put(g, 11, 9, m.hi); line(g, 3, 10, 2, 9, m.hi); line(g, 10, 10, 11, 9, m.hi); }
  if (r >= 2) { line(g, 2, 9, 1, 5, m.lo); line(g, 11, 9, 12, 5, m.lo); put(g, 6, 13, m.lo); put(g, 7, 13, m.lo); }
  if (r === 3) { put(g, 6, 0, 'G'); put(g, 7, 0, 'G'); put(g, 2, 2, 'G'); put(g, 11, 2, 'G'); put(g, 1, 5, 'G'); put(g, 12, 5, 'G'); }
  return rows(g);
}

function hornRecurve(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  const horn = t === 't1' ? 'W' : t === 't2' ? 'Y' : t === 't3' ? 'I' : 's';
  // arco recurvo: duas curvas com as pontas voltadas para fora
  line(g, 4, 1, 6, 3, horn); line(g, 6, 3, 7, 6, horn); line(g, 7, 7, 6, 10, horn); line(g, 6, 10, 4, 12, horn);
  put(g, 3, 0, horn); put(g, 3, 13, horn);
  rect(g, 7, 6, 2, 2, t === 't1' ? 'U' : m.grip);
  line(g, 3, 1, 3, 12, 'W');
  if (r >= 1) { put(g, 2, 0, m.hi); put(g, 2, 13, m.hi); }
  if (r >= 2) { put(g, 8, 3, m.acc); put(g, 8, 10, m.acc); put(g, 7, 2, m.lo); put(g, 7, 11, m.lo); }
  if (r === 3) { put(g, 1, 0, 'G'); put(g, 1, 13, 'G'); put(g, 9, 6, 'p'); put(g, 9, 7, 'G'); put(g, 10, 2, 'G'); put(g, 10, 11, 'G'); }
  return rows(g);
}

function holyCenser(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  const metal = t === 't1' ? 'A' : t === 'l' ? 'g' : m.hi;
  line(g, 2, 0, 6, 4, 'k'); for (let k = 0; k < 5; k += 2) put(g, 2 + k, k, 'S');
  disc(g, 8, 8, 3.5, t === 'l' ? 'h' : m.lo); disc(g, 8, 8, 2.5, metal);
  put(g, 7, 7, 'F'); put(g, 9, 9, 'F');
  rect(g, 7, 4, 3, 1, m.lo);
  if (r >= 1) { put(g, 8, 8, 'y'); put(g, 6, 9, 'X'); put(g, 10, 7, 'X'); put(g, 8, 3, m.lo); }
  if (r >= 2) { put(g, 4, 8, m.acc); put(g, 12, 8, m.acc); put(g, 8, 12, m.acc); }
  if (r === 3) { put(g, 11, 3, 'j'); put(g, 12, 2, 'J'); put(g, 13, 4, 'j'); put(g, 10, 1, 'J'); put(g, 8, 13, 'G'); }
  return rows(g);
}

function profaneHalberd(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  line(g, 1, 13, 10, 4, t === 't1' ? 'u' : m.grip);
  line(g, 10, 4, 13, 1, m.hi);
  rect(g, 9, 2, 2, 4, m.hi); line(g, 7, 1, 8, 3, m.lo); line(g, 7, 1, 7, 6, m.hi);
  if (r >= 1) { line(g, 11, 6, 12, 7, m.lo); put(g, 12, 8, m.lo); }
  if (r >= 2) { line(g, 6, 0, 5, 3, m.acc); line(g, 5, 3, 6, 6, m.acc); put(g, 13, 0, m.acc); }
  if (r === 3) { put(g, 8, 4, 'p'); put(g, 4, 10, 'G'); put(g, 5, 9, 'G'); put(g, 0, 13, 'G'); }
  return rows(g);
}

function abyssScepter(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  line(g, 2, 12, 8, 6, t === 't1' ? 'i' : m.grip); line(g, 3, 12, 8, 7, 'I');
  disc(g, 10, 4, 1.5 + r * 0.4, '3'); disc(g, 10, 4, 1 + r * 0.3, '2'); put(g, 10, 4, '1');
  if (r >= 1) { put(g, 8, 2, m.hi); put(g, 12, 6, m.hi); }
  if (r >= 2) { line(g, 7, 1, 8, 2, m.lo); line(g, 12, 6, 13, 7, m.lo); line(g, 10, 0, 10, 1, m.lo); line(g, 13, 4, 13, 4, m.lo); }
  if (r === 3) { put(g, 7, 0, 'G'); put(g, 13, 1, 'G'); put(g, 6, 4, '1'); put(g, 10, 8, '1'); put(g, 2, 13, 'G'); put(g, 5, 9, 'G'); }
  return rows(g);
}

// ------------------------------------------------------------ armaduras

function hunterLeather(t: ItemTier) {
  const g = grid(), r = rank[t];
  const body = t === 't3' ? 'I' : t === 'l' ? 'R' : 'U', light = t === 't3' ? 'i' : t === 'l' ? 'x' : 'u';
  rect(g, 3, 3, 8, 9, body); rect(g, 4, 4, 6, 7, light);
  rect(g, 1, 3, 2, 4, body); rect(g, 11, 3, 2, 4, body);
  line(g, 5, 2, 8, 2, body); line(g, 6, 3, 7, 4, 'X');
  line(g, 3, 9, 10, 9, t === 'l' ? 'g' : 'V');
  if (r >= 1) { put(g, 5, 5, 'S'); put(g, 8, 5, 'S'); put(g, 5, 7, 'S'); put(g, 8, 7, 'S'); put(g, 7, 9, 'k'); }
  if (r >= 1) { rect(g, 11, 9, 2, 2, 'V'); put(g, 11, 9, 'v'); }
  if (r >= 2) { rect(g, 0, 2, 3, 2, 'K'); rect(g, 11, 2, 3, 2, 'K'); }
  if (r === 3) { line(g, 4, 1, 9, 1, 'W'); put(g, 3, 2, 'W'); put(g, 10, 2, 'W'); put(g, 7, 9, 'G'); }
  rect(g, 4, 12, 6, 1, body);
  return rows(g);
}

function cryptPlate(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  rect(g, 3, 3, 8, 8, m.lo); rect(g, 4, 4, 6, 6, m.hi);
  line(g, 7, 4, 7, 9, m.lo); line(g, 3, 11, 10, 11, m.lo); rect(g, 4, 12, 6, 1, m.hi);
  disc(g, 2, 3.5, 1.5 + (r >= 1 ? 0.5 : 0), m.lo); disc(g, 11, 3.5, 1.5 + (r >= 1 ? 0.5 : 0), m.lo);
  if (r >= 1) { put(g, 2, 3, m.hi); put(g, 11, 3, m.hi); line(g, 4, 7, 9, 7, m.acc); }
  if (r >= 2) { put(g, 1, 0, m.lo); put(g, 12, 0, m.lo); put(g, 1, 1, m.lo); put(g, 12, 1, m.lo); put(g, 6, 6, 'x'); put(g, 7, 6, 'x'); }
  if (r === 3) { line(g, 4, 2, 9, 2, 'G'); put(g, 0, 2, 'G'); put(g, 13, 2, 'G'); put(g, 7, 6, 'p'); put(g, 6, 12, 'G'); }
  return rows(g);
}

function cultistRobe(t: ItemTier) {
  const g = grid(), r = rank[t];
  const cloth = t === 't1' ? 'A' : t === 't2' ? 'R' : t === 't3' ? 'i' : 'q', trim = t === 't1' ? 'z' : t === 't2' ? 'x' : t === 't3' ? 'R' : 'G';
  for (let y = 2; y < 13; y++) { const w = 3 + Math.floor((y - 2) / 2); line(g, 7 - w, y, 6 + w, y, cloth); }
  line(g, 6, 2, 6, 12, trim); line(g, 7, 2, 7, 12, trim);
  line(g, 5, 1, 8, 1, cloth);
  line(g, 2, 12, 11, 12, trim);
  if (r >= 1) { line(g, 3, 7, 10, 7, t === 'l' ? 'g' : 'h'); put(g, 1, 7, cloth); put(g, 12, 7, cloth); }
  if (r >= 2) { line(g, 4, 0, 9, 0, cloth); put(g, 3, 1, cloth); put(g, 10, 1, cloth); put(g, 6, 1, 'X'); put(g, 7, 1, 'X'); }
  if (r === 3) { put(g, 0, 12, 'G'); put(g, 13, 12, 'G'); put(g, 6, 4, 'p'); put(g, 7, 4, 'p'); line(g, 1, 13, 12, 13, 'g'); }
  return rows(g);
}

function blackironHelm(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  disc(g, 6.5, 7, 4.5, m.lo); disc(g, 6.5, 6.5, 3.5, m.hi);
  rect(g, 2, 7, 10, 1, m.lo);
  if (r === 0) rect(g, 3, 8, 8, 4, '.');
  if (r >= 1) { rect(g, 3, 8, 8, 4, m.lo); rect(g, 4, 8, 6, 1, 'X'); line(g, 6, 8, 6, 11, m.hi); line(g, 7, 8, 7, 11, m.hi); }
  if (r === 2) { line(g, 3, 4, 0, 1, m.acc); line(g, 10, 4, 13, 1, m.acc); put(g, 5, 8, 'r'); put(g, 8, 8, 'r'); }
  if (r === 3) { line(g, 3, 3, 1, 0, 'W'); line(g, 10, 3, 12, 0, 'W'); line(g, 4, 2, 9, 2, 'G'); put(g, 6, 1, 'G'); put(g, 7, 1, 'p'); put(g, 5, 8, 'p'); put(g, 8, 8, 'p'); }
  return rows(g);
}

function ritualCirclet(t: ItemTier) {
  const g = grid(), r = rank[t];
  const band = t === 't1' ? 'S' : t === 't2' ? 'L' : t === 't3' ? 'K' : 'g';
  line(g, 1, 8, 12, 8, band); line(g, 1, 9, 12, 9, band); put(g, 0, 7, band); put(g, 13, 7, band);
  line(g, 2, 10, 11, 10, t === 'l' ? 'h' : 'k');
  if (r >= 1) { disc(g, 6.5, 7, 1.2, 'x'); put(g, 6, 6, 'p'); }
  if (r >= 2) { line(g, 3, 7, 3, 5, band); line(g, 10, 7, 10, 5, band); line(g, 6, 5, 6, 3, band); line(g, 7, 5, 7, 3, band); }
  if (r === 3) { put(g, 3, 4, 'r'); put(g, 10, 4, 'r'); put(g, 6, 2, 'G'); put(g, 7, 2, 'G'); put(g, 6, 0, 'F'); put(g, 1, 4, 'F'); put(g, 12, 4, 'F'); }
  return rows(g);
}

function profaneGauntlets(t: ItemTier) {
  const g = grid(), m = MAT[t], r = rank[t];
  rect(g, 3, 7, 7, 6, m.lo); rect(g, 4, 8, 5, 4, m.hi);
  rect(g, 3, 3, 6, 4, m.lo);
  for (let k = 0; k < 4; k++) line(g, 3 + k * 2, 3, 3 + k * 2, 1, m.hi);
  line(g, 9, 6, 11, 4, m.lo);
  if (r >= 1) { line(g, 3, 5, 8, 5, m.acc); line(g, 3, 9, 9, 9, m.lo); put(g, 2, 12, m.lo); put(g, 10, 12, m.lo); }
  if (r >= 2) { for (let k = 0; k < 4; k++) put(g, 3 + k * 2, 0, m.acc); put(g, 2, 8, m.lo); put(g, 10, 8, m.lo); }
  if (r === 3) { put(g, 6, 10, 'p'); put(g, 1, 7, 'G'); put(g, 11, 7, 'G'); line(g, 3, 13, 9, 13, 'G'); }
  return rows(g);
}

// ------------------------------------------------------------ acessórios

function boneTalisman(t: ItemTier) {
  const g = grid(), r = rank[t];
  const cord = t === 'l' ? 'g' : 'U';
  line(g, 1, 0, 6, 6, cord); line(g, 12, 0, 7, 6, cord);
  if (r === 0) { line(g, 6, 7, 6, 11, 'Y'); put(g, 5, 7, 'W'); put(g, 7, 7, 'W'); put(g, 5, 11, 'W'); put(g, 7, 11, 'W'); }
  if (r === 1) { line(g, 5, 7, 4, 11, 'Y'); line(g, 7, 7, 8, 11, 'Y'); line(g, 6, 7, 6, 12, 'W'); put(g, 6, 13, 'Y'); }
  if (r >= 2) {
    disc(g, 6.5, 9, 2.5, 'Y'); rect(g, 5, 11, 4, 2, 'W');
    put(g, 5, 9, r === 3 ? 'p' : 'X'); put(g, 8, 9, r === 3 ? 'p' : 'X'); put(g, 6, 12, 'X');
  }
  if (r === 3) { disc(g, 6.5, 9, 3.5, 'g'); disc(g, 6.5, 9, 2.5, 'Y'); put(g, 5, 9, 'p'); put(g, 8, 9, 'p'); rect(g, 5, 12, 4, 1, 'W'); put(g, 6, 13, 'G'); }
  return rows(g);
}

function chaosCrystal(t: ItemTier) {
  const g = grid(), r = rank[t];
  const shard = (x: number, h: number, a: string, b: string) => { for (let y = 0; y < h; y++) { const w = y < 2 ? y : Math.max(1, Math.round((h - y) / 3)); line(g, x - w, 12 - h + y + 1, x + w, 12 - h + y + 1, y % 3 ? a : b); } };
  shard(7, 9 + (r >= 2 ? 1 : 0), r === 0 ? 'Q' : 'x', r === 0 ? 'J' : 'p');
  if (r >= 1) shard(4, 5, 'R', 'x');
  if (r >= 2) shard(10, 6, 'q', 'R');
  if (r === 3) { line(g, 2, 13, 11, 13, 'g'); put(g, 1, 12, 'G'); put(g, 12, 12, 'G'); put(g, 7, 0, 'F'); put(g, 3, 3, 'F'); put(g, 11, 4, 'F'); }
  else line(g, 3, 13, 10, 13, r >= 2 ? 'I' : 'z');
  return rows(g);
}

// ------------------------------------------------------------ materiais (estágio único)

function material(draw: (g: Grid) => void) { const g = grid(); draw(g); return rows(g); }
export const P4_MATERIAL_ART: Record<string, string[]> = {
  casca_retorcida: material((g) => { rect(g, 3, 3, 7, 8, 'D'); line(g, 4, 3, 4, 10, 'd'); line(g, 7, 4, 7, 10, 'd'); put(g, 9, 2, 'n'); put(g, 10, 3, 'N'); put(g, 2, 11, 'D'); }),
  pano_funebre: material((g) => { for (let y = 3; y < 11; y++) line(g, 2 + (y % 2), y, 10 - (y % 3 === 0 ? 1 : 0), y, y % 2 ? 'A' : 'z'); put(g, 4, 11, 'A'); put(g, 8, 11, 'z'); }),
  pena_agourenta: material((g) => { line(g, 3, 11, 10, 2, 'a'); for (let k = 0; k < 7; k++) { put(g, 4 + k, 9 - k, 'i'); put(g, 5 + k, 10 - k, 'I'); put(g, 3 + k, 8 - k, 'I'); } }),
  po_de_tumba: material((g) => { for (let y = 8; y < 12; y++) line(g, 6 - (y - 7), y, 7 + (y - 7), y, y === 8 ? 't' : 'T'); put(g, 5, 9, 'j'); put(g, 8, 10, 'j'); put(g, 7, 6, 'J'); put(g, 4, 5, 'J'); }),
  trapo_pestilento: material((g) => { rect(g, 3, 3, 8, 8, 'Y'); for (let y = 3; y < 11; y += 2) put(g, 3 + (y % 4), y, '.'); disc(g, 6, 6, 1.5, 'n'); put(g, 9, 9, 'N'); put(g, 4, 9, 'R'); }),
  palha_maldita: material((g) => { for (let k = 0; k < 5; k++) line(g, 3 + k * 2, 11, 5 + k, 2, k % 2 ? 'h' : 'g'); line(g, 4, 8, 10, 8, 'R'); put(g, 7, 2, 'r'); }),
  cristal_carmesim: material((g) => { for (let y = 1; y < 12; y++) { const w = y < 3 ? y - 1 : y > 9 ? 12 - y : 2; line(g, 7 - w, y, 7 + w, y, y % 3 ? 'x' : 'r'); } put(g, 6, 4, 'p'); put(g, 4, 12, 'R'); put(g, 9, 12, 'R'); }),
  sangue_coagulado: material((g) => { disc(g, 6.5, 8, 3.5, 'R'); disc(g, 6, 7, 2, 'x'); put(g, 5, 6, 'p'); line(g, 6, 2, 6, 4, 'R'); put(g, 6, 1, 'x'); }),
  cera_funeraria: material((g) => { rect(g, 4, 5, 5, 7, 'Y'); line(g, 4, 5, 4, 8, 'W'); put(g, 8, 6, 'W'); line(g, 6, 3, 6, 4, 'I'); put(g, 6, 2, 'f'); put(g, 6, 1, 'F'); rect(g, 3, 12, 7, 1, 'W'); }),
  elo_partido: material((g) => { disc(g, 6, 7, 4, 'k'); disc(g, 6, 7, 2.5, '.'); rect(g, 9, 6, 2, 3, '.'); put(g, 10, 5, 'L'); put(g, 10, 9, 'L'); put(g, 3, 5, 'L'); }),
  aco_profano: material((g) => { for (let y = 4; y < 10; y++) line(g, 2 + (y - 4) / 2, y, 11 - (y - 4) / 2, y, y < 6 ? 'K' : 'I'); line(g, 3, 5, 10, 5, 'S'); put(g, 6, 7, 'x'); }),
  insignia_profana: material((g) => { for (let y = 2; y < 12; y++) { const w = y < 8 ? 4 : 11 - y; line(g, 7 - w, y, 6 + w, y, 'I'); } for (let y = 3; y < 10; y++) { const w = y < 8 ? 3 : 10 - y; line(g, 7 - w, y, 6 + w, y, 'R'); } line(g, 6, 4, 6, 8, 'x'); line(g, 7, 4, 7, 8, 'x'); line(g, 4, 5, 9, 5, 'x'); }),
  fragmento_abissal: material((g) => { line(g, 4, 11, 9, 2, '2'); line(g, 5, 11, 10, 3, '3'); line(g, 3, 10, 8, 2, '2'); line(g, 4, 10, 8, 3, '1'); put(g, 9, 1, '1'); put(g, 10, 12, '3'); }),
  essencia_vazia: material((g) => { rect(g, 5, 1, 4, 2, 'U'); rect(g, 6, 3, 2, 2, 'J'); disc(g, 6.5, 8, 3.5, 'J'); disc(g, 6.5, 8.5, 2.5, '3'); put(g, 5, 8, '1'); put(g, 7, 9, '2'); }),
  brasa_do_trono: material((g) => { disc(g, 6.5, 8, 3.5, 'i'); disc(g, 6.5, 8, 2.5, 'E'); put(g, 6, 7, 'f'); put(g, 7, 8, 'F'); put(g, 4, 3, 'e'); put(g, 9, 2, 'f'); put(g, 7, 4, 'e'); }),
  estilhaco_coroa: material((g) => { line(g, 2, 9, 11, 9, 'g'); line(g, 2, 10, 11, 10, 'h'); line(g, 2, 9, 3, 4, 'g'); line(g, 6, 9, 7, 3, 'g'); line(g, 10, 9, 11, 5, 'g'); put(g, 7, 2, 'p'); put(g, 3, 3, 'r'); put(g, 12, 11, 'h'); put(g, 1, 11, 'G'); }),
};

const FAMILY: Record<string, [string, (t: ItemTier) => string[]]> = {
  woodsman_axe: ['Machado', woodsmanAxe],
  bone_wand: ['Varinha', boneWand],
  hunter_leather: ['Armadura leve', hunterLeather],
  hunter_crossbow: ['Besta', hunterCrossbow],
  blackiron_helm: ['Elmo', blackironHelm],
  votive_lantern: ['Lanterna', votiveLantern],
  bone_talisman: ['Talismã', boneTalisman],
  tower_shield: ['Escudo de torre', towerShield],
  skinning_knife: ['Adaga', skinningKnife],
  cultist_robe: ['Veste mágica', cultistRobe],
  crimson_greatsword: ['Espadão', crimsonGreatsword],
  crimson_orb: ['Orbe', crimsonOrb],
  ritual_circlet: ['Diadema', ritualCirclet],
  horn_recurve: ['Arco recurvo', hornRecurve],
  holy_censer: ['Incensário', holyCenser],
  crypt_plate: ['Armadura pesada', cryptPlate],
  profane_halberd: ['Alabarda', profaneHalberd],
  profane_gauntlets: ['Manoplas', profaneGauntlets],
  abyss_scepter: ['Cetro', abyssScepter],
  chaos_crystal: ['Cristal', chaosCrystal],
};

const TIERS: ItemTier[] = ['t1', 't2', 't3', 'l'];
export const P4_FAMILY: Record<string, string> = Object.fromEntries(Object.entries(FAMILY).map(([id, [name]]) => [id, name]));
export const P4_ITEM_ART: Record<string, Record<ItemTier, string[]>> = Object.fromEntries(
  Object.entries(FAMILY).map(([id, [, draw]]) => [id, Object.fromEntries(TIERS.map((t) => [t, draw(t)])) as Record<ItemTier, string[]>]),
);
