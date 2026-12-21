// Gera public/assets/journey.png e journey.json: camadas de cenário da jornada
// (silhuetas distantes, objetos do caminho, padrão contínuo do terreno),
// efeitos de combate complementares e a fonte dos avisos. Uso: npm run journey
//
// Separado do gerador de sprites aprovado: só IMPORTA a paleta e o Canvas de
// tools/sprites (sem alterá-los) e só LÊ public/assets/atlas.png para derivar
// o padrão do terreno a partir do chão original. O atlas original não é tocado.
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { P } from '../sprites/palette';
import { savePng } from '../sprites/png';
import { Canvas, mix, rng, type RGBA } from '../sprites/raster';

interface Sprite { name: string; c: Canvas; ax: number; ay: number; src?: number }
const sprites: Sprite[] = [];
const animations: Record<string, { frames: string[]; fps: number; loop: boolean }> = {};

const A = (c: RGBA, a: number): RGBA => [c[0], c[1], c[2], a];
function add(name: string, c: Canvas, ax = Math.floor(c.w / 2), ay = c.h - 1) {
  sprites.push({ name, c, ax, ay });
}
function anim(name: string, frames: Canvas[], fps: number, loop: boolean, ax?: number, ay?: number) {
  frames.forEach((c, i) => add(`${name}_${i}`, c, ax ?? Math.floor(c.w / 2), ay ?? c.h - 1));
  animations[name] = { frames: frames.map((_, i) => `${name}_${i}`), fps, loop };
}

// ---------------------------------------------------------------- terreno
// Padrão contínuo: um trecho do chão original (ground_chaos) cujo começo e fim
// se encaixam. A plataforma original continua fixa; este padrão rola por cima,
// recortado dentro dela, para o solo acompanhar a caminhada.
{
  const atlas = PNG.sync.read(readFileSync('public/assets/atlas.png'));
  const json = JSON.parse(readFileSync('public/assets/atlas.json', 'utf8'));
  const g = json.frames.ground_chaos as { x: number; y: number; w: number; h: number };
  const px = (x: number, y: number): RGBA => {
    const i = ((g.y + y) * atlas.width + g.x + x) * 4;
    return [atlas.data[i], atlas.data[i + 1], atlas.data[i + 2], atlas.data[i + 3]];
  };
  const colDiff = (a: number, b: number) => {
    let d = 0;
    for (let y = 0; y < g.h; y++) {
      const p = px(a, y), q = px(b, y);
      d += Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) + Math.abs(p[3] - q[3]);
    }
    return d;
  };
  let best = { x0: 120, p: 180, d: Infinity };
  for (let x0 = 40; x0 < 200; x0++)
    for (let p = 150; p <= 230; p++) {
      if (x0 + p + 1 >= g.w - 20) continue;
      const d = colDiff(x0, x0 + p) * 2 + colDiff(x0 + 1, x0 + p + 1) + colDiff(x0 - 1, x0 + p - 1);
      if (d < best.d) best = { x0, p, d };
    }
  const tile = new Canvas(best.p, g.h);
  for (let x = 0; x < best.p; x++) for (let y = 0; y < g.h; y++) tile.set(x, y, px(best.x0 + x, y));
  // emenda: a última coluna vira a média entre ela e a primeira
  for (let y = 0; y < g.h; y++) {
    const a = tile.get(best.p - 1, y), b = tile.get(0, y);
    if (a[3] || b[3]) tile.set(best.p - 1, y, a[3] && b[3] ? mix(a, b, 0.5) : a[3] ? a : b);
  }
  add('terrain_chaos', tile, 0, 7);
  sprites[sprites.length - 1].src = best.x0; // coluna de origem no chão original
  console.log(`terreno: trecho ${best.x0}..${best.x0 + best.p} do chão original (diferença ${best.d})`);
}

// ---------------------------------------------------------------- silhuetas distantes
const FAR = A(P.deadwood2, 235), FAR2 = A(P.chaosSoil1, 235), FAR_HI = A(P.deadwood1, 235), FAR_GLOW = A(P.crimson2, 220);

function farArch() {
  const c = new Canvas(64, 46);
  const r = rng(11);
  for (const x of [6, 50]) c.rect(x, 12, 8, 34, FAR);
  c.rect(4, 42, 12, 4, FAR2);
  c.rect(48, 42, 12, 4, FAR2);
  // arco quebrado
  for (let a = 180; a <= 300; a += 2) {
    const rad = (a * Math.PI) / 180;
    for (let t = 0; t < 6; t++) c.set(32 + Math.cos(rad) * (26 - t), 16 + Math.sin(rad) * (14 - t * 0.6), FAR);
  }
  for (let a = 330; a <= 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    for (let t = 0; t < 6; t++) c.set(32 + Math.cos(rad) * (26 - t), 16 + Math.sin(rad) * (14 - t * 0.6), FAR);
  }
  // blocos soltos e borda irregular
  for (let i = 0; i < 18; i++) c.clear(6 + Math.floor(r() * 52), 10 + Math.floor(r() * 4));
  c.rect(7, 13, 1, 30, FAR_HI);
  c.rect(51, 13, 1, 30, FAR_HI);
  c.rect(26, 40, 6, 6, FAR2);
  c.rect(30, 43, 9, 3, FAR2);
  return c;
}

function farTower() {
  const c = new Canvas(28, 66);
  c.rect(6, 14, 16, 52, FAR);
  c.rect(4, 62, 20, 4, FAR2);
  // ameias quebradas
  for (let x = 4; x < 24; x += 4) c.rect(x, 8 + ((x * 7) % 5), 3, 8, FAR);
  c.clear(17, 8);
  c.clear(18, 9);
  // janelas com brilho carmesim
  c.rect(12, 24, 3, 5, FAR_GLOW);
  c.rect(13, 23, 1, 1, FAR_GLOW);
  c.rect(10, 44, 2, 4, FAR_GLOW);
  c.rect(7, 15, 1, 46, FAR_HI);
  // rachadura
  c.line(18, 18, 15, 34, FAR2);
  c.line(15, 34, 17, 46, FAR2);
  return c;
}

function farSpires() {
  const c = new Canvas(84, 40);
  const spire = (x: number, h: number, w: number) => {
    for (let y = 0; y < h; y++) {
      const half = Math.max(0, Math.round((w / 2) * (y / h)));
      c.rect(x - half, 40 - h + y, half * 2 + 1, 1, FAR2);
    }
    c.set(x, 40 - h - 1, FAR_GLOW);
  };
  spire(10, 22, 6);
  spire(24, 34, 9);
  spire(38, 18, 6);
  spire(52, 28, 8);
  spire(68, 38, 10);
  spire(78, 16, 5);
  c.rect(0, 36, 84, 4, FAR2);
  return c;
}

function farTree(seed: number) {
  const c = new Canvas(44, 50);
  const r = rng(seed);
  const branch = (x: number, y: number, ang: number, len: number, w: number) => {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    c.line(x, y, x2, y2, FAR, w);
    if (len > 5) {
      branch(x2, y2, ang - 0.5 - r() * 0.3, len * 0.66, Math.max(1, w - 1));
      branch(x2, y2, ang + 0.4 + r() * 0.3, len * 0.6, Math.max(1, w - 1));
    }
  };
  c.rect(20, 34, 4, 16, FAR);
  c.rect(17, 47, 10, 3, FAR);
  branch(22, 36, -Math.PI / 2 - 0.15, 14, 3);
  return c;
}

function farWall() {
  const c = new Canvas(76, 26);
  const r = rng(5);
  for (let x = 0; x < 76; x++) {
    const top = 6 + Math.floor(Math.abs(Math.sin(x * 0.21)) * 8 + r() * 3);
    c.rect(x, top, 1, 26 - top, x % 9 === 0 ? FAR_HI : FAR);
  }
  for (let i = 0; i < 6; i++) c.rect(6 + i * 12, 14 + (i % 2) * 4, 5, 2, FAR2);
  c.rect(30, 18, 3, 4, FAR_GLOW);
  return c;
}

function farGate() {
  const c = new Canvas(58, 52);
  c.rect(2, 10, 14, 42, FAR);
  c.rect(42, 16, 14, 36, FAR);
  for (let x = 2; x < 16; x += 4) c.rect(x, 6, 3, 5, FAR);
  for (let x = 42; x < 56; x += 4) c.rect(x, 12, 3, 5, FAR);
  // grade da porta caída
  for (let x = 18; x < 42; x += 4) c.line(x, 22 + ((x / 4) % 2) * 3, x, 52, FAR2);
  c.line(16, 26, 42, 30, FAR2);
  c.line(16, 38, 42, 40, FAR2);
  c.rect(7, 20, 3, 4, FAR_GLOW);
  c.rect(47, 26, 3, 4, FAR_GLOW);
  return c;
}

add('far_arch', farArch());
add('far_tower', farTower());
add('far_spires', farSpires());
add('far_tree_a', farTree(31));
add('far_tree_b', farTree(77));
add('far_wall', farWall());
add('far_gate', farGate());

// ---------------------------------------------------------------- objetos do caminho
function rock(w: number, h: number, seed: number) {
  const c = new Canvas(w, h);
  const r = rng(seed);
  c.ellipse(w / 2 - 0.5, h - 1, w / 2 - 0.5, h - 1, P.stone4);
  c.ellipse(w / 2 - 1.5, h - 2, w / 2 - 2.5, h - 2.5, P.stone3);
  for (let i = 0; i < w; i++) if (r() < 0.35) c.set(2 + Math.floor(r() * (w - 4)), Math.floor(h * 0.45 + r() * 2), P.stone2);
  c.outline(P.ink);
  return c;
}

function bones() {
  const c = new Canvas(18, 8);
  c.line(1, 6, 9, 4, P.white2);
  c.line(7, 7, 14, 6, P.white2);
  c.set(1, 5, P.white1); c.set(9, 3, P.white1); c.set(14, 5, P.white1);
  // crânio
  c.disc(13, 3, 2, P.white1);
  c.set(12, 3, P.ink); c.set(14, 3, P.ink);
  c.rect(12, 5, 3, 1, P.white2);
  c.outline(P.ink);
  return c;
}

function cross() {
  const c = new Canvas(12, 20);
  c.rect(5, 2, 3, 18, P.stone3);
  c.rect(1, 6, 11, 3, P.stone3);
  c.rect(5, 2, 1, 18, P.stone2);
  c.rect(1, 6, 11, 1, P.stone2);
  c.set(9, 13, P.crimson2);
  c.rect(3, 18, 7, 2, P.chaosSoil1);
  c.outline(P.ink);
  return c;
}

function brokenWall() {
  const c = new Canvas(38, 24);
  const r = rng(91);
  for (let x = 0; x < 38; x++) {
    const top = 4 + Math.floor(Math.abs(Math.sin(x * 0.3 + 1)) * 9 + r() * 2);
    c.rect(x, top, 1, 24 - top, P.stone4);
  }
  for (let y = 6; y < 24; y += 4)
    for (let x = (y / 4) % 2 ? 0 : 3; x < 38; x += 7) if (c.alpha(x, y)) c.rect(x, y, 5, 1, P.stone3);
  for (let x = 0; x < 38; x++) for (let y = 0; y < 24; y++) if (c.alpha(x, y) && !c.alpha(x, y - 1)) c.set(x, y, P.stone2);
  c.outline(P.ink);
  return c;
}

function roots() {
  const c = new Canvas(28, 10);
  c.line(0, 9, 8, 5, P.deadwood1, 2);
  c.line(8, 5, 15, 7, P.deadwood1, 2);
  c.line(15, 7, 22, 3, P.deadwood1);
  c.line(22, 3, 27, 6, P.deadwood1);
  c.line(10, 6, 12, 1, P.deadwood0);
  c.line(18, 6, 19, 9, P.deadwood0);
  c.outline(P.ink);
  return c;
}

function spikes() {
  const c = new Canvas(18, 12);
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 4, h = 6 + ((i * 5) % 4);
    c.line(x, 11, x + 1, 11 - h, P.silver3);
    c.set(x + 1, 11 - h, P.silver1);
    c.set(x + 1, 11 - h + 2, P.crimson2);
  }
  c.rect(0, 10, 18, 2, P.chaosSoil1);
  c.outline(P.ink);
  return c;
}

function cart() {
  const c = new Canvas(34, 18);
  c.line(2, 10, 26, 7, P.deadwood0, 2);
  c.line(4, 13, 28, 10, P.deadwood1, 2);
  c.line(26, 7, 32, 14, P.deadwood1);
  // roda caída
  c.disc(10, 14, 4, P.deadwood1);
  c.disc(10, 14, 2, P.chaosSoil2);
  c.set(10, 14, P.silver3);
  c.line(6, 14, 14, 14, P.deadwood0);
  c.outline(P.ink);
  return c;
}

function sarcophagus() {
  const c = new Canvas(28, 14);
  c.rect(1, 4, 26, 10, P.stone4);
  c.rect(0, 2, 28, 4, P.stone3);
  c.rect(0, 2, 28, 1, P.stone2);
  c.rect(12, 7, 4, 1, P.crimson2);
  c.rect(13, 6, 2, 3, P.crimson2);
  c.set(13, 6, P.crimson4);
  c.outline(P.ink);
  return c;
}

function skullPile() {
  const c = new Canvas(18, 12);
  for (const [x, y] of [[4, 8], [9, 9], [14, 8], [7, 4], [12, 4]] as const) {
    c.disc(x, y, 2, P.white1);
    c.set(x - 1, y, P.ink); c.set(x + 1, y, P.ink);
  }
  c.rect(1, 10, 16, 2, P.white2);
  c.outline(P.ink);
  return c;
}

function crystalCluster(f: number) {
  const c = new Canvas(20, 18);
  const spike = (x: number, h: number, lean: number) => {
    for (let y = 0; y < h; y++) {
      const w = Math.max(1, Math.round(2.5 * (1 - y / h)));
      c.rect(Math.round(x + lean * y) - w + 1, 17 - y, w * 2 - 1, 1, P.crimson1);
      c.set(Math.round(x + lean * y), 17 - y, P.crimson2);
    }
    c.set(Math.round(x + lean * (h - 1)), 17 - h + 1, f ? P.white0 : P.crimson4);
  };
  spike(6, 10, -0.15);
  spike(10, 15, 0.05);
  spike(14, 8, 0.25);
  c.line(10, 4, 10, 12, f ? P.crimson4 : P.crimson3);
  c.rect(3, 16, 14, 2, P.chaosSoil1);
  c.outline(P.ink);
  return c;
}

function brazier(f: number) {
  const c = new Canvas(14, 24);
  c.line(3, 23, 7, 14, P.silver4);
  c.line(10, 23, 7, 14, P.silver4);
  c.rect(2, 11, 10, 3, P.silver3);
  c.rect(3, 13, 8, 1, P.silver4);
  c.rect(2, 11, 10, 1, P.silver2);
  // chama
  const flame = [[7, 10 - f], [6, 9], [8, 9], [5, 10], [9, 10], [7, 8 - f], [6, 7 + (f % 2)], [8, 6 + ((f + 1) % 2)], [7, 5 - (f % 2)]];
  for (const [x, y] of flame) c.set(x, y, P.ember1);
  for (const [x, y] of flame.slice(0, 5)) c.set(x, y, P.ember0);
  c.set(7, 9, P.glow0);
  c.outline(P.ink);
  return c;
}

function tornBanner(f: number) {
  const c = new Canvas(16, 40);
  c.rect(2, 2, 2, 38, P.deadwood1);
  c.set(2, 1, P.silver2); c.set(3, 1, P.silver2);
  for (let y = 4; y < 22; y++) {
    const wave = Math.round(Math.sin(y * 0.45 + f * 1.6) * 1.2);
    const w = 9 - Math.floor((y - 4) / 6) + wave;
    c.rect(4, y, Math.max(2, w), 1, y % 5 === 0 ? P.crimson1 : P.crimson2);
  }
  for (let i = 0; i < 3; i++) c.clear(9 + i, 19 + i);
  c.set(7, 10, P.white1); c.set(8, 11, P.white1); c.set(6, 11, P.white1);
  c.outline(P.ink);
  return c;
}

add('prop_rock_a', rock(14, 8, 3));
add('prop_rock_b', rock(22, 11, 8));
add('prop_bones', bones());
add('prop_cross', cross());
add('prop_wall', brokenWall());
add('prop_roots', roots());
add('prop_spikes', spikes());
add('prop_cart', cart());
add('prop_sarcophagus', sarcophagus());
add('prop_skulls', skullPile());
anim('prop_crystal', [crystalCluster(0), crystalCluster(1)], 1.5, true);
anim('prop_brazier', [0, 1, 2].map(brazier), 8, true);
anim('prop_banner', [0, 1, 2].map(tornBanner), 4, true);

// ---------------------------------------------------------------- efeitos de combate
/** Rastro de lâmina: arco que nasce, fica forte e se desfaz. */
function slash(w: number, h: number, frame: number, heavy: boolean) {
  const c = new Canvas(w, h);
  const cx = w * 0.3, cy = h * 0.55, rx = w * 0.62, ry = h * 0.5;
  const span: [number, number][] = [[-100, -40], [-110, 50], [-60, 60], [0, 65]];
  const [a0, a1] = span[frame];
  const thick = heavy ? [3, 5, 3, 1][frame] : [2, 3, 2, 1][frame];
  for (let a = a0; a <= a1; a += 1) {
    const t = (a - a0) / Math.max(1, a1 - a0);
    const rad = (a * Math.PI) / 180;
    const th = Math.max(1, Math.round(thick * Math.sin(Math.PI * Math.min(1, t * 1.1))));
    for (let k = 0; k < th; k++) {
      const x = cx + Math.cos(rad) * (rx - k), y = cy + Math.sin(rad) * (ry - k);
      const col = k === 0 ? (frame === 3 ? P.silver1 : P.white0) : k === 1 ? P.silver0 : P.crimson3;
      if (frame === 3 && (Math.round(a) % 3)) continue;
      c.set(x, y, col);
    }
  }
  return c;
}
anim('fx_slash', [0, 1, 2, 3].map((f) => slash(26, 22, f, false)), 20, false, 8, 12);
anim('fx_slash_heavy', [0, 1, 2, 3].map((f) => slash(36, 30, f, true)), 16, false, 11, 16);

/** Impacto: estrela branca com centro carmesim que se abre em fagulhas. */
function impact(frame: number, size: number) {
  const c = new Canvas(size, size);
  const m = Math.floor(size / 2);
  const len = [2, 4, 5, 6][frame] * (size / 14);
  if (frame < 3) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const l = i % 2 ? len * 0.6 : len;
      for (let t = frame === 2 ? l * 0.5 : 0; t <= l; t += 0.5) c.set(m + Math.cos(a) * t, m + Math.sin(a) * t, t > l * 0.7 ? P.crimson3 : P.white0);
    }
    if (frame < 2) c.disc(m, m, frame + 1, frame ? P.crimson4 : P.white0);
  } else {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.3;
      c.set(m + Math.cos(a) * len, m + Math.sin(a) * len, i % 2 ? P.crimson3 : P.silver1);
    }
  }
  return c;
}
anim('fx_impact', [0, 1, 2, 3].map((f) => impact(f, 14)), 22, false, 7, 7);
anim('fx_impact_big', [0, 1, 2, 3].map((f) => impact(f, 22)), 18, false, 11, 11);

/** Explosão neutra (branca e prata): a renderização tinge pelo elemento. */
function burst(frame: number) {
  const c = new Canvas(34, 26);
  const r = [3, 7, 10, 12, 13][frame];
  const ring = frame >= 2;
  for (let a = 0; a < 360; a += 4) {
    const rad = (a * Math.PI) / 180;
    const x = 17 + Math.cos(rad) * r * 1.25, y = 14 + Math.sin(rad) * r * 0.8;
    if (ring && (a / 4) % (frame === 4 ? 3 : 2)) continue;
    c.set(x, y, frame >= 3 ? P.silver1 : P.white0);
  }
  if (frame < 2) c.ellipse(17, 14, r * 1.1, r * 0.7, frame ? P.silver0 : P.white0);
  if (frame === 1 || frame === 2) for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + frame;
    c.set(17 + Math.cos(a) * (r + 3) * 1.25, 14 + Math.sin(a) * (r + 3) * 0.8, P.white0);
  }
  return c;
}
anim('fx_burst', [0, 1, 2, 3, 4].map(burst), 16, false, 17, 14);

/** Coluna sagrada: raio dourado que desce e se abre. */
function holyRays(frame: number) {
  const c = new Canvas(18, 40);
  const h = [14, 32, 39, 39][frame];
  const w = [1, 2, 3, 1][frame];
  for (let y = 39 - h; y < 40; y++) {
    for (let k = -w; k <= w; k++) c.set(9 + k, y, Math.abs(k) === w ? P.gold1 : P.glow0);
  }
  if (frame >= 1) for (let i = 0; i < 5; i++) {
    const a = Math.PI + (i / 4) * Math.PI;
    for (let t = 2; t < 4 + frame * 2; t++) c.set(9 + Math.cos(a) * t, 38 + Math.sin(a) * t * 0.6, P.gold0);
  }
  if (frame === 3) for (let y = 4; y < 40; y += 3) c.clear(9, y);
  return c;
}
anim('fx_holy_rays', [0, 1, 2, 3].map(holyRays), 14, false, 9, 39);

/** Brilhos de cura que sobem. */
function healRing(frame: number) {
  const c = new Canvas(22, 26);
  const pts: [number, number][] = [[4, 20], [17, 18], [10, 22], [7, 12], [15, 10], [11, 5]];
  pts.forEach(([x, y], i) => {
    const yy = y - frame * 2 - (i % 2);
    if (yy < 1) return;
    const col = (i + frame) % 3 === 0 ? P.white0 : P.grass0;
    c.set(x, yy, col);
    if ((i + frame) % 2 === 0) { c.set(x - 1, yy, P.grass1); c.set(x + 1, yy, P.grass1); c.set(x, yy - 1, P.grass1); c.set(x, yy + 1, P.grass1); }
  });
  return c;
}
anim('fx_heal_ring', [0, 1, 2, 3].map(healRing), 10, false, 11, 25);

/** Alma que sai do monstro derrotado e sobe. */
function soul(frame: number) {
  const c = new Canvas(9, 14);
  c.disc(4, 4, 2, P.ghost0);
  c.set(4, 4, P.crimson3);
  for (let y = 7; y < 13; y++) {
    const x = 4 + Math.round(Math.sin(y * 0.9 + frame * 1.4) * 1.2);
    c.set(x, y, y < 10 ? P.ghost1 : P.ghost2);
    if (y < 9) c.set(x + 1, y, P.ghost1);
  }
  return c;
}
anim('fx_soul', [0, 1, 2, 3, 4, 5].map(soul), 10, true, 4, 13);

/** Poeira dos passos. */
function dust(frame: number) {
  const c = new Canvas(10, 6);
  const pts: [number, number][][] = [[[4, 4], [5, 4], [5, 3]], [[2, 4], [3, 3], [6, 3], [7, 4], [5, 2]], [[1, 3], [8, 3], [4, 1]]];
  for (const [x, y] of pts[frame]) c.set(x, y, frame === 2 ? P.stone3 : P.stone2);
  return c;
}
anim('fx_dust', [0, 1, 2].map(dust), 12, false, 5, 5);

/** Estrela do acerto crítico. */
function critStar(frame: number) {
  const c = new Canvas(9, 9);
  const l = [1, 3, 4, 2][frame];
  for (let t = -l; t <= l; t++) { c.set(4 + t, 4, P.gold0); c.set(4, 4 + t, P.gold0); }
  if (frame === 1 || frame === 2) { c.set(3, 3, P.gold1); c.set(5, 5, P.gold1); c.set(3, 5, P.gold1); c.set(5, 3, P.gold1); }
  c.set(4, 4, P.white0);
  return c;
}
anim('fx_crit', [0, 1, 2, 3].map(critStar), 16, false, 4, 4);

// ---------------------------------------------------------------- aviso de chefe e placas
/** Faixa do aviso: carmesim com frisos prata e divisas pretas (padrão de 24 px). */
{
  const c = new Canvas(24, 22);
  c.rect(0, 0, 24, 1, P.silver2);
  c.rect(0, 1, 24, 1, P.silver0);
  c.rect(0, 2, 24, 1, P.ink);
  for (let y = 3; y < 19; y++) c.rect(0, y, 24, 1, y < 6 ? P.crimson2 : y > 15 ? P.crimson0 : P.crimson1);
  // divisas
  for (let y = 5; y < 17; y++) {
    const off = Math.abs(y - 11);
    c.set(4 + off, y, P.crimson0);
    c.set(5 + off, y, P.crimson0);
    c.set(16 + off, y, P.crimson0);
    c.set(17 + off, y, P.crimson0);
  }
  c.rect(0, 19, 24, 1, P.ink);
  c.rect(0, 20, 24, 1, P.silver0);
  c.rect(0, 21, 24, 1, P.silver2);
  add('ui_warn_band', c, 0, 0);
}
{
  // emblema: crânio com coroa de espinhos
  const c = new Canvas(18, 18);
  c.disc(9, 8, 6, P.white0);
  c.rect(5, 12, 9, 3, P.white1);
  c.rect(6, 7, 2, 3, P.ink); c.rect(11, 7, 2, 3, P.ink);
  c.set(9, 11, P.ink);
  c.rect(6, 14, 1, 2, P.ink); c.rect(8, 14, 1, 2, P.ink); c.rect(10, 14, 1, 2, P.ink); c.rect(12, 14, 1, 2, P.ink);
  for (const x of [4, 9, 14]) { c.line(x, 3, x, 0, P.crimson3); c.set(x, 0, P.crimson4); }
  c.line(3, 3, 15, 3, P.crimson2);
  c.set(7, 8, P.crimson3); c.set(12, 8, P.crimson3);
  c.outline(P.ink);
  add('ui_warn_skull', c, 9, 9);
}
{
  // placa dos títulos: tampa esquerda, meio repetível e tampa direita
  const H = 20;
  const body = (c: Canvas, x0: number, w: number) => {
    c.rect(x0, 0, w, 1, P.silver2);
    c.rect(x0, 1, w, 1, P.ink);
    for (let y = 2; y < H - 2; y++) c.rect(x0, y, w, 1, y < 4 ? P.ink3 : P.ink2);
    c.rect(x0, H - 2, w, 1, P.ink);
    c.rect(x0, H - 1, w, 1, P.silver3);
  };
  const mid = new Canvas(8, H);
  body(mid, 0, 8);
  add('ui_plate_m', mid, 0, 0);
  const cap = (flip: boolean) => {
    const c = new Canvas(8, H);
    body(c, flip ? 0 : 3, 5);
    for (let y = 2; y < H - 2; y++) c.set(flip ? 5 : 2, y, P.silver3);
    // losango carmesim
    const cx = flip ? 5 : 2;
    for (const [dx, dy] of [[0, -3], [-1, -2], [0, -2], [1, -2], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]])
      c.set(cx + dx, 10 + dy, Math.abs(dx) + Math.abs(dy) >= 2 ? P.crimson2 : P.crimson4);
    return c;
  };
  add('ui_plate_l', cap(false), 0, 0);
  add('ui_plate_r', cap(true), 0, 0);
}

// ---------------------------------------------------------------- fonte dos avisos (5x7, maiúsculas)
const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '####.', '#...#', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '####.', '#....', '#....', '#....', '#####'],
  F: ['#####', '#....', '####.', '#....', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#####', '#...#', '#...#', '#...#', '#...#'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
  J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '###..', '#..#.', '#...#', '#...#', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#..#.', '#...#', '#...#'],
  S: ['.####', '#....', '.###.', '....#', '....#', '#...#', '.###.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '.#.#.', '..#..', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '...#.', '..#..', '.#...', '#....', '#....', '#####'],
  '0': ['.###.', '#..##', '#.#.#', '##..#', '#...#', '#...#', '.###.'],
  '1': ['.#.', '##.', '.#.', '.#.', '.#.', '.#.', '###'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['####.', '....#', '.###.', '....#', '....#', '#...#', '.###.'],
  '4': ['#..#.', '#..#.', '#..#.', '#####', '...#.', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '####.', '#...#', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
  '8': ['.###.', '#...#', '.###.', '#...#', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  '.': ['.', '.', '.', '.', '.', '.', '#'],
  ':': ['.', '#', '.', '.', '.', '#', '.'],
  '-': ['...', '...', '...', '###', '...', '...', '...'],
  '!': ['#', '#', '#', '#', '#', '.', '#'],
  '·': ['.', '.', '.', '#', '.', '.', '.'],
};
const ACCENT: Record<string, [string, string[]]> = {
  'Á': ['A', ['...#.', '..#..']], 'À': ['A', ['.#...', '..#..']], 'Â': ['A', ['..#..', '.#.#.']], 'Ã': ['A', ['.##.#', '#..#.']],
  'É': ['E', ['...#.', '..#..']], 'Ê': ['E', ['..#..', '.#.#.']], 'Í': ['I', ['..#', '.#.']],
  'Ó': ['O', ['...#.', '..#..']], 'Ô': ['O', ['..#..', '.#.#.']], 'Õ': ['O', ['.##.#', '#..#.']], 'Ú': ['U', ['...#.', '..#..']],
};
const GLYPH_H = 10; // 2 linhas de acento + 7 do corpo + 1 da cedilha
function glyph(rows7: string[], accent: string[] | null, cedilla: boolean, fill: RGBA, shade: RGBA) {
  const w = Math.max(...rows7.map((r) => r.length), ...(accent ?? []).map((r) => r.length));
  const c = new Canvas(w + 2, GLYPH_H + 2);
  const put = (rows: string[], y0: number) => rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') c.set(x + 1, y + y0 + 1, y0 === 2 && y >= 5 ? shade : fill); }));
  if (accent) put(accent, 0);
  put(rows7, 2);
  if (cedilla) { c.set(2, GLYPH_H, fill); c.set(3, GLYPH_H, fill); }
  c.outline(P.ink);
  return c;
}
const FONT_SETS: Record<string, [RGBA, RGBA]> = { w: [P.white0, P.silver1], g: [P.gold0, P.gold1], r: [P.crimson4, P.crimson3] };
for (const [set, [fill, shade]] of Object.entries(FONT_SETS)) {
  const all: [string, Canvas][] = [];
  for (const [ch, rows] of Object.entries(FONT)) all.push([ch, glyph(rows, null, false, fill, shade)]);
  for (const [ch, [base, acc]] of Object.entries(ACCENT)) all.push([ch, glyph(FONT[base], acc, false, fill, shade)]);
  all.push(['Ç', glyph(FONT.C, null, true, fill, shade)]);
  for (const [ch, c] of all) add(`font_${set}_${ch.codePointAt(0)}`, c, 0, 0);
}

// ---------------------------------------------------------------- empacotamento
const W = 512;
sprites.sort((a, b) => b.c.h - a.c.h || b.c.w - a.c.w);
let x = 0, y = 0, rowH = 0;
const placed: (Sprite & { x: number; y: number })[] = [];
for (const s of sprites) {
  if (x + s.c.w > W) {
    x = 0;
    y += rowH + 1;
    rowH = 0;
  }
  placed.push({ ...s, x, y });
  x += s.c.w + 1;
  rowH = Math.max(rowH, s.c.h);
}
const H = y + rowH + 1;
const atlas = new Canvas(W, H);
for (const p of placed) atlas.blit(p.c, p.x, p.y);
savePng(atlas, 'public/assets/journey.png');
const frames = Object.fromEntries(placed.sort((a, b) => a.name.localeCompare(b.name)).map((p) => [p.name, { x: p.x, y: p.y, w: p.c.w, h: p.c.h, ax: p.ax, ay: p.ay, ...(p.src !== undefined ? { src: p.src } : {}) }]));
writeFileSync('public/assets/journey.json', `${JSON.stringify({ meta: { width: W, height: H, image: 'journey.png' }, frames, animations }, null, 1)}\n`);
console.log(`journey: ${placed.length} quadros, ${Object.keys(animations).length} animações, ${W}x${H}`);
