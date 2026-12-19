// Cenário da Área de Descanso (tema japonês) e do Mundo do Caos.
import { Canvas, RGBA, rng, mix } from './raster';
import { P } from './palette';

export interface Sprite {
  name: string;
  c: Canvas;
  /** Âncora (pixels) — normalmente o centro da base. */
  ax: number;
  ay: number;
}

const LIGHT = { x: -0.62, y: -0.78 };

function shadeBlob(cv: Canvas, cx: number, cy: number, r: number, cols: { lit: RGBA; mid: RGBA; dark: RGBA; deep?: RGBA }) {
  for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++)
    for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
      const dx = x - cx, dy = y - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > r + 0.35) continue;
      const nx = d ? dx / d : 0, ny = d ? dy / d : 0;
      const dot = nx * LIGHT.x + ny * LIGHT.y;
      let c = cols.mid;
      if (d > r * 0.35 && dot > 0.3) c = cols.lit;
      else if (d > r * 0.45 && dot < -0.35) c = cols.dark;
      if (cols.deep && d > r * 0.7 && dot < -0.7) c = cols.deep;
      cv.set(x, y, c);
    }
}

// ------------------------------------------------------------ cerejeira

export function cherryTree(seed: number, w = 156, h = 150): Sprite {
  const R = rng(seed);
  const cv = new Canvas(w, h);
  const base = { x: Math.round(w / 2) + 2, y: h - 2 };

  // ---- tronco e galhos (pintados primeiro; o topo fica atrás da copa)
  const trunk = new Canvas(w, h);
  const path = (pts: [number, number][], r0: number, r1: number, col: RGBA) => {
    const n = 40;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      // Bézier quadrática/cúbica por De Casteljau
      let ps = pts.map((p) => [...p] as [number, number]);
      while (ps.length > 1) ps = ps.slice(1).map((p, k) => [ps[k][0] + (p[0] - ps[k][0]) * t, ps[k][1] + (p[1] - ps[k][1]) * t]);
      trunk.disc(ps[0][0], ps[0][1], r0 + (r1 - r0) * t, col);
    }
  };
  const tx = base.x;
  path([[tx, base.y], [tx - 7, base.y - 28], [tx + 5, base.y - 48], [tx - 2, base.y - 70]], 6, 2.8, P.bark1);
  // raízes
  path([[tx - 1, base.y - 6], [tx - 7, base.y - 2], [tx - 12, base.y]], 2.2, 1, P.bark1);
  path([[tx + 1, base.y - 6], [tx + 7, base.y - 2], [tx + 11, base.y]], 2, 1, P.bark1);
  // galhos principais
  path([[tx - 1, base.y - 42], [tx + 16, base.y - 56], [tx + 34, base.y - 70]], 2.8, 1.1, P.bark1);
  path([[tx - 3, base.y - 48], [tx - 20, base.y - 60], [tx - 38, base.y - 68]], 2.6, 1.1, P.bark1);
  path([[tx - 2, base.y - 62], [tx + 4, base.y - 80], [tx + 2, base.y - 96]], 2.2, 1, P.bark1);
  path([[tx - 3, base.y - 30], [tx - 14, base.y - 36], [tx - 22, base.y - 48]], 1.6, 0.8, P.bark1);
  // sombreamento do tronco: lado direito escuro, faixa clara à esquerda
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!trunk.alpha(x, y)) continue;
      const l = trunk.alpha(x - 1, y), r = trunk.alpha(x + 1, y), r2 = trunk.alpha(x + 2, y);
      if (!r || !r2) trunk.set(x, y, P.bark2);
      else if (!trunk.alpha(x - 2, y) && l) trunk.set(x, y, P.bark0);
      if ((x * 7 + y * 3) % 11 === 0 && r && l && trunk.alpha(x, y + 1)) trunk.set(x, y, P.bark2); // textura
    }
  trunk.outline(P.bark3);

  // ---- copa: massas grandes compostas de tufos sombreados
  const K = 1.14;
  const masses: [number, number, number, number][] = ([
    // cx, cy, rx, ry
    [-32, -66, 22, 15],
    [30, -70, 24, 16],
    [2, -88, 28, 20],
    [-14, -102, 18, 12],
    [20, -102, 18, 12],
    [-4, -60, 18, 10],
    [-46, -56, 11, 8],
    [48, -60, 11, 8],
    [-26, -84, 14, 10],
    [28, -88, 14, 10],
  ] as [number, number, number, number][]).map(([x, y, rx, ry]) => [tx + x * K, base.y + y * K, rx * K, ry * K]);
  const tufts: { x: number; y: number; r: number; layer: number }[] = [];
  for (const [mx, my, rx, ry] of masses) {
    const count = Math.round((rx * ry) / 7);
    for (let i = 0; i < count; i++) {
      const a = R() * Math.PI * 2, d = Math.sqrt(R());
      const x = mx + Math.cos(a) * rx * d, y = my + Math.sin(a) * ry * d;
      tufts.push({ x, y, r: 2.6 + R() * 2.8, layer: y > my + ry * 0.35 ? 0 : y > my - ry * 0.1 ? (R() < 0.6 ? 1 : 0) : R() < 0.6 ? 2 : 1 });
    }
  }
  const canopy = new Canvas(w, h);
  const layers = [
    { lit: P.blossom3, mid: P.blossom4, dark: P.blossom5 },
    { lit: P.blossom2, mid: P.blossom3, dark: P.blossom4 },
    { lit: P.blossom1, mid: P.blossom2, dark: P.blossom3 },
  ];
  // desenhar de trás para frente e de baixo para cima nas camadas
  for (const layer of [0, 1, 2]) {
    const list = tufts.filter((t) => t.layer === layer).sort((a, b) => b.y - a.y);
    for (const t of list) shadeBlob(canopy, t.x, t.y, t.r, layers[layer]);
  }
  // pequenas flores brilhantes nas áreas iluminadas
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(R() * w), y = Math.floor(R() * h);
    const c = canopy.get(x, y);
    if (c[3] && (c[0] === P.blossom1[0] || c[0] === P.blossom2[0]) && canopy.alpha(x, y - 2)) {
      canopy.set(x, y, P.blossom0);
      if (R() < 0.3) canopy.set(x + 1, y, P.blossom1);
    }
  }
  // furos na copa para deixar o desktop aparecer entre os tufos
  for (let i = 0; i < 5; i++) {
    const x = tx - 44 + R() * 88, y = base.y - 112 + R() * 50;
    if (canopy.alpha(Math.round(x), Math.round(y))) {
      const rr = 0.8 + R() * 0.9;
      for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++)
        if (xx * xx + yy * yy <= rr * rr) canopy.clear(Math.round(x + xx), Math.round(y + yy));
    }
  }
  const canopyEdge = canopy.clone();
  canopyEdge.outline(P.blossom5);

  // composição: tronco, copa (com contorno), galhos finos por cima da copa inferior
  cv.blit(trunk, 0, 0);
  cv.blit(canopyEdge, 0, 0);
  const twigs = new Canvas(w, h);
  twigs.line(tx - 10, base.y - 52, tx - 22, base.y - 58, P.bark2);
  twigs.line(tx + 10, base.y - 52, tx + 22, base.y - 60, P.bark2);
  twigs.line(tx + 22, base.y - 60, tx + 28, base.y - 59, P.bark2);
  cv.blit(twigs, 0, 0);
  // pétalas caídas ao pé da árvore
  for (let i = 0; i < 14; i++) {
    const x = Math.round(base.x - 28 + R() * 56), y = base.y - Math.round(R() * 2);
    if (!trunk.alpha(x, y)) cv.set(x, y, R() < 0.5 ? P.blossom1 : P.blossom2);
  }
  return trim({ name: '', c: cv, ax: base.x, ay: base.y + 1 });
}

/** Recorta transparência mantendo a âncora coerente. */
export function trim(s: Sprite): Sprite {
  const b = s.c.bounds();
  if (!b) return s;
  return { name: s.name, c: s.c.crop(b.x, b.y, b.w, b.h), ax: s.ax - b.x, ay: s.ay - b.y };
}

// ------------------------------------------------------------ torii

export function torii(): Sprite {
  const w = 92, h = 92;
  const cv = new Canvas(w, h);
  const red = (x: number, y: number, ww: number, hh: number) => {
    cv.rect(x, y, ww, hh, P.torii1);
    cv.rect(x, y, 1, hh, P.torii0);
    cv.rect(x + ww - 2, y, 2, hh, P.torii2);
  };
  // pilares (levemente afunilados)
  for (const px of [18, 66]) {
    for (let y = 14; y < 86; y++) {
      const extra = y > 60 ? 1 : 0;
      red(px - extra, y, 8 + extra * 2, 1);
    }
    // base preta (kamebara)
    cv.rect(px - 2, 84, 12, 4, P.ink2);
    cv.rect(px - 2, 84, 12, 1, P.ink3);
    cv.rect(px - 3, 87, 14, 2, P.ink);
  }
  // nuki (viga inferior) atravessando os pilares
  cv.rect(8, 28, 76, 5, P.torii1);
  cv.rect(8, 28, 76, 1, P.torii0);
  cv.rect(8, 32, 76, 1, P.torii2);
  cv.rect(8, 28, 1, 5, P.torii2);
  cv.rect(83, 28, 1, 5, P.torii2);
  // shimaki (viga vermelha sob o kasagi)
  cv.poly([[3, 9], [89, 9], [87, 14], [5, 14]], P.torii1);
  cv.rect(4, 9, 85, 1, P.torii0);
  cv.rect(5, 13, 82, 1, P.torii2);
  // kasagi (viga superior preta curvada para cima nas pontas)
  for (let x = 0; x < w; x++) {
    const t = (x - w / 2) / (w / 2);
    const lift = Math.round(Math.pow(Math.abs(t), 3) * 5);
    const top = 3 - lift, bot = 9 - Math.round(lift * 0.6);
    if (x < 1 || x > w - 2) continue;
    for (let y = top; y <= bot; y++) cv.set(x, y, y === top ? P.ink3 : y === top + 1 ? P.gray2 : P.ink2);
  }
  // gakuzuka (placa central)
  cv.rect(42, 14, 8, 14, P.ink2);
  cv.rect(41, 16, 10, 10, P.ink);
  cv.rect(42, 17, 8, 8, P.ink2);
  cv.rect(42, 17, 8, 1, P.gold1);
  cv.rect(42, 24, 8, 1, P.gold2);
  cv.rect(42, 17, 1, 8, P.gold1);
  cv.rect(49, 17, 1, 8, P.gold2);
  // glifo simples da placa (original, não-textual)
  cv.set(45, 19, P.gold0); cv.set(46, 19, P.gold0); cv.set(45, 20, P.gold1); cv.set(46, 21, P.gold0); cv.set(45, 22, P.gold1); cv.set(46, 22, P.gold1);
  // shimenawa (corda trançada) pendurada sob o nuki
  const ropeY = (x: number) => 36 + Math.round(Math.sin(((x - 26) / 40) * Math.PI) * 3);
  for (let x = 26; x <= 66; x++) {
    const y = ropeY(x);
    cv.set(x, y, (x % 3 === 0) ? P.rope2 : P.rope1);
    cv.set(x, y + 1, (x % 3 === 1) ? P.rope0 : P.rope1);
    cv.set(x, y + 2, P.rope2);
  }
  // shide (papéis em zigue-zague)
  for (const sx of [33, 46, 59]) {
    const y0 = ropeY(sx) + 3;
    const zig = [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [0, 2], [0, 3], [1, 3], [1, 4], [2, 4], [2, 5], [0, 5], [0, 6], [1, 6]];
    for (const [zx, zy] of zig) cv.set(sx + zx, y0 + zy, zy % 2 ? P.white1 : P.white0);
  }
  // pendões nas pontas da corda
  for (const sx of [27, 65]) { cv.set(sx, ropeY(sx) + 3, P.rope1); cv.set(sx, ropeY(sx) + 4, P.rope2); }
  cv.outline(P.ink);
  return trim({ name: 'torii', c: cv, ax: 46, ay: 89 });
}

// ------------------------------------------------------------ lanterna de pedra (tōrō)

export function stoneLantern(lit = 0): Sprite {
  const w = 24, h = 38;
  const cv = new Canvas(w, h);
  const cx = 12;
  const stone = (x: number, y: number, ww: number, hh: number) => {
    cv.rect(x, y, ww, hh, P.stone1);
    cv.rect(x, y, ww, 1, P.stone0);
    cv.rect(x + ww - 1, y + 1, 1, hh - 1, P.stone3);
    cv.rect(x, y + hh - 1, ww, 1, P.stone2);
  };
  // hōju (joia do topo)
  cv.disc(cx - 0.5, 3.5, 1.6, P.stone1); cv.set(cx - 1, 2, P.stone0); cv.set(cx, 1, P.stone2);
  // kasa (telhado) com pontas levantadas
  cv.poly([[cx - 3, 5], [cx + 3, 5], [cx + 9, 10], [cx + 10, 12], [cx - 10, 12], [cx - 9, 10]], P.stone1);
  cv.poly([[cx - 3, 5], [cx + 1, 5], [cx - 5, 10], [cx - 9, 10]], P.stone0);
  cv.rect(cx - 10, 11, 21, 2, P.stone2);
  cv.set(cx - 11, 10, P.stone1); cv.set(cx + 10, 10, P.stone2);
  // hibukuro (caixa de luz)
  stone(cx - 6, 13, 12, 9);
  cv.rect(cx - 3, 15, 6, 5, lit ? P.glow2 : P.stone4);
  if (lit) {
    cv.rect(cx - 2, 16, 4, 3, P.glow1);
    cv.rect(cx - 1, 16 + (lit % 2), 2, 2, P.glow0);
  }
  // chūdai (plataforma)
  cv.rect(cx - 8, 22, 16, 3, P.stone2);
  cv.rect(cx - 8, 22, 16, 1, P.stone1);
  // sao (pilar)
  stone(cx - 3, 25, 6, 8);
  cv.rect(cx - 3, 28, 6, 1, P.stone2);
  // kiso (base)
  cv.rect(cx - 7, 33, 14, 3, P.stone2);
  cv.rect(cx - 7, 33, 14, 1, P.stone1);
  cv.rect(cx - 7, 35, 14, 1, P.stone3);
  // musgo
  for (const [mx, my] of [[cx - 7, 12], [cx - 6, 12], [cx + 5, 33], [cx - 5, 34], [cx - 2, 22]]) cv.set(mx, my, P.grass3);
  cv.set(cx - 8, 11, P.grass2);
  cv.outline(P.ink);
  return trim({ name: '', c: cv, ax: cx, ay: 36 });
}

/** Halo translúcido para a luz das lanternas (aditivo em runtime). */
export function glowHalo(r = 10): Sprite {
  const s = r * 2 + 1;
  const cv = new Canvas(s, s);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const d = Math.hypot(x - r, y - r) / r;
    if (d > 1) continue;
    // quantizado em degraus (pixel art)
    const a = d < 0.35 ? 120 : d < 0.65 ? 70 : 32;
    cv.set(x, y, [255, 200, 110, a]);
  }
  return { name: 'fx_glow', c: cv, ax: r, ay: r };
}

// ------------------------------------------------------------ chão

export function groundStrip(kind: 'rest' | 'chaos', w = 570, seed = 7): Sprite {
  const R = rng(seed);
  const h = 25; // a base precisa terminar dentro da faixa de 190 px
  const cv = new Canvas(w, h);
  const top = 6; // linha da grama
  const col = kind === 'rest'
    ? { g0: P.grass0, g1: P.grass1, g2: P.grass2, g3: P.grass3, s0: P.soil0, s1: P.soil1, s2: P.soil2, s3: P.soil3, st: P.stone2, st2: P.stone3 }
    : { g0: P.chaosGrass0, g1: P.chaosGrass1, g2: P.chaosGrass2, g3: P.ink3, s0: P.chaosSoil0, s1: P.chaosSoil1, s2: P.chaosSoil2, s3: P.ink, st: P.gray1, st2: P.gray2 };
  // perfil inferior irregular e pontas arredondadas
  const bottomAt: number[] = [];
  for (let x = 0; x < w; x++) {
    const edge = Math.min(x, w - 1 - x);
    const round = edge < 8 ? Math.round(8 - Math.sqrt(64 - (8 - edge) * (8 - edge))) : 0;
    bottomAt.push(h - 2 - Math.round(R() * 1.5) - (x % 9 === 0 ? 1 : 0) - round);
  }
  for (let x = 0; x < w; x++) {
    const edge = Math.min(x, w - 1 - x);
    const t = edge < 5 ? 5 - edge : 0;
    for (let y = top + t; y <= bottomAt[x]; y++) {
      const depth = y - top;
      let c = depth < 3 ? col.g2 : depth < 5 ? col.s0 : depth < 11 ? col.s1 : col.s2;
      if (y === bottomAt[x]) c = col.s3;
      if (depth >= 5 && ((x * 13 + y * 7) % 23 === 0)) c = col.s2;
      cv.set(x, y, c);
    }
    // franja de grama descendo sobre a terra
    if (R() < 0.55) cv.set(x, top + t + 3, col.g3);
    if (R() < 0.25) cv.set(x, top + t + 4, col.g3);
  }
  // pedras embutidas
  for (let i = 0; i < w / 14; i++) {
    const x = Math.floor(8 + R() * (w - 16)), y = Math.floor(top + 7 + R() * 12);
    if (y + 2 >= bottomAt[x]) continue;
    const sw = 2 + Math.floor(R() * 3);
    cv.rect(x, y, sw, 2, col.st);
    cv.rect(x, y, sw, 1, mix(col.st, P.white0, 0.25));
    cv.rect(x, y + 2, sw, 1, col.st2);
  }
  // vermelho brilhante em rachaduras (só no Caos)
  if (kind === 'chaos') {
    for (let i = 0; i < w / 40; i++) {
      let x = Math.floor(10 + R() * (w - 20)), y = top + 6;
      for (let k = 0; k < 8; k++) {
        cv.set(x, y, k < 3 ? P.ember1 : P.ember2);
        x += R() < 0.5 ? 1 : -1; y += R() < 0.6 ? 1 : 0;
        if (y >= bottomAt[x] - 1) break;
      }
    }
  }
  // borda superior da grama com lâminas
  for (let x = 0; x < w; x++) {
    const edge = Math.min(x, w - 1 - x);
    const t = edge < 5 ? 5 - edge : 0;
    cv.set(x, top + t, col.g1);
    cv.set(x, top + t + 1, R() < 0.5 ? col.g1 : col.g2);
    if (R() < 0.6 && edge > 3) {
      const bh = 1 + Math.floor(R() * (kind === 'rest' ? 4 : 3));
      for (let k = 1; k <= bh; k++) cv.set(x, top + t - k, k === bh ? col.g0 : col.g1);
    }
  }
  cv.outline(kind === 'rest' ? P.grass4 : P.ink);
  return { name: `ground_${kind}`, c: cv, ax: 0, ay: top + 1 };
}

// ------------------------------------------------------------ pequenos elementos

export function grassTuft(frame: number, kind: 'rest' | 'chaos' = 'rest'): Sprite {
  const cv = new Canvas(12, 10);
  const c1 = kind === 'rest' ? P.grass1 : P.chaosGrass0, c2 = kind === 'rest' ? P.grass2 : P.chaosGrass1, c0 = kind === 'rest' ? P.grass0 : P.gray0;
  const sway = [0, 1, 0, -1][frame % 4];
  const blades: [number, number, number][] = [[2, 6, -1], [4, 8, 0], [6, 9, 0], [8, 7, 1], [10, 5, 1]];
  for (const [bx, bh, lean] of blades) {
    for (let k = 0; k < bh; k++) {
      const off = Math.round(((lean + sway * 0.6) * k) / bh * 2);
      cv.set(bx + off, 9 - k, k > bh - 3 ? c0 : k > bh / 2 ? c1 : c2);
    }
  }
  return { name: '', c: cv, ax: 6, ay: 9 };
}

export function flowerCluster(color: RGBA, seed: number, frame: number): Sprite {
  const R = rng(seed);
  const cv = new Canvas(14, 10);
  const sway = [0, 1, 0, -1][frame % 4];
  const n = 3 + Math.floor(R() * 2);
  for (let i = 0; i < n; i++) {
    const x = 2 + Math.floor(R() * 10), hgt = 3 + Math.floor(R() * 4);
    const top = 9 - hgt;
    for (let y = 9; y > top; y--) cv.set(x + (y < top + 2 ? sway : 0), y, P.grass2);
    const fx = x + sway;
    cv.set(fx, top - 1, color); cv.set(fx - 1, top, color); cv.set(fx + 1, top, color); cv.set(fx, top + 1, color);
    cv.set(fx, top, P.flowerY);
  }
  for (let x = 1; x < 13; x += 2) cv.set(x, 9, P.grass1);
  cv.outline(P.grass4);
  return { name: '', c: cv, ax: 7, ay: 9 };
}

export function petal(frame: number): Sprite {
  const shapes = [
    ['.ab', 'ab.'],
    ['ab', 'bb'],
    ['ab.', '.bb'],
    ['.a.', 'bb.'],
  ];
  const cv = new Canvas(3, 2);
  cv.grid(shapes[frame % 4], 0, 0, { a: P.blossom0, b: P.blossom2, '.': null });
  return { name: '', c: cv, ax: 1, ay: 1 };
}

export function bench(): Sprite {
  const cv = new Canvas(34, 14);
  cv.rect(1, 4, 32, 3, P.bark0);
  cv.rect(1, 4, 32, 1, hex2('#c18c62'));
  cv.rect(1, 6, 32, 1, P.bark1);
  for (let x = 3; x < 32; x += 5) cv.set(x, 5, P.bark1);
  for (const lx of [3, 28]) { cv.rect(lx, 7, 3, 6, P.bark1); cv.rect(lx + 2, 7, 1, 6, P.bark2); }
  cv.rect(5, 9, 24, 1, P.bark2);
  cv.outline(P.bark3);
  return { name: 'bench', c: cv, ax: 17, ay: 13 };
}

function hex2(h: string): RGBA {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

/** Pequena fonte termal (onsen) com vapor — referência ao título da área. */
export function hotSpring(frame: number): Sprite {
  const w = 56, h = 18;
  const cv = new Canvas(w, h);
  cv.ellipse(28, 11, 25, 5.5, P.stone2);
  cv.ellipse(28, 10, 23, 4.5, P.stone1);
  cv.ellipse(28, 11, 20, 3.5, P.water2);
  cv.ellipse(28, 10.5, 18, 2.6, P.water1);
  // brilhos na água que se movem
  for (let i = 0; i < 4; i++) {
    const x = 14 + ((i * 9 + frame * 3) % 28);
    cv.set(x, 10, P.water0); cv.set(x + 1, 10, P.water0);
  }
  // pedras na borda
  for (const [sx, sy] of [[5, 10], [10, 14], [20, 16], [34, 16], [46, 14], [51, 10], [44, 6], [12, 6]]) {
    cv.ellipse(sx, sy, 2.5, 1.6, P.stone1);
    cv.set(sx - 1, sy - 1, P.stone0);
    cv.set(sx + 1, sy + 1, P.stone3);
  }
  cv.outline(P.stone4);
  return { name: '', c: cv, ax: 28, ay: 16 };
}

export function steamPuff(frame: number): Sprite {
  const cv = new Canvas(9, 9);
  const r = 1.5 + frame * 0.8;
  const a = [150, 120, 80, 40][frame];
  cv.disc(4, 4, r, [255, 255, 255, a]);
  return { name: '', c: cv, ax: 4, ay: 4 };
}

// ------------------------------------------------------------ Mundo do Caos

export function deadTree(seed: number): Sprite {
  const R = rng(seed);
  const w = 90, h = 110;
  const cv = new Canvas(w, h);
  const bx = 45, by = 108;
  const branch = (x: number, y: number, ang: number, len: number, r: number, depth: number) => {
    let cx = x, cy = y;
    for (let i = 0; i < len; i++) {
      cv.disc(cx, cy, r * (1 - (i / len) * 0.6), P.deadwood1);
      ang += (R() - 0.5) * 0.25;
      cx += Math.cos(ang); cy += Math.sin(ang);
    }
    if (depth > 0) {
      branch(cx, cy, ang - 0.5 - R() * 0.3, len * 0.62, r * 0.6, depth - 1);
      branch(cx, cy, ang + 0.45 + R() * 0.3, len * 0.55, r * 0.55, depth - 1);
    } else if (R() < 0.7) {
      // folhas carmesins sobreviventes
      for (let k = 0; k < 3; k++) cv.set(cx + Math.round((R() - 0.5) * 4), cy + Math.round((R() - 0.5) * 3), R() < 0.5 ? P.crimson2 : P.crimson3);
    }
  };
  branch(bx, by, -Math.PI / 2 - 0.08, 46, 4.5, 3);
  // raízes
  branch(bx - 2, by - 3, Math.PI - 0.3, 9, 2, 0);
  branch(bx + 2, by - 3, 0.3, 9, 2, 0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = cv.get(x, y);
    if (c[3] && c[0] === P.deadwood1[0]) {
      if (!cv.alpha(x + 1, y)) cv.set(x, y, P.deadwood2);
      else if (!cv.alpha(x - 1, y)) cv.set(x, y, P.deadwood0);
    }
  }
  cv.outline(P.ink);
  return trim({ name: '', c: cv, ax: bx, ay: by + 1 });
}

export function gravestone(variant: number): Sprite {
  const cv = new Canvas(16, 20);
  if (variant === 0) {
    cv.rect(3, 6, 10, 13, P.stone2);
    cv.disc(7.5, 6, 5, P.stone2);
    cv.rect(3, 6, 2, 13, P.stone1);
    cv.rect(11, 5, 2, 14, P.stone3);
    cv.rect(6, 7, 4, 1, P.stone4); cv.rect(7, 6, 2, 5, P.stone4); // cruz gravada
    cv.set(10, 12, P.stone3); cv.set(11, 13, P.stone3); cv.set(10, 14, P.stone3); // rachadura
  } else {
    cv.poly([[4, 4], [12, 6], [12, 19], [3, 19]], P.stone2);
    cv.rect(3, 6, 2, 13, P.stone1);
    cv.rect(11, 6, 1, 13, P.stone3);
    cv.rect(5, 9, 5, 1, P.stone3); cv.rect(5, 11, 4, 1, P.stone3);
  }
  cv.rect(1, 18, 14, 2, P.chaosGrass1);
  cv.set(2, 17, P.chaosGrass0); cv.set(13, 17, P.chaosGrass0);
  cv.outline(P.ink);
  return trim({ name: '', c: cv, ax: 8, ay: 19 });
}

export function crimsonCrystal(frame: number): Sprite {
  const cv = new Canvas(16, 22);
  const shards: [number, number, number, number][] = [[8, 2, 4, 20], [4, 9, 3, 20], [12, 10, 3, 20]];
  for (const [x, y, hw, by] of shards) {
    cv.poly([[x, y], [x + hw, y + hw + 1], [x + hw - 1, by], [x - hw + 1, by], [x - hw, y + hw + 1]], P.crimson2);
    cv.poly([[x, y], [x, by], [x - hw + 1, by], [x - hw, y + hw + 1]], P.crimson3);
    cv.line(x, y + 1, x, by - 2, P.crimson4);
  }
  if (frame % 2) { cv.set(7, 6, P.white0); cv.set(4, 12, P.crimson4); }
  else { cv.set(8, 8, P.white0); cv.set(12, 13, P.crimson4); }
  cv.rect(1, 20, 14, 2, P.chaosSoil1);
  cv.outline(P.ink);
  return trim({ name: '', c: cv, ax: 8, ay: 21 });
}

export function brokenPillar(): Sprite {
  const cv = new Canvas(22, 50);
  cv.rect(5, 8, 12, 38, P.stone2);
  cv.rect(5, 8, 3, 38, P.stone1);
  cv.rect(14, 8, 3, 38, P.stone3);
  for (let y = 12; y < 44; y += 6) cv.rect(5, y, 12, 1, P.stone3);
  // topo quebrado
  cv.poly([[5, 8], [9, 3], [11, 6], [14, 1], [17, 8]], P.stone2);
  cv.line(9, 3, 11, 6, P.stone1);
  cv.rect(2, 45, 18, 4, P.stone2); cv.rect(2, 45, 18, 1, P.stone1); cv.rect(2, 48, 18, 1, P.stone3);
  // cicatriz carmesim
  cv.line(12, 20, 10, 26, P.crimson2); cv.line(10, 26, 12, 31, P.crimson2);
  // destroços
  cv.rect(18, 46, 3, 2, P.stone2); cv.rect(0, 47, 2, 1, P.stone2);
  cv.outline(P.ink);
  return trim({ name: 'chaos_pillar', c: cv, ax: 11, ay: 48 });
}

export function chaosBanner(frame: number): Sprite {
  const cv = new Canvas(16, 40);
  cv.rect(2, 2, 1, 37, P.deadwood0); cv.rect(3, 2, 1, 37, P.deadwood2);
  cv.rect(1, 2, 12, 1, P.deadwood0);
  const wave = [0, 1, 0, -1][frame % 4];
  for (let y = 3; y < 24; y++) {
    const off = Math.round(Math.sin((y / 6) + frame) * 0.8) + (y > 14 ? wave : 0);
    const ww = y > 19 ? 9 - (y - 19) * 2 : 9;
    for (let x = 0; x < ww; x++) cv.set(4 + x + off, y, x === 0 ? P.crimson1 : x > ww - 2 ? P.crimson1 : P.crimson2);
  }
  // emblema: olho de alma
  cv.set(8, 9, P.white0); cv.set(9, 9, P.white0); cv.set(7, 10, P.white0); cv.set(10, 10, P.white0); cv.set(8, 11, P.white0); cv.set(9, 11, P.white0); cv.set(8, 10, P.ink); cv.set(9, 10, P.ink);
  cv.outline(P.ink);
  return trim({ name: '', c: cv, ax: 3, ay: 39 });
}

export function ember(frame: number): Sprite {
  const cv = new Canvas(2, 2);
  const c = [P.ember0, P.ember1, P.ember2, P.crimson1][frame % 4];
  cv.set(0, 0, c);
  if (frame < 2) cv.set(1, 0, c);
  return { name: '', c: cv, ax: 0, ay: 0 };
}

export function fogPuff(): Sprite {
  const cv = new Canvas(40, 12);
  for (let y = 0; y < 12; y++) for (let x = 0; x < 40; x++) {
    const d = Math.hypot((x - 20) / 20, (y - 6) / 6);
    if (d < 1) cv.set(x, y, [120, 30, 45, d < 0.5 ? 40 : 22]);
  }
  return { name: 'fx_fog', c: cv, ax: 20, ay: 6 };
}
