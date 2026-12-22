// Chefes exclusivos do Mundo do Caos 1.1–1.9 (96×96, chão em y = 92).
import { Canvas, P, X, blade, crescent, eye, finish, limb, pole, sheet, sparkle, swoosh, tip, type Pose, type SheetOut } from './rig';

const G = 92;
const sin = (t: number) => Math.sin(t * Math.PI * 2);

// 1.1 Colosso de Raízes
function rotwood(p: Pose) {
  const c = new Canvas(96, 96);
  const hip = { x: 40 + p.lean * 0.4, y: G - 22 + p.bob };
  const sh = { x: hip.x + p.lean, y: hip.y - 26 };
  // raízes-pernas
  for (const [dx, k, col] of [[-8, -1, P.deadwood1], [-2, 1, P.deadwood0], [6, -1, P.deadwood1], [11, 1, P.deadwood0]] as const) {
    const fx = hip.x + dx * 1.4 + k * p.step;
    c.line(hip.x + dx, hip.y + 2, fx, G - 2, col, 5);
    c.line(fx, G - 2, fx + (dx > 0 ? 6 : -6), G, P.deadwood2, 2);
  }
  // braço de trás
  limb(c, sh.x - 12, sh.y + 6, 20, 14, 0, 12, P.deadwood1, 5, P.deadwood2);
  // tronco
  c.poly([[sh.x - 15, sh.y], [sh.x + 13, sh.y - 2], [hip.x + 12, hip.y + 4], [hip.x - 13, hip.y + 4]], P.deadwood0);
  c.poly([[sh.x - 9, sh.y + 3], [sh.x + 7, sh.y + 2], [hip.x + 6, hip.y], [hip.x - 8, hip.y]], P.deadwood1);
  for (let k = 0; k < 5; k++) c.line(sh.x - 10 + k * 5, sh.y + 2, hip.x - 9 + k * 4, hip.y + 3, P.deadwood2);
  c.ellipse(sh.x - 2, sh.y + 16, 3, 4, P.ink); // nó oco
  c.disc(sh.x - 2, sh.y + 16, 1, P.crimson2);
  // rosto entalhado
  const hx = sh.x + 5, hy = sh.y + 5;
  c.poly([[hx - 4, hy - 2], [hx, hy - 4], [hx + 2, hy - 1]], P.ink); c.poly([[hx + 4, hy - 1], [hx + 7, hy - 4], [hx + 9, hy - 1]], P.ink);
  eye(c, hx - 1, hy - 2, p.hurt, P.crimson4, 2); eye(c, hx + 6, hy - 2, p.hurt, P.crimson4, 2);
  c.poly([[hx - 2, hy + 4], [hx + 9, hy + 3], [hx + 6, hy + 8], [hx + 1, hy + 8]], P.ink);
  for (let k = 0; k < 4; k++) c.set(hx + k * 2, hy + 4, X.bone1);
  // copa de galhos secos e musgo
  for (const [a, l] of [[200, 18], [170, 22], [150, 18], [220, 14], [130, 13]] as const) {
    const e = tip(sh.x, sh.y, a, l);
    c.line(sh.x, sh.y, e.x, e.y, P.deadwood0, 3);
    const f = tip(e.x, e.y, a + 30, 6); c.line(e.x, e.y, f.x, f.y, P.deadwood1, 2);
    c.ellipse(e.x, e.y, 5, 3, X.rot1); c.ellipse(e.x + 1, e.y - 1, 3, 2, X.rot0);
  }
  c.disc(sh.x + 8, sh.y - 12, 2, P.crimson2); c.disc(sh.x - 9, sh.y - 15, 2, P.crimson2);
  // braço da frente: pancada de raiz
  const a = 30 - p.atk * 95;
  const h = limb(c, sh.x + 12, sh.y + 6, a, 14, a + 15, 12, P.deadwood0, 6, P.deadwood1);
  for (let k = -1; k <= 1; k++) { const e = tip(h.x, h.y, a + 15 + k * 25, 6); c.line(h.x, h.y, e.x, e.y, P.deadwood2, 2); }
  if (p.atk > 0.4) swoosh(c, sh.x + 12, sh.y + 6, 27, 30, 150, [220, 255, 200, 210]);
  return finish(c);
}

// 1.2 Guardião da Lanterna
function lanternWarden(p: Pose) {
  const c = new Canvas(96, 96);
  const cx = 38 + p.lean * 0.5, top = G - 70 + p.bob;
  const sway = Math.round(sin(p.t) * 2);
  // manto longo
  c.poly([[cx - 8, top + 12], [cx + 10, top + 12], [cx + 16, G - 2], [cx + 8, G - 6], [cx + 3, G - 1], [cx - 4, G - 5], [cx - 12, G - 1], [cx - 18 - sway, G - 4]], P.ink3);
  c.poly([[cx - 3, top + 14], [cx + 4, top + 14], [cx + 8, G - 6], [cx - 6, G - 6]], P.ink2);
  for (let k = 0; k < 4; k++) c.line(cx - 12 + k * 7, G - 8, cx - 13 + k * 7, G - 2, P.gray2);
  c.line(cx + 10, top + 12, cx + 16, G - 2, P.gray2); c.line(cx - 8, top + 12, cx - 18 - sway, G - 4, P.gray2);
  // ombros e capuz pontudo
  c.poly([[cx - 12, top + 14], [cx - 4, top + 4], [cx + 8, top + 4], [cx + 14, top + 14]], P.ink3);
  c.poly([[cx - 6, top + 8], [cx - 1, top - 8], [cx + 3, top - 4], [cx + 9, top + 8]], P.ink3);
  c.line(cx - 1, top - 8, cx - 4, top - 13, P.ink3, 2);
  c.line(cx - 6, top + 8, cx - 1, top - 8, P.gray2); c.line(cx - 12, top + 14, cx - 4, top + 4, P.gray2);
  c.ellipse(cx + 3, top + 4, 4, 5, P.ink);
  eye(c, cx + 2, top + 3, p.hurt, X.fire0, 2); eye(c, cx + 6, top + 3, p.hurt, X.fire0);
  // braço de trás magro
  limb(c, cx - 8, top + 16, 15, 12, 5, 10, P.ink2, 3);
  // cajado-gancho com lanterna pendurada
  const a = 170 - (p.atk + 1) * 40;
  const hand = limb(c, cx + 10, top + 16, 50 + p.atk * 30, 10, 80, 8, P.ink3, 3, P.gray1);
  const head = pole(c, hand.x, hand.y, a, 16, 26, P.deadwood0, 3);
  crescent(c, head.x, head.y, a - 70, 5, P.silver3, P.silver1);
  const hook = tip(head.x, head.y, a - 70, 6);
  const swing = p.atk > 0 ? 50 : p.atk < 0 ? -20 : sway * 4;
  const lp = tip(hook.x, hook.y, swing, 8);
  c.line(hook.x, hook.y, lp.x, lp.y, P.silver3);
  c.rect(lp.x - 4, lp.y, 9, 11, P.ink2);
  c.rect(lp.x - 3, lp.y + 2, 7, 7, p.hurt ? P.gray0 : X.fire1);
  c.rect(lp.x - 1, lp.y + 3, 3, 4, p.hurt ? P.gray1 : X.fire0);
  c.poly([[lp.x - 5, lp.y], [lp.x, lp.y - 4], [lp.x + 6, lp.y]], P.ink3);
  if (!p.hurt) for (let k = 0; k < 6; k++) { const q = tip(lp.x, lp.y + 5, k * 60 + p.t * 90, 9); c.set(Math.round(q.x), Math.round(q.y), [255, 210, 122, 150]); }
  if (p.atk > 0.4) swoosh(c, hand.x, hand.y, 30, 40, 150, [255, 200, 120, 200]);
  return finish(c);
}

// 1.3 Necromante Sepulcral
function necromancer(p: Pose) {
  const c = new Canvas(96, 96);
  const cx = 40 + p.lean * 0.4, top = G - 66 + p.bob;
  // ossos orbitando
  for (let k = 0; k < 3; k++) {
    const q = tip(cx, top + 30, k * 120 + p.t * 120, 22);
    c.line(q.x - 2, q.y, q.x + 2, q.y + 1, X.bone0, 2);
  }
  c.poly([[cx - 10, top + 14], [cx + 10, top + 14], [cx + 15, G - 1], [cx - 16, G - 1]], P.ink2);
  c.poly([[cx - 4, top + 16], [cx + 4, top + 16], [cx + 6, G - 1], [cx - 6, G - 1]], X.violet3);
  c.line(cx - 16, G - 2, cx + 15, G - 2, X.violet1, 2);
  for (let k = 0; k < 5; k++) c.set(cx - 4 + k * 2, top + 30, X.bone0);
  c.line(cx - 10, top + 36, cx + 10, top + 36, X.violet1);
  // capuz e crânio
  c.poly([[cx - 11, top + 16], [cx - 8, top], [cx + 1, top - 7], [cx + 9, top - 1], [cx + 11, top + 16]], P.ink3);
  c.ellipse(cx + 2, top + 6, 5, 6, X.bone0);
  c.rect(cx, top + 10, 6, 3, X.bone1);
  c.rect(cx, top + 4, 3, 3, P.ink); c.rect(cx + 4, top + 4, 3, 3, P.ink);
  if (!p.hurt) { c.set(cx + 1, top + 5, X.violet0); c.set(cx + 5, top + 5, X.violet0); }
  for (let k = 0; k < 3; k++) c.set(cx + 1 + k * 2, top + 11, P.ink);
  // ombreiras de osso
  c.ellipse(cx - 10, top + 15, 4, 3, X.bone1); c.ellipse(cx + 10, top + 15, 4, 3, X.bone1);
  limb(c, cx - 9, top + 17, 25, 10, 40, 9, P.ink3, 3, X.bone1);
  // cajado com crânio e chama violeta
  const raise = p.atk < 0 ? -p.atk : p.atk > 0 ? 0.6 : 0;
  const hand = limb(c, cx + 9, top + 17, 60 + raise * 80, 10, 110 + raise * 50, 8, P.ink3, 3, X.bone1);
  const head = pole(c, hand.x, hand.y, 175, 30, 16, P.deadwood1, 2);
  c.disc(head.x, head.y - 2, 4, X.bone0);
  c.rect(head.x - 2, head.y - 3, 2, 2, P.ink); c.rect(head.x + 1, head.y - 3, 2, 2, P.ink);
  c.poly([[head.x - 3, head.y - 5], [head.x, head.y - 13 - Math.round(sin(p.t * 2) * 2)], [head.x + 3, head.y - 5]], X.violet1);
  c.poly([[head.x - 1, head.y - 5], [head.x, head.y - 10], [head.x + 1, head.y - 5]], X.violet0);
  if (p.atk !== 0) sparkle(c, head.x, head.y - 6, 8, p.t, X.violet0);
  return finish(c);
}

// 1.4 Açougueiro do Vilarejo
function butcher(p: Pose) {
  const c = new Canvas(96, 96);
  const hip = { x: 40 + p.lean * 0.4, y: G - 24 + p.bob };
  const sh = { x: hip.x + 2 + p.lean, y: hip.y - 24 };
  limb(c, hip.x - 6, hip.y, 10 - p.step * 5, 12, -5, 11, X.flesh1, 7, X.flesh2);
  limb(c, hip.x + 6, hip.y, -10 + p.step * 5, 12, 5, 11, X.flesh0, 7, X.flesh1);
  c.rect(hip.x - 12 - p.step, G - 4, 10, 4, P.ink2); c.rect(hip.x + 3 + p.step, G - 4, 10, 4, P.ink2);
  limb(c, sh.x - 14, sh.y + 6, 15, 12, -10, 11, X.flesh1, 7, X.flesh2);
  // barriga e avental
  c.ellipse(hip.x, hip.y - 10, 17, 18, X.flesh0);
  c.ellipse(hip.x - 3, hip.y - 13, 11, 12, X.flesh1);
  c.poly([[sh.x - 9, sh.y + 6], [sh.x + 10, sh.y + 6], [hip.x + 14, hip.y + 8], [hip.x - 13, hip.y + 8]], X.wrap1);
  c.poly([[sh.x - 6, sh.y + 8], [sh.x + 7, sh.y + 8], [hip.x + 9, hip.y + 6], [hip.x - 9, hip.y + 6]], X.wrap0);
  for (const [dx, dy, r] of [[-3, 14, 3], [4, 20, 2], [-6, 26, 2], [5, 30, 3]] as const) c.disc(sh.x + dx, sh.y + dy, r, P.crimson1);
  c.line(sh.x - 9, sh.y + 6, sh.x - 4, sh.y - 1, X.wrap2); c.line(sh.x + 10, sh.y + 6, sh.x + 5, sh.y - 1, X.wrap2);
  // gancho no cinto
  c.line(hip.x - 12, hip.y, hip.x - 14, hip.y + 8, P.silver3); crescent(c, hip.x - 14, hip.y + 9, 200, 3, P.silver3, P.silver1);
  // cabeça de saco
  const hx = sh.x + 3, hy = sh.y - 4;
  c.ellipse(hx, hy, 7, 7, X.wrap1);
  c.line(hx - 6, hy + 5, hx + 6, hy + 5, X.wrap2, 2);
  c.disc(hx, hy - 1, 1.5, P.ink); c.disc(hx + 4, hy - 1, 1.5, P.ink);
  eye(c, hx, hy - 1, p.hurt, P.crimson4); eye(c, hx + 4, hy - 1, p.hurt, P.crimson4);
  for (let k = 0; k < 4; k++) c.set(hx - 2 + k * 2, hy + 3, P.ink);
  // cutelo
  const a = 40 - p.atk * 95;
  const h = limb(c, sh.x + 13, sh.y + 6, a, 12, a + 20, 10, X.flesh0, 7, X.flesh1);
  const ba = a + 70;
  const b0 = tip(h.x, h.y, ba, 4), b1 = tip(h.x, h.y, ba, 22);
  const n = tip(0, 0, ba + 90, 1);
  c.poly([[b0.x, b0.y], [b1.x, b1.y], [b1.x + n.x * 10, b1.y + n.y * 10], [b0.x + n.x * 9, b0.y + n.y * 9]], P.silver3);
  c.line(b0.x + n.x * 9, b0.y + n.y * 9, b1.x + n.x * 10, b1.y + n.y * 10, P.silver1, 2);
  c.disc(b1.x + n.x * 3, b1.y + n.y * 3, 1, P.ink);
  c.line(h.x, h.y, b0.x, b0.y, P.deadwood0, 3);
  c.disc(b0.x + n.x * 5, b0.y + n.y * 5, 1.5, P.crimson1);
  if (p.atk > 0.4) swoosh(c, sh.x + 13, sh.y + 6, 30, 30, 150);
  return finish(c);
}

// 1.5 Rainha Escarlate
function bloodQueen(p: Pose) {
  const c = new Canvas(96, 96);
  const thrust = p.atk > 0 ? 6 : p.atk < 0 ? -3 : 0;
  const cx = 40 + p.lean * 0.4 + thrust * 0.5, top = G - 70 + p.bob;
  // vestido em cauda
  c.poly([[cx - 6, top + 26], [cx + 6, top + 26], [cx + 16, G - 1], [cx - 22 - Math.round(sin(p.t) * 2), G - 1], [cx - 12, G - 8]], P.crimson1);
  c.poly([[cx - 3, top + 28], [cx + 4, top + 28], [cx + 9, G - 2], [cx - 8, G - 2]], P.crimson2);
  for (let k = 0; k < 4; k++) c.line(cx - 6 + k * 4, top + 34, cx - 10 + k * 6, G - 2, P.crimson0);
  c.line(cx - 22, G - 1, cx + 16, G - 1, P.ink2, 2);
  // corpete e cintura
  c.poly([[cx - 6, top + 12], [cx + 7, top + 12], [cx + 5, top + 27], [cx - 5, top + 27]], P.ink2);
  c.line(cx, top + 13, cx, top + 26, P.crimson3);
  // gola de asas de morcego
  c.poly([[cx - 6, top + 12], [cx - 16, top + 2], [cx - 12, top + 10], [cx - 18, top + 9], [cx - 8, top + 15]], P.ink3);
  c.poly([[cx + 7, top + 12], [cx + 14, top + 1], [cx + 12, top + 9], [cx + 17, top + 8], [cx + 9, top + 15]], P.ink3);
  // rosto pálido, cabelo negro e coroa
  const hx = cx + 1, hy = top + 6;
  c.poly([[hx - 6, hy - 4], [hx + 5, hy - 5], [hx + 4, hy + 12], [hx - 9, hy + 16]], P.ink);
  c.ellipse(hx + 1, hy, 4, 5, P.white1);
  eye(c, hx + 1, hy - 1, p.hurt, P.crimson3); eye(c, hx + 4, hy - 1, p.hurt, P.crimson3);
  c.line(hx + 2, hy + 3, hx + 4, hy + 3, P.crimson2);
  for (let k = 0; k < 4; k++) c.poly([[hx - 3 + k * 2.5, hy - 5], [hx - 2 + k * 2.5, hy - 10 - (k % 2) * 2], [hx - 1 + k * 2.5, hy - 5]], P.gold1);
  c.line(hx - 4, hy - 5, hx + 6, hy - 5, P.gold0);
  c.set(hx + 1, hy - 8, P.crimson4);
  limb(c, cx - 5, top + 14, 30, 9, 60, 8, P.ink2, 3, P.white1);
  // espada de sangue
  const a = p.atk > 0 ? 95 : p.atk < 0 ? 150 : 120;
  const h = limb(c, cx + 6, top + 14, p.atk > 0 ? 90 : 50, 9, p.atk > 0 ? 90 : 80, 8, P.ink2, 3, P.white1);
  blade(c, h.x, h.y, a, 24, { w: 2, edge: P.crimson2, core: P.crimson4, guard: P.gold1 });
  if (p.atk > 0.4) for (let k = 0; k < 6; k++) c.set(Math.round(h.x) + 24 + k * 2, Math.round(h.y) + (k % 2), P.crimson3);
  return finish(c);
}

// 1.6 Carcereiro dos Condenados
function jailer(p: Pose) {
  const c = new Canvas(96, 96);
  const hip = { x: 40 + p.lean * 0.4, y: G - 25 + p.bob };
  const sh = { x: hip.x + p.lean, y: hip.y - 25 };
  limb(c, hip.x - 6, hip.y, 12 - p.step * 5, 12, -4, 12, P.ink3, 8, X.rust1);
  limb(c, hip.x + 6, hip.y, -12 + p.step * 5, 12, 4, 12, X.rust1, 8, P.ink3);
  c.rect(hip.x - 13 - p.step, G - 5, 11, 5, P.ink2); c.rect(hip.x + 3 + p.step, G - 5, 11, 5, P.ink2);
  limb(c, sh.x - 14, sh.y + 4, 20, 12, 0, 11, P.ink3, 7, X.rust1);
  // armadura enferrujada larga
  c.poly([[sh.x - 17, sh.y], [sh.x + 16, sh.y], [hip.x + 12, hip.y + 4], [hip.x - 12, hip.y + 4]], P.ink3);
  c.poly([[sh.x - 12, sh.y + 3], [sh.x + 11, sh.y + 3], [hip.x + 8, hip.y - 2], [hip.x - 8, hip.y - 2]], X.rust1);
  for (let k = 0; k < 4; k++) c.line(sh.x - 10, sh.y + 7 + k * 5, sh.x + 10, sh.y + 7 + k * 5, X.rust0);
  // correntes cruzadas no peito
  for (let k = 0; k < 9; k++) {
    c.disc(sh.x - 13 + k * 3, sh.y + 2 + k * 2.4, 1, k % 2 ? P.silver3 : P.silver2);
    c.disc(sh.x + 12 - k * 3, sh.y + 2 + k * 2.4, 1, k % 2 ? P.silver2 : P.silver3);
  }
  c.ellipse(sh.x - 15, sh.y + 1, 6, 5, P.silver4); c.ellipse(sh.x + 15, sh.y + 1, 6, 5, P.silver4);
  // máscara de ferro
  const hx = sh.x + 2, hy = sh.y - 6;
  c.rect(hx - 6, hy - 7, 13, 13, P.ink3);
  c.rect(hx - 5, hy - 6, 11, 11, P.silver4);
  for (let k = 0; k < 3; k++) c.line(hx - 3 + k * 3, hy, hx - 3 + k * 3, hy + 4, P.ink);
  c.rect(hx - 3, hy - 3, 9, 2, P.ink); c.rect(hx, hy - 3, 4, 1, p.hurt ? P.white0 : P.crimson4);
  // mangual: bola de ferro na corrente
  const a = 40 - p.atk * 110;
  const h = limb(c, sh.x + 15, sh.y + 4, a, 12, a + 10, 9, P.ink3, 7, X.rust1);
  c.line(h.x, h.y, tip(h.x, h.y, a + 180, 4).x, tip(h.x, h.y, a + 180, 4).y, P.deadwood0, 3);
  const ca = a + (p.atk > 0 ? 40 : 10);
  let q = { x: h.x, y: h.y };
  for (let k = 0; k < 5; k++) { const n = tip(q.x, q.y, ca, 3); c.disc(n.x, n.y, 1, P.silver3); q = n; }
  c.disc(q.x, q.y, 6, P.ink3); c.disc(q.x - 1, q.y - 1, 4, P.silver4);
  for (let k = 0; k < 6; k++) { const s = tip(q.x, q.y, k * 60, 8); c.line(tip(q.x, q.y, k * 60, 5).x, tip(q.x, q.y, k * 60, 5).y, s.x, s.y, P.silver2, 2); }
  if (p.atk > 0.4) swoosh(c, sh.x + 15, sh.y + 4, 36, 30, 170);
  return finish(c);
}

// 1.7 Senhor da Guerra Profano
function warlord(p: Pose) {
  const c = new Canvas(96, 96);
  const hip = { x: 40 + p.lean * 0.4, y: G - 26 + p.bob };
  const sh = { x: hip.x + p.lean, y: hip.y - 25 };
  // capa
  c.poly([[sh.x - 12, sh.y], [sh.x + 2, sh.y], [hip.x - 2, G - 3], [hip.x - 26, G - 4], [hip.x - 20, hip.y]], P.crimson1);
  c.line(sh.x - 12, sh.y + 1, hip.x - 25, G - 5, P.crimson2);
  limb(c, hip.x - 6, hip.y, 12 - p.step * 5, 13, -4, 12, P.ink2, 8, P.ink3);
  limb(c, hip.x + 6, hip.y, -12 + p.step * 5, 13, 4, 12, P.ink3, 8, P.silver4);
  c.rect(hip.x - 12 - p.step, G - 5, 11, 5, P.ink); c.rect(hip.x + 3 + p.step, G - 5, 11, 5, P.ink);
  // couraça
  c.poly([[sh.x - 15, sh.y], [sh.x + 15, sh.y], [hip.x + 11, hip.y + 4], [hip.x - 11, hip.y + 4]], P.ink3);
  c.poly([[sh.x - 10, sh.y + 3], [sh.x + 10, sh.y + 3], [hip.x + 7, hip.y - 3], [hip.x - 7, hip.y - 3]], P.silver4);
  c.poly([[sh.x - 4, sh.y + 6], [sh.x + 4, sh.y + 6], [sh.x, sh.y + 16]], P.crimson2);
  c.rect(hip.x - 12, hip.y - 2, 24, 4, P.ink); c.rect(hip.x - 2, hip.y - 2, 5, 4, P.gold1);
  for (let k = -12; k < 12; k += 6) c.poly([[hip.x + k, hip.y + 2], [hip.x + k + 6, hip.y + 2], [hip.x + k + 6, hip.y + 11], [hip.x + k, hip.y + 10]], k % 12 ? P.ink3 : P.silver4);
  // ombreiras com espinhos
  for (const s of [-1, 1]) {
    c.ellipse(sh.x + s * 14, sh.y, 7, 5, P.silver3);
    c.poly([[sh.x + s * 12, sh.y - 3], [sh.x + s * 15, sh.y - 12], [sh.x + s * 17, sh.y - 3]], P.silver1);
  }
  // elmo com chifres
  const hx = sh.x + 2, hy = sh.y - 7;
  c.ellipse(hx, hy, 7, 8, P.ink3); c.ellipse(hx - 1, hy - 1, 5, 6, P.silver4);
  c.rect(hx - 2, hy, 10, 2, P.ink); c.rect(hx + 1, hy, 6, 1, p.hurt ? P.white0 : P.crimson4);
  c.poly([[hx - 5, hy - 4], [hx - 13, hy - 9], [hx - 16, hy - 16], [hx - 10, hy - 10], [hx - 3, hy - 7]], P.ink);
  c.poly([[hx + 4, hy - 6], [hx + 9, hy - 12], [hx + 13, hy - 17], [hx + 11, hy - 9], [hx + 6, hy - 3]], P.ink);
  // machado grande
  const a = 200 - (p.atk + 1) * 75;
  const h = limb(c, sh.x + 14, sh.y + 4, 50 + p.atk * 40, 11, 90 + p.atk * 30, 10, P.ink3, 6, P.silver4);
  const head = pole(c, h.x, h.y, a, 10, 20, P.deadwood1, 3);
  const n = tip(0, 0, a - 90, 1);
  const back = tip(head.x, head.y, a + 180, 10);
  c.poly([[head.x, head.y], [back.x, back.y], [back.x + n.x * 13, back.y + n.y * 13 + 2], [head.x + n.x * 14, head.y + n.y * 14 - 2]], P.silver3);
  c.line(head.x + n.x * 14, head.y + n.y * 14 - 2, back.x + n.x * 13, back.y + n.y * 13 + 2, P.silver0, 2);
  c.line(head.x + n.x * 4, head.y + n.y * 4, back.x + n.x * 4, back.y + n.y * 4, P.crimson2);
  if (p.atk > 0.4) swoosh(c, sh.x + 14, sh.y + 4, 32, 30, 160);
  return finish(c);
}

// 1.8 Guardião do Portal
function gatekeeper(p: Pose) {
  const c = new Canvas(96, 96);
  const cx = 42, cy = 46 + Math.round(sin(p.t) * 2) + p.bob;
  // anel do portal atrás
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * 360;
    const q = tip(cx - 4, cy - 4, a, 30);
    c.disc(q.x, q.y, 1.5, k % 4 === Math.floor(p.t * 4) % 4 ? X.violet0 : X.violet2);
  }
  // tentáculos pendentes
  for (let k = 0; k < 7; k++) {
    let x = cx - 14 + k * 4.5, y = cy + 12;
    for (let s = 0; s < 12; s++) {
      const nx = x + Math.sin(p.t * 6 + k * 1.3 + s * 0.6) * 1.5 + (k - 3) * 0.3, ny = y + 2.4;
      c.line(x, y, nx, ny, s < 5 ? X.violet1 : X.violet2, s < 4 ? 3 : s < 8 ? 2 : 1);
      x = nx; y = ny;
      if (y > G - 2) break;
    }
  }
  // corpo
  c.ellipse(cx, cy, 18, 16, X.violet3);
  c.ellipse(cx, cy - 1, 16, 14, X.violet2);
  c.ellipse(cx - 3, cy - 5, 9, 6, X.violet1);
  // bocarra com olho central
  const o = p.atk > 0 ? 8 : p.atk < 0 ? 6 : 5;
  c.ellipse(cx + 4, cy + 4, 9, o, P.ink);
  for (let k = -3; k <= 3; k++) { c.poly([[cx + 4 + k * 2.4 - 1, cy + 4 - o], [cx + 4 + k * 2.4, cy + 4 - o + 3], [cx + 4 + k * 2.4 + 1, cy + 4 - o]], X.bone0); c.poly([[cx + 4 + k * 2.4 - 1, cy + 4 + o], [cx + 4 + k * 2.4, cy + 4 + o - 3], [cx + 4 + k * 2.4 + 1, cy + 4 + o]], X.bone1); }
  c.disc(cx + 4, cy - 8, 5, X.bone0);
  if (p.hurt) c.line(cx, cy - 8, cx + 8, cy - 8, P.ink);
  else { c.disc(cx + 5, cy - 8, 3, X.violet1); c.disc(cx + 5, cy - 8, 1.5, P.ink); c.set(cx + 4, cy - 10, P.white0); }
  for (const [dx, dy] of [[-10, -6], [-12, 0], [-8, -11], [12, -4]]) { c.disc(cx + dx, cy + dy, 1.5, X.bone0); if (!p.hurt) c.set(cx + dx, cy + dy, P.crimson3); }
  // tentáculos de ataque
  const a = p.atk > 0 ? 75 : p.atk < 0 ? 160 : 130;
  for (const [ox, oy, d] of [[14, -6, 0], [12, 6, 25]] as const) {
    let x = cx + ox, y = cy + oy;
    for (let s = 0; s < 9; s++) { const n = tip(x, y, a + d - s * 10, 3); c.line(x, y, n.x, n.y, X.violet1, s < 4 ? 3 : 2); x = n.x; y = n.y; }
    c.set(Math.round(x), Math.round(y), X.violet0);
  }
  if (p.atk > 0) sparkle(c, cx + 28, cy - 4, 6, p.t, X.violet0);
  return finish(c);
}

// 1.9 Soberano do Caos
function chaosLord(p: Pose) {
  const c = new Canvas(96, 96);
  const hip = { x: 40 + p.lean * 0.4, y: G - 26 + p.bob };
  const sh = { x: hip.x + p.lean, y: hip.y - 27 };
  // capa rasgada
  c.poly([[sh.x - 14, sh.y], [sh.x + 4, sh.y], [hip.x, G - 2], [hip.x - 8, G - 6], [hip.x - 16, G - 1], [hip.x - 24, G - 5], [hip.x - 22, hip.y]], P.ink2);
  c.line(sh.x - 14, sh.y + 1, hip.x - 23, G - 6, P.crimson1, 2);
  limb(c, hip.x - 6, hip.y, 15 - p.step * 5, 13, -20, 13, P.ink3, 8, P.ink2);
  limb(c, hip.x + 6, hip.y, -10 + p.step * 5, 13, -25, 13, P.ink2, 8, P.ink3);
  c.rect(hip.x - 13 - p.step, G - 4, 10, 4, P.ink); c.rect(hip.x + 4 + p.step, G - 4, 10, 4, P.ink);
  limb(c, sh.x - 14, sh.y + 4, 20, 12, 10, 12, P.ink2, 7, P.ink3);
  // armadura de obsidiana com fendas em brasa
  c.poly([[sh.x - 17, sh.y], [sh.x + 16, sh.y], [hip.x + 12, hip.y + 4], [hip.x - 12, hip.y + 4]], P.ink3);
  c.poly([[sh.x - 11, sh.y + 3], [sh.x + 11, sh.y + 3], [hip.x + 7, hip.y - 2], [hip.x - 7, hip.y - 2]], P.ink2);
  c.line(sh.x - 8, sh.y + 6, sh.x - 2, sh.y + 18, P.crimson2); c.line(sh.x + 8, sh.y + 6, sh.x + 2, sh.y + 18, P.crimson2);
  c.disc(sh.x, sh.y + 12, 3, P.crimson2); c.disc(sh.x, sh.y + 12, 1.5, p.hurt ? P.crimson1 : X.fire0);
  for (const s of [-1, 1]) {
    c.ellipse(sh.x + s * 15, sh.y, 7, 5, P.ink);
    for (let k = 0; k < 3; k++) c.poly([[sh.x + s * (10 + k * 3), sh.y - 3], [sh.x + s * (11 + k * 3), sh.y - 10 - k * 2], [sh.x + s * (13 + k * 3), sh.y - 3]], P.ink3);
  }
  // cabeça com chifres e coroa
  const hx = sh.x + 2, hy = sh.y - 7;
  c.ellipse(hx, hy, 7, 7, P.ink3);
  c.poly([[hx - 4, hy - 4], [hx - 14, hy - 8], [hx - 18, hy - 18], [hx - 11, hy - 11], [hx - 2, hy - 7]], P.ink);
  c.poly([[hx + 4, hy - 6], [hx + 10, hy - 13], [hx + 13, hy - 21], [hx + 13, hy - 11], [hx + 7, hy - 3]], P.ink);
  c.line(hx - 17, hy - 17, hx - 12, hy - 11, P.silver2); c.line(hx + 13, hy - 20, hx + 12, hy - 12, P.silver2);
  for (let k = 0; k < 5; k++) c.poly([[hx - 6 + k * 3, hy - 6], [hx - 5 + k * 3, hy - 12 - (k % 2) * 3], [hx - 4 + k * 3, hy - 6]], P.gold1);
  c.line(hx - 6, hy - 6, hx + 8, hy - 6, P.gold0);
  eye(c, hx + 1, hy - 1, p.hurt, X.fire0, 2); eye(c, hx + 5, hy - 1, p.hurt, X.fire0, 2);
  c.line(hx, hy + 3, hx + 6, hy + 3, P.crimson3);
  // espada do trono
  const a = 200 - (p.atk + 1) * 75;
  const h = limb(c, sh.x + 15, sh.y + 4, 50 + p.atk * 40, 11, 90 + p.atk * 30, 10, P.ink3, 7, P.ink2);
  blade(c, h.x, h.y, a, 31, { w: 5, edge: P.ink3, core: P.crimson2, guard: P.gold1, hilt: 6 });
  const tipP = tip(h.x, h.y, a, 29); c.disc(tipP.x, tipP.y, 1, X.fire0);
  if (p.atk > 0.4) swoosh(c, sh.x + 15, sh.y + 4, 38, 30, 160, [255, 140, 140, 210]);
  if (p.atk < 0) sparkle(c, h.x, h.y, 6, p.t, P.crimson3);
  return finish(c);
}

export function buildBosses(): SheetOut[] {
  return [
    sheet('rotwood', 96, rotwood, { step: 3, walkFps: 6, seed: 211 }),
    sheet('lantern_warden', 96, lanternWarden, { step: 1, walkFps: 5, seed: 223, spark: X.fire0 }),
    sheet('necromancer', 96, necromancer, { step: 1, walkFps: 6, seed: 227, spark: X.violet0 }),
    sheet('butcher', 96, butcher, { step: 3, walkFps: 6, seed: 229 }),
    sheet('blood_queen', 96, bloodQueen, { step: 1, walkFps: 6, seed: 233 }),
    sheet('jailer', 96, jailer, { step: 3, walkFps: 6, seed: 239, spark: P.silver1 }),
    sheet('warlord', 96, warlord, { step: 3, walkFps: 7, seed: 241 }),
    sheet('gatekeeper', 96, gatekeeper, { floats: true, idleFps: 6, seed: 251, spark: X.violet0 }),
    sheet('chaos_lord', 96, chaosLord, { step: 3, walkFps: 6, seed: 257, spark: X.fire0 }),
  ];
}
