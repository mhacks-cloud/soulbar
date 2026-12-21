// Ícones e sprites do atlas para a interface React (sem passar pelo Pixi).
import { useEffect, useRef } from 'react';

interface Frame { x: number; y: number; w: number; h: number; ax: number; ay: number }
interface Meta { frames: Record<string, Frame>; animations: Record<string, { frames: string[]; fps: number; loop: boolean }> }

let meta: Meta | null = null;
let img: HTMLImageElement | null = null;
let loading: Promise<void> | null = null;
/** Atlas separado da Fase 3 (ícones de talentos, molduras e selos). */
let iconMeta: { frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>; meta: { size: { w: number } } } | null = null;

export function loadAtlasMeta(): Promise<void> {
  if (!loading) {
    loading = (async () => {
      meta = await (await fetch('./assets/atlas.json')).json();
      iconMeta = await (await fetch('./assets/icons-p3.json')).json();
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

/** Ícone do atlas da Fase 3 (icons-p3.png), em escala inteira. */
export function P3Icon({ name, zoom = 1, className }: { name: string; zoom?: number; className?: string }) {
  const f = iconMeta?.frames[name]?.frame;
  if (!f || !iconMeta) return <span className={className} style={{ width: 13 * zoom, height: 13 * zoom, display: 'inline-block' }} />;
  return (
    <span
      className={`sb-p3 ${className ?? ''}`}
      style={{ width: f.w * zoom, height: f.h * zoom, backgroundPosition: `${-f.x * zoom}px ${-f.y * zoom}px`, backgroundSize: `${iconMeta.meta.size.w * zoom}px auto` }}
    />
  );
}

/** Nó com moldura e glifo (árvore da classe, aprimoramentos, legendas). */
export function NodeIcon({ size, state, icon }: { size: 'minor' | 'notable' | 'keystone'; state: 'locked' | 'open' | 'on' | 'max' | 'path'; icon: string }) {
  return (
    <span className={`sb-node-icon sb-node-${size}`}>
      <P3Icon name={`f_${size}_${state}`} />
      <P3Icon name={`g_${icon}`} className={state === 'locked' ? 'sb-glyph sb-glyph-off' : 'sb-glyph'} />
    </span>
  );
}

/** Sprite animado do atlas desenhado num canvas pequeno (retratos, seletor de classe). */
export function SpriteAnim({ anim, scale = 2, box = 64, flip = false, playing = true }: { anim: string; scale?: number; box?: number; flip?: boolean; playing?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const animation = meta?.animations[anim];
    const ctx = cv?.getContext('2d');
    const texture = img;
    if (!cv || !animation || !ctx || !texture) return;
    ctx.imageSmoothingEnabled = false;
    const frameMs = 1000 / animation.fps;
    const ox = Math.round(box / 2 - 4), oy = box - 4;
    let timer = 0;
    let lastI = -1;
    let start = performance.now();
    const tick = () => {
      const elapsed = performance.now() - start;
      const index = playing ? Math.floor(elapsed / frameMs) % animation.frames.length : 0;
      if (index !== lastI) {
        lastI = index;
        ctx.clearRect(0, 0, cv.width, cv.height);
        const f = meta!.frames[animation.frames[index]];
        ctx.save();
        if (flip) {
          ctx.translate(cv.width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(texture, f.x, f.y, f.w, f.h, (ox - f.ax) * scale, (oy - f.ay) * scale, f.w * scale, f.h * scale);
        ctx.restore();
      }
      if (playing && !document.hidden) timer = window.setTimeout(tick, Math.ceil(frameMs - elapsed % frameMs));
    };
    const visibility = () => {
      clearTimeout(timer);
      if (!document.hidden) {
        start = performance.now();
        tick();
      }
    };
    tick();
    document.addEventListener('visibilitychange', visibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [anim, scale, box, flip, playing]);
  return <canvas ref={ref} width={box * scale} height={box * scale} className="sb-sprite-anim" />;
}
