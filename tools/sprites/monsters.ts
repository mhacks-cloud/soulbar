// Monstros do Mundo do Caos (estágio 1.0 — Entrada do Caos). Desenhados
// olhando para a direita; em runtime são espelhados para encarar os heróis.
import { Canvas, RGBA } from './raster';
import { P } from './palette';
import type { AnimDef } from './characters';

export interface MonsterSheet { id: string; size: number; anims: { name: string; fps: number; loop: boolean; frames: Canvas[] }[] }

const rad = (d: number) => (d * Math.PI) / 180;

function finish(c: Canvas) {
  c.outline(P.ink);
  return c;
}

/** Desfaz em cinzas/partículas para a animação de morte. */
function dissolve(src: Canvas, t: number, seed = 1): Canvas {
  const out = new Canvas(src.w, src.h);
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const c = src.get(x, y);
    if (!c[3]) continue;
    const k = r();
    if (k < t) {
      if (k > t - 0.12) out.set(x + Math.round((r() - 0.5) * 4 * t), y - Math.round(t * 6 * r()), k > t - 0.05 ? P.crimson3 : P.ink3);
      continue;
    }
    out.set(x, y + Math.round(t * 2), c);
  }
  return out;
}

// ------------------------------------------------------------ Carniçal

function ghoul(p: { bob?: number; step?: number; arm?: number; lean?: number; hurt?: boolean }): Canvas {
  const c = new Canvas(64, 64);
  const bob = p.bob ?? 0, step = p.step ?? 0, arm = p.arm ?? 0, lean = p.lean ?? 0;
  const base = 60;
  const hip = { x: 28 + lean * 0.3, y: base - 13 + bob };
  // pernas magras
  c.line(hip.x - 2, hip.y, hip.x - 4 - step, base - 1, P.gray1, 3);
  c.line(hip.x + 2, hip.y, hip.x + 4 + step, base - 1, P.gray0, 3);
  c.rect(hip.x - 6 - step, base - 1, 4, 2, P.gray2); c.rect(hip.x + 3 + step, base - 1, 5, 2, P.gray1);
  // tronco curvado para frente
  const sh = { x: hip.x + 7 + lean, y: hip.y - 12 };
  c.poly([[hip.x - 5, hip.y + 1], [hip.x + 5, hip.y + 1], [sh.x + 5, sh.y + 2], [sh.x - 3, sh.y - 2]], P.gray1);
  c.line(hip.x - 4, hip.y, sh.x - 3, sh.y - 1, P.gray2);
  // costelas
  for (let k = 0; k < 3; k++) c.line(hip.x + 0 + k * 2, hip.y - 4 - k * 2, hip.x + 4 + k * 2, hip.y - 5 - k * 2, P.gray2);
  // trapos negros
  c.poly([[hip.x - 6, hip.y - 2], [hip.x + 6, hip.y - 1], [hip.x + 7, hip.y + 6], [hip.x + 3, hip.y + 4], [hip.x, hip.y + 7], [hip.x - 3, hip.y + 4], [hip.x - 7, hip.y + 6]], P.ink2);
  c.line(hip.x - 6, hip.y - 2, hip.x + 6, hip.y - 1, P.crimson1);
  // braço de trás
  const a2 = rad(20 + arm * 0.6);
  c.line(sh.x - 1, sh.y + 1, sh.x - 1 + Math.sin(a2) * 9, sh.y + 1 + Math.cos(a2) * 9, P.gray2, 3);
  // cabeça baixa e projetada
  const hx = sh.x + 5, hy = sh.y - 3;
  c.ellipse(hx, hy, 5, 4.5, P.gray0);
  c.rect(hx - 4, hy - 4, 7, 2, P.ink3); // cabelo ralo
  c.line(hx - 5, hy - 3, hx - 7, hy + 3, P.ink3);
  if (p.hurt) { c.set(hx + 2, hy, P.white0); c.set(hx + 4, hy, P.white0); }
  else { c.rect(hx + 1, hy - 1, 2, 2, P.crimson3); c.set(hx + 4, hy - 1, P.crimson3); c.set(hx + 1, hy - 1, P.crimson4); }
  c.line(hx + 1, hy + 3, hx + 4, hy + 3, P.ink); // boca
  c.set(hx + 2, hy + 4, P.white1); c.set(hx + 4, hy + 4, P.white1);
  // braço da frente com garras
  const a = rad(30 + arm);
  const el = { x: sh.x + 2 + Math.sin(a) * 6, y: sh.y + 2 + Math.cos(a) * 6 };
  const ha = rad(10 + arm * 1.3);
  const hd = { x: el.x + Math.sin(ha) * 7, y: el.y + Math.cos(ha) * 7 };
  c.line(sh.x + 2, sh.y + 2, el.x, el.y, P.gray0, 3);
  c.line(el.x, el.y, hd.x, hd.y, P.gray0, 3);
  for (let k = -1; k <= 1; k++) c.line(hd.x, hd.y, hd.x + 3 + Math.sin(ha) * 2, hd.y + 2 + k * 1.5, P.white1);
  return finish(c);
}

// ------------------------------------------------------------ Lobo Corrompido

function wolf(p: { phase?: number; run?: boolean; bite?: number; hurt?: boolean }): Canvas {
  const c = new Canvas(64, 64);
  const base = 60, ph = p.phase ?? 0, bite = p.bite ?? 0;
  const body = { x: 28 + bite * 3, y: base - 15 + Math.round(Math.sin(ph) * (p.run ? 1.5 : 0.5)) };
  const legs: [number, number, number][] = [[-9, 0, 1], [-6, Math.PI, 0], [8, Math.PI, 1], [11, 0, 0]];
  for (const [lx, off, back] of legs) {
    const sw = Math.sin(ph + off) * (p.run ? 5 : 2.5);
    const col = back ? P.ink2 : P.ink3;
    const top = { x: body.x + lx, y: body.y + 3 };
    const knee = { x: top.x + sw * 0.4, y: top.y + 6 };
    const foot = { x: top.x + sw, y: base - 1 - Math.max(0, Math.cos(ph + off) * (p.run ? 2 : 0)) };
    c.line(top.x, top.y, knee.x, knee.y, col, 3);
    c.line(knee.x, knee.y, foot.x, foot.y, col, 2);
    c.rect(foot.x - 1, foot.y, 3, 1, P.ink);
  }
  // cauda
  c.line(body.x - 13, body.y - 2, body.x - 20, body.y - 6 + Math.sin(ph) * 2, P.ink2, 3);
  c.line(body.x - 18, body.y - 5 + Math.sin(ph) * 2, body.x - 22, body.y - 3 + Math.sin(ph) * 2, P.ink3, 2);
  // corpo
  c.ellipse(body.x, body.y, 14, 6, P.ink3);
  c.ellipse(body.x + 1, body.y - 2, 12, 3, P.gray2);
  // pelos eriçados nas costas
  for (let k = -10; k <= 8; k += 3) c.line(body.x + k, body.y - 5, body.x + k - 2, body.y - 8, P.ink3);
  // rachaduras carmesins
  c.line(body.x - 6, body.y - 1, body.x - 2, body.y + 2, P.ember1);
  c.line(body.x - 2, body.y + 2, body.x + 2, body.y + 1, P.ember2);
  c.line(body.x + 5, body.y - 2, body.x + 7, body.y + 1, P.ember1);
  // cabeça
  const hx = body.x + 15 + bite * 2, hy = body.y - 5 - bite;
  c.ellipse(hx, hy, 5, 4, P.ink3);
  c.poly([[hx + 2, hy - 2], [hx + 10, hy + 1 - bite], [hx + 9, hy + 3 - bite], [hx + 2, hy + 3]], P.ink3); // focinho
  if (bite > 0) { c.poly([[hx + 2, hy + 3], [hx + 9, hy + 5 + bite], [hx + 3, hy + 5]], P.ink3); c.line(hx + 4, hy + 3, hx + 8, hy + 3 + bite, P.white0); }
  c.set(hx + 10, hy, P.ink); // nariz
  c.poly([[hx - 3, hy - 3], [hx - 1, hy - 9], [hx + 1, hy - 3]], P.ink3); // orelha
  c.set(hx - 1, hy - 6, P.crimson2);
  if (!p.hurt) { c.rect(hx + 2, hy - 1, 2, 1, P.crimson4); c.set(hx + 3, hy - 2, P.crimson3); }
  else c.set(hx + 2, hy - 1, P.white0);
  return finish(c);
}

// ------------------------------------------------------------ Espectro Carmesim

function wisp(p: { t: number; attack?: number; hurt?: boolean }): Canvas {
  const c = new Canvas(64, 64);
  const t = p.t, atk = p.attack ?? 0;
  const cx = 30 + atk * 3, cy = 34 + Math.round(Math.sin(t) * 2);
  // cauda de chamas
  for (let i = 0; i < 9; i++) {
    const k = i / 8;
    const x = cx - 4 - i * 2 + Math.sin(t * 2 + i) * 1.5;
    const y = cy + 6 + i * 1.6;
    c.disc(x, y, 4.5 * (1 - k) + 0.5, i < 3 ? P.crimson2 : i < 6 ? P.crimson1 : P.crimson0);
  }
  // corpo de fogo
  c.ellipse(cx, cy, 8, 9, P.crimson2);
  c.ellipse(cx + 1, cy - 1, 6, 7, P.crimson3);
  // labaredas no topo
  for (let i = -2; i <= 2; i++) {
    const fh = 5 + ((i + Math.round(t * 2)) % 3 + 3) % 3 * 2;
    c.poly([[cx + i * 3 - 2, cy - 6], [cx + i * 3 + Math.sin(t + i), cy - 6 - fh], [cx + i * 3 + 2, cy - 6]], i % 2 ? P.crimson3 : P.crimson4);
  }
  // máscara branca
  c.ellipse(cx + 2, cy, 4.5, 5, P.white0);
  c.line(cx - 2, cy + 3, cx + 6, cy + 3, P.white2);
  if (p.hurt) { c.line(cx, cy - 1, cx + 1, cy, P.ink); c.line(cx + 3, cy - 1, cx + 4, cy, P.ink); }
  else { c.rect(cx, cy - 2, 2, 3, P.ink); c.rect(cx + 3, cy - 2, 2, 3, P.ink); c.set(cx + 1, cy - 1, P.crimson4); c.set(cx + 4, cy - 1, P.crimson4); }
  c.rect(cx + 1, cy + 3, 3, 1, P.ink);
  if (atk > 1) for (let i = 0; i < 5; i++) c.set(cx + 10 + i * 2, cy - 2 + (i % 2) * 3, P.crimson4);
  return finish(c);
}

// ------------------------------------------------------------ Cavaleiro Profano (elite/chefe)

function knight(p: { bob?: number; step?: number; sword?: number; lean?: number; hurt?: boolean; slash?: boolean }): Canvas {
  const S = 96;
  const c = new Canvas(S, S);
  const base = 92, bob = p.bob ?? 0, step = p.step ?? 0, lean = p.lean ?? 0;
  const hip = { x: 40 + lean * 0.4, y: base - 24 + bob };
  const sh = { x: hip.x + lean, y: hip.y - 20 };
  // capa
  c.poly([[sh.x - 8, sh.y - 2], [sh.x + 2, sh.y - 2], [hip.x - 2, hip.y + 18], [hip.x - 20 - lean, hip.y + 20], [hip.x - 18, hip.y + 4]], P.crimson1);
  c.line(sh.x - 8, sh.y, hip.x - 19 - lean, hip.y + 19, P.crimson2);
  c.line(hip.x - 20 - lean, hip.y + 20, hip.x - 2, hip.y + 18, P.crimson0);
  // pernas
  const leg = (dx: number, s: number, col: RGBA) => {
    c.line(hip.x + dx, hip.y, hip.x + dx + s, base - 4, col, 7);
    c.rect(hip.x + dx + s - 4, base - 5, 10, 5, P.ink2);
    c.rect(hip.x + dx + s - 4, base - 5, 10, 1, P.silver4);
    c.rect(hip.x + dx + s - 2, hip.y + 9, 6, 4, P.silver3);
  };
  leg(-4, -step - 3, P.ink2);
  leg(4, step + 3, P.ink3);
  // tronco blindado
  c.poly([[sh.x - 10, sh.y], [sh.x + 10, sh.y], [hip.x + 8, hip.y + 2], [hip.x - 8, hip.y + 2]], P.ink3);
  c.poly([[sh.x - 6, sh.y + 3], [sh.x + 7, sh.y + 3], [hip.x + 5, hip.y - 4], [hip.x - 4, hip.y - 4]], P.silver4);
  c.line(sh.x - 5, sh.y + 4, hip.x - 3, hip.y - 5, P.silver3);
  // núcleo carmesim no peito
  c.disc(sh.x + 1, sh.y + 8, 2.5, P.crimson2); c.disc(sh.x + 1, sh.y + 8, 1, P.crimson4);
  c.rect(hip.x - 8, hip.y - 2, 17, 3, P.ink2); c.rect(hip.x - 1, hip.y - 2, 3, 3, P.crimson2);
  // saiote de placas
  for (let k = -8; k < 8; k += 4) c.poly([[hip.x + k, hip.y + 1], [hip.x + k + 4, hip.y + 1], [hip.x + k + 4, hip.y + 8], [hip.x + k, hip.y + 7]], k % 8 ? P.ink3 : P.silver4);
  // elmo com chifres
  const hx = sh.x + 2, hy = sh.y - 9;
  c.ellipse(hx, hy, 8, 8, P.ink3);
  c.ellipse(hx - 1, hy - 1, 6, 6, P.silver4);
  c.rect(hx - 1, hy - 1, 9, 3, P.ink);
  c.rect(hx + 2, hy, 5, 1, p.hurt ? P.white0 : P.crimson4); // fenda brilhante
  c.poly([[hx - 5, hy - 6], [hx - 12, hy - 14], [hx - 14, hy - 20], [hx - 9, hy - 12], [hx - 2, hy - 8]], P.white1);
  c.poly([[hx + 3, hy - 7], [hx + 6, hy - 16], [hx + 10, hy - 20], [hx + 8, hy - 13], [hx + 6, hy - 6]], P.white1);
  c.line(hx - 12, hy - 14, hx - 14, hy - 20, P.white2);
  // ombreiras
  c.ellipse(sh.x - 8, sh.y + 1, 5, 4, P.silver3); c.ellipse(sh.x + 9, sh.y + 1, 5, 4, P.silver3);
  c.line(sh.x - 12, sh.y - 1, sh.x - 5, sh.y - 3, P.silver2);
  // espadão
  const a = rad(p.sword ?? 160);
  const gx = sh.x + 12, gy = sh.y + 12;
  const dx = Math.sin(a), dy = Math.cos(a);
  c.line(gx + dx * 4, gy + dy * 4, gx + dx * 34, gy + dy * 34, P.silver3, 5);
  c.line(gx + dx * 4, gy + dy * 4, gx + dx * 33, gy + dy * 33, P.silver1, 2);
  c.line(gx + dx * 6, gy + dy * 6, gx + dx * 30, gy + dy * 30, P.crimson2, 1);
  c.line(gx + dx * 3 - dy * 6, gy + dy * 3 + dx * 6, gx + dx * 3 + dy * 6, gy + dy * 3 - dx * 6, P.ink2, 3);
  c.line(gx - dx * 4, gy - dy * 4, gx + dx * 2, gy + dy * 2, P.ink2, 3);
  // braço
  c.line(sh.x + 8, sh.y + 2, gx, gy, P.ink3, 6);
  c.disc(gx, gy, 3, P.silver3);
  if (p.slash) {
    for (let k = 0; k < 120; k += 4) {
      const aa = rad(k + 30);
      c.set(gx + Math.sin(aa) * 36, gy - Math.cos(aa) * 30 + 10, [255, 120, 120, 200]);
      c.set(gx + Math.sin(aa) * 34, gy - Math.cos(aa) * 28 + 10, [255, 255, 255, 170]);
    }
  }
  return finish(c);
}

export function buildMonsters(): MonsterSheet[] {
  const seq = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
  const ghoulIdle = seq(4, (i) => ghoul({ bob: i % 2, arm: i < 2 ? 0 : 4 }));
  const ghoulDeath = seq(6, (i) => dissolve(ghoul({ bob: 2, arm: -10, hurt: true, lean: -2 }), i / 5, 3));
  const wolfIdle = seq(4, (i) => wolf({ phase: i * 0.4 }));
  const wispIdle = seq(4, (i) => wisp({ t: i * 1.57 }));
  const kIdle = seq(4, (i) => knight({ bob: i > 1 ? 1 : 0 }));
  return [
    {
      id: 'ghoul', size: 64, anims: [
        { name: 'idle', fps: 5, loop: true, frames: ghoulIdle },
        { name: 'walk', fps: 8, loop: true, frames: seq(6, (i) => ghoul({ step: Math.round(Math.sin((i / 6) * Math.PI * 2) * 3), bob: i % 3 === 0 ? 0 : 1, arm: Math.sin((i / 6) * Math.PI * 2) * 10 })) },
        { name: 'attack', fps: 10, loop: false, frames: [ghoul({ arm: -40, lean: -2 }), ghoul({ arm: -70, lean: -3 }), ghoul({ arm: 60, lean: 4 }), ghoul({ arm: 80, lean: 4 }), ghoul({ arm: 20, lean: 1 })] },
        { name: 'hurt', fps: 8, loop: false, frames: [ghoul({ lean: -4, hurt: true, arm: -20 }), ghoul({ lean: -2, hurt: true })] },
        { name: 'death', fps: 10, loop: false, frames: ghoulDeath },
      ],
    },
    {
      id: 'wolf', size: 64, anims: [
        { name: 'idle', fps: 5, loop: true, frames: wolfIdle },
        { name: 'walk', fps: 12, loop: true, frames: seq(6, (i) => wolf({ phase: (i / 6) * Math.PI * 2, run: true })) },
        { name: 'attack', fps: 12, loop: false, frames: [wolf({ bite: 0, phase: 1 }), wolf({ bite: 1 }), wolf({ bite: 3 }), wolf({ bite: 3 }), wolf({ bite: 1 })] },
        { name: 'hurt', fps: 8, loop: false, frames: [wolf({ hurt: true, bite: -1 }), wolf({ hurt: true })] },
        { name: 'death', fps: 10, loop: false, frames: seq(6, (i) => dissolve(wolf({ hurt: true }), i / 5, 5)) },
      ],
    },
    {
      id: 'wisp', size: 64, anims: [
        { name: 'idle', fps: 8, loop: true, frames: wispIdle },
        { name: 'walk', fps: 8, loop: true, frames: wispIdle },
        { name: 'attack', fps: 10, loop: false, frames: [wisp({ t: 0, attack: 0 }), wisp({ t: 0.5, attack: 1 }), wisp({ t: 1, attack: 2 }), wisp({ t: 1.5, attack: 3 }), wisp({ t: 2, attack: 1 })] },
        { name: 'hurt', fps: 8, loop: false, frames: [wisp({ t: 0, hurt: true }), wisp({ t: 1, hurt: true })] },
        { name: 'death', fps: 10, loop: false, frames: seq(6, (i) => dissolve(wisp({ t: 0, hurt: true }), i / 5, 7)) },
      ],
    },
    {
      id: 'knight', size: 96, anims: [
        { name: 'idle', fps: 4, loop: true, frames: kIdle },
        { name: 'walk', fps: 7, loop: true, frames: seq(6, (i) => knight({ step: Math.round(Math.sin((i / 6) * Math.PI * 2) * 4), bob: i % 3 === 0 ? 0 : 1 })) },
        { name: 'attack', fps: 9, loop: false, frames: [knight({ sword: 200, lean: -2 }), knight({ sword: 240, lean: -4 }), knight({ sword: 80, lean: 5, slash: true }), knight({ sword: 60, lean: 5, slash: true }), knight({ sword: 120, lean: 2 }), knight({ sword: 160 })] },
        { name: 'hurt', fps: 8, loop: false, frames: [knight({ lean: -4, hurt: true, sword: 190 }), knight({ lean: -2, hurt: true })] },
        { name: 'death', fps: 8, loop: false, frames: seq(7, (i) => dissolve(knight({ hurt: true, bob: 3, sword: 200 }), i / 6, 9)) },
      ],
    },
  ];
}

export type { AnimDef };
