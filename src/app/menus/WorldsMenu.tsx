import { STAGES, WORLDS } from '@/game/data';
import type { GameSession } from '@/game/session';
import { Icon } from '../sprites';

export function WorldsMenu({ session, onDone }: { session: GameSession; onDone: () => void }) {
  const w = session.state.world;
  return (
    <div className="sb-col">
      <div className="sb-row">
        <span className="sb-strong">{WORLDS[0].name}</span>
        <span className="sb-spacer" />
        <label className="sb-toggle">
          <input type="checkbox" checked={session.state.settings.autoAdvance} onChange={(e) => session.setAutoAdvance(e.target.checked)} />
          Avanço automático
        </label>
        {session.mode === 'hunt' && (
          <button className="sb-chip" onClick={() => { session.returnToRest(); onDone(); }}>Voltar ao descanso</button>
        )}
      </div>
      <div className="sb-stages">
        {WORLDS[0].stages.map((id) => {
          const st = STAGES[id];
          const unlocked = w.unlocked.includes(id);
          const playable = unlocked && st.available;
          const current = session.mode === 'hunt' && session.hunt?.stage.id === id;
          return (
            <button
              key={id}
              className={`sb-stage-btn ${playable ? '' : 'locked'} ${current ? 'current' : ''} ${w.cleared.includes(id) ? 'cleared' : ''}`}
              disabled={!playable}
              onClick={() => { session.startHunt(id); onDone(); }}
              title={st.available ? `Nível recomendado ${st.level}` : 'Disponível na Fase 4'}
            >
              <span className="sb-stage-id">{id}</span>
              <span>{st.name}</span>
              {!playable && <Icon name="icon_lock" size={12} />}
              {w.cleared.includes(id) && <span className="sb-small">✓</span>}
            </button>
          );
        })}
      </div>
      <div className="sb-muted sb-small">Ao concluir 1.9, o estágio 2.0 abre um novo mundo com outra direção artística.</div>
    </div>
  );
}
