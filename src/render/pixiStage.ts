// Palco Pixi: cria o renderizador, alterna entre cenas e controla FPS,
// escala nítida e pausa quando a janela está oculta.
import { Application } from 'pixi.js';
import type { GameSession } from '@/game/session';
import { STAGE_H, STAGE_W, renderResolution } from '@/desktop/layout';
import { Atlas } from './atlas';
import { CombatView } from './combatView';
import { RestView } from './restView';

type View = RestView | CombatView;

export class PixiStage {
  readonly app = new Application();
  atlas!: Atlas;
  /** Cenário da jornada e efeitos complementares (atlas separado). */
  journey: Atlas | null = null;
  private nextIntro: 'stage' | 'world' = 'stage';
  private view: View | null = null;
  private lastSimAt = performance.now();
  private canvas!: HTMLCanvasElement;
  private scale = 1;
  private paused = false;
  private reduced = false;
  private ready = false;
  private destroyed = false;
  private stopMode?: () => void;
  private stopStage?: () => void;
  frames = 0;

  constructor(private session: GameSession) {}

  async init(host: HTMLElement, scale: number, fps: number) {
    this.atlas = await Atlas.load('./assets/');
    try {
      // monstros, chefes e projéteis da Fase 4 (atlas separado do atlas protegido)
      this.atlas.absorb(await Atlas.load('./assets/', 'bestiary'));
    } catch {
      console.warn('bestiary.png indisponível: só os monstros da v0.0.1 terão sprite');
    }
    try {
      this.journey = await Atlas.load('./assets/', 'journey');
    } catch {
      this.journey = null; // sem o atlas da jornada, o combate continua com o cenário original
    }
    if (this.destroyed) return;
    this.scale = scale;
    await this.app.init({
      width: STAGE_W,
      height: STAGE_H,
      backgroundAlpha: 0,
      antialias: false,
      resolution: renderResolution(scale, window.devicePixelRatio),
      autoDensity: false,
      roundPixels: true,
      preference: 'webgl',
      powerPreference: 'low-power',
      autoStart: false,
      hello: false,
    });
    if (this.destroyed) {
      this.app.destroy(true, { children: true });
      return;
    }
    this.canvas = this.app.canvas;
    this.canvas.style.imageRendering = 'pixelated';
    this.canvas.style.display = 'block';
    host.appendChild(this.canvas);
    this.applyCssSize();
    this.setFps(fps);
    this.app.ticker.add((t) => this.render(t.deltaMS / 1000));
    this.stopMode = this.session.modeChanged.on(() => this.rebuild());
    this.ready = true;
    this.rebuild();
    this.render(0);
    this.app.renderer.render(this.app.stage);
    if (!this.paused) this.app.ticker.start();
  }

  /** A simulação avisa quando avançou, para a interpolação começar do zero. */
  markSimStep() {
    this.lastSimAt = performance.now();
  }

  private rebuild() {
    if (!this.ready || this.destroyed) return;
    this.stopStage?.();
    this.stopStage = undefined;
    this.view?.destroy();
    this.view = null;
    const s = this.session;
    if (s.mode === 'hunt' && s.hunt) {
      const v = new CombatView(this.atlas, s.hunt, this.journey, this.nextIntro);
      this.nextIntro = 'stage';
      v.showNumbers = s.state.settings.showDamageNumbers;
      if (v.layers) v.layers.resolution = this.app.renderer.resolution;
      v.setPaused(this.paused);
      this.view = v;
      // a caçada pode trocar de estágio (avanço automático): recria a cena
      this.stopStage = s.hunt.events.on((e) => {
        if (e.type === 'stageChanged' && this.view === v) {
          this.nextIntro = e.worldChanged ? 'world' : 'stage';
          queueMicrotask(() => {
            if (this.view === v) this.rebuild();
          });
        }
      });
    } else this.view = new RestView(this.atlas, s.rest);
    this.view.root.label = 'scene';
    this.view.view.reduced = this.reduced;
    this.app.stage.addChild(this.view.root);
  }

  private render(dt: number) {
    if (!this.view) return;
    const alpha = Math.min(1, (performance.now() - this.lastSimAt) / (this.session.clock.stepSec * 1000));
    this.view.update(Math.min(dt, 0.1), alpha);
    this.frames++;
  }

  setFps(fps: number) {
    if (!this.app.ticker) return;
    this.app.ticker.maxFPS = Math.max(10, Math.min(60, fps));
  }

  setReducedEffects(on: boolean) {
    this.reduced = on;
    if (this.view) this.view.view.reduced = on;
  }

  setShowNumbers(on: boolean) {
    if (this.view instanceof CombatView) this.view.showNumbers = on;
  }

  setScale(scale: number) {
    this.scale = scale;
    if (!this.ready) return;
    this.app.renderer.resolution = renderResolution(scale, window.devicePixelRatio);
    this.app.renderer.resize(STAGE_W, STAGE_H);
    if (this.view instanceof CombatView && this.view.layers) this.view.layers.resolution = this.app.renderer.resolution;
    this.applyCssSize();
  }

  private applyCssSize() {
    this.canvas.style.width = `${Math.round(STAGE_W * this.scale)}px`;
    this.canvas.style.height = `${Math.round(STAGE_H * this.scale)}px`;
  }

  /** Pausa só a renderização; a simulação continua no seu próprio relógio. */
  setPaused(p: boolean) {
    if (p === this.paused) return;
    this.paused = p;
    if (!this.ready) return;
    if (this.view instanceof CombatView) this.view.setPaused(p);
    if (p) this.app.ticker.stop();
    else this.app.ticker.start();
  }

  hitTest(stageX: number, stageY: number): boolean {
    if (!this.view || stageX < 0 || stageY < 0 || stageX >= STAGE_W || stageY >= STAGE_H) return false;
    return this.view.hitTest(stageX, stageY);
  }

  /** Captura o quadro atual em PNG (usado pelo editor / relatórios). */
  snapshot(): string {
    this.app.renderer.render(this.app.stage);
    return this.canvas.toDataURL('image/png');
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopMode?.();
    this.stopStage?.();
    this.view?.destroy();
    this.view = null;
    if (this.ready) this.app.destroy(true, { children: true });
    this.ready = false;
  }
}
