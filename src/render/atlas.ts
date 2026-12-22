// Atlas de texturas: PNG + JSON. `atlas` vem de tools/sprites; `journey`
// (cenário da jornada e efeitos complementares) vem de tools/journey.
// Mantém também a máscara alfa na CPU para o teste de pixel do click-through.
import { Assets, Rectangle, Texture, TextureStyle } from 'pixi.js';

TextureStyle.defaultOptions.scaleMode = 'nearest';

export interface FrameDef { x: number; y: number; w: number; h: number; ax: number; ay: number }
export interface AnimDef { frames: string[]; fps: number; loop: boolean }
export interface AtlasJson { meta: { width: number; height: number }; frames: Record<string, FrameDef>; animations: Record<string, AnimDef> }

export class Atlas {
  readonly textures = new Map<string, Texture>();
  /** Atlas de onde veio cada quadro absorvido (para o teste de pixel). */
  private owner = new Map<string, Atlas>();
  constructor(readonly json: AtlasJson, base: Texture, private alpha: Uint8Array | null) {
    for (const [name, f] of Object.entries(json.frames)) {
      this.textures.set(
        name,
        new Texture({ source: base.source, frame: new Rectangle(f.x, f.y, f.w, f.h), defaultAnchor: { x: f.ax / f.w, y: f.ay / f.h } }),
      );
    }
  }

  static async load(baseUrl = './assets/', name = 'atlas'): Promise<Atlas> {
    const json: AtlasJson = await (await fetch(`${baseUrl}${name}.json`)).json();
    const base = await Assets.load<Texture>({ src: `${baseUrl}${name}.png`, data: { scaleMode: 'nearest' } });
    base.source.scaleMode = 'nearest';
    let alpha: Uint8Array | null = null;
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = `${baseUrl}${name}.png`;
      });
      const cv = document.createElement('canvas');
      cv.width = img.width;
      cv.height = img.height;
      const ctx = cv.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, img.width, img.height).data;
      alpha = new Uint8Array(img.width * img.height);
      for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3];
    } catch {
      alpha = null;
    }
    return new Atlas(json, base, alpha);
  }

  /** Junta outro atlas a este: quadros e animações passam a ser achados aqui (os deste têm prioridade). */
  absorb(other: Atlas) {
    for (const [name, t] of other.textures) {
      if (this.textures.has(name)) continue;
      this.textures.set(name, t);
      this.owner.set(name, other);
    }
    for (const [name, a] of Object.entries(other.json.animations)) if (!this.json.animations[name]) this.json.animations[name] = a;
  }

  /** Definição do quadro (recorte e âncora), também dos atlas absorvidos. */
  frame(name: string): FrameDef | undefined {
    return this.json.frames[name] ?? this.owner.get(name)?.json.frames[name];
  }

  tex(name: string): Texture {
    const t = this.textures.get(name);
    if (!t) throw new Error(`textura ausente no atlas: ${name}`);
    return t;
  }

  has(name: string) {
    return this.textures.has(name);
  }

  anim(name: string): AnimDef {
    const a = this.json.animations[name];
    if (!a) throw new Error(`animação ausente no atlas: ${name}`);
    return a;
  }

  /** Alfa (0-255) de um pixel local (relativo ao canto do quadro). */
  alphaAt(frame: string, lx: number, ly: number): number {
    const o = this.owner.get(frame);
    if (o) return o.alphaAt(frame, lx, ly);
    const f = this.json.frames[frame];
    if (!f || !this.alpha) return 0;
    const x = Math.floor(lx), y = Math.floor(ly);
    if (x < 0 || y < 0 || x >= f.w || y >= f.h) return 0;
    return this.alpha[(f.y + y) * this.json.meta.width + f.x + x];
  }
}
