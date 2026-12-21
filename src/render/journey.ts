// Camadas da jornada: parallax discreto sobre a cena de combate.
//
//   1. transparência (a área de trabalho continua visível: nada de fundo)
//   2. silhuetas distantes (far, rolam devagar)
//   3. estruturas intermediárias (mid) e objetos do caminho (props)
//   4. terreno: a plataforma original fica FIXA; um padrão contínuo derivado
//      dela rola por cima, recortado dentro da plataforma (o chão não oscila)
//   5. personagens (CombatView)
//   6. efeitos, números e avisos (CombatView / Banners)
//
// Só a renderização lê `hunt.distance`; a simulação não depende dos quadros.
import { Container, Sprite, Texture, TilingSprite } from 'pixi.js';
import { JOURNEY, type JourneyStageDef } from '@/game/data';
import type { StageDef } from '@/game/types';
import { Actor } from './actor';
import type { Atlas } from './atlas';
import type { HitEntry, SceneView } from './sceneView';

interface Scrolled {
  sprite: Sprite;
  baseX: number;
  factor: number;
}

/** Limites do recorte do terreno (dentro das pontas da plataforma original). */
export const TERRAIN_CLIP = { x0: 12, x1: 558 };

const mod = (a: number, n: number) => ((a % n) + n) % n;

export class JourneyLayers {
  readonly far = new Container();
  readonly mid = new Container();
  readonly terrain = new Container();
  readonly hits: HitEntry[] = [];
  private items: Scrolled[] = [];
  private tiling: TilingSprite | null = null;
  /**
   * Pixels físicos por pixel do jogo (resolução do renderizador). As camadas
   * rolam em passos de pixel físico, não de pixel do jogo: com escala 1 em 125%
   * de DPI são 2 passos por pixel, o que deixa a rolagem lenta bem mais fluida
   * sem borrar a pixel art.
   */
  resolution = 1;
  private snap(v: number) {
    const r = Math.max(1, this.resolution);
    return Math.round(v * r) / r;
  }
  private anims: Actor[] = [];
  private tileW = 1;
  /** x em que o trecho copiado do chão original começa na plataforma fixa. */
  private tilePhase = 0;
  private lastD = NaN;
  readonly def: JourneyStageDef;
  private readonly width: number;
  private readonly period: number;

  constructor(readonly journey: Atlas, readonly view: SceneView, stage: StageDef) {
    this.def = JOURNEY.stages[stage.id] ?? JOURNEY.stages['1.0'] ?? { far: [], props: [] };
    const scene = view.scene;
    this.width = scene.width;
    this.period = Math.max(scene.width + 120, JOURNEY.period);
    const par = JOURNEY.parallax;
    const tint = this.def.tint ? parseInt(this.def.tint.slice(1), 16) : 0xffffff;
    // camadas 2 e 3 ficam atrás dos objetos originais da cena
    view.root.addChildAt(this.mid, view.root.getChildIndex(view.back));
    view.root.addChildAt(this.far, view.root.getChildIndex(this.mid));
    const groundTop = scene.groundY - 4;
    for (const [name, x, depth] of this.def.far) {
      if (!journey.has(name)) continue;
      const s = new Sprite(journey.tex(name));
      s.tint = tint;
      s.position.set(x, groundTop);
      (depth === 'mid' ? this.mid : this.far).addChild(s);
      this.items.push({ sprite: s, baseX: x, factor: depth === 'mid' ? par.mid : par.far });
      this.hits.push({ sprite: s, frame: () => name, atlas: journey });
    }
    // objetos do caminho: no mesmo plano do chão, rolam junto com ele
    for (const [name, x] of this.def.props) {
      let s: Sprite;
      let frame: () => string;
      if (journey.json.animations[name]) {
        const a = new Actor(journey, '', name, x * 0.013);
        this.anims.push(a);
        s = a.sprite;
        frame = () => a.frame;
      } else {
        if (!journey.has(name)) continue;
        s = new Sprite(journey.tex(name));
        frame = () => name;
      }
      s.position.set(x, scene.groundY + 1);
      view.back.addChild(s);
      this.items.push({ sprite: s, baseX: x, factor: par.ground });
      this.hits.push({ sprite: s, frame, atlas: journey });
    }
    // objetos originais da cena (árvores, túmulos, cristais, tufos): mesmos sprites, só deslocados
    for (const o of view.placed) this.items.push({ sprite: o.sprite, baseX: o.x, factor: par.ground });
    // terreno contínuo, recortado dentro da plataforma original
    if (journey.has('terrain_chaos') && scene.theme === 'chaos') {
      const tex = journey.tex('terrain_chaos');
      this.tileW = tex.frame.width;
      this.tilePhase = scene.ground.x + ((journey.json.frames.terrain_chaos as { src?: number }).src ?? 0);
      // textura própria do padrão (fora do atlas) para o TilingSprite repetir sem máscara:
      // uma única chamada de desenho, recortada pela própria largura do sprite
      const f = tex.frame;
      const cv = document.createElement('canvas');
      cv.width = f.width;
      cv.height = f.height;
      cv.getContext('2d')!.drawImage(tex.source.resource as CanvasImageSource, f.x, f.y, f.width, f.height, 0, 0, f.width, f.height);
      const own = Texture.from(cv);
      own.source.scaleMode = 'nearest';
      this.tiling = new TilingSprite({ texture: own, width: TERRAIN_CLIP.x1 - TERRAIN_CLIP.x0, height: f.height });
      this.tiling.position.set(TERRAIN_CLIP.x0, scene.ground.y - Math.round((tex.defaultAnchor?.y ?? 0) * f.height));
      this.terrain.addChild(this.tiling);
      view.ground.addChild(this.terrain);
    }
    view.emitMul = { embers: this.def.embers ?? 1, fog: this.def.fog ?? 1 };
    this.setDistance(0);
  }

  /** Posiciona as camadas para a distância percorrida `d` (px). */
  setDistance(d: number) {
    if (d === this.lastD) return;
    const prev = Number.isNaN(this.lastD) ? d : this.lastD;
    this.lastD = d;
    const P = this.period, margin = (P - this.width) / 2;
    for (const it of this.items) {
      // reaparece pela direita, fora da faixa, depois de sair pela esquerda
      it.sprite.x = this.snap(mod(it.baseX - d * it.factor + margin, P) - margin);
    }
    // em d = 0 o padrão coincide com o trecho do chão original de onde veio
    if (this.tiling) this.tiling.tilePosition.x = this.snap(mod(this.tilePhase - d - TERRAIN_CLIP.x0, this.tileW));
    this.view.drift(d - prev);
  }

  destroy() {
    this.tiling?.texture.destroy(true);
  }

  update(dt: number) {
    for (const a of this.anims) a.update(dt);
  }
}

/** Texto em pixel art com a fonte do atlas da jornada (maiúsculas e acentos). */
export function pixelText(journey: Atlas, text: string, set: 'w' | 'g' | 'r' = 'w'): Container {
  const c = new Container();
  let x = 0;
  for (const ch of text.toUpperCase()) {
    if (ch === ' ') { x += 4; continue; }
    const name = `font_${set}_${ch.codePointAt(0)}`;
    if (!journey.has(name)) { x += 4; continue; }
    const s = new Sprite(journey.tex(name));
    s.x = x;
    c.addChild(s);
    x += s.texture.frame.width - 1;
  }
  return c;
}

/** Placa com título (tampa esquerda, meio repetido e tampa direita). */
export function titlePlate(journey: Atlas, text: string, set: 'w' | 'g' | 'r' = 'w'): Container {
  const c = new Container();
  const label = pixelText(journey, text, set);
  const w = Math.max(24, Math.ceil(label.width) + 14);
  const left = new Sprite(journey.tex('ui_plate_l'));
  c.addChild(left);
  const midW = journey.tex('ui_plate_m').frame.width;
  for (let x = 8; x < w - 8; x += midW) {
    const m = new Sprite(journey.tex('ui_plate_m'));
    m.x = x;
    c.addChild(m);
  }
  const right = new Sprite(journey.tex('ui_plate_r'));
  right.x = Math.max(8, w - 8);
  c.addChild(right);
  label.position.set(Math.round((w - label.width) / 2), 4);
  c.addChild(label);
  return c;
}
