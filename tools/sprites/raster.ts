// Biblioteca mínima de rasterização em pixel art (sem antialiasing).
// Todas as primitivas escrevem pixels inteiros — nada de suavização.

export type RGBA = [number, number, number, number];

export function hex(h: string, a = 255): RGBA {
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
}

export function mix(a: RGBA, b: RGBA, t: number): RGBA {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
    Math.round(a[3] + (b[3] - a[3]) * t),
  ];
}

/** Gerador pseudoaleatório determinístico (mulberry32) — assets reprodutíveis. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Canvas {
  readonly data: Uint8ClampedArray;
  constructor(readonly w: number, readonly h: number) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  in(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  get(x: number, y: number): RGBA {
    if (!this.in(x, y)) return [0, 0, 0, 0];
    const i = (y * this.w + x) * 4;
    return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
  }

  alpha(x: number, y: number) {
    return this.in(x, y) ? this.data[(y * this.w + x) * 4 + 3] : 0;
  }

  set(x: number, y: number, c: RGBA | null | undefined) {
    x = Math.round(x);
    y = Math.round(y);
    if (!c || !this.in(x, y)) return;
    const i = (y * this.w + x) * 4;
    if (c[3] === 255 || c[3] === 0) {
      if (c[3] === 0) return;
      this.data[i] = c[0];
      this.data[i + 1] = c[1];
      this.data[i + 2] = c[2];
      this.data[i + 3] = 255;
      return;
    }
    // Mistura simples para efeitos translúcidos (brilhos, sombras).
    const a = c[3] / 255;
    const da = this.data[i + 3] / 255;
    const oa = a + da * (1 - a);
    for (let k = 0; k < 3; k++) {
      this.data[i + k] = (c[k] * a + this.data[i + k] * da * (1 - a)) / (oa || 1);
    }
    this.data[i + 3] = oa * 255;
  }

  clear(x: number, y: number) {
    if (!this.in(x, y)) return;
    this.data[(y * this.w + x) * 4 + 3] = 0;
  }

  rect(x: number, y: number, w: number, h: number, c: RGBA) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }

  /** Linha de Bresenham. */
  line(x0: number, y0: number, x1: number, y1: number, c: RGBA, thick = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      if (thick <= 1) this.set(x0, y0, c);
      else this.disc(x0, y0, (thick - 1) / 2, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  /** Disco preenchido (raio pode ser fracionário: 0.5 = 2x2). */
  disc(cx: number, cy: number, r: number, c: RGBA) {
    const r2 = (r + 0.35) * (r + 0.35);
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++)
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r2) this.set(x, y, c);
      }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGBA) {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const dx = (x - cx) / (rx + 0.35), dy = (y - cy) / (ry + 0.35);
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
  }

  /** Polígono preenchido (regra par-ímpar, centros de pixel). */
  poly(pts: [number, number][], c: RGBA) {
    const ys = pts.map((p) => p[1]);
    const minY = Math.floor(Math.min(...ys)), maxY = Math.ceil(Math.max(...ys));
    for (let y = minY; y <= maxY; y++) {
      const yc = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.set(x, y, c);
    }
  }

  /** Desenha um template de caracteres; cada caractere mapeia para uma cor. */
  grid(rows: string[], x: number, y: number, pal: Record<string, RGBA | null>, flip = false) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        const c = pal[ch];
        if (c) this.set(flip ? x + row.length - 1 - i : x + i, y + j, c);
      }
    });
  }

  blit(src: Canvas, dx: number, dy: number, opts: { flip?: boolean; only?: (c: RGBA) => boolean } = {}) {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const c = src.get(x, y);
        if (c[3] === 0) continue;
        if (opts.only && !opts.only(c)) continue;
        this.set(opts.flip ? dx + src.w - 1 - x : dx + x, dy + y, c);
      }
  }

  /** Contorno externo: pinta vizinhos transparentes (4-vizinhança) de pixels opacos. */
  outline(c: RGBA, diag = false) {
    const add: number[] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.alpha(x, y) > 0) continue;
        const n =
          this.alpha(x - 1, y) > 0 || this.alpha(x + 1, y) > 0 || this.alpha(x, y - 1) > 0 || this.alpha(x, y + 1) > 0 ||
          (diag && (this.alpha(x - 1, y - 1) > 0 || this.alpha(x + 1, y - 1) > 0 || this.alpha(x - 1, y + 1) > 0 || this.alpha(x + 1, y + 1) > 0));
        if (n) add.push(x, y);
      }
    for (let k = 0; k < add.length; k += 2) this.set(add[k], add[k + 1], c);
  }

  /** Contorno interno: pinta as bordas do próprio desenho com outra cor. */
  innerEdge(c: RGBA, sides: { top?: boolean; left?: boolean; right?: boolean; bottom?: boolean } = { top: true, left: true, right: true, bottom: true }) {
    const set: number[] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.alpha(x, y) === 0) continue;
        if ((sides.left && this.alpha(x - 1, y) === 0) || (sides.right && this.alpha(x + 1, y) === 0) ||
          (sides.top && this.alpha(x, y - 1) === 0) || (sides.bottom && this.alpha(x, y + 1) === 0)) set.push(x, y);
      }
    for (let k = 0; k < set.length; k += 2) this.set(set[k], set[k + 1], c);
  }

  /** Substitui cores (paleta) — útil para variações. */
  recolor(map: Map<string, RGBA>) {
    for (let i = 0; i < this.data.length; i += 4) {
      if (this.data[i + 3] === 0) continue;
      const key = `${this.data[i]},${this.data[i + 1]},${this.data[i + 2]}`;
      const c = map.get(key);
      if (c) { this.data[i] = c[0]; this.data[i + 1] = c[1]; this.data[i + 2] = c[2]; }
    }
  }

  /** Rotação por vizinho mais próximo em torno de (px, py). */
  rotated(angleDeg: number, px: number, py: number): Canvas {
    const out = new Canvas(this.w, this.h);
    const a = (-angleDeg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const dx = x + 0.5 - px, dy = y + 0.5 - py;
        const sx = Math.floor(px + dx * ca - dy * sa), sy = Math.floor(py + dx * sa + dy * ca);
        const c = this.get(sx, sy);
        if (c[3]) out.set(x, y, c);
      }
    return out;
  }

  /** Retângulo mínimo com pixels opacos. */
  bounds() {
    let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (this.alpha(x, y)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  crop(x: number, y: number, w: number, h: number) {
    const out = new Canvas(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = this.get(x + i, y + j); if (c[3]) out.set(i, j, c); }
    return out;
  }

  clone() {
    const c = new Canvas(this.w, this.h);
    c.data.set(this.data);
    return c;
  }

  scaled(k: number) {
    const out = new Canvas(this.w * k, this.h * k);
    for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) {
      const c = this.get(Math.floor(x / k), Math.floor(y / k));
      if (c[3]) { const i = (y * out.w + x) * 4; out.data[i] = c[0]; out.data[i + 1] = c[1]; out.data[i + 2] = c[2]; out.data[i + 3] = c[3]; }
    }
    return out;
  }
}
