// Rig paramétrico de personagens em pixel art (vista lateral, olhando para a direita).
// Cada quadro é composto por partes (pernas, tronco, braços, cabeça, cabelo,
// arma) desenhadas com primitivas inteiras + contornos seletivos.
import { Canvas, RGBA, mix } from './raster';
import { P } from './palette';

export const FRAME = 64;
const BASE = 60; // linha dos pés

export type ClassId = 'warrior' | 'mage' | 'archer' | 'healer';

export interface Pose {
  bob?: number;
  lean?: number;
  footF?: [number, number];
  footB?: [number, number];
  armF?: number;
  elbowF?: number;
  armB?: number;
  elbowB?: number;
  weapon?: number; // ângulo absoluto da arma (graus, 0 = para baixo, 90 = para frente)
  headDy?: number;
  headDx?: number;
  eyes?: 'open' | 'closed' | 'hurt' | 'focus';
  sit?: boolean;
  crouch?: number;
  cape?: number;
  hair?: number; // balanço do cabelo
  bowDraw?: number; // 0..1 (arqueiro)
  fx?: 'cast' | 'heal' | 'slash' | 'shield' | 'muzzle' | 'charge';
  fxFrame?: number;
  rotate?: number;
  shieldUp?: boolean;
  mouth?: 'none' | 'open' | 'smile';
}

interface Look {
  skin: [RGBA, RGBA, RGBA];
  hair: [RGBA, RGBA, RGBA];
  eye: RGBA;
  top: [RGBA, RGBA, RGBA]; // tronco (claro, médio, escuro)
  sleeve: [RGBA, RGBA];
  pants: [RGBA, RGBA];
  boots: [RGBA, RGBA];
  accent: [RGBA, RGBA, RGBA];
  hands: RGBA;
}

const LOOKS: Record<ClassId, Look> = {
  warrior: {
    skin: [P.skin0, P.skin1, P.skin2],
    hair: [P.ink3, P.ink2, P.ink],
    eye: P.crimson3,
    top: [P.silver0, P.silver1, P.silver2],
    sleeve: [P.ink3, P.ink2],
    pants: [P.ink3, P.ink2],
    boots: [P.silver1, P.silver3],
    accent: [P.crimson3, P.crimson2, P.crimson1],
    hands: P.silver2,
  },
  mage: {
    skin: [P.skin0, P.skin1, P.skin2],
    hair: [P.white0, P.white1, P.silver2],
    eye: P.crimson3,
    top: [P.ink3, P.ink2, P.ink],
    sleeve: [P.ink3, P.ink2],
    pants: [P.ink2, P.ink],
    boots: [P.ink3, P.ink],
    accent: [P.crimson3, P.crimson2, P.crimson1],
    hands: P.skin1,
  },
  archer: {
    skin: [P.skin0, P.skin1, P.skin2],
    hair: [P.gray0, P.gray1, P.gray2],
    eye: P.silver1,
    top: [P.silver2, P.silver3, P.silver4],
    sleeve: [P.silver3, P.silver4],
    pants: [P.ink3, P.ink2],
    boots: [P.ink3, P.ink],
    accent: [P.crimson3, P.crimson2, P.crimson1],
    hands: P.bark1,
  },
  healer: {
    skin: [P.skin0, P.skin1, P.skin2],
    hair: [P.white0, P.white1, P.white2],
    eye: P.gold1,
    top: [P.white0, P.white1, P.white2],
    sleeve: [P.white1, P.white2],
    pants: [P.white1, P.white2],
    boots: [P.silver2, P.silver3],
    accent: [P.crimson3, P.crimson2, P.crimson1],
    hands: P.skin1,
  },
};

const rad = (d: number) => (d * Math.PI) / 180;
const dirOf = (deg: number) => ({ x: Math.sin(rad(deg)), y: Math.cos(rad(deg)) });

/** Camada com contorno próprio (contorno seletivo). */
function layer(draw: (c: Canvas) => void, edge?: RGBA): Canvas {
  const c = new Canvas(FRAME, FRAME);
  draw(c);
  if (edge) c.outline(edge);
  return c;
}

/** IK de dois segmentos: retorna o joelho/cotovelo. `bendSign` = lado da dobra. */
function ik(ax: number, ay: number, bx: number, by: number, l1: number, l2: number, bendSign: number) {
  const dx = bx - ax, dy = by - ay;
  let d = Math.hypot(dx, dy);
  d = Math.min(d, l1 + l2 - 0.01);
  const a = Math.atan2(dy, dx);
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const ang = a - bendSign * Math.acos(Math.max(-1, Math.min(1, cosA)));
  return { x: ax + Math.cos(ang) * l1, y: ay + Math.sin(ang) * l1 };
}

function limb(c: Canvas, a: { x: number; y: number }, b: { x: number; y: number }, w: number, col: RGBA, shade?: RGBA) {
  c.line(a.x, a.y, b.x, b.y, col, w);
  if (shade) c.line(a.x - 1, a.y, b.x - 1, b.y, shade, 1);
}

// ------------------------------------------------------------------ armas

function drawSword(c: Canvas, gx: number, gy: number, deg: number, len = 17, wide = false) {
  const d = dirOf(deg);
  const px = -d.y, py = d.x; // perpendicular
  // lâmina
  const tipx = gx + d.x * len, tipy = gy + d.y * len;
  const sx = gx + d.x * 3, sy = gy + d.y * 3;
  c.line(sx, sy, tipx, tipy, P.silver1, wide ? 3 : 2);
  c.line(sx + px * 0.6, sy + py * 0.6, tipx - d.x, tipy - d.y, P.silver0, 1);
  c.line(sx + d.x * 2, sy + d.y * 2, tipx - d.x * 2, tipy - d.y * 2, P.crimson2, 1); // runa carmesim (fio central)
  // guarda
  c.line(gx + d.x * 2 + px * 3, gy + d.y * 2 + py * 3, gx + d.x * 2 - px * 3, gy + d.y * 2 - py * 3, P.gold1, 1);
  // cabo e pomo
  c.line(gx - d.x * 2, gy - d.y * 2, gx + d.x, gy + d.y, P.bark2, 2);
  c.set(gx - d.x * 3, gy - d.y * 3, P.crimson3);
}

function drawStaff(c: Canvas, gx: number, gy: number, deg: number, kind: 'mage' | 'healer', glow: number) {
  const d = dirOf(deg);
  const up = 20, down = 9;
  // `deg` aponta para o topo do cajado
  const tx = gx + d.x * up, ty = gy + d.y * up;
  const bx = gx - d.x * down, by = gy - d.y * down;
  c.line(bx, by, tx, ty, kind === 'mage' ? P.bark2 : P.silver2, 2);
  c.line(bx - 1, by, tx - 1, ty, kind === 'mage' ? P.bark1 : P.silver1, 1);
  if (kind === 'mage') {
    // garra prateada + orbe carmesim
    const ox = tx + d.x * 2, oy = ty + d.y * 2;
    c.line(tx - 2, ty + 1, ox - 3, oy - 1, P.silver1);
    c.line(tx + 2, ty + 1, ox + 3, oy - 1, P.silver1);
    c.disc(ox, oy, 2.6, P.crimson2);
    c.disc(ox - 0.6, oy - 0.6, 1.2, P.crimson4);
    c.set(Math.round(ox - 1), Math.round(oy - 1), P.white0);
    if (glow) c.disc(ox, oy, 3.5 + glow, [255, 90, 90, 60]);
  } else {
    // anel com sinos + gema dourada
    const ox = tx + d.x * 3, oy = ty + d.y * 3;
    for (let a = 0; a < 360; a += 20) c.set(ox + Math.cos(rad(a)) * 3.5, oy + Math.sin(rad(a)) * 3.5, P.silver0);
    c.disc(ox, oy, 1, P.gold1);
    c.set(ox - 4, oy + 2, P.gold0); c.set(ox + 4, oy + 2, P.gold0);
    if (glow) c.disc(ox, oy, 4 + glow, [255, 230, 150, 60]);
  }
}

function drawBow(c: Canvas, gx: number, gy: number, draw: number) {
  // arco recurvo vertical segurado pelo braço da frente
  const h = 13;
  const pts: [number, number][] = [];
  for (let i = -h; i <= h; i++) {
    const t = i / h;
    const x = gx + Math.round(3 * (1 - t * t) - (Math.abs(t) > 0.85 ? 1 : 0));
    pts.push([x, gy + i]);
  }
  for (const [x, y] of pts) c.set(x, y, P.ink3);
  for (const [x, y] of pts.slice(3, -3)) c.set(x - 1, y, P.gray1);
  c.set(gx, gy - h, P.silver0); c.set(gx, gy + h, P.silver0);
  c.rect(gx + 2, gy - 1, 2, 3, P.crimson2); // empunhadura
  // corda (puxada para trás conforme draw)
  const pull = Math.round(draw * 8);
  const top = pts[0], bot = pts[pts.length - 1];
  c.line(top[0] - 1, top[1], gx - pull, gy, P.white1);
  c.line(gx - pull, gy, bot[0] - 1, bot[1], P.white1);
  if (draw > 0.3) {
    // flecha encaixada
    c.line(gx - pull, gy, gx + 7, gy, P.bark0);
    c.set(gx + 8, gy, P.silver0); c.set(gx + 7, gy - 1, P.silver1); c.set(gx + 7, gy + 1, P.silver1);
    c.set(gx - pull - 1, gy - 1, P.crimson3); c.set(gx - pull - 1, gy + 1, P.crimson3);
  }
}

function drawShield(c: Canvas, x: number, y: number, up: boolean) {
  // escudo-pipa prateado com emblema carmesim
  const rows = [
    '..oooooo..',
    '.osssssso.',
    'osllsssmmo',
    'oslcrrcsmo',
    'oslrrrrsmo',
    'oslcrrcsmo',
    'osllrrssmo',
    '.oslrrsmo.',
    '.osllssmo.',
    '..osssmo..',
    '...osmo...',
    '....oo....',
  ];
  const pal: Record<string, RGBA | null> = { o: P.ink, s: P.silver1, l: P.silver0, m: P.silver2, r: P.crimson2, c: P.crimson3, '.': null };
  c.grid(rows, x - 5, y - (up ? 8 : 5), pal);
}

// ------------------------------------------------------------------ cabeça

function drawHead(c: Canvas, cls: ClassId, L: Look, hx: number, hy: number, pose: Pose, back: boolean) {
  const hairSway = pose.hair ?? 0;
  const H = L.hair;
  if (back) {
    // cabelo/acessórios que ficam atrás do rosto
    if (cls === 'healer') {
      // cabelo longo até a cintura
      c.poly([[hx - 7, hy - 4], [hx + 1, hy - 7], [hx + 2, hy + 6], [hx - 2 + hairSway, hy + 22], [hx - 9 + hairSway, hy + 20], [hx - 9, hy + 4]], H[1]);
      c.line(hx - 6, hy + 2, hx - 6 + hairSway, hy + 19, H[2]);
      c.line(hx - 3, hy + 4, hx - 3 + hairSway, hy + 20, H[0]);
      // auréola prateada
      for (let a = 0; a < 360; a += 8) {
        const x = hx - 1 + Math.cos(rad(a)) * 7, y = hy - 13 + Math.sin(rad(a)) * 2;
        c.set(x, y, Math.sin(rad(a)) > 0 ? P.gold1 : P.gold0);
      }
    } else if (cls === 'archer') {
      // rabo de cavalo
      c.poly([[hx - 6, hy - 5], [hx - 3, hy - 6], [hx - 9 + hairSway, hy + 7], [hx - 12 + hairSway, hy + 11], [hx - 11 + hairSway, hy + 4]], H[1]);
      c.line(hx - 7, hy - 2, hx - 11 + hairSway, hy + 9, H[2]);
      c.rect(hx - 7, hy - 5, 2, 2, P.crimson2);
    } else if (cls === 'mage') {
      // capuz abaixado (gola) atrás da nuca
      c.poly([[hx - 9, hy + 2], [hx - 2, hy + 4], [hx + 1, hy + 9], [hx - 9, hy + 10]], P.ink2);
      c.line(hx - 9, hy + 9, hx + 1, hy + 9, P.crimson2);
      // mechas longas atrás
      c.poly([[hx - 7, hy - 3], [hx - 1, hy - 6], [hx - 2, hy + 6], [hx - 8 + hairSway, hy + 8]], H[1]);
    } else {
      // guerreiro: faixa carmesim esvoaçante
      c.line(hx - 7, hy - 3, hx - 12 + hairSway, hy - 1, P.crimson2, 2);
      c.line(hx - 7, hy - 2, hx - 13 + hairSway, hy + 2, P.crimson1, 2);
    }
    return;
  }

  // rosto
  const S = L.skin;
  c.ellipse(hx, hy, 6.6, 6.8, S[1]);
  c.ellipse(hx + 0.6, hy + 0.4, 5.4, 5.6, S[0]);
  c.rect(hx - 2, hy + 6, 4, 2, S[2]); // pescoço
  // orelha
  c.rect(hx - 3, hy + 1, 2, 3, S[1]); c.set(hx - 3, hy + 2, S[2]);

  // olhos
  const ex = hx + 3, ey = hy + 1;
  const eyes = pose.eyes ?? 'open';
  if (eyes === 'closed') {
    c.line(ex - 1, ey + 1, ex + 1, ey + 1, P.ink);
    c.line(ex - 5, ey + 1, ex - 4, ey + 1, P.ink);
  } else if (eyes === 'hurt') {
    c.set(ex - 1, ey, P.ink); c.set(ex, ey + 1, P.ink); c.set(ex + 1, ey + 2, P.ink); c.set(ex + 1, ey, P.ink); c.set(ex - 1, ey + 2, P.ink);
    c.set(ex - 4, ey, P.ink); c.set(ex - 4, ey + 2, P.ink); c.set(ex - 5, ey + 1, P.ink);
  } else {
    const tall = eyes === 'focus' ? 2 : 3;
    c.rect(ex - 1, ey, 3, 1, P.ink); // cílio
    c.rect(ex - 1, ey + 1, 2, tall, P.ink);
    c.rect(ex, ey + 1, 1, tall, L.eye);
    c.set(ex - 1, ey + 1, P.white0);
    c.rect(ex - 5, ey + 1, 1, tall, P.ink);
    c.set(ex - 4, ey + 1 + (tall > 2 ? 1 : 0), L.eye);
  }
  // boca e bochecha
  const mouth = pose.mouth ?? 'none';
  if (mouth === 'open') { c.set(hx + 3, hy + 5, P.crimson1); c.set(hx + 2, hy + 5, P.ink); }
  else if (mouth === 'smile') { c.set(hx + 2, hy + 5, S[2]); c.set(hx + 3, hy + 5, S[2]); }
  else c.set(hx + 3, hy + 5, S[2]);
  c.set(hx + 5, hy + 4, mix(S[0], P.crimson4, 0.4));

  // cabelo frontal / capacete
  if (cls === 'warrior') {
    // cabelo curto espetado preto
    c.poly([[hx - 7, hy + 1], [hx - 8, hy - 4], [hx - 5, hy - 8], [hx, hy - 9], [hx + 5, hy - 8], [hx + 7, hy - 4], [hx + 7, hy - 1], [hx + 4, hy - 3], [hx + 2, hy - 1], [hx, hy - 3], [hx - 3, hy - 1], [hx - 4, hy + 3]], H[1]);
    c.poly([[hx + 7, hy - 3], [hx + 9, hy - 2], [hx + 7, hy]], H[1]);
    c.poly([[hx - 2, hy - 9], [hx + 1, hy - 12], [hx + 2, hy - 9]], H[1]);
    c.poly([[hx - 6, hy - 7], [hx - 7, hy - 11], [hx - 3, hy - 8]], H[1]);
    c.line(hx - 4, hy - 7, hx + 3, hy - 8, H[0]);
    // faixa carmesim na testa
    c.line(hx - 7, hy - 3, hx + 7, hy - 4, P.crimson2);
    c.line(hx - 7, hy - 2, hx + 7, hy - 3, P.crimson1);
    c.set(hx + 6, hy - 4, P.silver0);
  } else if (cls === 'mage') {
    // cabelo branco-prateado com franja lateral
    c.poly([[hx - 7, hy + 3], [hx - 8, hy - 3], [hx - 5, hy - 8], [hx + 1, hy - 9], [hx + 6, hy - 7], [hx + 8, hy - 2], [hx + 7, hy + 2], [hx + 5, hy - 2], [hx + 3, hy], [hx + 1, hy - 3], [hx - 1, hy - 1], [hx - 3, hy - 3], [hx - 4, hy + 4]], H[1]);
    c.line(hx - 5, hy - 7, hx + 4, hy - 7, H[0]);
    c.line(hx - 6, hy - 5, hx - 1, hy - 7, H[0]);
    c.line(hx + 7, hy + 1, hx + 7, hy + 5, H[1]);
    c.set(hx + 6, hy + 6, H[2]);
    // tiara carmesim com gema
    c.line(hx - 6, hy - 5, hx + 6, hy - 6, P.ink2);
    c.set(hx + 2, hy - 6, P.crimson3); c.set(hx + 2, hy - 7, P.crimson4);
  } else if (cls === 'archer') {
    // capuz carmesim levantado sobre cabelo cinza
    c.poly([[hx - 9, hy + 5], [hx - 9, hy - 3], [hx - 6, hy - 9], [hx, hy - 11], [hx + 6, hy - 9], [hx + 9, hy - 4], [hx + 8, hy - 1], [hx + 4, hy - 4], [hx - 4, hy - 4], [hx - 5, hy + 6]], P.crimson2);
    c.line(hx - 5, hy - 9, hx + 4, hy - 10, P.crimson3);
    c.line(hx - 8, hy - 3, hx - 8, hy + 4, P.crimson1);
    // franja cinza visível sob o capuz
    c.poly([[hx - 4, hy - 4], [hx + 5, hy - 4], [hx + 7, hy - 1], [hx + 3, hy - 2], [hx + 1, hy], [hx - 1, hy - 2], [hx - 3, hy + 1]], H[1]);
    c.line(hx - 3, hy - 4, hx + 4, hy - 4, H[0]);
  } else {
    // healer: cabelo branco longo com franja reta e laço carmesim
    c.poly([[hx - 7, hy + 4], [hx - 8, hy - 3], [hx - 5, hy - 8], [hx + 1, hy - 9], [hx + 6, hy - 7], [hx + 8, hy - 2], [hx + 8, hy + 4], [hx + 6, hy + 1], [hx + 6, hy - 2], [hx - 2, hy - 2], [hx - 4, hy + 5]], H[1]);
    c.line(hx - 4, hy - 7, hx + 4, hy - 7, H[0]);
    c.line(hx + 8, hy + 1, hx + 8, hy + 7, H[1]);
    c.line(hx + 7, hy + 4, hx + 7, hy + 7, H[2]);
    // laço
    c.rect(hx - 8, hy - 6, 3, 3, P.crimson2); c.set(hx - 9, hy - 7, P.crimson3); c.set(hx - 9, hy - 3, P.crimson1); c.set(hx - 7, hy - 5, P.crimson3);
  }
}

// ------------------------------------------------------------------ tronco

function drawTorso(c: Canvas, cls: ClassId, L: Look, sx: number, sy: number, hx: number, hy: number, _pose: Pose) {
  const T = L.top, A = L.accent;
  // forma básica do tronco (trapézio)
  const pts: [number, number][] = [[sx - 5, sy], [sx + 5, sy], [hx + 5, hy], [hx - 5, hy]];
  c.poly(pts, T[1]);
  c.line(sx - 5, sy, hx - 5, hy, T[2]);
  c.line(sx + 4, sy, hx + 4, hy, T[0]);

  if (cls === 'warrior') {
    // peitoral prateado + tabardo carmesim
    c.rect(hx - 4, hy - 4, 9, 2, P.bark2); // cinto
    c.set(hx + 1, hy - 4, P.gold1);
    c.poly([[sx - 1, sy + 3], [sx + 3, sy + 3], [hx + 3, hy + 6], [hx - 1, hy + 6]], A[1]);
    c.line(sx - 1, sy + 3, hx - 1, hy + 6, A[2]);
    c.line(sx + 2, sy + 3, hx + 2, hy + 5, A[0]);
    // gola escura
    c.rect(sx - 3, sy, 7, 2, P.ink3);
  } else if (cls === 'mage') {
    // manto longo até a canela, debrum carmesim
    c.poly([[hx - 5, hy - 2], [hx + 5, hy - 2], [hx + 8, hy + 10], [hx - 7, hy + 10]], T[1]);
    c.line(hx - 6, hy, hx - 8, hy + 10, T[2]);
    c.line(hx + 7, hy + 10, hx - 7, hy + 10, A[1]);
    c.line(hx + 2, hy - 2, hx + 5, hy + 9, A[1]); // abertura frontal
    c.line(sx + 2, sy + 1, hx + 2, hy - 2, A[1]);
    c.rect(hx - 5, hy - 4, 10, 2, A[1]); // faixa
    c.set(hx + 4, hy - 3, P.gold1);
    // ombreira/estola prateada
    c.rect(sx - 4, sy, 9, 2, P.silver2);
    c.rect(sx - 3, sy, 7, 1, P.silver1);
  } else if (cls === 'archer') {
    // gibão de couro, alça da aljava, capa curta
    c.line(sx - 4, sy + 1, hx + 4, hy - 2, P.bark2); // alça diagonal
    c.line(sx - 3, sy + 1, hx + 5, hy - 2, P.bark1);
    c.rect(hx - 5, hy - 3, 10, 2, P.bark2);
    c.set(hx + 2, hy - 3, P.silver1);
    c.poly([[hx - 5, hy - 1], [hx + 5, hy - 1], [hx + 6, hy + 3], [hx - 6, hy + 3]], T[2]); // saia do gibão
    // gola-cachecol carmesim
    c.rect(sx - 4, sy, 9, 3, A[1]);
    c.line(sx - 4, sy, sx + 4, sy, A[0]);
  } else {
    // healer: túnica branca longa com estola carmesim
    c.poly([[hx - 5, hy - 2], [hx + 5, hy - 2], [hx + 9, hy + 11], [hx - 8, hy + 11]], T[1]);
    c.line(hx - 6, hy, hx - 9, hy + 11, T[2]);
    c.line(hx + 8, hy + 11, hx - 8, hy + 11, P.silver2);
    c.line(hx + 7, hy + 10, hx - 7, hy + 10, P.gold1);
    // estola carmesim descendo pela frente
    c.line(sx + 2, sy + 1, hx + 3, hy + 9, A[1], 2);
    c.line(sx + 3, sy + 1, hx + 4, hy + 9, A[0]);
    c.set(hx + 3, hy + 10, P.gold0);
    c.rect(hx - 5, hy - 4, 10, 2, P.silver1);
    c.set(hx + 1, hy - 4, P.crimson3);
  }
}

// ------------------------------------------------------------------ quadro

export function drawCharacter(cls: ClassId, pose: Pose): Canvas {
  const L = LOOKS[cls];
  const bob = pose.bob ?? 0;
  const crouch = pose.crouch ?? 0;
  const lean = pose.lean ?? 0;
  const cx = 28;

  // ---------- posições do esqueleto
  const hip = { x: cx + Math.round(lean * 0.4), y: BASE - 15 + bob + crouch };
  const sh = { x: cx + lean, y: hip.y - 12 };
  const head = { x: sh.x + 1 + (pose.headDx ?? 0), y: sh.y - 9 + (pose.headDy ?? 0) };

  if (pose.sit) {
    hip.y = BASE - 5;
    sh.y = hip.y - 12;
    sh.x = cx - 2;
    hip.x = cx - 1;
    head.y = sh.y - 9 + (pose.headDy ?? 0);
    head.x = sh.x + 1;
  }

  const legs = (front: boolean) => layer((c) => {
    const P0 = { x: hip.x + (front ? 2 : -2), y: hip.y + 1 };
    if (pose.sit) {
      // pernas cruzadas / esticadas para frente no chão
      const knee = { x: P0.x + (front ? 7 : 5), y: P0.y - (front ? 3 : 1) };
      const foot = { x: P0.x + (front ? 11 : 12), y: BASE - 1 };
      limb(c, P0, knee, 5, L.pants[0]);
      limb(c, knee, foot, 4, L.pants[front ? 0 : 1]);
      c.rect(foot.x - 1, foot.y - 3, 4, 4, L.boots[0]);
      c.rect(foot.x + 2, foot.y - 2, 1, 3, L.boots[1]);
      return;
    }
    const off = front ? pose.footF ?? [3, 0] : pose.footB ?? [-3, 0];
    const foot = { x: hip.x + off[0], y: BASE - 2 - off[1] };
    const knee = ik(P0.x, P0.y, foot.x, foot.y, 8, 8, -1);
    limb(c, P0, knee, 5, front ? L.pants[0] : L.pants[1]);
    limb(c, knee, foot, 4, front ? L.pants[0] : L.pants[1]);
    // bota (aponta para a direita)
    const bc = front ? L.boots[0] : L.boots[1];
    c.rect(foot.x - 2, foot.y - 2, 5, 3, bc);
    c.rect(foot.x + 3, foot.y - 1, 1, 2, bc);
    c.rect(foot.x - 2, foot.y + 1, 6, 1, L.boots[1]);
    if (cls === 'warrior') c.rect(knee.x - 1, knee.y - 1, 3, 2, P.silver1); // joelheira
  }, front ? mix(L.pants[1], P.ink, 0.5) : P.ink);

  const arm = (front: boolean) => {
    const S = { x: sh.x + (front ? 2 : -3), y: sh.y + 2 };
    const a = front ? pose.armF ?? 10 : pose.armB ?? -10;
    const e = front ? pose.elbowF ?? 20 : pose.elbowB ?? 15;
    const d1 = dirOf(a), d2 = dirOf(a + e);
    const elbow = { x: S.x + d1.x * 6, y: S.y + d1.y * 6 };
    const hand = { x: elbow.x + d2.x * 5, y: elbow.y + d2.y * 5 };
    const sleeve = front ? L.sleeve[0] : L.sleeve[1];
    const c = layer((cv) => {
      limb(cv, S, elbow, cls === 'mage' || cls === 'healer' ? 5 : 4, sleeve);
      limb(cv, elbow, hand, cls === 'mage' || cls === 'healer' ? 4 : 3, sleeve);
      if (cls === 'warrior') {
        cv.disc(S.x, S.y, 3, P.silver1); // ombreira
        cv.set(S.x - 1, S.y - 2, P.silver0); cv.set(S.x + 1, S.y + 2, P.silver2);
        cv.rect(Math.round(elbow.x + d2.x * 2) - 1, Math.round(elbow.y + d2.y * 2) - 1, 3, 3, P.silver2); // manopla
      }
      if (cls === 'archer') cv.rect(Math.round(elbow.x + d2.x * 2) - 1, Math.round(elbow.y + d2.y * 2) - 1, 3, 3, P.bark1); // braçadeira
      if (cls === 'mage' || cls === 'healer') {
        // punho largo da manga
        const ce = { x: elbow.x + d2.x * 4, y: elbow.y + d2.y * 4 };
        cv.disc(ce.x, ce.y, 2, cls === 'mage' ? P.crimson1 : P.white1);
      }
      cv.disc(hand.x, hand.y, 1.2, L.hands);
    }, front ? mix(sleeve, P.ink, 0.55) : P.ink);
    return { c, hand, d2 };
  };

  const out = new Canvas(FRAME, FRAME);

  // ---------- capa/cabelo de trás
  const capeLayer = layer((c) => {
    drawHead(c, cls, L, head.x, head.y, pose, true);
    const fl = pose.cape ?? 0;
    if (cls === 'warrior') {
      c.poly([[sh.x - 4, sh.y], [sh.x + 1, sh.y], [hip.x - 2, hip.y + 10], [hip.x - 9 + fl, hip.y + 12], [hip.x - 11 + fl, hip.y + 8]], P.crimson1);
      c.line(sh.x - 4, sh.y + 1, hip.x - 10 + fl, hip.y + 9, P.crimson2);
      c.line(hip.x - 9 + fl, hip.y + 12, hip.x - 3, hip.y + 10, P.crimson0);
    } else if (cls === 'archer') {
      // aljava nas costas com flechas de pena carmesim
      c.poly([[sh.x - 7, sh.y - 2], [sh.x - 4, sh.y - 3], [hip.x - 2, hip.y], [hip.x - 5, hip.y + 1]], P.bark1);
      c.line(sh.x - 6, sh.y - 2, hip.x - 4, hip.y, P.bark2);
      for (const k of [0, 2, 4]) { c.set(sh.x - 7 + k * 0.6, sh.y - 4 - (k % 3), P.crimson3); c.set(sh.x - 6 + k * 0.6, sh.y - 5 - (k % 3), P.white0); }
      // capa curta
      c.poly([[sh.x - 4, sh.y + 1], [sh.x + 1, sh.y + 1], [hip.x - 3, hip.y + 2], [hip.x - 8 + fl, hip.y + 3]], P.crimson1);
    }
  });
  out.blit(capeLayer, 0, 0);

  const armB = arm(false);
  const legB = legs(false);
  out.blit(legB, 0, 0);

  // arma/escudo no braço de trás (desenhados atrás do corpo)
  if (cls !== 'archer') out.blit(armB.c, 0, 0);

  const torso = layer((c) => drawTorso(c, cls, L, sh.x, sh.y, hip.x, hip.y, pose), P.ink);
  out.blit(legs(true), 0, 0);
  out.blit(torso, 0, 0);

  const headL = layer((c) => drawHead(c, cls, L, head.x, head.y, pose, false), P.ink);
  out.blit(headL, 0, 0);

  // escudo do guerreiro (braço de trás, mas na frente do corpo)
  if (cls === 'warrior') {
    const sl = layer((c) => drawShield(c, Math.round(armB.hand.x) + (pose.shieldUp ? 5 : 1), Math.round(armB.hand.y) + 2, !!pose.shieldUp));
    out.blit(sl, 0, 0);
  }

  // braço da frente + arma principal
  const armF = arm(true);
  const weapon = layer((c) => {
    const hx = Math.round(armF.hand.x), hy = Math.round(armF.hand.y);
    const wdeg = pose.weapon ?? 150;
    if (cls === 'warrior') drawSword(c, hx, hy, wdeg);
    else if (cls === 'mage') drawStaff(c, hx, hy, wdeg, 'mage', pose.fx === 'cast' ? 1 : 0);
    else if (cls === 'healer') drawStaff(c, hx, hy, wdeg, 'healer', pose.fx === 'heal' || pose.fx === 'cast' ? 1 : 0);
  }, P.ink);
  if (cls === 'archer') {
    // arqueiro: arco no braço da frente estendido; braço de trás puxa a corda
    const bowL = layer((c) => drawBow(c, Math.round(armF.hand.x), Math.round(armF.hand.y), pose.bowDraw ?? 0), P.ink);
    out.blit(bowL, 0, 0);
    out.blit(armF.c, 0, 0);
    out.blit(armB.c, 0, 0);
  } else {
    out.blit(weapon, 0, 0);
    out.blit(armF.c, 0, 0);
  }

  // ---------- efeitos desenhados no quadro
  const f = pose.fxFrame ?? 0;
  if (pose.fx === 'cast' || pose.fx === 'heal') {
    const col = pose.fx === 'heal' ? [P.gold0, P.white0] : [P.crimson4, P.crimson3];
    const px = Math.round(armF.hand.x), py = Math.round(armF.hand.y);
    for (let i = 0; i < 6; i++) {
      const a = rad(i * 60 + f * 25), r = 4 + (f % 3);
      out.set(px + Math.cos(a) * r, py - 10 + Math.sin(a) * r * 0.6, col[i % 2]);
    }
    // círculo rúnico aos pés
    for (let x = -10; x <= 10; x++) {
      if ((x + f) % 3 === 0) continue;
      out.set(hip.x + x, BASE + 1, col[1]);
    }
  }
  if (pose.fx === 'slash') {
    const cxs = sh.x + 8, cys = sh.y + 6;
    for (let a = -60; a <= 70; a += 6) {
      const r = 15;
      const x = cxs + Math.sin(rad(a + 40)) * r, y = cys - Math.cos(rad(a + 40)) * r;
      out.set(x, y, a > 30 ? P.white1 : P.white0);
      out.set(x - 1, y, [255, 255, 255, 120]);
    }
  }
  if (pose.fx === 'shield') {
    for (let y = -12; y <= 10; y++) out.set(sh.x + 13 + Math.round(Math.abs(y) * 0.15), sh.y + 6 + y, [200, 230, 255, 170]);
  }

  // contorno geral escuro (une as partes)
  out.outline(P.ink);

  if (pose.rotate) {
    // gira em um canvas maior e reenquadra: corpo centrado e apoiado no chão
    const big = new Canvas(FRAME * 2, FRAME * 2);
    big.blit(out, FRAME / 2, FRAME / 2);
    const r = big.rotated(pose.rotate, cx + FRAME / 2, BASE + FRAME / 2);
    const b = r.bounds();
    if (!b) return out;
    const res = new Canvas(FRAME, FRAME);
    res.blit(r.crop(b.x, b.y, b.w, b.h), Math.round(cx + 2 - b.w / 2), BASE + 2 - b.h);
    return res;
  }
  return out;
}

// ------------------------------------------------------------------ animações

export interface AnimDef { name: string; fps: number; loop: boolean; frames: Pose[] }

function walkCycle(stride: number, lean: number, run: boolean): Pose[] {
  const n = 6;
  const out: Pose[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const fx = Math.round(Math.cos(t) * stride);
    const lift = Math.max(0, Math.round(Math.sin(t) * (run ? 4 : 2)));
    const liftB = Math.max(0, Math.round(-Math.sin(t) * (run ? 4 : 2)));
    out.push({
      bob: i % 3 === 0 ? 0 : -1,
      lean,
      footF: [fx + 1, lift],
      footB: [-fx - 1, liftB],
      armF: -Math.cos(t) * (run ? 40 : 25) + (run ? 20 : 5),
      elbowF: run ? 60 : 20,
      armB: Math.cos(t) * (run ? 40 : 25) - 5,
      elbowB: run ? 50 : 20,
      cape: Math.round(Math.sin(t) * 1.5) - (run ? 3 : 1),
      hair: run ? -2 : -1,
    });
  }
  return out;
}

export function animationsFor(cls: ClassId): AnimDef[] {
  const idleArm = cls === 'archer' ? { armF: 35, elbowF: 5 } : cls === 'warrior' ? { armF: 20, elbowF: 40 } : { armF: 35, elbowF: 30 };
  const wIdle = cls === 'warrior' ? 160 : cls === 'archer' ? 150 : 175;
  const idle: Pose[] = [0, 0, 1, 1].map((b, i) => ({ bob: b, ...idleArm, armB: -8, elbowB: 18 + b * 4, weapon: wIdle, hair: i > 1 ? 1 : 0, cape: i > 1 ? 1 : 0 }));

  const attack: Pose[] =
    cls === 'warrior'
      ? [
          { armF: -40, elbowF: -20, weapon: 330, lean: -2, footF: [4, 0], footB: [-4, 0] },
          { armF: -80, elbowF: -30, weapon: 300, lean: -3, footF: [5, 0], footB: [-5, 0], eyes: 'focus' },
          { armF: 80, elbowF: 10, weapon: 100, lean: 3, footF: [6, 0], footB: [-5, 0], fx: 'slash', mouth: 'open' },
          { armF: 110, elbowF: 10, weapon: 120, lean: 3, footF: [6, 0], footB: [-5, 0], fx: 'slash' },
          { armF: 60, elbowF: 20, weapon: 150, lean: 1, footF: [5, 0], footB: [-4, 0] },
          { ...idleArm, weapon: wIdle },
        ]
      : cls === 'archer'
        ? [
            { armF: 90, elbowF: 0, armB: 80, elbowB: 10, bowDraw: 0.2, footF: [5, 0], footB: [-4, 0] },
            { armF: 90, elbowF: 0, armB: 80, elbowB: 70, bowDraw: 0.6, footF: [5, 0], footB: [-4, 0], eyes: 'focus' },
            { armF: 90, elbowF: 0, armB: 80, elbowB: 100, bowDraw: 1, footF: [5, 0], footB: [-4, 0], eyes: 'focus' },
            { armF: 92, elbowF: 0, armB: 60, elbowB: 40, bowDraw: 0, lean: -1, footF: [5, 0], footB: [-4, 0] },
            { armF: 70, elbowF: 10, armB: 20, elbowB: 20, bowDraw: 0, footF: [4, 0], footB: [-3, 0] },
            { ...idleArm },
          ]
        : [
            { armF: -20, elbowF: -10, weapon: 200, lean: -1 },
            { armF: -40, elbowF: -10, weapon: 220, lean: -2, eyes: 'focus' },
            { armF: 90, elbowF: 0, weapon: 125, lean: 3, footF: [6, 0], footB: [-4, 0], fx: cls === 'healer' ? 'heal' : 'cast', fxFrame: 1, mouth: 'open' },
            { armF: 95, elbowF: 0, weapon: 120, lean: 3, footF: [6, 0], footB: [-4, 0], fx: cls === 'healer' ? 'heal' : 'cast', fxFrame: 2 },
            { armF: 60, elbowF: 10, weapon: 140, lean: 1 },
            { ...idleArm, weapon: wIdle },
          ];

  const cast: Pose[] = [0, 1, 2, 3, 4, 5].map((i) => ({
    armF: cls === 'archer' ? 150 : 150 - (i % 2) * 6,
    elbowF: cls === 'archer' ? 10 : 0,
    armB: cls === 'archer' ? 130 : -30 - (i % 2) * 6,
    elbowB: 40,
    weapon: cls === 'archer' ? undefined : 180,
    bowDraw: 0,
    fx: cls === 'healer' ? 'heal' : 'cast',
    fxFrame: i,
    eyes: i < 2 ? 'closed' : 'focus',
    bob: i % 2 ? -1 : 0,
    hair: i % 2 ? -1 : 1,
    cape: i % 2 ? -2 : 0,
  }) as Pose);

  const defend: Pose[] =
    cls === 'warrior'
      ? [0, 1, 2].map((i) => ({ crouch: 1 + (i > 0 ? 1 : 0), armB: 70, elbowB: 20, shieldUp: true, armF: 10, elbowF: 50, weapon: 200, footF: [5, 0], footB: [-5, 0], eyes: 'focus', fx: i === 2 ? 'shield' : undefined }) as Pose)
      : [0, 1, 2].map((i) => ({ crouch: 1 + (i > 0 ? 1 : 0), armF: 70, elbowF: -30, armB: 60, elbowB: 60, weapon: cls === 'archer' ? undefined : 160, footF: [5, 0], footB: [-5, 0], eyes: 'focus', fx: i === 2 ? 'shield' : undefined }) as Pose);

  const hurt: Pose[] = [
    { lean: -3, headDx: -1, eyes: 'hurt', armF: -20, elbowF: 30, armB: -40, elbowB: 20, weapon: 200, cape: 2, hair: 2, mouth: 'open', footF: [2, 0], footB: [-4, 0] },
    { lean: -2, eyes: 'hurt', armF: 0, elbowF: 30, armB: -30, elbowB: 20, weapon: 180, cape: 1, hair: 1, footF: [3, 0], footB: [-4, 0] },
  ];

  const death: Pose[] = [
    { lean: -3, eyes: 'hurt', armF: -30, armB: -40, weapon: 220, mouth: 'open' },
    { crouch: 3, lean: -1, eyes: 'hurt', armF: 0, armB: -10, weapon: 200, headDy: 1 },
    { crouch: 6, eyes: 'closed', armF: 20, armB: 0, weapon: 170, headDy: 2, footF: [6, 0], footB: [-2, 0] },
    { crouch: 6, eyes: 'closed', armF: 20, armB: 0, weapon: 170, headDy: 2, rotate: -45, footF: [6, 0], footB: [-2, 0] },
    { crouch: 6, eyes: 'closed', armF: 20, armB: 0, weapon: 170, headDy: 2, rotate: -82, footF: [4, 0], footB: [-2, 0] },
    { crouch: 6, eyes: 'closed', armF: 20, armB: 0, weapon: 170, headDy: 2, rotate: -90, footF: [4, 0], footB: [-2, 0] },
  ];

  const rest: Pose[] = [0, 0, 1, 1].map((b, i) => ({
    sit: true, eyes: 'closed', bob: 0, headDy: b, armF: 60, elbowF: 40, armB: 30, elbowB: 30,
    weapon: cls === 'archer' ? undefined : 120, hair: i > 1 ? 1 : 0, mouth: 'smile',
  }) as Pose);

  return [
    { name: 'idle', fps: 5, loop: true, frames: idle },
    { name: 'walk', fps: 10, loop: true, frames: walkCycle(4, 0, false).map((p) => ({ ...p, weapon: wIdle })) },
    { name: 'run', fps: 14, loop: true, frames: walkCycle(6, 2, true).map((p) => ({ ...p, weapon: cls === 'warrior' ? 130 : wIdle })) },
    { name: 'attack', fps: 12, loop: false, frames: attack },
    { name: 'cast', fps: 10, loop: false, frames: cast },
    { name: 'defend', fps: 8, loop: false, frames: defend },
    { name: 'hurt', fps: 8, loop: false, frames: hurt },
    { name: 'death', fps: 8, loop: false, frames: death },
    { name: 'rest', fps: 2, loop: true, frames: rest },
  ];
}

export const CLASS_IDS: ClassId[] = ['warrior', 'mage', 'archer', 'healer'];
