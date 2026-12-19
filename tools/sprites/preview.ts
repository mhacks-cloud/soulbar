// Gera folhas de pré-visualização ampliadas para inspeção visual.
import { mkdirSync } from 'node:fs';
import { Canvas, hex } from './raster';
import { savePng } from './png';
import { animationsFor, drawCharacter, CLASS_IDS, FRAME } from './characters';

mkdirSync('tools/sprites/out', { recursive: true });
const which = process.argv[2] ?? 'chars';
if (which === 'chars') {
  const anims = animationsFor('warrior');
  const cols = Math.max(...anims.map((a) => a.frames.length));
  for (const cls of CLASS_IDS) {
    const A = animationsFor(cls);
    const sheet = new Canvas(cols * FRAME, A.length * FRAME);
    sheet.rect(0, 0, sheet.w, sheet.h, hex('#2f3a48'));
    A.forEach((a, row) => a.frames.forEach((p, col) => sheet.blit(drawCharacter(cls, p), col * FRAME, row * FRAME)));
    savePng(sheet.scaled(2), `tools/sprites/out/preview_${cls}.png`);
  }
  // lado a lado, idle, em escala 4
  const line = new Canvas(FRAME * 4, FRAME);
  line.rect(0, 0, line.w, line.h, hex('#2f3a48'));
  CLASS_IDS.forEach((c, i) => line.blit(drawCharacter(c, animationsFor(c)[0].frames[0]), i * FRAME, 0));
  savePng(line.scaled(4), 'tools/sprites/out/preview_lineup.png');
}
console.log('preview ok');
