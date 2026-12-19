import { useState } from 'react';
import type { GameSession } from '@/game/session';

export function BuildsMenu({ session }: { session: GameSession }) {
  const builds = session.state.character.builds;
  const [name, setName] = useState('');
  return (
    <div className="sb-col">
      <div className="sb-row">
        <input className="sb-input" placeholder="Nome da build" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} />
        <button className="sb-primary sb-small-btn" onClick={() => { session.saveBuild(name.trim() || `Build ${builds.length + 1}`); setName(''); }}>
          Salvar configuração atual
        </button>
      </div>
      <div className="sb-list">
        {builds.length === 0 && <div className="sb-muted">Nenhuma build salva. Salve talentos, habilidades, atributos e prioridades para alternar rapidamente.</div>}
        {builds.map((b) => (
          <div key={b.id} className="sb-prio-row">
            <span className="sb-strong">{b.name}</span>
            <span className="sb-small sb-muted">
              {Object.keys(b.talents).length} talentos · {Object.keys(b.skills).length} habilidades · {b.priorities.length} regras
            </span>
            <span className="sb-spacer" />
            <button className="sb-chip" onClick={() => session.loadBuild(b.id)}>Aplicar</button>
            <button className="sb-chip" onClick={() => session.deleteBuild(b.id)}>Excluir</button>
          </div>
        ))}
      </div>
      <div className="sb-muted sb-small">Fase 1: aplicar restaura as prioridades. Redistribuição de talentos/atributos chega com a Fase 3.</div>
    </div>
  );
}
