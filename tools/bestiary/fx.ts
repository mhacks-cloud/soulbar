// Projéteis dos inimigos novos (três quadros cada): teia, sombra, sangue e vazio.
import { Canvas, P, X, type RGBA } from './rig';

export interface FxOut { name: string; frames: Canvas[]; ax: number; ay: number }

function orb(core: RGBA, mid: RGBA, rim: RGBA, f: number, tail: RGBA) {
  const c = new Canvas(14, 10);
  for (let k = 0; k < 4; k++) c.set(5 - k * 1 - (f % 2), 5 + ((k + f) % 2 ? 1 : -1) * (k > 1 ? 1 : 0), tail);
  c.disc(8, 5, 3.2, rim);
  c.disc(8, 5, 2.2, mid);
  c.disc(8 + (f === 1 ? 1 : 0), 5, 1, core);
  return c;
}

function web(f: number) {
  const c = new Canvas(14, 12);
  const r = 3 + f;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + f * 0.3;
    c.line(7, 6, 7 + Math.cos(a) * r, 6 + Math.sin(a) * r, X.wrap0);
  }
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    c.set(Math.round(7 + Math.cos(a) * (r - 1)), Math.round(6 + Math.sin(a) * (r - 1)), X.wrap1);
  }
  c.set(7, 6, P.white0);
  return c;
}

export function buildFx(): FxOut[] {
  const seq = (n: number, f: (i: number) => Canvas) => Array.from({ length: n }, (_, i) => f(i));
  return [
    { name: 'fx_web', frames: seq(3, web), ax: 7, ay: 6 },
    { name: 'fx_dark', frames: seq(3, (f) => orb(P.ghost0, X.violet1, P.ink2, f, X.violet2)), ax: 8, ay: 5 },
    { name: 'fx_blood', frames: seq(3, (f) => orb(P.crimson4, P.crimson2, P.crimson0, f, P.crimson1)), ax: 8, ay: 5 },
    { name: 'fx_void', frames: seq(3, (f) => orb(P.white0, X.violet0, X.violet2, f, X.violet1)), ax: 8, ay: 5 },
  ];
}
