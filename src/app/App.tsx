import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { computeLayout, windowToStage } from '@/desktop/layout';
import { ClickThroughController } from '@/desktop/clickThrough';
import type { CursorProbe } from '@/desktop/bridge';
import { PixiStage } from '@/render/pixiStage';
import type { Toast } from '@/game/session';
import type { AppContext } from './boot';
import { Hud, type MenuId } from './Hud';
import { MenuPanel } from './menus/MenuPanel';
import { ClassSelect } from './ClassSelect';
import { Toasts } from './Toasts';
import { loadAtlasMeta } from './sprites';

export function useSession(ctx: AppContext) {
  const s = ctx.session;
  useSyncExternalStore(
    (cb) => s.changed.on(cb),
    () => s.version,
  );
  return s;
}

export function App({ ctx }: { ctx: AppContext }) {
  const session = useSession(ctx);
  const { bridge } = ctx;
  const settings = session.state.settings;
  const layout = useMemo(() => computeLayout(settings.scale), [settings.scale]);
  const stageHost = useRef<HTMLDivElement>(null);
  const stageRef = useRef<PixiStage | null>(null);
  const [menu, setMenu] = useState<MenuId | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState(session.mode);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const ctRef = useRef<ClickThroughController | null>(null);

  // ------------------------------------------------------------ modo/toasts
  useEffect(() => session.modeChanged.on((m) => setMode(m)), [session]);
  useEffect(
    () =>
      session.toasts.on((t) => {
        setToasts((l) => [...l.slice(-3), t]);
        setTimeout(() => setToasts((l) => l.filter((x) => x.id !== t.id)), 3800);
      }),
    [session],
  );
  useEffect(() => {
    if (ctx.offline) {
      const o = ctx.offline;
      session.toast(`Progresso offline: ${Math.round(o.seconds / 60)} min, ${o.kills} abates, +${o.xp} XP, +${o.gold} ouro`, 'info');
    }
  }, [ctx, session]);

  // ------------------------------------------------------------ Pixi + loop de simulação
  useEffect(() => {
    let disposed = false;
    const stage = new PixiStage(session);
    stageRef.current = stage;
    (async () => {
      await loadAtlasMeta();
      await stage.init(stageHost.current!, settings.scale, settings.fps);
      if (disposed) return;
      setReady(true);
      // mostra a janela só depois do primeiro quadro (sem "flash" branco)
      requestAnimationFrame(() => void bridge.show());
    })();
    // a simulação roda a 20 Hz num relógio próprio, independente do FPS
    let last = performance.now();
    const iv = window.setInterval(() => {
      const now = performance.now();
      const steps = session.update((now - last) / 1000);
      last = now;
      if (steps > 0) stage.markSimStep();
    }, 50);
    const onVis = () => stage.setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      disposed = true;
      clearInterval(iv);
      document.removeEventListener('visibilitychange', onVis);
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
    offs.push(bridge.on('reset-position', () => void place({ resetAnchor: true })));
    offs.push(bridge.on<boolean>('always-on-top', (v) => session.updateSettings({ alwaysOnTop: v })));
    offs.push(bridge.on<boolean>('visibility', (v) => stageRef.current?.setPaused(!v)));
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
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [bridge, session, ctx, place]);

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
    if (e.button !== 0) return;
    const p = windowToStage(layout, e.clientX, e.clientY);
    if (stageRef.current?.hitTest(p.x, p.y)) {
      e.preventDefault();
      void bridge.startDrag();
    }
  };

  const toggleMenu = (id: MenuId) => setMenu((m) => (m === id ? null : id));

  return (
    <div
      className="sb-window"
      style={{ width: layout.windowW, height: layout.windowH, ['--s' as string]: layout.scale } as React.CSSProperties}
    >
      {/* Área livre acima do jogo: menus expandem aqui; vazia = transparente e clicável através */}
      <div className="sb-headroom" style={{ height: layout.headroom }}>
        <div className="sb-scaled sb-headroom-inner" style={{ height: layout.headroom / layout.scale }}>
          <Toasts toasts={toasts} />
          {mode === 'select' && ready && <ClassSelect session={session} />}
          {mode !== 'select' && menu && <MenuPanel id={menu} ctx={ctx} onClose={() => setMenu(null)} onSwitch={setMenu} />}
        </div>
      </div>
      <div className="sb-stage" style={{ width: layout.stageW, height: layout.stageH }} onPointerDown={onStagePointerDown}>
        <div ref={stageHost} className="sb-canvas-host" />
        {ready && (
          <div className="sb-scaled sb-hud-layer">
            <Hud session={session} mode={mode} menu={menu} onMenu={toggleMenu} />
          </div>
        )}
      </div>
    </div>
  );
}
