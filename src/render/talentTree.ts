// Visão da árvore geral de talentos em PixiJS. Uma Application própria,
// criada ao abrir o menu e destruída ao fechar: com o menu fechado ela não
// existe e não consome nada. Não há ticker: cada mudança de estado ou de
// câmera agenda um único quadro (requestAnimationFrame), então a árvore aberta
// e parada também não gasta GPU. As texturas são carregadas uma vez e
// reaproveitadas entre aberturas (não são recriadas).
import { Application, Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { renderResolution } from '@/desktop/layout';
import type { TalentNode } from '@/game/types';

export interface TreeVisual {
  ranks: Record<string, number>;
  /** Nós que podem receber um ponto agora. */
  available: ReadonlySet<string>;
  /** Caminho destacado (até o nó sob o cursor). */
  path: ReadonlySet<string>;
  /** Nós fora da busca/filtro (ficam apagados); null = nenhum filtro. */
  dimmed: ReadonlySet<string> | null;
}

export interface TreeCallbacks {
  hover(id: string | null, clientX: number, clientY: number): void;
  click(id: string, e: { button: number; shift: boolean }): void;
}

export const ZOOMS = [0.5, 0.75, 1, 1.5, 2, 3];
const ICON_URL = './assets/icons-p3.png';
const ICON_JSON = './assets/icons-p3.json';
const HIT_R = { minor: 8, notable: 10, keystone: 13 };

let iconCache: Promise<Map<string, Texture>> | null = null;

/** Texturas do atlas de ícones da Fase 3 (carregadas uma única vez). */
export function loadIcons(): Promise<Map<string, Texture>> {
  iconCache ??= (async () => {
    const json: { frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }> } = await (await fetch(ICON_JSON)).json();
    const base = await Assets.load<Texture>({ src: ICON_URL, data: { scaleMode: 'nearest' } });
    base.source.scaleMode = 'nearest';
    const map = new Map<string, Texture>();
    for (const [name, f] of Object.entries(json.frames)) {
      map.set(name, new Texture({ source: base.source, frame: new Rectangle(f.frame.x, f.frame.y, f.frame.w, f.frame.h) }));
    }
    return map;
  })();
  return iconCache;
}

interface NodeSprite { node: TalentNode; root: Container; frame: Sprite; glyph: Sprite; pips: Sprite[] }

export class TalentTreeView {
  private app = new Application();
  private world = new Container();
  private lines = new Graphics();
  private nodes = new Map<string, NodeSprite>();
  private icons!: Map<string, Texture>;
  private ready = false;
  private destroyed = false;
  private frameReq = 0;
  private zoomIndex = 2;
  private cam = { x: 0, y: 0 };
  private drag: { x: number; y: number; camX: number; camY: number; moved: boolean } | null = null;
  private hovered: string | null = null;
  private visual: TreeVisual | null = null;
  private canvas!: HTMLCanvasElement;
  private readonly pairs: [TalentNode, TalentNode][] = [];
  private readonly offs: (() => void)[] = [];
  renders = 0;

  constructor(private readonly talents: TalentNode[], private readonly cb: TreeCallbacks, private w: number, private h: number, private scale: number) {
    const byId = new Map(talents.map((t) => [t.id, t]));
    const seen = new Set<string>();
    for (const t of talents) for (const l of t.links) {
      const key = t.id < l ? `${t.id}|${l}` : `${l}|${t.id}`;
      if (seen.has(key) || !byId.has(l)) continue;
      seen.add(key);
      this.pairs.push([t, byId.get(l)!]);
    }
  }

  async init(host: HTMLElement) {
    this.icons = await loadIcons();
    if (this.destroyed) return;
    await this.app.init({
      width: this.w, height: this.h, backgroundAlpha: 0, antialias: false, roundPixels: true, autoDensity: false,
      resolution: renderResolution(this.scale, window.devicePixelRatio), preference: 'webgl', powerPreference: 'low-power', autoStart: false, hello: false,
    });
    if (this.destroyed) {
      this.app.destroy(true, { children: true });
      return;
    }
    this.app.ticker.stop();
    this.canvas = this.app.canvas;
    Object.assign(this.canvas.style, { width: `${this.w}px`, height: `${this.h}px`, display: 'block', imageRendering: 'pixelated' });
    host.appendChild(this.canvas);
    this.world.addChild(this.lines);
    for (const n of this.talents) {
      const root = new Container();
      const frame = new Sprite(this.tex(`f_${n.size}_locked`));
      frame.anchor.set(0.5);
      const glyph = new Sprite(this.tex(`g_${n.icon}`));
      glyph.anchor.set(0.5);
      root.addChild(frame, glyph);
      const pips: Sprite[] = [];
      if (n.maxRank > 1) {
        for (let i = 0; i < n.maxRank; i++) {
          const p = new Sprite(this.tex('pip_off'));
          p.position.set(Math.round(-(n.maxRank * 4 - 1) / 2 + i * 4), HIT_R[n.size] + 1);
          root.addChild(p);
          pips.push(p);
        }
      }
      root.position.set(n.x, n.y);
      this.world.addChild(root);
      this.nodes.set(n.id, { node: n, root, frame, glyph, pips });
    }
    this.app.stage.addChild(this.world);
    this.bindInput();
    this.ready = true;
    this.applyCamera();
    if (this.visual) this.setVisual(this.visual);
    this.schedule();
  }

  private tex(name: string) {
    return this.icons.get(name) ?? Texture.EMPTY;
  }

  // ------------------------------------------------------------ estado

  setVisual(v: TreeVisual) {
    this.visual = v;
    if (!this.ready) return;
    for (const [id, s] of this.nodes) {
      const rank = v.ranks[id] ?? 0;
      const n = s.node;
      const match = v.dimmed !== null && !v.dimmed.has(id);
      const st = rank >= n.maxRank && n.maxRank > 1 ? 'max' : rank > 0 ? 'on' : v.path.has(id) || match ? 'path' : v.available.has(id) ? 'open' : 'locked';
      s.frame.texture = this.tex(`f_${n.size}_${st}`);
      s.glyph.tint = st === 'locked' ? 0x6e676d : 0xffffff;
      s.glyph.alpha = st === 'locked' ? 0.7 : 1;
      s.pips.forEach((p, i) => (p.texture = this.tex(i < rank ? 'pip_on' : 'pip_off')));
      s.root.alpha = v.dimmed?.has(id) ? 0.25 : 1;
    }
    this.drawLines();
    this.schedule();
  }

  private drawLines() {
    const v = this.visual!;
    const g = this.lines;
    g.clear();
    const groups: Record<string, [TalentNode, TalentNode][]> = { off: [], near: [], path: [], on: [], dim: [] };
    for (const pair of this.pairs) {
      const [a, b] = pair;
      const ra = (v.ranks[a.id] ?? 0) > 0, rb = (v.ranks[b.id] ?? 0) > 0;
      const dim = v.dimmed && v.dimmed.has(a.id) && v.dimmed.has(b.id);
      const inPath = (v.path.has(a.id) || ra) && (v.path.has(b.id) || rb) && (v.path.has(a.id) || v.path.has(b.id));
      const key = ra && rb ? 'on' : inPath ? 'path' : dim ? 'dim' : ra || rb ? 'near' : 'off';
      groups[key].push(pair);
    }
    const style: Record<string, { color: number; width: number; alpha: number }> = {
      dim: { color: 0x2a2127, width: 1, alpha: 0.6 },
      off: { color: 0x3a2f36, width: 1, alpha: 1 },
      near: { color: 0x848a9c, width: 1, alpha: 1 },
      path: { color: 0xfbf8f4, width: 2, alpha: 1 },
      on: { color: 0xd93a4b, width: 2, alpha: 1 },
    };
    for (const key of ['dim', 'off', 'near', 'path', 'on']) {
      if (!groups[key].length) continue;
      for (const [a, b] of groups[key]) g.moveTo(a.x, a.y).lineTo(b.x, b.y);
      g.stroke({ ...style[key], pixelLine: style[key].width === 1 });
    }
  }

  // ------------------------------------------------------------ câmera

  get zoom() {
    return ZOOMS[this.zoomIndex];
  }

  private applyCamera() {
    const z = this.zoom;
    const res = this.app.renderer?.resolution ?? 1;
    const snap = (n: number) => Math.round(n * res) / res;
    this.world.scale.set(z);
    this.world.position.set(snap(this.w / 2 - this.cam.x * z), snap(this.h / 2 - this.cam.y * z));
    this.schedule();
  }

  center() {
    this.cam = { x: 0, y: 0 };
    this.zoomIndex = 2;
    this.applyCamera();
  }

  focus(id: string) {
    const n = this.nodes.get(id)?.node;
    if (!n) return;
    this.cam = { x: n.x, y: n.y };
    this.applyCamera();
  }

  zoomStep(dir: 1 | -1, atX = this.w / 2, atY = this.h / 2) {
    const next = Math.max(0, Math.min(ZOOMS.length - 1, this.zoomIndex + dir));
    if (next === this.zoomIndex) return;
    const before = this.zoom;
    const wx = this.cam.x + (atX - this.w / 2) / before;
    const wy = this.cam.y + (atY - this.h / 2) / before;
    this.zoomIndex = next;
    const z = this.zoom;
    this.cam = { x: wx - (atX - this.w / 2) / z, y: wy - (atY - this.h / 2) / z };
    this.clampCam();
    this.applyCamera();
  }

  private clampCam() {
    this.cam.x = Math.max(-520, Math.min(520, this.cam.x));
    this.cam.y = Math.max(-520, Math.min(520, this.cam.y));
  }

  resize(w: number, h: number, scale: number) {
    this.w = w;
    this.h = h;
    this.scale = scale;
    if (!this.ready) return;
    this.app.renderer.resolution = renderResolution(scale, window.devicePixelRatio);
    this.app.renderer.resize(w, h);
    Object.assign(this.canvas.style, { width: `${w}px`, height: `${h}px` });
    this.applyCamera();
  }

  // ------------------------------------------------------------ entrada

  private local(e: { clientX: number; clientY: number }) {
    const r = this.canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * this.w) / (r.width || 1), y: ((e.clientY - r.top) * this.h) / (r.height || 1) };
  }

  private pick(lx: number, ly: number): string | null {
    const z = this.zoom;
    const wx = this.cam.x + (lx - this.w / 2) / z;
    const wy = this.cam.y + (ly - this.h / 2) / z;
    let best: string | null = null;
    let bestD = Infinity;
    for (const [id, s] of this.nodes) {
      const d = Math.hypot(s.node.x - wx, s.node.y - wy);
      if (d <= HIT_R[s.node.size] + 1 / z && d < bestD) {
        best = id;
        bestD = d;
      }
    }
    return best;
  }

  private bindInput() {
    const c = this.canvas;
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
      c.addEventListener(type, fn as EventListener, opts);
      this.offs.push(() => c.removeEventListener(type, fn as EventListener));
    };
    on('pointerdown', (e) => {
      c.setPointerCapture?.(e.pointerId);
      this.drag = { x: e.clientX, y: e.clientY, camX: this.cam.x, camY: this.cam.y, moved: false };
    });
    on('pointermove', (e) => {
      const d = this.drag;
      if (d) {
        const r = c.getBoundingClientRect();
        const k = this.w / (r.width || 1) / this.zoom;
        const dx = (e.clientX - d.x) * k, dy = (e.clientY - d.y) * k;
        if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 3) d.moved = true;
        if (d.moved) {
          this.cam = { x: d.camX - dx, y: d.camY - dy };
          this.clampCam();
          this.applyCamera();
          return;
        }
      }
      const p = this.local(e);
      const id = this.pick(p.x, p.y);
      if (id !== this.hovered) {
        this.hovered = id;
        c.style.cursor = id ? 'pointer' : 'grab';
      }
      this.cb.hover(id, e.clientX, e.clientY);
    });
    on('pointerup', (e) => {
      const d = this.drag;
      this.drag = null;
      if (d?.moved) return;
      const p = this.local(e);
      const id = this.pick(p.x, p.y);
      if (id) this.cb.click(id, { button: e.button, shift: e.shiftKey });
    });
    on('pointerleave', () => {
      if (this.drag) return;
      this.hovered = null;
      this.cb.hover(null, 0, 0);
    });
    on('contextmenu', (e) => e.preventDefault());
    on('wheel', (e) => {
      e.preventDefault();
      const p = this.local(e);
      this.zoomStep(e.deltaY < 0 ? 1 : -1, p.x, p.y);
    }, { passive: false });
  }

  // ------------------------------------------------------------ quadro

  private schedule() {
    if (!this.ready || this.frameReq) return;
    this.frameReq = requestAnimationFrame(() => {
      this.frameReq = 0;
      if (this.destroyed) return;
      this.app.renderer.render(this.app.stage);
      this.renders++;
    });
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameReq);
    for (const off of this.offs) off();
    this.offs.length = 0;
    if (this.ready) {
      // as texturas ficam no cache para a próxima abertura
      this.app.destroy({ removeView: true }, { children: true, texture: false, textureSource: false });
    }
    this.ready = false;
  }
}
