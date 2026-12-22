// Gera o atlas do bestiário do Mundo do Caos 1.1–1.9 (Fase 4), separado do atlas
// protegido de sprites:
//   public/assets/bestiary.png + bestiary.json   monstros, chefes e projéteis novos
//   docs/bestiary/galeria-bestiario.png           folha de conferência (todas as poses)
//   docs/BESTIARY.md                              espécies, elites, chefes e habilidades por estágio
// Uso: npm run bestiary
import { mkdirSync, writeFileSync } from 'node:fs';
import { savePng } from '../sprites/png';
import { trim } from '../sprites/scenery';
import { text } from '../ui/gallery';
import { Canvas, P } from './rig';
import { buildSpecies } from './species';
import { buildBosses } from './bosses';
import { buildFx } from './fx';
import { bestiaryDoc } from './doc';

interface Entry { name: string; c: Canvas; ax: number; ay: number }
const entries: Entry[] = [];
const animations: Record<string, { frames: string[]; fps: number; loop: boolean }> = {};
function add(name: string, c: Canvas, ax: number, ay: number) {
  if (entries.some((e) => e.name === name)) throw new Error(`quadro duplicado: ${name}`);
  const t = trim({ name, c, ax, ay });
  entries.push({ name, c: t.c, ax: t.ax, ay: t.ay });
}

const sheets = [...buildSpecies(), ...buildBosses()];
for (const s of sheets) {
  const ax = s.size === 96 ? 40 : 28, ay = s.size === 96 ? 92 : 60;
  for (const a of s.anims) {
    animations[`mon_${s.id}_${a.name}`] = {
      frames: a.frames.map((c, i) => { const n = `mon_${s.id}_${a.name}_${i}`; add(n, c, ax, ay); return n; }),
      fps: a.fps, loop: a.loop,
    };
  }
}
for (const fx of buildFx()) {
  animations[fx.name] = { frames: fx.frames.map((c, i) => { const n = `${fx.name}_${i}`; add(n, c, fx.ax, fx.ay); return n; }), fps: 10, loop: true };
}

// empacotamento em prateleiras, 1 px de margem
const W = 1024;
const sorted = [...entries].sort((a, b) => b.c.h - a.c.h || b.c.w - a.c.w || (a.name < b.name ? -1 : 1));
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
savePng(atlas, 'public/assets/bestiary.png');
writeFileSync('public/assets/bestiary.json', JSON.stringify({ meta: { image: 'bestiary.png', width: W, height: H, version: 1, generator: 'tools/bestiary/build-bestiary.ts' }, frames, animations }));

// ---------------------------------------------------------------- folha de conferência
const POSES: [string, number][] = [['idle', 0], ['walk', 1], ['walk', 3], ['attack', 1], ['attack', 3], ['hurt', 0], ['death', 3]];
const K = 2, CELL = 64 * K, LABEL = 14;
const rows = sheets.map((s) => ({ s, cell: s.size === 96 ? 96 * K : CELL }));
const GW = 8 + POSES.length * (96 * K + 4), GH = rows.reduce((h, r) => h + r.cell + LABEL + 6, 8);
const sheetCv = new Canvas(GW, GH);
sheetCv.rect(0, 0, GW, GH, P.ink2);
let gy = 6;
for (const { s, cell } of rows) {
  text(sheetCv, s.id.replaceAll('_', ' ').toUpperCase(), 8, gy, P.silver1, 2);
  gy += LABEL;
  POSES.forEach(([anim, i], k) => {
    const a = s.anims.find((q) => q.name === anim)!;
    const f = a.frames[Math.min(i, a.frames.length - 1)].scaled(K);
    const gx = 8 + k * (96 * K + 4);
    sheetCv.rect(gx, gy, 96 * K, cell, P.ink3);
    sheetCv.blit(f, gx + Math.round((96 * K - f.w) / 2), gy + cell - f.h);
  });
  gy += cell + 6;
}
mkdirSync('docs/bestiary', { recursive: true });
savePng(sheetCv, 'docs/bestiary/galeria-bestiario.png');
writeFileSync('docs/BESTIARY.md', bestiaryDoc(sheets.map((s) => s.id)));
console.log(`bestiário ${W}x${H}: ${entries.length} quadros, ${Object.keys(animations).length} animações, ${sheets.length} espécies`);
