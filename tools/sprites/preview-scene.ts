// Composição de um cenário (JSON) + personagens, para checagem visual sem rodar o app.
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { Canvas, hex } from './raster';
import { savePng } from './png';

const sceneFile = process.argv[2] ?? 'src/game/data/scenes/rest_area.json';
const extra = JSON.parse(process.argv[3] ?? '[]') as { f: string; x: number; y: number; flip?: boolean }[];
const scene = JSON.parse(readFileSync(sceneFile, 'utf8'));
const atlasJson = JSON.parse(readFileSync('public/assets/atlas.json', 'utf8'));
const png = PNG.sync.read(readFileSync('public/assets/atlas.png'));
const atlas = new Canvas(png.width, png.height);
atlas.data.set(png.data);

const out = new Canvas(scene.width, scene.height);
// fundo simulando um papel de parede escuro (apenas para a prévia)
out.rect(0, 0, out.w, out.h, hex('#2f3a48'));
const draw = (name: string, x: number, y: number, flip = false) => {
  const f = atlasJson.frames[name];
  if (!f) throw new Error('frame ausente ' + name);
  const sub = atlas.crop(f.x, f.y, f.w, f.h);
  out.blit(sub, Math.round(x - (flip ? f.w - f.ax : f.ax)), Math.round(y - f.ay), { flip });
};
const objs = [...scene.objects].sort((a: any, b: any) => a.z - b.z);
draw(scene.ground.sprite, scene.ground.x, scene.ground.y);
for (const o of objs.filter((o: any) => o.z < 30)) draw(o.sprite ?? atlasJson.animations[o.anim].frames[0], o.x, o.y, o.flip);
for (const e of extra) draw(e.f, e.x, e.y, e.flip);
for (const o of objs.filter((o: any) => o.z >= 30)) draw(o.sprite ?? atlasJson.animations[o.anim].frames[0], o.x, o.y, o.flip);
const name = sceneFile.split('/').pop()!.replace('.json', '');
savePng(out.scaled(2), `tools/sprites/out/scene_${name}.png`);
console.log('ok');
