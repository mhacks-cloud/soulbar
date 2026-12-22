import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { computeLayout, windowToStage } from '@/desktop/layout';
import { ClickThroughController } from '@/desktop/clickThrough';
import type { CursorProbe } from '@/desktop/bridge';
import { PixiStage } from '@/render/pixiStage';
import type { GameSession } from '@/game/session';
import type { AppContext } from './boot';
import { Hud } from './Hud';
import { PanelLayer, usePanels } from './panels/PanelHost';
import { hideTip, OverlayLayer, setOverlayFrame } from './ui/overlay';
import { ClassSelect } from './ClassSelect';
import { Toasts } from './Toasts';
import { loadAtlasMeta } from './sprites';

export function useSession(ctx: AppContext) {
  const s = ctx.session;
  const version = useCallback(() => s.version, [s]);
  useSyncExternalStore(
    useCallback((cb) => s.changed.on(cb), [s]),
    version,
    version,
  );
  return s;
}

function settingsSnapshot(session: GameSession) {
  const s = session.state.settings;
  return [s.scale, s.fps, s.reducedEffects, s.showDamageNumbers, s.monitor, s.anchor?.[0], s.anchor?.[1], s.alwaysOnTop, s.showInTaskbar].join('|');
}

export function App({ ctx }: { ctx: AppContext }) {
  const session = ctx.session;
  const { bridge } = ctx;
  const settings = session.state.settings;
  useSyncExternalStore(
    useCallback((cb) => session.changed.on(cb), [session]),
    useCallback(() => settingsSnapshot(session), [session]),
  );
  const layout = useMemo(() => computeLayout(settings.scale), [settings.scale]);
  const stageHost = useRef<HTMLDivElement>(null);
  const stageRef = useRef<PixiStage | null>(null);
  const panels = usePanels();
  const talentsOpen = panels.panels.some((p) => p.id === 'talents');
  /** Árvore de talentos em tela maior: cobre a janela toda (sem redimensioná-la). */
  const [expanded, setExpanded] = useState(false);
  const expandedRef = useRef(false);
  expandedRef.current = expanded && talentsOpen;
  const windowRef = useRef<HTMLDivElement>(null);
  setOverlayFrame(layout.scale, windowRef.current);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState(session.mode);
  const [visible, setVisible] = useState(!document.hidden);
  const nativeVisible = useRef(true);
  const ctRef = useRef<ClickThroughController | null>(null);

  useEffect(() => session.modeChanged.on((m) => setMode(m)), [session]);
  useEffect(() => {
    if (ctx.load.source === 'backup') session.toast('Progresso recuperado de um backup.', 'warn');
    if (ctx.offline) {
      const o = ctx.offline;
      session.toast(`Progresso offline: ${Math.round(o.seconds / 60)} min, ${o.kills} abates, +${o.xp} XP, +${o.gold} ouro`, 'info');
    }
  }, [ctx, session]);

  // ------------------------------------------------------------ Pixi + loop de simulação
  useEffect(() => {
    let disposed = false;
    let showFrame = 0;
    const stage = new PixiStage(session);
    stageRef.current = stage;
    stage.setPaused(document.hidden || !nativeVisible.current);
    const host = stageHost.current!;
    (async () => {
      await loadAtlasMeta();
      if (disposed) return;
      await stage.init(host, settings.scale, settings.fps);
      if (disposed) return;
      setReady(true);
      // mostra a janela só depois do primeiro quadro (sem "flash" branco)
      showFrame = requestAnimationFrame(() => void bridge.show());
    })();
    // a simulação roda a 20 Hz num relógio próprio, independente do FPS
    let last = performance.now();
    const iv = window.setInterval(() => {
      const now = performance.now();
      const steps = session.update((now - last) / 1000);
      last = now;
      if (steps > 0) stage.markSimStep();
    }, 50);
    const onVis = () => {
      const shown = !document.hidden && nativeVisible.current;
      stage.setPaused(!shown || expandedRef.current);
      setVisible(shown);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      disposed = true;
      cancelAnimationFrame(showFrame);
      clearInterval(iv);
      document.removeEventListener('visibilitychange', onVis);
      stage.destroy();
      stageRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (ready) stageRef.current?.setScale(settings.scale);
  }, [settings.scale, ready]);
  useEffect(() => stageRef.current?.setFps(settings.fps), [settings.fps, ready]);
  useEffect(() => stageRef.current?.setReducedEffects(settings.reducedEffects), [settings.reducedEffects, ready]);
  useEffect(() => stageRef.current?.setShowNumbers(settings.showDamageNumbers), [settings.showDamageNumbers, ready, mode]);

  // ------------------------------------------------------------ janela nativa
  const place = useCallback(
    async (opts: { resetAnchor?: boolean } = {}) => {
      const p = await bridge.placeWindow(layout, settings.monitor, opts.resetAnchor ? null : settings.anchor);
      if (p && opts.resetAnchor) session.updateSettings({ anchor: [p.x + p.width, p.y + p.height] });
    },
    [bridge, layout, settings.monitor, settings.anchor, session],
  );
  const placeRef = useRef(place);
  placeRef.current = place;
  useEffect(() => {
    void place();
    // reposiciona apenas quando a escala ou o monitor mudam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout.windowW, layout.windowH, settings.monitor]);
  useEffect(() => void bridge.setAlwaysOnTop(settings.alwaysOnTop), [bridge, settings.alwaysOnTop]);
  useEffect(() => void bridge.setShowInTaskbar(settings.showInTaskbar), [bridge, settings.showInTaskbar]);

  useEffect(() => {
    const offs: Promise<() => void>[] = [];
    offs.push(
      bridge.on('quit-requested', async () => {
        try {
          await session.save();
          await ctx.saver.flush();
        } finally {
          await bridge.exit();
        }
      }),
    );
    offs.push(bridge.on('reset-position', () => void placeRef.current({ resetAnchor: true })));
    offs.push(bridge.on<boolean>('always-on-top', (v) => session.updateSettings({ alwaysOnTop: v })));
    offs.push(bridge.on<boolean>('visibility', (v) => {
      nativeVisible.current = v;
      const shown = v && !document.hidden;
      stageRef.current?.setPaused(!shown || expandedRef.current);
      setVisible(shown);
    }));
    let moveTimer = 0;
    offs.push(
      bridge.onMoved(() => {
        clearTimeout(moveTimer);
        moveTimer = window.setTimeout(async () => {
          const a = await bridge.anchor();
          if (a) session.updateSettings({ anchor: a });
        }, 400);
      }),
    );
    const onUnload = () => void session.save();
    window.addEventListener('beforeunload', onUnload);
    return () => {
      offs.forEach((p) => p.then((f) => f()));
      clearTimeout(moveTimer);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [bridge, session, ctx]);

  // ------------------------------------------------------------ click-through por pixel
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  useEffect(() => {
    const ct = new ClickThroughController(
      {
        ui: (x, y) => {
          const el = document.elementFromPoint(x, y);
          return !!el?.closest('[data-solid]');
        },
        stage: (x, y) => {
          const p = windowToStage(layoutRef.current, x, y);
          return stageRef.current?.hitTest(p.x, p.y) ?? false;
        },
      },
      (pass) => void bridge.setClickThrough(pass),
    );
    ctRef.current = ct;
    (window as unknown as { soulbarCT: ClickThroughController }).soulbarCT = ct;
    const un = bridge.on<CursorProbe>('cursor', (p) => ct.probe(p.x, p.y, p.inside));
    // enquanto a janela recebe o mouse, os eventos do DOM refinam a decisão
    const onMove = (e: PointerEvent) => ct.probe(e.clientX, e.clientY, true);
    const onUp = () => ct.pointerUp();
    const onBlur = () => ct.pointerUp();
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('blur', onBlur);
    if (bridge.native) ct.probe(-1, -1, false);
    return () => {
      un.then((f) => f());
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [bridge]);

  // arrastar: segurar em qualquer pixel sólido do cenário/personagens
  const onStagePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target instanceof Element && e.target.closest('[data-solid]'))) return;
    const p = windowToStage(layout, e.clientX, e.clientY);
    if (stageRef.current?.hitTest(p.x, p.y)) {
      e.preventDefault();
      void bridge.startDrag();
    }
  };

  const covering = expanded && talentsOpen;
  // depuração e testes nativos: abrir e fechar painéis por script
  useEffect(() => {
    (window as unknown as { soulbarUI: unknown }).soulbarUI = {
      open: panels.open, close: panels.close, toggle: panels.toggle, closeAll: panels.closeAll,
      list: () => panels.panels.map(({ id, x, y, w, h }) => ({ id, x, y, w, h })),
    };
  });
  // com a árvore expandida cobrindo a faixa, o palco principal não desenha (a simulação continua)
  useEffect(() => {
    if (ready) stageRef.current?.setPaused(!visible || covering);
  }, [covering, visible, ready]);
  useEffect(() => {
    if (!talentsOpen) setExpanded(false);
  }, [talentsOpen]);
  useEffect(() => {
    hideTip(); // a barra muda de lugar entre descanso e caçada: dica antiga ficaria solta
    if (mode === 'select') panels.closeAll();
  }, [mode, panels.closeAll]);

  return (
    <div
      ref={windowRef}
      className="sb-window"
      style={{ width: layout.windowW, height: layout.windowH, ['--s' as string]: layout.scale } as React.CSSProperties}
    >
      {/* Área livre acima do jogo: menus expandem aqui; vazia = transparente e clicável através */}
      <div className={`sb-headroom ${covering ? 'sb-covering' : ''}`} style={{ height: layout.headroom }}>
        <div className="sb-scaled sb-headroom-inner" style={{ height: layout.headroom / layout.scale }}>
          <Toasts session={session} />
          {mode === 'select' && ready && <ClassSelect session={session} visible={visible} />}
        </div>
      </div>
      <div className="sb-stage" style={{ width: layout.stageW, height: layout.stageH }} onPointerDown={onStagePointerDown}>
        <div ref={stageHost} className="sb-canvas-host" />
        {ready && (
          <div className="sb-scaled sb-hud-layer">
            <Hud session={session} mode={mode} openPanels={panels.panels.map((p) => p.id)} onMenu={panels.toggle} visible={visible} />
          </div>
        )}
      </div>
      {/* Painéis, dicas e arraste: camada única em px do jogo (570 x 440) sobre a janela inteira */}
      <div className="sb-scaled sb-top-layer">
        {mode !== 'select' && ready && <PanelLayer ctx={ctx} manager={panels} scale={layout.scale} expanded={covering} onExpand={setExpanded} />}
        <OverlayLayer />
      </div>
    </div>
  );
}
