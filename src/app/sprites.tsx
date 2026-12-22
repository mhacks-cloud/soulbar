// Ícones e sprites do atlas para a interface React (sem passar pelo Pixi).
import { useEffect, useRef } from 'react';

interface Frame { x: number; y: number; w: number; h: number; ax: number; ay: number }
interface Meta { frames: Record<string, Frame>; animations: Record<string, { frames: string[]; fps: number; loop: boolean }> }

let meta: Meta | null = null;
let img: HTMLImageElement | null = null;
let loading: Promise<void> | null = null;
/** Atlas da interface (itens, habilidades, marcas) e mapa do Mundo do Caos (npm run ui). */
export interface UiMeta {
  frames: Record<string, { x: number; y: number; w: number; h: number }>;
  meta: { size: { w: number; h: number } };
  map: { image: string; w: number; h: number; nodes: Record<string, [number, number]> };
}
let uiMeta: UiMeta | null = null;
/** Atlas da jornada: fonte dos títulos e camadas usadas nas prévias dos estágios. */
let journeyMeta: Meta | null = null;
let journeyImg: HTMLImageElement | null = null;
export const getUiMeta = () => uiMeta;
export const getAtlas = () => (meta && img ? { meta, img } : null);
export const getJourney = () => (journeyMeta && journeyImg ? { meta: journeyMeta, img: journeyImg } : null);
/** Atlas do bestiário da Fase 4 (monstros e chefes do 1.1 ao 1.9). */
let bestiaryMeta: Meta | null = null;
let bestiaryImg: HTMLImageElement | null = null;
export const getBestiary = () => (bestiaryMeta && bestiaryImg ? { meta: bestiaryMeta, img: bestiaryImg } : null);

const loadImage = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = rej;
  i.src = src;
});

/** Atlas separado da Fase 3 (ícones de talentos, molduras e selos). */
let iconMeta: { frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>; meta: { size: { w: number } } } | null = null;

export function loadAtlasMeta(): Promise<void> {
  if (!loading) {
    loading = (async () => {
      meta = await (await fetch('./assets/atlas.json')).json();
      iconMeta = await (await fetch('./assets/icons-p3.json')).json();
      uiMeta = await (await fetch('./assets/ui.json')).json();
      journeyMeta = await (await fetch('./assets/journey.json')).json();
      [img, journeyImg] = await Promise.all([loadImage('./assets/atlas.png'), loadImage('./assets/journey.png')]);
      try {
        bestiaryMeta = await (await fetch('./assets/bestiary.json')).json();
        bestiaryImg = await loadImage('./assets/bestiary.png');
      } catch {
        bestiaryMeta = null; // sem o bestiário, as prévias mostram só os monstros da v0.0.1
      }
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

/** Ícone do atlas da interface (ui.png), em escala inteira. */
export function UiIcon({ name, zoom = 1, className, title }: { name: string; zoom?: number; className?: string; title?: string }) {
  const f = uiMeta?.frames[name];
  if (!f || !uiMeta) return <span className={className} style={{ width: 16 * zoom, height: 16 * zoom, display: 'inline-block' }} />;
  return (
    <span
      className={`sb-ui-icon ${className ?? ''}`}
      title={title}
      style={{ width: f.w * zoom, height: f.h * zoom, backgroundPosition: `${-f.x * zoom}px ${-f.y * zoom}px`, backgroundSize: `${uiMeta.meta.size.w * zoom}px auto` }}
    />
  );
}

/** Texto na fonte bitmap dos avisos (maiúsculas, números e acentos do português). */
export function PixelText({ text, set = 'w', className }: { text: string; set?: 'w' | 'g' | 'r'; className?: string }) {
  const frames = journeyMeta?.frames;
  if (!frames) return <span className={className}>{text}</span>;
  const glyphs: React.ReactNode[] = [];
  let i = 0;
  for (const ch of text.toUpperCase()) {
    const f = frames[`font_${set}_${ch.codePointAt(0)}`];
    glyphs.push(f
      ? <span key={i++} className="sb-ptext-g" style={{ width: f.w, height: f.h, backgroundPosition: `${-f.x}px ${-f.y}px` }} />
      : <span key={i++} className="sb-ptext-sp" />);
  }
  return <span className={`sb-ptext ${className ?? ''}`} aria-label={text} role="img">{glyphs}</span>;
}
