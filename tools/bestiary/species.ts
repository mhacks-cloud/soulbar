// Monstros comuns do Mundo do Caos 1.1–1.9 (64×64, chão em y = 60).
import { Canvas, P, X, blade, crescent, eye, finish, limb, pole, sheet, sparkle, spearHead, swoosh, tip, type Pose, type SheetOut } from './rig';

const G = 60;
const sin = (t: number) => Math.sin(t * Math.PI * 2);

// ------------------------------------------------------------ 1.1 Floresta Corrompida

function thornling(p: Pose) {
  const c = new Canvas(64, 64);
  const cx = 28 + p.lean * 0.4, cy = G - 15 + p.bob;
  for (const [dx, k] of [[-5, -1], [0, 1], [5, -1]] as const) {
    c.line(cx + dx, cy + 6, cx + dx * 1.5 + k * p.step, G - 1, P.deadwood1, 3);
    c.line(cx + dx * 1.5 + k * p.step, G - 1, cx + dx * 1.5 + k * p.step + (dx >= 0 ? 3 : -3), G, P.deadwood2, 2);
  }
  // braço de cipó de trás
  c.line(cx - 6, cy - 2, cx - 11, cy + 6, X.rot2, 2);
  c.ellipse(cx, cy, 8, 9, P.deadwood0);
  c.ellipse(cx + 1, cy + 1, 6, 7, P.deadwood1);
  for (let k = 0; k < 4; k++) c.line(cx - 4 + k * 2, cy - 6 + (k % 2) * 2, cx - 4 + k * 2, cy + 6, P.deadwood2);
  // espinhos
  for (let k = 0; k < 9; k++) {
    const a = 110 + k * 22;
    const b = tip(cx, cy, a, 8), e = tip(cx, cy, a, 12);
    c.line(b.x, b.y, e.x, e.y, P.bark0);
    c.set(Math.round(e.x), Math.round(e.y), P.crimson3);
  }
  // copa de folhas podres
  c.poly([[cx - 7, cy - 7], [cx - 2, cy - 16], [cx + 1, cy - 9], [cx + 5, cy - 15], [cx + 8, cy - 6]], X.rot1);
  c.poly([[cx - 4, cy - 8], [cx - 1, cy - 13], [cx + 2, cy - 8]], X.rot0);
  c.disc(cx + 2, cy - 12, 1.5, P.crimson2);
  // rosto
  eye(c, cx + 2, cy - 3, p.hurt, P.crimson4, 2); eye(c, cx + 6, cy - 3, p.hurt, P.crimson4, 1);
  c.line(cx + 2, cy + 2, cx + 6, cy + 1, P.ink);
  // cipó da frente com farpa: ataque chicoteia
  const a = 150 - (p.atk + 1) * 50;
  const h = limb(c, cx + 6, cy - 1, a, 6, a - 20, 7, X.rot1, 2, X.rot0);
  c.line(h.x, h.y, tip(h.x, h.y, a - 20, 3).x, tip(h.x, h.y, a - 20, 3).y, P.crimson3);
  if (p.atk > 0.4) swoosh(c, cx + 6, cy - 1, 13, 40, 120, [220, 255, 200, 200]);
  return finish(c);
}

function blightSpider(p: Pose) {
  const c = new Canvas(64, 64);
  const cx = 28 + p.lean * 0.5, cy = G - 9 + Math.round(p.bob / 2);
  const lift = p.atk < 0 ? 4 : p.atk > 0 ? -1 : 0;
  // pernas de trás
  for (let k = 0; k < 4; k++) {
    const x = cx - 4 + k * 3, ph = (k % 2 ? 1 : -1) * p.step;
    limb(c, x, cy, 180 + 40 - k * 25, 8, 20 - k * 15 + ph * 4, 10, P.gray2, 2, P.ink3);
  }
  // abdômen inchado
  c.ellipse(cx - 7, cy - 4, 10, 8, P.ink3);
  c.ellipse(cx - 7, cy - 5, 8, 6, P.chaosGrass1);
  c.line(cx - 13, cy - 9, cx - 5, cy - 11, P.chaosGrass0);
  c.poly([[cx - 10, cy - 8], [cx - 6, cy - 9], [cx - 5, cy - 4], [cx - 9, cy - 3]], X.rot1);
  c.disc(cx - 9, cy - 6, 1, X.rot0); c.disc(cx - 4, cy - 2, 1, X.rot0);
  for (let k = 0; k < 4; k++) c.set(cx - 12 + k * 2, cy - 1, P.crimson1);
  // cefalotórax e cabeça
  c.ellipse(cx + 4, cy - 2 - lift / 2, 5, 4, P.ink2);
  c.ellipse(cx + 8, cy - 2 - lift, 3, 3, P.ink3);
  for (const [dx, dy] of [[1, -2], [3, -3], [2, 0]]) c.set(cx + 7 + dx, cy - 2 - lift + dy, p.hurt ? P.white0 : P.crimson4);
  // quelíceras
  const f = p.atk > 0 ? 2 : 0;
  c.line(cx + 10, cy - 1 - lift, cx + 12 + f, cy + 2 - lift, P.white2);
  c.line(cx + 9, cy - lift, cx + 10 + f, cy + 3 - lift, P.white1);
  // pernas da frente
  for (let k = 0; k < 4; k++) {
    const x = cx + 1 + k * 2, ph = (k % 2 ? -1 : 1) * p.step;
    const up = k >= 2 ? lift * 3 : 0;
    limb(c, x, cy - 1, 150 - k * 12 + up, 8, 40 - k * 6 + ph * 4 + up, 10, P.gray1, 2, P.gray2);
  }
  if (p.atk > 0.4) for (let k = 0; k < 4; k++) c.set(cx + 15 + k * 2, cy - 3 - lift + (k % 2), X.wrap0);
  return finish(c);
}

// ------------------------------------------------------------ 1.2 Caminho dos Perdidos

function lostPilgrim(p: Pose) {
  const c = new Canvas(64, 64);
  const hip = { x: 27 + p.lean * 0.3, y: G - 12 + p.bob };
  const sh = { x: hip.x + 4 + p.lean, y: hip.y - 13 };
  // pernas (sob a túnica)
  c.line(hip.x - 2, hip.y + 4, hip.x - 3 - p.step, G - 1, P.ink2, 3);
  c.line(hip.x + 2, hip.y + 4, hip.x + 3 + p.step, G - 1, P.ink3, 3);
  // túnica rasgada
  c.poly([[sh.x - 6, sh.y], [sh.x + 5, sh.y], [hip.x + 8, hip.y + 8], [hip.x + 4, hip.y + 6], [hip.x + 1, hip.y + 9], [hip.x - 3, hip.y + 6], [hip.x - 8, hip.y + 8]], P.gray2);
  c.poly([[sh.x - 4, sh.y + 1], [sh.x + 1, sh.y + 1], [hip.x - 1, hip.y + 7], [hip.x - 6, hip.y + 7]], P.gray1);
  c.line(hip.x - 6, hip.y, hip.x + 6, hip.y, P.ink2);
  // manto e capuz
  c.poly([[sh.x - 7, sh.y - 1], [sh.x + 6, sh.y - 1], [sh.x + 3, sh.y + 7], [sh.x - 9, sh.y + 9]], P.ink3);
  const hx = sh.x + 2, hy = sh.y - 5;
  c.poly([[hx - 6, hy + 4], [hx - 4, hy - 5], [hx + 1, hy - 7], [hx + 5, hy - 3], [hx + 5, hy + 4]], P.ink3);
  c.ellipse(hx + 2, hy, 3, 3.5, P.ink);
  eye(c, hx + 2, hy - 1, p.hurt, P.ghost0); eye(c, hx + 4, hy - 1, p.hurt, P.ghost0);
  // cajado com lanterna
  const a = 170 - (p.atk + 1) * 55;
  const hand = tip(sh.x + 4, sh.y + 3, 40 + p.atk * 25, 7);
  c.line(sh.x + 4, sh.y + 3, hand.x, hand.y, P.gray2, 2);
  const top = pole(c, hand.x, hand.y, a, 9, 14, P.deadwood0, 2);
  const lx = top.x + 1, ly = top.y + 4;
  c.line(top.x, top.y, lx, ly - 2, P.silver3);
  c.rect(lx - 2, ly - 2, 4, 5, P.ink2);
  c.rect(lx - 1, ly - 1, 2, 3, p.hurt ? P.gray0 : X.fire0);
  if (!p.hurt) c.set(lx, ly - 1, P.white0);
  if (p.atk > 0.4) swoosh(c, hand.x, hand.y, 14, 60, 150);
  return finish(c);
}

function carrionCrow(p: Pose) {
  const c = new Canvas(64, 64);
  const lunge = p.atk > 0 ? 5 : p.atk < 0 ? -2 : 0;
  const cx = 26 + lunge, cy = 32 + Math.round(sin(p.t) * 2) + p.bob;
  const flap = sin(p.t * 2 + 0.25);
  // asa de trás
  c.poly([[cx - 2, cy - 2], [cx - 10, cy - 8 - flap * 6], [cx - 16, cy - 4 - flap * 8], [cx - 8, cy + 1]], P.ink2);
  // cauda
  c.poly([[cx - 6, cy + 1], [cx - 15, cy + 4], [cx - 14, cy + 6], [cx - 5, cy + 4]], P.ink2);
  // corpo
  c.ellipse(cx, cy, 7, 5, P.ink3);
  c.ellipse(cx + 1, cy + 1, 5, 3, P.ink2);
  c.line(cx - 5, cy - 4, cx + 4, cy - 5, P.gray2);
  // cabeça e bico
  c.disc(cx + 7, cy - 3, 3.5, P.ink3);
  const open = p.atk > 0 ? 2 : 0;
  c.poly([[cx + 9, cy - 4], [cx + 16, cy - 3 - open], [cx + 10, cy - 2]], X.bone1);
  c.poly([[cx + 9, cy - 2], [cx + 15, cy - 1 + open], [cx + 10, cy - 1]], X.bone2);
  eye(c, cx + 8, cy - 5, p.hurt, P.crimson4);
  // pernas penduradas
  c.line(cx, cy + 4, cx - 1, cy + 9, X.bone2); c.line(cx + 2, cy + 4, cx + 3, cy + 9, X.bone2);
  // asa da frente
  c.poly([[cx - 1, cy - 2], [cx - 6, cy - 9 - flap * 7], [cx - 14, cy - 10 - flap * 9], [cx - 9, cy - 5 - flap * 4], [cx - 12, cy - 3 - flap * 2], [cx - 3, cy + 2]], P.ink3);
  c.line(cx - 6, cy - 9 - flap * 7, cx - 13, cy - 10 - flap * 9, P.gray1);
  c.line(cx - 1, cy - 2, cx - 6, cy - 9 - flap * 7, P.gray2);
  return finish(c);
}

// ------------------------------------------------------------ 1.3 Cemitério das Almas

/** Esqueleto base: devolve o ombro para a arma. */
function skeletonBody(c: Canvas, p: Pose, hood: boolean) {
  const hip = { x: 28 + p.lean * 0.3, y: G - 15 + p.bob };
  const sh = { x: hip.x + 1 + p.lean, y: hip.y - 13 };
  limb(c, hip.x - 2, hip.y, 15 - p.step * 6, 8, -5 - p.step * 4, 7, X.bone2, 2);
  limb(c, hip.x + 2, hip.y, -10 + p.step * 6, 8, 5 + p.step * 4, 7, X.bone1, 2);
  c.rect(hip.x - 4, hip.y - 1, 8, 3, X.bone1);
  c.line(hip.x, hip.y - 1, sh.x, sh.y + 1, X.bone2, 2);
  for (let k = 0; k < 4; k++) c.line(sh.x - 4, sh.y + 2 + k * 2, sh.x + 4, sh.y + 2 + k * 2, k % 2 ? X.bone2 : X.bone1);
  c.line(sh.x - 5, sh.y, sh.x + 5, sh.y, X.bone1, 2);
  if (hood) c.poly([[sh.x - 7, sh.y - 1], [sh.x + 5, sh.y - 2], [sh.x + 1, sh.y + 8], [sh.x - 9, sh.y + 12]], P.crimson0);
  const hx = sh.x + 2, hy = sh.y - 5;
  c.ellipse(hx, hy, 4, 4, X.bone0);
  c.rect(hx - 1, hy + 2, 5, 3, X.bone1);
  for (let k = 0; k < 3; k++) c.set(hx + k * 2 - 1, hy + 3, P.ink);
  c.rect(hx, hy - 1, 2, 2, P.ink); c.rect(hx + 3, hy - 1, 2, 2, P.ink);
  if (!p.hurt) { c.set(hx, hy - 1, P.crimson4); c.set(hx + 3, hy - 1, P.crimson4); }
  if (hood) {
    c.poly([[hx - 6, hy + 3], [hx - 5, hy - 5], [hx, hy - 7], [hx + 4, hy - 5], [hx + 1, hy - 3], [hx - 2, hy + 4]], P.crimson1);
    c.line(hx - 5, hy - 5, hx, hy - 7, P.crimson2);
  }
  return sh;
}

function skeleton(p: Pose) {
  const c = new Canvas(64, 64);
  const sh = skeletonBody(c, p, false);
  limb(c, sh.x - 3, sh.y + 1, 20, 6, 30, 6, X.bone2, 2);
  const a = 40 - p.atk * 70;
  const h = limb(c, sh.x + 3, sh.y + 1, a, 6, a + 15, 5, X.bone1, 2);
  blade(c, h.x, h.y, a + 50, 13, { w: 3, edge: X.rust1, core: X.rust0, guard: P.ink3 });
  if (p.atk > 0.4) swoosh(c, h.x, h.y, 13, 60, 150);
  return finish(c);
}

function boneArcher(p: Pose) {
  const c = new Canvas(64, 64);
  const sh = skeletonBody(c, p, true);
  // aljava nas costas
  c.line(sh.x - 6, sh.y - 2, sh.x - 3, sh.y + 10, P.deadwood0, 3);
  for (let k = 0; k < 3; k++) c.set(sh.x - 7 + k, sh.y - 4, X.bone0);
  // arco à frente
  const draw = p.atk < 0 ? -p.atk * 5 : 0;
  const bx = sh.x + 10, by = sh.y + 3;
  for (let k = -8; k <= 8; k++) c.set(bx + Math.round(Math.cos((k / 8) * 1.3) * 4) - 3, by + k, Math.abs(k) > 6 ? X.bone1 : P.deadwood0);
  c.line(bx - 3, by - 8, bx - 4 - draw, by, P.ghost1); c.line(bx - 4 - draw, by, bx - 3, by + 8, P.ghost1);
  limb(c, sh.x + 3, sh.y + 1, 90, 5, 90, 5, X.bone1, 2);
  limb(c, sh.x - 1, sh.y + 1, 80, 4, 95, 4 - draw * 0.4, X.bone2, 2);
  if (p.atk <= 0) { c.line(bx - 4 - draw, by, bx + 6, by, X.bone0); c.set(bx + 7, by, P.silver1); }
  return finish(c);
}

function mourner(p: Pose) {
  const c = new Canvas(64, 64);
  const cx = 28, cy = 30 + Math.round(sin(p.t) * 2) + p.bob;
  const wail = p.atk > 0;
  // cauda espectral
  for (let i = 0; i < 9; i++) {
    const x = cx - 2 - i * 1.6 + sin(p.t + i / 9) * 1.5, y = cy + 10 + i * 1.8;
    c.disc(x, y, 5 * (1 - i / 9) + 0.6, i < 4 ? P.ghost1 : P.ghost2);
  }
  // vestido
  c.poly([[cx - 6, cy - 2], [cx + 5, cy - 2], [cx + 8, cy + 12], [cx - 9, cy + 13]], P.ghost1);
  c.poly([[cx - 3, cy], [cx + 3, cy], [cx + 4, cy + 11], [cx - 5, cy + 12]], P.ghost0);
  // véu negro
  c.poly([[cx - 7, cy - 12], [cx + 3, cy - 14], [cx + 7, cy - 8], [cx + 6, cy + 2], [cx - 10, cy + 6]], P.ink2);
  c.line(cx - 10, cy + 6, cx - 13, cy + 10, P.ink2, 2);
  c.ellipse(cx + 3, cy - 7, 3, 4, P.ghost0);
  if (p.hurt) { c.line(cx + 2, cy - 8, cx + 5, cy - 8, P.ink); }
  else { c.rect(cx + 2, cy - 9, 1, 2, P.ink); c.rect(cx + 5, cy - 9, 1, 2, P.ink); c.line(cx + 2, cy - 7, cx + 2, cy - 4, P.ghost2); }
  c.rect(cx + 3, cy - 5, 2, wail ? 3 : 1, P.ink);
  // braços: no rosto ou abertos no lamento
  const a = wail ? 120 : p.atk < 0 ? 160 : 175;
  limb(c, cx + 4, cy - 1, a, 5, a - 30, 4, P.ghost1, 2, P.ghost0);
  limb(c, cx - 3, cy - 1, wail ? 210 : 190, 5, wail ? 240 : 170, 4, P.ghost2, 2, P.ghost1);
  if (wail) for (let r = 6; r <= 12; r += 6) for (let k = -2; k <= 2; k++) {
    const q = tip(cx + 4, cy - 5, 90 + k * 18, r + 2);
    c.set(Math.round(q.x), Math.round(q.y), P.ghost0);
  }
  return finish(c);
}

// ------------------------------------------------------------ 1.4 Vilarejo Abandonado

function plagueVillager(p: Pose) {
  const c = new Canvas(64, 64);
  const hip = { x: 26 + p.lean * 0.3, y: G - 13 + p.bob };
  const sh = { x: hip.x + 6 + p.lean, y: hip.y - 11 };
  limb(c, hip.x - 2, hip.y, 10 - p.step * 6, 7, -5, 6, P.deadwood0, 3);
  limb(c, hip.x + 2, hip.y, -10 + p.step * 6, 7, 5, 6, P.deadwood1, 3);
  c.rect(hip.x - 5, G - 2, 4, 2, P.ink2); c.rect(hip.x + 3, G - 2, 4, 2, P.ink2);
  // camisa rasgada, corcunda
  c.poly([[hip.x - 5, hip.y + 1], [hip.x + 5, hip.y + 1], [sh.x + 5, sh.y + 3], [sh.x - 2, sh.y - 3], [hip.x - 7, hip.y - 5]], X.wrap1);
  c.poly([[hip.x - 5, hip.y + 1], [hip.x, hip.y + 4], [hip.x + 5, hip.y + 1]], X.wrap2);
  c.disc(hip.x - 3, hip.y - 5, 1, X.rot0); c.disc(sh.x - 1, sh.y + 1, 1, X.rot0);
  // cabeça doente
  const hx = sh.x + 4, hy = sh.y - 2;
  c.ellipse(hx, hy, 4, 4, X.rot0);
  c.rect(hx - 4, hy - 4, 7, 2, P.ink3);
  c.disc(hx - 2, hy + 1, 1, X.rot1);
  eye(c, hx + 1, hy - 1, p.hurt, X.fire0); eye(c, hx + 3, hy - 1, p.hurt, X.fire0);
  c.line(hx + 1, hy + 2, hx + 3, hy + 2, P.ink);
  // forcado
  const a = 95 - p.atk * 25;
  const hand = limb(c, sh.x + 2, sh.y + 2, 60 + p.atk * 20, 5, 90, 4, X.rot1, 2);
  const tipP = pole(c, hand.x, hand.y, a, 10, 12, P.deadwood0, 2);
  for (let k = -1; k <= 1; k++) {
    const b = tip(tipP.x, tipP.y, a + 90, k * 2);
    const e = tip(b.x, b.y, a, 5);
    c.line(b.x, b.y, e.x, e.y, P.silver3);
  }
  c.line(tip(tipP.x, tipP.y, a + 90, -2).x, tip(tipP.x, tipP.y, a + 90, -2).y, tip(tipP.x, tipP.y, a + 90, 2).x, tip(tipP.x, tipP.y, a + 90, 2).y, P.silver3);
  limb(c, sh.x - 1, sh.y + 2, 50, 5, 80, 4, X.rot1, 2);
  return finish(c);
}

function plagueRat(p: Pose) {
  const c = new Canvas(64, 64);
  const lunge = p.atk > 0 ? 4 : p.atk < 0 ? -2 : 0;
  const cx = 26 + lunge, cy = G - 6 + Math.round(p.bob / 2);
  // cauda
  for (let k = 0; k < 12; k++) c.set(cx - 7 - k, cy + 1 - Math.round(Math.sin(k / 3 + p.t * 6) * 1.5), X.flesh1);
  // patas
  c.line(cx - 4, cy + 2, cx - 5 - p.step, G - 1, P.ink3, 2); c.line(cx + 4, cy + 2, cx + 5 + p.step, G - 1, P.ink3, 2);
  // corpo
  c.ellipse(cx, cy - 1, 7, 4, P.gray2);
  c.ellipse(cx - 1, cy - 2, 5, 2, P.gray1);
  for (let k = 0; k < 4; k++) c.set(cx - 5 + k * 3, cy - 5, P.ink3);
  c.disc(cx - 2, cy, 1, X.rot0);
  // cabeça
  c.poly([[cx + 5, cy - 4], [cx + 12, cy - 1], [cx + 5, cy + 2]], P.gray2);
  c.disc(cx + 6, cy - 5, 1.5, X.flesh1);
  c.set(cx + 12, cy - 1, X.flesh0);
  eye(c, cx + 8, cy - 3, p.hurt, P.crimson4);
  c.set(cx + 10, cy + 1, P.white0); c.set(cx + 11, cy + 1 + (p.atk > 0 ? 1 : 0), P.white0);
  return finish(c);
}

function scarecrow(p: Pose) {
  const c = new Canvas(64, 64);
  const hop = Math.abs(p.step) > 1 ? 2 : 0;
  const base = G - hop, cx = 27 + p.lean * 0.4, sh = { x: cx + p.lean, y: base - 26 + p.bob };
  // estaca e palha nos pés
  c.line(cx, base, cx, sh.y, P.deadwood1, 3);
  for (let k = -3; k <= 3; k++) c.line(cx, base - 4, cx + k * 1.5, base, k % 2 ? X.straw1 : X.straw0);
  // casaco esfarrapado
  c.poly([[sh.x - 6, sh.y], [sh.x + 6, sh.y], [cx + 8, base - 10], [cx + 4, base - 8], [cx + 1, base - 11], [cx - 3, base - 8], [cx - 8, base - 10]], P.crimson0);
  c.line(sh.x - 5, sh.y + 2, cx - 6, base - 10, P.crimson1);
  c.line(sh.x, sh.y + 1, cx, base - 10, P.ink2);
  // travessa dos braços com palha
  c.line(sh.x - 10, sh.y + 2, sh.x + 4, sh.y + 2, P.deadwood0, 2);
  for (let k = 0; k < 3; k++) c.line(sh.x - 10, sh.y + 2, sh.x - 13, sh.y + k * 2, X.straw0);
  // cabeça de saco
  const hx = sh.x + 1, hy = sh.y - 5;
  c.ellipse(hx, hy, 5, 5, X.wrap1);
  c.ellipse(hx + 1, hy + 1, 3, 3, X.wrap0);
  c.line(hx - 2, hy + 2, hx + 4, hy + 2, P.ink);
  for (let k = 0; k < 4; k++) c.set(hx - 1 + k * 2, hy + 3, P.ink);
  eye(c, hx, hy - 1, p.hurt, X.fire0, 2); eye(c, hx + 3, hy - 1, p.hurt, X.fire0, 2);
  // chapéu largo
  c.rect(hx - 8, hy - 5, 15, 2, P.ink2);
  c.poly([[hx - 4, hy - 5], [hx - 2, hy - 11], [hx + 3, hy - 10], [hx + 4, hy - 5]], P.ink3);
  c.line(hx - 4, hy - 6, hx + 4, hy - 6, P.crimson1);
  // foice
  const a = 60 - p.atk * 80;
  const hand = tip(sh.x + 4, sh.y + 2, 90, 3);
  const top = pole(c, hand.x, hand.y, a + 110, 6, 16, P.deadwood0, 2);
  crescent(c, top.x, top.y, a + 30, 8);
  if (p.atk > 0.4) swoosh(c, hand.x, hand.y, 17, 40, 150);
  return finish(c);
}

// ------------------------------------------------------------ 1.5 Ruínas Carmesins

function crimsonGolem(p: Pose) {
  const c = new Canvas(64, 64);
  const hip = { x: 28 + p.lean * 0.3, y: G - 12 + p.bob };
  const sh = { x: hip.x + p.lean, y: hip.y - 14 };
  c.rect(hip.x - 7 - p.step, hip.y + 2, 5, G - hip.y - 2, P.stone2); c.rect(hip.x + 2 + p.step, hip.y + 2, 5, G - hip.y - 2, P.stone1);
  c.rect(hip.x - 8 - p.step, G - 3, 7, 3, P.stone3); c.rect(hip.x + 1 + p.step, G - 3, 7, 3, P.stone2);
  // tronco de blocos
  c.poly([[sh.x - 10, sh.y], [sh.x + 9, sh.y - 1], [hip.x + 7, hip.y + 3], [hip.x - 7, hip.y + 3]], P.stone2);
  c.poly([[sh.x - 7, sh.y + 2], [sh.x + 6, sh.y + 1], [hip.x + 4, hip.y], [hip.x - 5, hip.y]], P.stone1);
  c.line(sh.x - 6, sh.y + 7, sh.x + 6, sh.y + 6, P.stone3);
  // veios carmesins
  c.line(sh.x - 3, sh.y + 2, sh.x + 1, sh.y + 7, P.crimson2); c.line(sh.x + 1, sh.y + 7, hip.x - 2, hip.y + 1, P.crimson2);
  c.disc(sh.x + 1, sh.y + 6, 1.5, p.hurt ? P.crimson1 : P.crimson4);
  // cristais nos ombros
  c.poly([[sh.x - 10, sh.y], [sh.x - 9, sh.y - 7], [sh.x - 6, sh.y - 1]], P.crimson2);
  c.poly([[sh.x - 8, sh.y - 1], [sh.x - 6, sh.y - 9], [sh.x - 4, sh.y - 1]], P.crimson3);
  c.poly([[sh.x + 5, sh.y - 1], [sh.x + 8, sh.y - 6], [sh.x + 9, sh.y]], P.crimson2);
  // cabeça pequena
  const hx = sh.x + 2, hy = sh.y - 3;
  c.rect(hx - 3, hy - 4, 7, 6, P.stone3);
  c.rect(hx - 2, hy - 3, 5, 3, P.stone2);
  c.rect(hx, hy - 2, 3, 1, p.hurt ? P.white0 : P.crimson4);
  // braço de trás e punho da frente (golpe por cima)
  limb(c, sh.x - 8, sh.y + 2, 15, 7, 5, 6, P.stone3, 4, P.stone2);
  const a = 30 - p.atk * 90;
  const h = limb(c, sh.x + 8, sh.y + 2, a, 7, a + 10, 6, P.stone2, 4, P.stone1);
  c.rect(h.x - 3, h.y - 2, 6, 5, P.stone2); c.rect(h.x - 2, h.y - 1, 4, 2, P.stone1); c.set(h.x, h.y + 1, P.crimson3);
  if (p.atk > 0.4) swoosh(c, sh.x + 8, sh.y + 2, 15, 30, 140);
  return finish(c);
}

function bloodImp(p: Pose) {
  const c = new Canvas(64, 64);
  const cx = 28 + (p.atk > 0 ? 3 : 0), cy = 31 + Math.round(sin(p.t) * 2) + p.bob;
  const flap = sin(p.t * 2);
  c.poly([[cx - 2, cy - 4], [cx - 10, cy - 11 - flap * 4], [cx - 14, cy - 6 - flap * 5], [cx - 11, cy - 3], [cx - 13, cy + 1], [cx - 4, cy]], P.crimson0);
  // cauda
  for (let k = 0; k < 8; k++) c.set(cx - 3 - k, cy + 6 + Math.round(Math.sin(k / 2 + p.t * 6)), P.crimson1);
  c.poly([[cx - 11, cy + 4], [cx - 13, cy + 7], [cx - 10, cy + 8]], P.crimson2);
  // corpo e pernas
  c.ellipse(cx, cy, 4, 5, P.crimson1);
  c.ellipse(cx + 1, cy, 2, 3, P.crimson2);
  c.line(cx - 1, cy + 4, cx - 3, cy + 9, P.crimson1, 2); c.line(cx + 2, cy + 4, cx + 3, cy + 9, P.crimson1, 2);
  // cabeça com chifres
  c.disc(cx + 2, cy - 7, 3.5, P.crimson1);
  c.poly([[cx - 1, cy - 9], [cx - 3, cy - 15], [cx + 1, cy - 10]], X.bone1);
  c.poly([[cx + 3, cy - 10], [cx + 5, cy - 15], [cx + 5, cy - 9]], X.bone0);
  eye(c, cx + 3, cy - 8, p.hurt, X.fire0); eye(c, cx + 5, cy - 8, p.hurt, X.fire0);
  c.line(cx + 3, cy - 5, cx + 5, cy - 5, P.ink);
  // asa da frente
  c.poly([[cx - 1, cy - 4], [cx - 7, cy - 14 - flap * 5], [cx - 12, cy - 9 - flap * 6], [cx - 8, cy - 5], [cx - 9, cy - 1], [cx - 2, cy - 1]], P.crimson1);
  // mão com chama
  const a = p.atk < 0 ? 160 : p.atk > 0 ? 95 : 120;
  const h = limb(c, cx + 3, cy - 2, a, 4, a - 10, 3, P.crimson1, 2);
  c.disc(h.x + 1, h.y - 1, p.atk < 0 ? 2.5 : 1.5, X.fire1); c.set(Math.round(h.x + 1), Math.round(h.y - 1), X.fire0);
  return finish(c);
}

// ------------------------------------------------------------ 1.6 Cripta dos Condenados

function mummy(p: Pose) {
  const c = new Canvas(64, 64);
  const hip = { x: 27 + p.lean * 0.3, y: G - 14 + p.bob };
  const sh = { x: hip.x + 2 + p.lean, y: hip.y - 14 };
  limb(c, hip.x - 2, hip.y, 8 - p.step * 5, 7, -4, 7, X.wrap2, 3, X.wrap1);
  limb(c, hip.x + 2, hip.y, -8 + p.step * 5, 7, 4, 7, X.wrap1, 3, X.wrap0);
  c.poly([[sh.x - 6, sh.y], [sh.x + 6, sh.y], [hip.x + 5, hip.y + 2], [hip.x - 5, hip.y + 2]], X.wrap1);
  for (let k = 0; k < 7; k++) c.line(sh.x - 6, sh.y + 1 + k * 2, sh.x + 6, sh.y + k * 2 + 2, k % 2 ? X.wrap2 : X.wrap0);
  // faixa solta
  c.line(hip.x - 4, hip.y, hip.x - 11, hip.y + 5 + Math.round(sin(p.t) * 1.5), X.wrap1, 2);
  // braço de trás estendido
  limb(c, sh.x - 3, sh.y + 2, 80, 6, 95, 6, X.wrap2, 3);
  // cabeça
  const hx = sh.x + 2, hy = sh.y - 5;
  c.ellipse(hx, hy, 4, 4.5, X.wrap1);
  for (let k = -3; k <= 3; k += 2) c.line(hx - 4, hy + k, hx + 4, hy + k - 1, k % 4 ? X.wrap0 : X.wrap2);
  c.rect(hx + 1, hy - 2, 3, 2, P.ink);
  eye(c, hx + 2, hy - 2, p.hurt, X.fire0);
  // braço da frente: faixas lançadas no ataque
  const a = 90 - (p.atk > 0 ? 0 : p.atk * 30);
  const h = limb(c, sh.x + 3, sh.y + 2, a, 6, a, 6, X.wrap1, 3, X.wrap0);
  if (p.atk > 0) for (let k = 0; k < 10; k++) c.set(Math.round(h.x) + 1 + k, Math.round(h.y) + Math.round(Math.sin(k) * 1.2), k % 2 ? X.wrap0 : X.wrap1);
  return finish(c);
}

function gargoyle(p: Pose) {
  const c = new Canvas(64, 64);
  const dive = p.atk > 0 ? 5 : p.atk < 0 ? -2 : 0;
  const cx = 27 + dive, cy = 32 + Math.round(sin(p.t) * 1.5) + p.bob + (p.atk > 0 ? 3 : 0);
  const flap = p.atk > 0 ? -0.6 : sin(p.t * 2);
  c.poly([[cx - 2, cy - 5], [cx - 9, cy - 14 - flap * 4], [cx - 18, cy - 12 - flap * 6], [cx - 14, cy - 7], [cx - 16, cy - 3], [cx - 5, cy]], P.stone3);
  // corpo agachado
  c.ellipse(cx, cy, 6, 6, P.stone2);
  c.ellipse(cx + 1, cy + 1, 4, 4, P.stone1);
  limb(c, cx - 2, cy + 4, 10, 4, -30, 5, P.stone3, 3);
  limb(c, cx + 3, cy + 4, 20, 4, -10, 5, P.stone2, 3);
  // cauda de pedra
  c.line(cx - 5, cy + 3, cx - 11, cy + 8, P.stone3, 2); c.poly([[cx - 12, cy + 7], [cx - 14, cy + 11], [cx - 10, cy + 10]], P.stone2);
  // cabeça com chifres
  const hx = cx + 6, hy = cy - 6;
  c.ellipse(hx, hy, 4, 3.5, P.stone2);
  c.poly([[hx + 2, hy], [hx + 7, hy + 1], [hx + 3, hy + 3]], P.stone1);
  c.poly([[hx - 3, hy - 2], [hx - 6, hy - 8], [hx - 1, hy - 3]], P.stone3);
  c.poly([[hx, hy - 3], [hx + 1, hy - 9], [hx + 2, hy - 3]], P.stone3);
  eye(c, hx + 1, hy - 1, p.hurt, P.crimson4);
  c.set(hx + 5, hy + 2, P.white0);
  // garras
  const h = limb(c, cx + 4, cy - 1, p.atk > 0 ? 70 : 40, 4, p.atk > 0 ? 80 : 30, 4, P.stone2, 2);
  for (let k = -1; k <= 1; k++) c.set(Math.round(h.x) + 1, Math.round(h.y) + k, X.bone0);
  c.poly([[cx - 1, cy - 4], [cx - 5, cy - 15 - flap * 5], [cx - 13, cy - 13 - flap * 7], [cx - 9, cy - 8], [cx - 11, cy - 4], [cx - 3, cy - 1]], P.stone2);
  c.line(cx - 5, cy - 15 - flap * 5, cx - 12, cy - 13 - flap * 7, P.stone0);
  return finish(c);
}

function cryptCrawler(p: Pose) {
  const c = new Canvas(64, 64);
  const lunge = p.atk > 0 ? 3 : 0, rear = p.atk < 0 ? 5 : 0;
  const n = 7;
  for (let i = n - 1; i >= 0; i--) {
    const x = 14 + i * 3.4 + lunge * (i / n), y = G - 5 - Math.round(Math.sin(i * 0.9 + p.t * 6) * 0.8) - (i === n - 1 ? rear : i === n - 2 ? rear / 2 : 0);
    const ph = ((i % 2) * 2 - 1) * p.step;
    c.line(x, y + 1, x - 2 + ph, G - 1, P.ink3);
    c.line(x + 1, y + 1, x + 3 - ph, G - 1, P.ink2);
    c.ellipse(x, y, 2.6, 3, i % 2 ? P.gray2 : X.bone2);
    c.set(Math.round(x), Math.round(y) - 2, X.bone1);
  }
  const hx = 14 + n * 3.4 + lunge, hy = G - 7 - rear;
  c.ellipse(hx, hy, 3.5, 3, P.ink3);
  eye(c, hx + 1, hy - 1, p.hurt, P.crimson4);
  const o = p.atk > 0 ? 2 : 0;
  c.line(hx + 2, hy + 1, hx + 6, hy - 1 - o, X.bone0); c.line(hx + 2, hy + 2, hx + 6, hy + 3 + o, X.bone0);
  c.line(hx - 1, hy - 3, hx + 3, hy - 7, P.gray1); c.line(hx, hy - 3, hx + 5, hy - 6, P.gray1);
  // ferrão na cauda
  c.poly([[13, G - 6], [8, G - 10], [12, G - 4]], P.crimson2);
  return finish(c);
}

// ------------------------------------------------------------ 1.7 Fortaleza Profana

function profaneSoldier(p: Pose) {
  const c = new Canvas(64, 64);
  const hip = { x: 27 + p.lean * 0.3, y: G - 15 + p.bob };
  const sh = { x: hip.x + 1 + p.lean, y: hip.y - 14 };
  limb(c, hip.x - 2, hip.y, 12 - p.step * 6, 8, -4, 7, P.ink2, 4, P.ink3);
  limb(c, hip.x + 2, hip.y, -12 + p.step * 6, 8, 4, 7, P.ink3, 4, P.silver4);
  // lança (atrás do corpo, estocada no ataque)
  const thrust = p.atk > 0 ? 6 : p.atk < 0 ? -4 : 0;
  const hand = { x: sh.x + 6 + thrust, y: sh.y + 6 };
  const head = pole(c, hand.x, hand.y, 85, 14, 12, P.deadwood0, 2);
  spearHead(c, head.x, head.y, 85, 6);
  c.poly([[sh.x - 7, sh.y], [sh.x + 7, sh.y], [hip.x + 5, hip.y + 2], [hip.x - 5, hip.y + 2]], P.ink3);
  c.poly([[sh.x - 4, sh.y + 2], [sh.x + 5, sh.y + 2], [hip.x + 3, hip.y - 2], [hip.x - 3, hip.y - 2]], P.silver4);
  c.line(hip.x - 6, hip.y, hip.x + 6, hip.y, P.crimson1, 2);
  // elmo
  const hx = sh.x + 2, hy = sh.y - 5;
  c.ellipse(hx, hy, 4.5, 4.5, P.ink3); c.ellipse(hx - 1, hy - 1, 3, 3, P.silver4);
  c.rect(hx - 1, hy - 1, 6, 2, P.ink); c.rect(hx + 1, hy - 1, 3, 1, p.hurt ? P.white0 : P.crimson4);
  c.poly([[hx - 3, hy - 4], [hx - 1, hy - 10], [hx + 1, hy - 4]], P.crimson1);
  c.ellipse(sh.x + 6, sh.y + 1, 3, 2.5, P.silver3);
  limb(c, sh.x + 5, sh.y + 2, 60, 4, 90, 3, P.ink3, 3);
  // escudo redondo na frente
  const sx = sh.x - 5, sy = sh.y + 9 - (p.atk < 0 ? 2 : 0);
  c.ellipse(sx, sy, 3, 6, P.ink3); c.ellipse(sx, sy, 2, 5, P.silver3);
  c.line(sx, sy - 4, sx, sy + 4, P.crimson2); c.set(sx, sy, P.crimson4);
  return finish(c);
}

function hellhound(p: Pose) {
  const c = new Canvas(64, 64);
  const lunge = p.atk > 0 ? 4 : p.atk < 0 ? -2 : 0;
  const cx = 26 + lunge, cy = G - 13 + Math.round(p.bob / 2);
  const leg = (x: number, a: number, col: typeof P.ink) => { limb(c, x, cy + 3, a, 6, a < 0 ? 10 : -10, 6, col, 3); };
  leg(cx - 7, 10 - p.step * 7, P.ink3); leg(cx + 5, -10 + p.step * 7, P.ink3);
  // cauda em brasa
  c.line(cx - 10, cy - 1, cx - 16, cy - 6, P.ink2, 2);
  c.disc(cx - 16, cy - 7, 1.5, X.fire1); c.set(cx - 17, cy - 9, X.fire0);
  // corpo musculoso
  c.ellipse(cx - 2, cy, 10, 5, P.ink2);
  c.ellipse(cx + 3, cy - 1, 6, 6, P.ink3);
  for (let k = 0; k < 3; k++) c.line(cx - 6 + k * 3, cy - 2, cx - 5 + k * 3, cy + 3, P.crimson0);
  leg(cx - 9, 20 + p.step * 7, P.ink2); leg(cx + 6, -5 - p.step * 7, P.ink2);
  // crina de fogo
  for (let k = 0; k < 5; k++) {
    const x = cx - 2 + k * 2.5, h = 4 + ((k + Math.round(p.t * 8)) % 3) * 2;
    c.poly([[x - 2, cy - 4], [x, cy - 4 - h], [x + 2, cy - 4]], k % 2 ? X.fire1 : X.fire2);
  }
  // cabeça com chifres
  const hx = cx + 10, hy = cy - 5 - (p.atk < 0 ? 2 : 0);
  c.ellipse(hx, hy, 5, 4, P.ink3);
  const o = p.atk > 0 ? 2 : 0;
  c.poly([[hx + 3, hy - 1], [hx + 10, hy + 1], [hx + 4, hy + 2]], P.ink3);
  c.poly([[hx + 3, hy + 2], [hx + 9, hy + 3 + o], [hx + 4, hy + 4 + o]], P.ink2);
  c.set(hx + 6, hy + 2, P.white0); c.set(hx + 8, hy + 2 + o, P.white0);
  c.poly([[hx - 2, hy - 3], [hx - 4, hy - 10], [hx + 1, hy - 4]], X.bone1);
  eye(c, hx + 2, hy - 2, p.hurt, X.fire0, 2);
  if (p.atk > 0.4) for (let k = 0; k < 4; k++) c.set(hx + 11 + k * 2, hy + 1 + (k % 2), k % 2 ? X.fire0 : X.fire1);
  return finish(c);
}

function cultist(p: Pose) {
  const c = new Canvas(64, 64);
  const hip = { x: 27 + p.lean * 0.3, y: G - 13 + p.bob };
  const sh = { x: hip.x + 2 + p.lean, y: hip.y - 13 };
  c.line(hip.x - 2, hip.y + 5, hip.x - 3 - p.step, G - 1, P.ink2, 3); c.line(hip.x + 2, hip.y + 5, hip.x + 3 + p.step, G - 1, P.ink2, 3);
  // túnica carmesim
  c.poly([[sh.x - 6, sh.y], [sh.x + 6, sh.y], [hip.x + 8, G - 3], [hip.x - 8, G - 3]], P.crimson1);
  c.poly([[sh.x - 1, sh.y], [sh.x + 2, sh.y], [hip.x + 2, G - 3], [hip.x - 1, G - 3]], P.ink2);
  c.line(hip.x - 8, G - 3, hip.x + 8, G - 3, P.crimson0, 2);
  c.line(hip.x - 5, hip.y, hip.x + 6, hip.y, P.gold1);
  // capuz e máscara
  const hx = sh.x + 2, hy = sh.y - 5;
  c.poly([[hx - 6, hy + 5], [hx - 5, hy - 4], [hx, hy - 8], [hx + 5, hy - 4], [hx + 6, hy + 5]], P.crimson1);
  c.ellipse(hx + 1, hy, 3, 3.5, P.white1);
  c.line(hx + 1, hy - 3, hx + 1, hy + 3, P.crimson2);
  eye(c, hx, hy - 1, p.hurt, P.ink); eye(c, hx + 2, hy - 1, p.hurt, P.ink);
  // cajado com crânio
  const a = p.atk < 0 ? 175 : p.atk > 0 ? 150 : 175;
  const hand = limb(c, sh.x + 4, sh.y + 2, p.atk < 0 ? 140 : 60, 5, p.atk < 0 ? 160 : 100, 4, P.crimson1, 2);
  const top = pole(c, hand.x, hand.y, a, 14, 8, P.deadwood0, 2);
  c.disc(top.x, top.y - 1, 2.5, X.bone0); c.set(Math.round(top.x) + 1, Math.round(top.y) - 1, P.ink);
  if (p.atk !== 0) sparkle(c, top.x, top.y - 2, 5, p.t, p.atk < 0 ? P.crimson4 : P.crimson3);
  limb(c, sh.x - 3, sh.y + 2, 20, 5, 40, 4, P.crimson0, 2);
  return finish(c);
}

// ------------------------------------------------------------ 1.8 Portal do Abismo

function abyssEye(p: Pose) {
  const c = new Canvas(64, 64);
  const cx = 30, cy = 28 + Math.round(sin(p.t) * 2) + p.bob;
  for (let k = 0; k < 5; k++) {
    let x = cx - 6 + k * 3, y = cy + 6;
    for (let s = 0; s < 8; s++) {
      const nx = x + Math.sin(p.t * 6 + k + s * 0.7) * 1.2, ny = y + 1.6;
      c.line(x, y, nx, ny, s < 4 ? X.violet1 : X.violet2, s < 3 ? 2 : 1);
      x = nx; y = ny;
    }
  }
  c.disc(cx, cy, 9, X.violet2);
  c.disc(cx, cy, 8, X.bone0);
  c.disc(cx - 1, cy + 2, 6, X.bone1);
  for (const [a, l] of [[200, 6], [250, 7], [320, 6], [20, 5]]) { const e = tip(cx, cy, a, l); c.line(tip(cx, cy, a, 8).x, tip(cx, cy, a, 8).y, e.x, e.y, P.crimson2); }
  const look = p.atk !== 0 ? 3 : 2;
  if (p.hurt) { c.line(cx - 4, cy, cx + 6, cy, P.ink); c.line(cx - 3, cy + 1, cx + 5, cy + 1, X.violet2); }
  else {
    c.disc(cx + look, cy, p.atk < 0 ? 4.5 : 4, X.violet1);
    c.disc(cx + look, cy, 2.5, X.violet0);
    c.disc(cx + look, cy, 1.5, P.ink);
    c.set(cx + look - 1, cy - 2, P.white0);
  }
  if (p.atk > 0) for (let k = 0; k < 10; k++) c.set(cx + 9 + k * 2, cy + (k % 2), k % 3 ? X.violet0 : P.white0);
  return finish(c);
}

function abyssCrawler(p: Pose) {
  const c = new Canvas(64, 64);
  const lunge = p.atk > 0 ? 4 : p.atk < 0 ? -2 : 0;
  const cx = 26 + lunge, cy = G - 10 + Math.round(p.bob / 2);
  for (let k = 0; k < 5; k++) {
    const x0 = cx - 8 + k * 4, ph = ((k % 2) * 2 - 1) * p.step;
    const m = tip(x0, cy + 3, (k - 2) * 18 + ph * 6, 4);
    c.line(x0, cy + 3, m.x, m.y, X.violet2, 3);
    c.line(m.x, m.y, m.x + (k - 2) * 2 + ph, G - 1, X.violet1, 2);
  }
  c.ellipse(cx, cy - 2, 10, 7, X.violet2);
  c.ellipse(cx + 1, cy - 3, 8, 5, X.violet1);
  for (const [dx, dy] of [[-5, -5], [-1, -7], [3, -6]]) { c.disc(cx + dx, cy + dy, 1, X.bone0); if (!p.hurt) c.set(cx + dx, cy + dy, P.crimson3); }
  // boca com dentes
  const o = p.atk > 0 ? 3 : 1;
  c.ellipse(cx + 8, cy - 1, 3, o, P.ink);
  for (let k = -1; k <= 1; k++) { c.set(cx + 7 + k, cy - 1 - o, X.bone0); c.set(cx + 7 + k, cy - 1 + o, X.bone0); }
  // tentáculos dianteiros
  const a = p.atk > 0 ? 80 : p.atk < 0 ? 150 : 120;
  let x = cx + 6, y = cy - 4;
  for (let s = 0; s < 6; s++) { const n = tip(x, y, a - s * 12, 2.5); c.line(x, y, n.x, n.y, X.violet1, s < 3 ? 2 : 1); x = n.x; y = n.y; }
  return finish(c);
}

// ------------------------------------------------------------ 1.9 Trono do Caos

function chaosDemon(p: Pose) {
  const c = new Canvas(64, 64);
  const hip = { x: 27 + p.lean * 0.4, y: G - 16 + p.bob };
  const sh = { x: hip.x + 1 + p.lean, y: hip.y - 15 };
  limb(c, hip.x - 3, hip.y, 15 - p.step * 6, 8, -20, 8, P.ink3, 4, P.ink2);
  limb(c, hip.x + 3, hip.y, -10 + p.step * 6, 8, -25, 8, P.ink2, 4, P.ink3);
  c.rect(hip.x - 6 - p.step, G - 2, 4, 2, P.ink); c.rect(hip.x + 4 + p.step, G - 2, 4, 2, P.ink);
  limb(c, sh.x - 7, sh.y + 2, 20, 7, 10, 7, P.ink2, 4, P.ink3);
  // torso largo
  c.poly([[sh.x - 10, sh.y], [sh.x + 9, sh.y], [hip.x + 6, hip.y + 2], [hip.x - 6, hip.y + 2]], P.ink3);
  c.poly([[sh.x - 6, sh.y + 2], [sh.x + 6, sh.y + 2], [hip.x + 3, hip.y - 2], [hip.x - 3, hip.y - 2]], P.crimson0);
  c.line(sh.x, sh.y + 3, sh.x, hip.y - 2, P.crimson2);
  for (let k = 0; k < 3; k++) c.line(sh.x - 4, sh.y + 5 + k * 3, sh.x + 4, sh.y + 5 + k * 3, P.crimson1);
  c.rect(hip.x - 7, hip.y, 14, 3, P.ink); c.rect(hip.x - 1, hip.y, 3, 3, P.silver3);
  // cabeça e chifres de obsidiana
  const hx = sh.x + 2, hy = sh.y - 4;
  c.ellipse(hx, hy, 4.5, 4, P.ink3);
  c.poly([[hx - 3, hy - 2], [hx - 9, hy - 7], [hx - 8, hy - 13], [hx - 6, hy - 7], [hx - 1, hy - 4]], P.ink);
  c.poly([[hx + 2, hy - 3], [hx + 6, hy - 9], [hx + 9, hy - 12], [hx + 7, hy - 6], [hx + 4, hy - 2]], P.ink);
  c.line(hx - 8, hy - 12, hx - 7, hy - 8, P.silver2); c.line(hx + 8, hy - 11, hx + 6, hy - 7, P.silver2);
  eye(c, hx + 1, hy - 1, p.hurt, X.fire0, 2); eye(c, hx + 4, hy - 1, p.hurt, X.fire0);
  c.line(hx + 1, hy + 2, hx + 4, hy + 2, P.crimson3);
  // punho em brasa (golpe por cima)
  const a = 30 - p.atk * 90;
  const h = limb(c, sh.x + 8, sh.y + 2, a, 7, a + 15, 7, P.ink3, 4, P.ink2);
  c.disc(h.x, h.y, 3, P.ink2); c.disc(h.x, h.y, 2, X.fire2); c.set(Math.round(h.x), Math.round(h.y), X.fire0);
  if (p.atk > 0.4) swoosh(c, sh.x + 8, sh.y + 2, 16, 30, 140, [255, 190, 120, 210]);
  return finish(c);
}

function herald(p: Pose) {
  const c = new Canvas(64, 64);
  const cx = 28, cy = 30 + Math.round(sin(p.t) * 2) + p.bob;
  const flap = sin(p.t * 2);
  c.poly([[cx - 2, cy - 6], [cx - 12, cy - 16 - flap * 4], [cx - 20, cy - 10 - flap * 6], [cx - 15, cy - 6], [cx - 18, cy - 1], [cx - 4, cy + 2]], P.ink2);
  c.line(cx - 12, cy - 16 - flap * 4, cx - 19, cy - 10 - flap * 6, P.crimson1);
  // túnica longa que vira fumaça
  c.poly([[cx - 5, cy - 6], [cx + 5, cy - 6], [cx + 7, cy + 12], [cx + 2, cy + 16], [cx - 3, cy + 13], [cx - 8, cy + 15], [cx - 6, cy + 4]], P.ink3);
  c.poly([[cx - 2, cy - 5], [cx + 2, cy - 5], [cx + 3, cy + 12], [cx - 2, cy + 12]], P.crimson1);
  c.line(cx - 5, cy, cx + 5, cy, P.gold1);
  // cabeça com coroa de chifres
  const hx = cx + 2, hy = cy - 10;
  c.ellipse(hx, hy, 3.5, 4, P.ink3);
  for (let k = 0; k < 4; k++) c.poly([[hx - 4 + k * 2.5, hy - 3], [hx - 4 + k * 2.5 + 1, hy - 8 - (k % 2) * 2], [hx - 4 + k * 2.5 + 2, hy - 3]], P.gold1);
  eye(c, hx + 1, hy - 1, p.hurt, P.crimson4); eye(c, hx + 3, hy - 1, p.hurt, P.crimson4);
  // trombeta do hino
  const a = p.atk !== 0 ? 100 : 130;
  const h = limb(c, cx + 3, cy - 4, a, 4, a - 20, 3, P.ink3, 2);
  const m = tip(h.x, h.y, 70, 8);
  c.line(h.x, h.y, m.x, m.y, P.gold1, 2);
  c.poly([[m.x - 1, m.y - 3], [m.x + 3, m.y - 4], [m.x + 3, m.y + 2], [m.x - 1, m.y + 1]], P.gold0);
  if (p.atk > 0) for (let r = 5; r <= 10; r += 5) for (let k = -2; k <= 2; k++) { const q = tip(m.x + 3, m.y - 1, 90 + k * 15, r); c.set(Math.round(q.x), Math.round(q.y), P.gold0); }
  c.poly([[cx - 1, cy - 6], [cx - 8, cy - 18 - flap * 5], [cx - 15, cy - 13 - flap * 7], [cx - 10, cy - 8], [cx - 12, cy - 3], [cx - 2, cy]], P.ink3);
  return finish(c);
}

function chaosSpawn(p: Pose) {
  const c = new Canvas(64, 64);
  const lunge = p.atk > 0 ? 3 : 0, squash = p.atk < 0 ? 2 : 0;
  const cx = 27 + lunge, cy = G - 8 + Math.round(p.bob / 2);
  const w = 9 + Math.round(sin(p.t) * 1) + squash, h = 7 - squash;
  c.ellipse(cx, cy, w, h, P.crimson0);
  c.ellipse(cx - 1, cy - 1, w - 2, h - 2, P.crimson1);
  c.ellipse(cx + 3, cy - 3, 3, 2, X.violet2);
  for (let k = 0; k < 3; k++) { const x = cx - 7 + k * 6 + p.step; c.poly([[x - 2, G - 2], [x, cy + 2], [x + 2, G - 2]], P.crimson0); }
  // olhos espalhados
  for (const [dx, dy, s] of [[3, -4, 2], [-3, -5, 1], [6, -1, 1], [-6, -1, 1]] as const) eye(c, cx + dx, cy + dy, p.hurt, s === 2 ? X.fire0 : P.crimson4, s);
  // boca
  const o = p.atk > 0 ? 2 : 1;
  c.ellipse(cx + 4, cy + 2, 3, o, P.ink);
  c.set(cx + 3, cy + 2 - o, P.white0); c.set(cx + 5, cy + 2 - o, P.white0);
  // pseudópode
  const a = p.atk > 0 ? 70 : 140;
  let x = cx + 6, y = cy - 3;
  for (let s = 0; s < 4; s++) { const n = tip(x, y, a - s * 10, 2.5); c.line(x, y, n.x, n.y, P.crimson1, 2); x = n.x; y = n.y; }
  return finish(c);
}

// ------------------------------------------------------------ catálogo

// ------------------------------------------------------------ espécies extras (uma por região que só tinha duas)

/** 1.2 Caminho dos Perdidos: salteador de capuz com faca curva. */
function roadBandit(p: Pose) {
  const c = new Canvas(64, 64);
  const hip = { x: 27 + p.lean * 0.3, y: G - 14 + p.bob };
  const sh = { x: hip.x + 2 + p.lean, y: hip.y - 13 };
  limb(c, hip.x - 2, hip.y, 14 - p.step * 7, 8, -4 - p.step * 4, 7, P.soil1, 3, P.ink3);
  limb(c, hip.x + 2, hip.y, -12 + p.step * 7, 8, 5 + p.step * 4, 7, P.soil0, 3, P.ink2);
  // gibão de couro e cinto
  c.poly([[sh.x - 6, sh.y], [sh.x + 5, sh.y], [hip.x + 5, hip.y + 2], [hip.x - 5, hip.y + 2]], P.soil1);
  c.poly([[sh.x - 3, sh.y + 2], [sh.x + 3, sh.y + 2], [hip.x + 2, hip.y - 1], [hip.x - 3, hip.y - 1]], P.soil0);
  c.line(hip.x - 5, hip.y, hip.x + 5, hip.y, P.ink2, 2); c.set(hip.x + 1, hip.y, P.gold1);
  // braço de trás com a segunda faca
  const back = limb(c, sh.x - 3, sh.y + 1, 25 + p.step * 10, 6, 45, 5, P.soil1, 2);
  blade(c, back.x, back.y, 120, 6, { w: 1, edge: P.silver2, core: P.silver3, guard: P.ink3 });
  // capuz esfarrapado e lenço no rosto
  const hx = sh.x + 2, hy = sh.y - 5;
  c.poly([[hx - 6, hy + 5], [hx - 5, hy - 4], [hx, hy - 7], [hx + 5, hy - 4], [hx + 5, hy + 3], [hx - 2, hy + 6]], P.ink3);
  c.ellipse(hx + 2, hy, 3, 3.5, P.skin2);
  c.rect(hx, hy + 1, 5, 3, P.crimson1);
  eye(c, hx + 2, hy - 1, p.hurt, P.white1); eye(c, hx + 4, hy - 1, p.hurt, P.white1);
  c.poly([[hx - 6, hy + 5], [hx - 10, hy + 9], [hx - 4, hy + 7]], P.ink3);
  // braço da frente: corte em arco
  const a = 150 - (p.atk + 1) * 60;
  const h = limb(c, sh.x + 4, sh.y + 1, a, 6, a - 20, 5, P.soil0, 2);
  crescent(c, h.x, h.y, a + 40, 7, P.silver2, P.silver4);
  if (p.atk > 0.4) swoosh(c, h.x, h.y, 12, 40, 160);
  return finish(c);
}

/** 1.5 Ruínas Carmesins: morcego que bebe sangue em voo. */
function bloodBat(p: Pose) {
  const c = new Canvas(64, 64);
  const dive = p.atk > 0 ? 5 : p.atk < 0 ? -3 : 0;
  const cx = 28 + dive, cy = 30 + Math.round(sin(p.t) * 3) + p.bob + (p.atk > 0 ? 3 : 0);
  const flap = sin(p.t * 2);
  const wing = (dir: number, col: typeof P.ink) => {
    const tipY = cy - 6 - flap * 9;
    c.poly([[cx, cy - 1], [cx - 6 * dir, tipY + 2], [cx - 15 * dir, tipY], [cx - 13 * dir, cy + 1 - flap * 2], [cx - 9 * dir, cy - 1], [cx - 6 * dir, cy + 3]], col);
    c.line(cx, cy - 1, cx - 15 * dir, tipY, P.crimson0);
    c.line(cx - 6 * dir, tipY + 2, cx - 7 * dir, cy + 1, P.crimson0);
  };
  wing(-1, P.ink2);
  c.ellipse(cx, cy + 1, 4, 5, P.crimson0);
  c.ellipse(cx + 1, cy + 2, 2, 3, P.crimson1);
  // cabeça com orelhas
  c.disc(cx + 1, cy - 4, 3, P.crimson0);
  c.poly([[cx - 1, cy - 6], [cx - 2, cy - 11], [cx + 1, cy - 7]], P.crimson0);
  c.poly([[cx + 2, cy - 7], [cx + 4, cy - 11], [cx + 4, cy - 5]], P.crimson1);
  eye(c, cx + 1, cy - 5, p.hurt, P.crimson4); eye(c, cx + 3, cy - 5, p.hurt, P.crimson4);
  c.set(cx + 2, cy - 2, P.white0); if (p.atk > 0) c.set(cx + 3, cy - 2, P.white0);
  // patas
  c.line(cx - 1, cy + 5, cx - 2, cy + 8, P.ink3); c.line(cx + 2, cy + 5, cx + 3, cy + 8, P.ink3);
  wing(1, P.ink3);
  if (p.atk > 0.4) { c.set(cx + 7, cy, P.crimson3); c.set(cx + 8, cy + 2, P.crimson2); c.set(cx + 6, cy + 3, P.crimson3); }
  return finish(c);
}

/** 1.7 Fortaleza Profana: besteiro de armadura escura. */
function profaneCrossbowman(p: Pose) {
  const c = new Canvas(64, 64);
  const hip = { x: 26 + p.lean * 0.3, y: G - 15 + p.bob };
  const sh = { x: hip.x + 1 + p.lean, y: hip.y - 14 };
  limb(c, hip.x - 2, hip.y, 12 - p.step * 6, 8, -4, 7, P.ink2, 4, P.ink3);
  limb(c, hip.x + 2, hip.y, -12 + p.step * 6, 8, 4, 7, P.ink3, 4, P.silver4);
  // aljava de virotes nas costas
  c.rect(sh.x - 8, sh.y, 3, 9, P.deadwood0); c.set(sh.x - 8, sh.y - 1, P.silver2); c.set(sh.x - 6, sh.y - 2, P.silver2);
  // tabardo e couraça
  c.poly([[sh.x - 6, sh.y], [sh.x + 6, sh.y], [hip.x + 5, hip.y + 2], [hip.x - 5, hip.y + 2]], P.ink3);
  c.poly([[sh.x - 3, sh.y + 2], [sh.x + 4, sh.y + 2], [hip.x + 3, hip.y + 5], [hip.x - 2, hip.y + 5]], P.crimson0);
  c.line(sh.x, sh.y + 3, hip.x, hip.y + 4, P.crimson2);
  c.line(hip.x - 6, hip.y, hip.x + 6, hip.y, P.ink2, 2);
  // elmo de abas largas
  const hx = sh.x + 2, hy = sh.y - 5;
  c.ellipse(hx, hy, 4, 4, P.ink3);
  c.line(hx - 6, hy - 1, hx + 6, hy - 1, P.silver4, 2);
  c.rect(hx - 1, hy + 1, 5, 1, P.ink); c.set(hx + 2, hy + 1, p.hurt ? P.white0 : P.crimson4);
  // besta apoiada no ombro, apontada à frente
  const kick = p.atk > 0 ? -2 : 0;
  const bx = sh.x + 5 + kick, by = sh.y + 4;
  limb(c, sh.x - 2, sh.y + 1, 80, 5, 95, 4, P.ink3, 3);
  limb(c, sh.x + 3, sh.y + 2, 70, 4, 95, 4, P.ink3, 3);
  c.line(bx - 3, by, bx + 10, by, P.deadwood0, 2);
  c.line(bx + 7, by - 5, bx + 8, by + 5, P.silver3);
  const pull = p.atk < 0 ? -p.atk * 3 : 0;
  c.line(bx + 7, by - 5, bx + 3 - pull, by, P.ghost1); c.line(bx + 3 - pull, by, bx + 8, by + 5, P.ghost1);
  if (p.atk <= 0) { c.line(bx + 3 - pull, by - 1, bx + 12, by - 1, P.silver2); c.set(bx + 13, by - 1, P.silver0); }
  return finish(c);
}

/** 1.8 Portal do Abismo: espectro de névoa violeta com garras longas. */
function voidWraith(p: Pose) {
  const c = new Canvas(64, 64);
  const cx = 28 + (p.atk > 0 ? 3 : 0), cy = 28 + Math.round(sin(p.t) * 2) + p.bob;
  for (let i = 0; i < 10; i++) {
    const x = cx - 1 - i * 1.4 + sin(p.t + i / 10) * 2, y = cy + 9 + i * 2;
    c.disc(x, y, 6 * (1 - i / 10) + 0.5, i < 3 ? X.violet2 : X.violet3);
  }
  // manto
  c.poly([[cx - 7, cy - 4], [cx + 6, cy - 5], [cx + 7, cy + 10], [cx + 1, cy + 13], [cx - 8, cy + 10]], X.violet2);
  c.poly([[cx - 4, cy - 2], [cx + 3, cy - 3], [cx + 3, cy + 8], [cx - 4, cy + 8]], X.violet3);
  // capuz vazio com dois pontos de luz
  c.poly([[cx - 6, cy - 3], [cx - 4, cy - 12], [cx + 2, cy - 15], [cx + 7, cy - 10], [cx + 6, cy - 3]], X.violet1);
  c.ellipse(cx + 2, cy - 8, 3, 3.5, P.ink);
  eye(c, cx + 1, cy - 9, p.hurt, X.violet0); eye(c, cx + 4, cy - 9, p.hurt, X.violet0);
  c.line(cx - 4, cy - 12, cx + 2, cy - 15, X.violet0);
  // braços de garras
  const reach = p.atk > 0 ? 8 : p.atk < 0 ? -2 : 3;
  const a = p.atk < 0 ? 150 : 100;
  const h = limb(c, cx + 4, cy - 2, a, 6, a - 15, 4 + reach * 0.5, X.violet1, 2);
  for (let k = -1; k <= 1; k++) c.line(h.x, h.y, h.x + 4, h.y + k * 2 - 1, X.violet0);
  const h2 = limb(c, cx - 4, cy - 1, 40, 5, 70, 4, X.violet2, 2);
  c.line(h2.x, h2.y, h2.x + 3, h2.y + 2, X.violet1);
  if (p.atk > 0.4) { sparkle(c, h.x + 6, h.y - 2, 3, p.t, X.violet0); swoosh(c, h.x, h.y, 11, 50, 140, [200, 170, 240, 200]); }
  return finish(c);
}

export function buildSpecies(): SheetOut[] {
  return [
    sheet('thornling', 64, thornling, { step: 2, seed: 11 }),
    sheet('blight_spider', 64, blightSpider, { step: 1, walkFps: 12, seed: 13 }),
    sheet('lost_pilgrim', 64, lostPilgrim, { step: 2, walkFps: 6, seed: 17 }),
    sheet('carrion_crow', 64, carrionCrow, { floats: true, idleFps: 8, seed: 19 }),
    sheet('skeleton', 64, skeleton, { seed: 23, spark: P.white1 }),
    sheet('bone_archer', 64, boneArcher, { seed: 29, spark: P.white1 }),
    sheet('mourner', 64, mourner, { floats: true, idleFps: 6, seed: 31, spark: P.ghost0 }),
    sheet('plague_villager', 64, plagueVillager, { step: 2, walkFps: 6, seed: 37 }),
    sheet('plague_rat', 64, plagueRat, { step: 2, walkFps: 14, seed: 41 }),
    sheet('scarecrow', 64, scarecrow, { step: 3, walkFps: 6, seed: 43 }),
    sheet('crimson_golem', 64, crimsonGolem, { step: 2, walkFps: 6, seed: 47 }),
    sheet('blood_imp', 64, bloodImp, { floats: true, idleFps: 9, seed: 53 }),
    sheet('mummy', 64, mummy, { step: 2, walkFps: 5, seed: 59 }),
    sheet('gargoyle', 64, gargoyle, { floats: true, idleFps: 7, seed: 61, spark: P.stone0 }),
    sheet('crypt_crawler', 64, cryptCrawler, { step: 1, walkFps: 12, seed: 67 }),
    sheet('profane_soldier', 64, profaneSoldier, { step: 2, seed: 71 }),
    sheet('hellhound', 64, hellhound, { step: 2, walkFps: 12, seed: 73, spark: X.fire0 }),
    sheet('cultist', 64, cultist, { step: 2, walkFps: 6, seed: 79 }),
    sheet('abyss_eye', 64, abyssEye, { floats: true, idleFps: 6, seed: 83, spark: X.violet0 }),
    sheet('abyss_crawler', 64, abyssCrawler, { step: 2, walkFps: 9, seed: 89, spark: X.violet0 }),
    sheet('chaos_demon', 64, chaosDemon, { step: 2, seed: 97, spark: X.fire0 }),
    sheet('herald', 64, herald, { floats: true, idleFps: 7, seed: 101 }),
    sheet('chaos_spawn', 64, chaosSpawn, { step: 1, walkFps: 9, seed: 103 }),
    sheet('road_bandit', 64, roadBandit, { step: 2, walkFps: 9, seed: 107 }),
    sheet('blood_bat', 64, bloodBat, { floats: true, idleFps: 10, seed: 109 }),
    sheet('profane_crossbowman', 64, profaneCrossbowman, { step: 2, seed: 113 }),
    sheet('void_wraith', 64, voidWraith, { floats: true, idleFps: 6, seed: 127, spark: X.violet0 }),
  ];
}
