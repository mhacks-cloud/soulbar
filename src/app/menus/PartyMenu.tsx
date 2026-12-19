import { CLASSES } from '@/game/data';
import type { GameSession } from '@/game/session';
import { SpriteAnim } from '../sprites';

export function PartyMenu({ session }: { session: GameSession }) {
  const st = session.state;
  return (
    <div className="sb-col">
      <div className="sb-party">
        <div className="sb-party-slot me">
          <SpriteAnim anim={`hero_${st.classId}_idle`} scale={1} box={64} />
          <span className="sb-strong">{st.name}</span>
          <span className="sb-muted sb-small">{CLASSES[st.classId!].name} · Líder</span>
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="sb-party-slot empty">
            <span className="sb-muted">Vaga livre</span>
          </div>
        ))}
      </div>
      <div className="sb-row">
        <button className="sb-chip" disabled>Convidar</button>
        <button className="sb-chip" disabled>Amigos</button>
        <button className="sb-chip" disabled>Chat</button>
        <button className="sb-chip" disabled>Guilda</button>
      </div>
      <div className="sb-muted sb-small">
        Multiplayer persistente (até 4 por party, servidor autoritativo, recompensas individuais) chega na Fase 5. A Área de Descanso será o centro social.
      </div>
    </div>
  );
}
