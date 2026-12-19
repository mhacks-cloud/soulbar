// Gera public/assets/atlas.png + atlas.json a partir dos geradores de pixel art.
// Uso: npm run assets
import { mkdirSync, writeFileSync } from 'node:fs';
import { Canvas } from './raster';
import { savePng } from './png';
import { P } from './palette';
import { animationsFor, drawCharacter, CLASS_IDS, FRAME } from './characters';
import { buildMonsters } from './monsters';
import * as S from './scenery';
import { uiIcons, digits, combatFx } from './ui';

interface Entry { name: string; c: Canvas; ax: number; ay: number }
interface AnimOut { frames: string[]; fps: number; loop: boolean }

const entries: Entry[] = [];
const animations: Record<string, AnimOut> = {};

function add(name: string, c: Canvas, ax: number, ay: number, trimIt = true) {
  if (entries.some((e) => e.name === name)) throw new Error(`frame duplicado: ${name}`);
  if (trimIt) {
    const t = S.trim({ name, c, ax, ay });
    entries.push({ name, c: t.c, ax: t.ax, ay: t.ay });
  } else entries.push({ name, c, ax, ay });
}
function addSprite(name: string, s: S.Sprite, trimIt = true) { add(name, s.c, s.ax, s.ay, trimIt); }
function anim(key: string, names: string[], fps: number, loop: boolean) { animations[key] = { frames: names, fps, loop }; }

// ---------------- heróis
for (const cls of CLASS_IDS) {
  for (const a of animationsFor(cls)) {
    const names = a.frames.map((pose, i) => {
      const n = `hero_${cls}_${a.name}_${i}`;
      add(n, drawCharacter(cls, pose), 28, 60);
      return n;
    });
    anim(`hero_${cls}_${a.name}`, names, a.fps, a.loop);
  }
}

// ---------------- monstros
for (const m of buildMonsters()) {
  const ax = m.size === 96 ? 40 : 28, ay = m.size === 96 ? 92 : 60;
  for (const a of m.anims) {
    const names = a.frames.map((c, i) => {
      const n = `mon_${m.id}_${a.name}_${i}`;
      add(n, c, ax, ay);
      return n;
    });
    anim(`mon_${m.id}_${a.name}`, names, a.fps, a.loop);
  }
}

// ---------------- cenário: Área de Descanso
addSprite('tree_cherry_a', S.cherryTree(11));
addSprite('tree_cherry_b', S.cherryTree(29));
addSprite('torii', S.torii());
for (let f = 0; f < 4; f++) addSprite(`lantern_${f}`, S.stoneLantern(f + 1));
anim('lantern', [0, 1, 2, 3].map((f) => `lantern_${f}`), 3, true);
addSprite('lantern_off', S.stoneLantern(0));
addSprite('fx_glow', S.glowHalo(12), false);
addSprite('ground_rest', S.groundStrip('rest', 566, 7), false);
addSprite('ground_chaos', S.groundStrip('chaos', 566, 13), false);
for (const kind of ['rest', 'chaos'] as const) {
  const names = [0, 1, 2, 3].map((f) => { const n = `tuft_${kind}_${f}`; addSprite(n, S.grassTuft(f, kind), false); return n; });
  anim(`tuft_${kind}`, names, 3, true);
}
const flowerCols = { red: P.flowerR, white: P.flowerW, pink: P.flowerP };
for (const [k, col] of Object.entries(flowerCols)) {
  const names = [0, 1, 2, 3].map((f) => { const n = `flower_${k}_${f}`; addSprite(n, S.flowerCluster(col, k.length * 17, f), false); return n; });
  anim(`flower_${k}`, names, 3, true);
}
anim('petal', [0, 1, 2, 3].map((f) => { const n = `petal_${f}`; addSprite(n, S.petal(f), false); return n; }), 6, true);
addSprite('bench', S.bench());
anim('hotspring', [0, 1, 2, 3].map((f) => { const n = `hotspring_${f}`; addSprite(n, S.hotSpring(f), false); return n; }), 3, true);
anim('steam', [0, 1, 2, 3].map((f) => { const n = `steam_${f}`; addSprite(n, S.steamPuff(f), false); return n; }), 4, false);

// ---------------- cenário: Mundo do Caos
addSprite('chaos_deadtree_a', S.deadTree(5));
addSprite('chaos_deadtree_b', S.deadTree(41));
addSprite('chaos_grave_a', S.gravestone(0));
addSprite('chaos_grave_b', S.gravestone(1));
anim('chaos_crystal', [0, 1].map((f) => { const n = `chaos_crystal_${f}`; addSprite(n, S.crimsonCrystal(f)); return n; }), 2, true);
addSprite('chaos_pillar', S.brokenPillar());
anim('chaos_banner', [0, 1, 2, 3].map((f) => { const n = `chaos_banner_${f}`; addSprite(n, S.chaosBanner(f)); return n; }), 4, true);
anim('ember', [0, 1, 2, 3].map((f) => { const n = `ember_${f}`; addSprite(n, S.ember(f), false); return n; }), 6, true);
addSprite('fx_fog', S.fogPuff(), false);

// ---------------- UI e efeitos
for (const s of uiIcons()) addSprite(s.name, s, false);
for (const s of digits()) addSprite(s.name, s, false);
for (const s of combatFx()) addSprite(s.name, s, false);
for (const k of ['fireball', 'holy']) anim(`fx_${k}`, [0, 1, 2].map((f) => `fx_${k}_${f}`), 10, true);
anim('fx_arrow', ['fx_arrow'], 1, true);
anim('fx_hit', [0, 1, 2, 3].map((f) => `fx_hit_${f}`), 16, false);
anim('fx_heal', [0, 1, 2, 3].map((f) => `fx_heal_${f}`), 8, false);

// ---------------- empacotamento (prateleiras, 1px de margem)
const W = 2048;
const sorted = [...entries].sort((a, b) => b.c.h - a.c.h || b.c.w - a.c.w);
let x = 0, y = 0, shelf = 0;
const placed = new Map<string, { x: number; y: number }>();
for (const e of sorted) {
  if (x + e.c.w + 1 > W) { x = 0; y += shelf + 1; shelf = 0; }
  placed.set(e.name, { x, y });
  x += e.c.w + 1;
  shelf = Math.max(shelf, e.c.h);
}
let H = 64;
while (H < y + shelf + 1) H *= 2;
const atlas = new Canvas(W, H);
const frames: Record<string, { x: number; y: number; w: number; h: number; ax: number; ay: number }> = {};
for (const e of entries) {
  const p = placed.get(e.name)!;
  atlas.blit(e.c, p.x, p.y);
  frames[e.name] = { x: p.x, y: p.y, w: e.c.w, h: e.c.h, ax: e.ax, ay: e.ay };
}

mkdirSync('public/assets', { recursive: true });
savePng(atlas, 'public/assets/atlas.png');
writeFileSync(
  'public/assets/atlas.json',
  JSON.stringify({ meta: { image: 'atlas.png', width: W, height: H, version: 1, frame: FRAME, generator: 'tools/sprites/build-atlas.ts' }, frames, animations }, null, 0),
);
console.log(`atlas ${W}x${H}: ${entries.length} quadros, ${Object.keys(animations).length} animações`);
