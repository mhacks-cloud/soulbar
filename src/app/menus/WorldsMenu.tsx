import { STAGES, WORLDS } from '@/game/data';
import type { GameSession } from '@/game/session';
import type { HuntMode } from '@/game/hunt/hunt';
import { Icon } from '../sprites';
import { HUNT_MODE_LABEL } from '../Hud';

export function WorldsMenu({ session, onDone }: { session: GameSession; onDone: () => void }) {
  const w = session.state.world;
  return (
    <div className="sb-col">
      <div className="sb-row">
        <span className="sb-strong">{WORLDS[0].name}</span>
        <span className="sb-spacer" />
        <label className="sb-row">Após vencer o chefe
          <select className="sb-input sb-field" value={session.hunt?.mode ?? session.state.character.huntMode ?? (session.state.settings.autoAdvance ? 'advance' : 'farm')} onChange={(e) => session.setHuntMode(e.target.value as HuntMode)}>
            {(Object.keys(HUNT_MODE_LABEL) as HuntMode[]).map((mode) => <option key={mode} value={mode}>{HUNT_MODE_LABEL[mode]}</option>)}
          </select>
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
              disabled={!playable || current}
              onClick={() => { session.startHunt(id); onDone(); }}
              title={st.available ? `Nível recomendado ${st.level}` : 'Disponível na Fase 4'}
            >
              <span className="sb-stage-id">{id}</span>
              <span>{st.name}</span>
              {!playable && <Icon name="icon_lock" size={12} />}
              {w.cleared.includes(id) && <span className="sb-small">✓</span>}
              {current && <span className="sb-small">Atual</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
