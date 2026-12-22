// Ferramentas comuns do bestiário do Mundo do Caos (Fase 4): poses, membros,
// armas, cores extras e o conjunto padrão de animações. Usa a paleta e o raster
// de tools/sprites sem alterá-los. Os monstros olham para a direita; o jogo os
// espelha para encarar os heróis.
import { Canvas, hex, type RGBA } from '../sprites/raster';
import { P } from '../sprites/palette';

export { Canvas, P };
export type { RGBA };

/** Cores de apoio do bestiário: só tons escuros e dessaturados, para não fugir da identidade. */
export const X = {
  bone0: hex('#ece3cf'), bone1: hex('#c9bda3'), bone2: hex('#8f8470'),
  rot0: hex('#8a9a5b'), rot1: hex('#5e6b3c'), rot2: hex('#394026'),
  violet0: hex('#b48ee0'), violet1: hex('#7a52a8'), violet2: hex('#45296b'), violet3: hex('#24133d'),
  rust0: hex('#a8673d'), rust1: hex('#6e3f24'),
  straw0: hex('#d9b45a'), straw1: hex('#a5843a'), straw2: hex('#6b5424'),
  flesh0: hex('#b88a7a'), flesh1: hex('#8a5f55'), flesh2: hex('#5c3b36'),
  wrap0: hex('#d8cdb4'), wrap1: hex('#a89c80'), wrap2: hex('#6f6552'),
  fire0: hex('#ffd27a'), fire1: hex('#ff8a3c'), fire2: hex('#c8421f'),
};

/** Pose de um quadro. `atk`: -1 (preparo máximo) a 1 (golpe concluído). */
export interface Pose { t: number; step: number; bob: number; atk: number; lean: number; hurt: boolean }
export const pose = (p: Partial<Pose> = {}): Pose => ({ t: 0, step: 0, bob: 0, atk: 0, lean: 0, hurt: false, ...p });

export const rad = (d: number) => (d * Math.PI) / 180;
/** Ponta de um segmento: ângulo 0 aponta para baixo, 90 para a frente, 180 para cima. */
export const tip = (x: number, y: number, deg: number, len: number) => ({ x: x + Math.sin(rad(deg)) * len, y: y + Math.cos(rad(deg)) * len });

export function finish(c: Canvas) {
  c.outline(P.ink);
  return c;
}

/** Desfaz o corpo em cinzas e brasas (morte). */
export function dissolve(src: Canvas, t: number, seed = 1, spark: RGBA = P.crimson3): Canvas {
  const out = new Canvas(src.w, src.h);
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const c = src.get(x, y);
    if (!c[3]) continue;
    const k = r();
    if (k < t) {
      if (k > t - 0.12) out.set(x + Math.round((r() - 0.5) * 4 * t), y - Math.round(t * 6 * r()), k > t - 0.05 ? spark : P.ink3);
      continue;
    }
    out.set(x, y + Math.round(t * 2), c);
  }
  return out;
}

/** Membro grosso com articulação: devolve o ponto final. */
export function limb(c: Canvas, x: number, y: number, a1: number, l1: number, a2: number, l2: number, col: RGBA, w: number, col2 = col) {
  const j = tip(x, y, a1, l1);
  const e = tip(j.x, j.y, a2, l2);
  c.line(x, y, j.x, j.y, col, w);
  c.line(j.x, j.y, e.x, e.y, col2, Math.max(1, w - 1));
  return e;
}

/** Olho brilhante (ou fechado quando ferido). */
export function eye(c: Canvas, x: number, y: number, hurt: boolean, col: RGBA = P.crimson3, size = 1) {
  if (hurt) { c.line(x - size + 1, y, x + size, y, P.white0); return; }
  c.rect(Math.round(x), Math.round(y), size, size, col);
  if (size > 1) c.set(Math.round(x), Math.round(y), P.white0);
}

// ------------------------------------------------------------ armas

export function blade(c: Canvas, x: number, y: number, deg: number, len: number, o: { w?: number; edge?: RGBA; core?: RGBA; guard?: RGBA; hilt?: number } = {}) {
  const w = o.w ?? 3;
  const a = tip(x, y, deg, 2), b = tip(x, y, deg, len);
  c.line(a.x, a.y, b.x, b.y, o.edge ?? P.silver3, w);
  c.line(a.x, a.y, tip(x, y, deg, len - 1).x, tip(x, y, deg, len - 1).y, o.core ?? P.silver1, Math.max(1, w - 2));
  const g1 = tip(a.x, a.y, deg + 90, 3), g2 = tip(a.x, a.y, deg - 90, 3);
  c.line(g1.x, g1.y, g2.x, g2.y, o.guard ?? P.ink2, 2);
  const h = tip(x, y, deg + 180, o.hilt ?? 3);
  c.line(x, y, h.x, h.y, P.ink2, 2);
}

export function pole(c: Canvas, x: number, y: number, deg: number, back: number, front: number, col: RGBA = P.deadwood0, w = 2) {
  const a = tip(x, y, deg + 180, back), b = tip(x, y, deg, front);
  c.line(a.x, a.y, b.x, b.y, col, w);
  return b;
}

export function spearHead(c: Canvas, x: number, y: number, deg: number, len = 6, col: RGBA = P.silver2) {
  const b = tip(x, y, deg, len);
  const l = tip(x, y, deg + 90, 2), r = tip(x, y, deg - 90, 2);
  c.poly([[l.x, l.y], [b.x, b.y], [r.x, r.y]], col);
  c.line(x, y, b.x, b.y, P.silver1);
}

/** Lâmina curva (foice/gancho) presa na ponta de uma haste. */
export function crescent(c: Canvas, x: number, y: number, deg: number, size: number, col: RGBA = P.silver2, edge: RGBA = P.silver0) {
  for (let k = 0; k <= 10; k++) {
    const p = tip(x, y, deg + 90 - k * 11, size * (0.4 + Math.sin((k / 10) * Math.PI) * 0.6));
    c.disc(p.x, p.y, k > 2 && k < 9 ? 1 : 0.5, col);
    if (k > 1 && k < 10) c.set(Math.round(p.x), Math.round(p.y) + 1, edge);
  }
}

/** Rastro de golpe (arco claro) para os quadros de ataque. */
export function swoosh(c: Canvas, x: number, y: number, r: number, from: number, to: number, col: RGBA = [255, 210, 210, 210]) {
  for (let a = from; a <= to; a += 5) {
    const p = tip(x, y, a, r);
    c.set(Math.round(p.x), Math.round(p.y), col);
    if ((a / 5) % 2 === 0) { const q = tip(x, y, a, r - 1); c.set(Math.round(q.x), Math.round(q.y), [255, 255, 255, 170]); }
  }
}

/** Brilho de conjuração (círculo de partículas). */
export function sparkle(c: Canvas, x: number, y: number, r: number, t: number, col: RGBA) {
  for (let k = 0; k < 6; k++) {
    const p = tip(x, y, k * 60 + t * 40, r);
    c.set(Math.round(p.x), Math.round(p.y), col);
  }
  c.disc(x, y, 1, col);
}

// ------------------------------------------------------------ animações

export interface AnimOut { name: string; fps: number; loop: boolean; frames: Canvas[] }
export interface SheetOut { id: string; size: number; anims: AnimOut[] }

export interface AnimSpec {
  /** Amplitude do passo e do balanço. */
  step?: number;
  walkFps?: number;
  /** Flutuantes usam o idle como caminhada. */
  floats?: boolean;
  /** Sequência do golpe (valores de atk). */
  attack?: number[];
  attackFps?: number;
  idleFps?: number;
  spark?: RGBA;
  seed?: number;
}

const ATTACK = [-0.5, -1, 0.5, 1, 0.3];
const ATTACK_BOSS = [-0.5, -1, -1, 0.6, 1, 0.3];

export function sheet(id: string, size: number, draw: (p: Pose) => Canvas, spec: AnimSpec = {}): SheetOut {
  const seq = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
  const S = spec.step ?? 3;
  const idle = seq(4, (i) => draw(pose({ t: i / 4, bob: i === 1 || i === 2 ? 1 : 0 })));
  const walk = spec.floats ? seq(4, (i) => draw(pose({ t: i / 4 + 0.125, bob: i % 2 }))) : seq(6, (i) => draw(pose({
    t: i / 6, step: Math.round(Math.sin((i / 6) * Math.PI * 2) * S), bob: i % 3 === 0 ? 0 : 1,
  })));
  const atk = (spec.attack ?? (size > 64 ? ATTACK_BOSS : ATTACK)).map((a, i) => draw(pose({ t: i / 6, atk: a, lean: a > 0 ? 2 : -1 })));
  const hurt = [draw(pose({ hurt: true, lean: -3 })), draw(pose({ hurt: true, lean: -1 }))];
  const n = size > 64 ? 7 : 6;
  const dead = draw(pose({ hurt: true, lean: -2, bob: 2 }));
  const death = seq(n, (i) => dissolve(dead, i / (n - 1), spec.seed ?? 3, spec.spark ?? P.crimson3));
  return {
    id, size, anims: [
      { name: 'idle', fps: spec.idleFps ?? 5, loop: true, frames: idle },
      { name: 'walk', fps: spec.walkFps ?? 8, loop: true, frames: walk },
      { name: 'attack', fps: spec.attackFps ?? (size > 64 ? 9 : 10), loop: false, frames: atk },
      { name: 'hurt', fps: 8, loop: false, frames: hurt },
      { name: 'death', fps: size > 64 ? 8 : 10, loop: false, frames: death },
    ],
  };
}
