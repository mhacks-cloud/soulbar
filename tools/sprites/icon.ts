// Gera o ícone do aplicativo (chama-alma carmesim em pixel art) em 1024x1024.
import { PNG } from 'pngjs';
import { writeFileSync, mkdirSync } from 'node:fs';

const G = [
  '................',
  '.......o........',
  '......oro.......',
  '.....orRro......',
  '.....orRro..o...',
  '....orRWRro.ro..',
  '...orRWWWRrorRo.',
  '..orRWWWWWRrRro.',
  '..orRWWkWkWRRro.',
  '.orRWWWkWkWWRro.',
  '.orRWWWWWWWWRro.',
  '.orRRWWWWWWRRro.',
  '..orRRWWWWRRro..',
  '...orrRRRRrro...',
  '....oorrrroo....',
  '......oooo......',
];
const PAL: Record<string, [number, number, number, number]> = {
  '.': [0, 0, 0, 0],
  o: [26, 20, 24, 255],
  r: [110, 18, 32, 255],
  R: [200, 40, 60, 255],
  W: [244, 240, 236, 255],
  k: [26, 20, 24, 255],
};
const S = 1024, cell = 56, off = (S - cell * 16) / 2;
const png = new PNG({ width: S, height: S });
for (let y = 0; y < S; y++)
  for (let x = 0; x < S; x++) {
    const gx = Math.floor((x - off) / cell), gy = Math.floor((y - off) / cell);
    const ch = gx >= 0 && gy >= 0 && gx < 16 && gy < 16 ? G[gy][gx] : '.';
    const c = PAL[ch];
    const i = (y * S + x) * 4;
    png.data[i] = c[0]; png.data[i + 1] = c[1]; png.data[i + 2] = c[2]; png.data[i + 3] = c[3];
  }
mkdirSync('tools/sprites/out', { recursive: true });
writeFileSync('tools/sprites/out/app-icon.png', PNG.sync.write(png));
console.log('icon ok');
