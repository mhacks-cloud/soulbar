// Ícones e sprites do atlas para a interface React (sem passar pelo Pixi).
import { useEffect, useRef } from 'react';

interface Frame { x: number; y: number; w: number; h: number; ax: number; ay: number }
interface Meta { frames: Record<string, Frame>; animations: Record<string, { frames: string[]; fps: number; loop: boolean }> }

let meta: Meta | null = null;
let img: HTMLImageElement | null = null;
let loading: Promise<void> | null = null;

export function loadAtlasMeta(): Promise<void> {
  if (!loading) {
    loading = (async () => {
      meta = await (await fetch('./assets/atlas.json')).json();
      img = await new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = './assets/atlas.png';
      });
    })();
  }
  return loading;
}

/** Ícone do atlas como fundo CSS (nítido com image-rendering: pixelated). */
export function Icon({ name, size = 16 }: { name: string; size?: number }) {
  const f = meta?.frames[name];
  if (!f) return <span style={{ width: size, height: size, display: 'inline-block' }} />;
  const k = size / f.w;
  return (
    <span
      className="sb-icon"
      style={{
        width: f.w * k,
        height: f.h * k,
        backgroundPosition: `${-f.x * k}px ${-f.y * k}px`,
        backgroundSize: `${2048 * k}px auto`,
      }}
    />
  );
}

/** Sprite animado do atlas desenhado num canvas pequeno (retratos, seletor de classe). */
export function SpriteAnim({ anim, scale = 2, box = 64, flip = false }: { anim: string; scale?: number; box?: number; flip?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let raf = 0;
    let lastI = -1;
    const start = performance.now();
    const draw = () => {
      const cv = ref.current;
      const a = meta?.animations[anim];
      const idx = a ? Math.floor(((performance.now() - start) / 1000) * a.fps) % a.frames.length : -1;
      if (cv && a && img && idx !== lastI) {
        lastI = idx;
        const ctx = cv.getContext('2d')!;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, cv.width, cv.height);
        const i = Math.floor(((performance.now() - start) / 1000) * a.fps) % a.frames.length;
        const f = meta!.frames[a.frames[i]];
        const ox = Math.round(box / 2 - 4), oy = box - 4;
        ctx.save();
        if (flip) {
          ctx.translate(cv.width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(img, f.x, f.y, f.w, f.h, (ox - f.ax) * scale, (oy - f.ay) * scale, f.w * scale, f.h * scale);
        ctx.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [anim, scale, box, flip]);
  return <canvas ref={ref} width={box * scale} height={box * scale} className="sb-sprite-anim" />;
}
