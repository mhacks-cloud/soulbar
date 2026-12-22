import { useEffect, useState } from 'react';
import { SCALE_PRESETS, computeLayout, physicalCm } from '@/desktop/layout';
import type { MonitorInfo } from '@/desktop/bridge';
import type { GameSession } from '@/game/session';
import type { AppContext } from '../boot';
import type { MenuId } from '../ui/panelDefs';

export function SettingsMenu({ ctx, session }: { ctx: AppContext; session: GameSession; onSwitch: (id: MenuId) => void }) {
  const s = session.state.settings;
  const { bridge } = ctx;
  const [mons, setMons] = useState<MonitorInfo[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => {
    bridge.listMonitors().then(setMons).catch(() => setMons([]));
  }, [bridge]);
  const cm = physicalCm(computeLayout(s.scale));

  return (
    <div className="sb-settings">
      <div className="sb-set-row">
        <span className="sb-k">Escala</span>
        {SCALE_PRESETS.map((p) => (
          <button key={p} className={`sb-chip ${s.scale === p ? 'on' : ''}`} onClick={() => session.updateSettings({ scale: p })}>
            {p}×
          </button>
        ))}
        <span className="sb-muted sb-small">≈ {cm.w.toFixed(1)} × {cm.h.toFixed(1)} cm (3:1)</span>
      </div>
      <div className="sb-set-row">
        <span className="sb-k">Monitor</span>
        {mons.length === 0 && <span className="sb-muted sb-small">Disponível no app desktop</span>}
        {mons.map((m) => (
          <button key={m.index} className={`sb-chip ${(s.monitor ?? -1) === m.index ? 'on' : ''}`} onClick={() => session.updateSettings({ monitor: m.index, anchor: null })}>
            {m.index + 1}{m.primary ? ' (principal)' : ''} · {m.width}×{m.height}
          </button>
        ))}
      </div>
      <div className="sb-set-row">
        <span className="sb-k">FPS</span>
        {[15, 24, 30, 60].map((f) => (
          <button key={f} className={`sb-chip ${s.fps === f ? 'on' : ''}`} onClick={() => session.updateSettings({ fps: f })}>
            {f}
          </button>
        ))}
        <span className="sb-muted sb-small">A simulação roda a 20 Hz independente do FPS.</span>
      </div>
      <div className="sb-set-row">
        <label className="sb-toggle"><input type="checkbox" checked={s.alwaysOnTop} onChange={(e) => session.updateSettings({ alwaysOnTop: e.target.checked })} />Sempre no topo</label>
        <label className="sb-toggle"><input type="checkbox" checked={s.showInTaskbar} onChange={(e) => session.updateSettings({ showInTaskbar: e.target.checked })} />Mostrar na barra de tarefas</label>
        <label className="sb-toggle"><input type="checkbox" checked={s.showDamageNumbers} onChange={(e) => session.updateSettings({ showDamageNumbers: e.target.checked })} />Números de dano</label>
        <label className="sb-toggle"><input type="checkbox" checked={s.reducedEffects} onChange={(e) => session.updateSettings({ reducedEffects: e.target.checked })} />Efeitos reduzidos</label>
      </div>
      <div className="sb-set-row">
        <span className="sb-k">Janela</span>
        <button className="sb-chip" onClick={() => void bridge.minimize()}>Minimizar (bandeja)</button>
        {[5, 15, 30].map((m) => (
          <button key={m} className="sb-chip" onClick={() => void bridge.hideFor(m)}>Ocultar {m} min</button>
        ))}
        <button className="sb-chip" onClick={async () => { session.updateSettings({ anchor: null }); const p = await bridge.placeWindow(computeLayout(s.scale), s.monitor, null); if (p) session.updateSettings({ anchor: [p.x + p.width, p.y + p.height] }); }}>
          Reposicionar no canto
        </button>
      </div>
      <div className="sb-set-row">
        <span className="sb-k">Dados</span>
        <button className="sb-chip" onClick={() => void session.save().then(() => session.toast('Jogo salvo.', 'info'))}>Salvar agora</button>
        {!confirmReset ? (
          <button className="sb-chip danger" onClick={() => setConfirmReset(true)}>Apagar progresso…</button>
        ) : (
          <>
            <span className="sb-small">Apagar tudo? Não pode ser desfeito.</span>
            <button className="sb-chip danger" onClick={async () => { session.lockSaves(); await ctx.saver.reset(); location.reload(); }}>Sim, apagar</button>
            <button className="sb-chip" onClick={() => setConfirmReset(false)}>Cancelar</button>
          </>
        )}
        <span className="sb-spacer" />
        <span className="sb-muted sb-small">v0.0.2 · save {ctx.saver.store.kind} · {bridge.native ? 'desktop' : 'navegador'}</span>
      </div>
    </div>
  );
}
