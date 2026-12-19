import { PNG } from 'pngjs';
import { writeFileSync } from 'node:fs';
import { Canvas } from './raster';

export function savePng(c: Canvas, path: string) {
  const png = new PNG({ width: c.w, height: c.h });
  png.data = Buffer.from(c.data.buffer.slice(0));
  writeFileSync(path, PNG.sync.write(png));
}
