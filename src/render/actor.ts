// Sprite animado controlado por tempo (independente do FPS).
import { Sprite, type Texture } from 'pixi.js';

/** Troca a textura mantendo a âncora própria de cada quadro (quadros recortados). */
export function setTex(s: Sprite, t: Texture) {
  s.texture = t;
  const a = t.defaultAnchor;
  if (a) s.anchor.set(a.x, a.y);
}
import type { Atlas } from './atlas';

export class Actor {
  readonly sprite = new Sprite();
  private animName = '';
  private frames: string[] = [];
  private fps = 8;
  private loop = true;
  private t = 0;
  frame = '';
  done = false;
  onDone: (() => void) | null = null;

  constructor(private atlas: Atlas, readonly prefix: string, initial = 'idle', phase = 0) {
    this.play(initial, true);
    this.t = phase;
  }

  /** `name` pode ser o sufixo (idle/walk...) ou o nome completo da animação. */
  play(name: string, force = false) {
    const full = this.atlas.json.animations[`${this.prefix}_${name}`] ? `${this.prefix}_${name}` : name;
    if (!force && full === this.animName) return;
    const a = this.atlas.anim(full);
    this.animName = full;
    this.frames = a.frames;
    this.fps = a.fps;
    this.loop = a.loop;
    this.t = 0;
    this.done = false;
    this.apply(0);
  }

  get current() {
    return this.animName.slice(this.prefix.length + 1);
  }

  private apply(i: number) {
    const f = this.frames[i];
    if (f !== this.frame) {
      this.frame = f;
      setTex(this.sprite, this.atlas.tex(f));
    }
  }

  update(dt: number) {
    this.t += dt;
    let i = Math.floor(this.t * this.fps);
    if (i >= this.frames.length) {
      if (this.loop) i %= this.frames.length;
      else {
        i = this.frames.length - 1;
        if (!this.done) {
          this.done = true;
          this.onDone?.();
        }
      }
    }
    this.apply(i);
  }

  set flip(v: boolean) {
    this.sprite.scale.x = v ? -Math.abs(this.sprite.scale.x) : Math.abs(this.sprite.scale.x);
  }
}
