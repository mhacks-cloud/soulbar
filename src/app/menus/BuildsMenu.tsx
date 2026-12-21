import { useState } from 'react';
import type { GameSession } from '@/game/session';
import type { BuildPurpose } from '@/game/types';
import { HUNT_MODE_LABEL } from '../Hud';

const PURPOSE: Record<BuildPurpose, string> = { solo: 'Combate solo', farm: 'Coleta', gold: 'Ouro', xp: 'Experiência', boss: 'Chefes', defense: 'Defesa', support: 'Suporte', area: 'Dano em área' };

export function BuildsMenu({ session }: { session: GameSession }) {
  const builds = session.state.character.builds;
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState<BuildPurpose>('solo');
  return (
    <div className="sb-col">
      <div className="sb-row">
        <input className="sb-input" placeholder="Nome da build" aria-label="Nome da build" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} />
        <select className="sb-input sb-field" value={purpose} aria-label="Finalidade" onChange={(e) => setPurpose(e.target.value as BuildPurpose)}>
          {(Object.keys(PURPOSE) as BuildPurpose[]).map((key) => <option key={key} value={key}>{PURPOSE[key]}</option>)}
        </select>
        <button className="sb-primary sb-small-btn" onClick={() => { session.saveBuild(name.trim() || PURPOSE[purpose], purpose); setName(''); }}>
          Salvar configuração atual
        </button>
      </div>
      <div className="sb-list">
        {builds.length === 0 && <div className="sb-muted">Nenhuma build salva.</div>}
        {builds.map((b) => (
          <div key={b.id} className="sb-prio-row">
            <span className="sb-strong" title={b.purpose ? PURPOSE[b.purpose] : undefined}>{b.name}</span>
            <span className="sb-small sb-muted">
              {b.purpose ? `${PURPOSE[b.purpose]} · ` : ''}{b.equipment ? `${Object.values(b.equipment).filter(Boolean).length} itens · ` : ''}{b.priorities.length} regras{b.huntMode ? ` · ${HUNT_MODE_LABEL[b.huntMode]}` : ''}
            </span>
            <span className="sb-spacer" />
            <button className="sb-chip" onClick={() => session.loadBuild(b.id)}>Aplicar</button>
            <button className="sb-chip" onClick={() => session.deleteBuild(b.id)}>Excluir</button>
          </div>
        ))}
      </div>
      <div className="sb-muted sb-small">A build registra os talentos atuais para consulta. A aplicação recupera equipamentos, barra e configuração da caçada salvos.</div>
    </div>
  );
}
