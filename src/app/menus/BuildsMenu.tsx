import { useState } from 'react';
import type { GameSession } from '@/game/session';
import type { BuildPurpose } from '@/game/types';
import { HUNT_MODE_LABEL } from '../Hud';
import { PresetIcons } from '../panels/itemView';
import { tip } from '../ui/overlay';
import { SPECS } from '@/game/data';

const PURPOSE: Record<BuildPurpose, string> = { solo: 'Combate solo', farm: 'Coleta', gold: 'Ouro', xp: 'Experiência', boss: 'Chefes', defense: 'Defesa', support: 'Suporte', area: 'Dano em área' };

export function BuildsMenu({ session }: { session: GameSession }) {
  const builds = session.state.character.builds;
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState<BuildPurpose>('solo');
  const [pending, setPending] = useState<string | null>(null);
  const specName = (id?: string) => (id && session.state.classId ? SPECS[session.state.classId].find((s) => s.id === id)?.name : undefined);
  const inRest = session.mode === 'rest';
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
        {builds.map((b) => {
          const plan = session.buildPlan(b.id);
          const points = Object.keys(b.talents).length - 1 + Object.keys(b.classTree ?? {}).length;
          return (
          <div key={b.id} className="sb-prio-row">
            <span className="sb-strong" title={b.purpose ? PURPOSE[b.purpose] : undefined}>{b.name}</span>
            <span className="sb-small sb-muted">
              {b.purpose ? `${PURPOSE[b.purpose]} · ` : ''}{specName(b.spec) ? `${specName(b.spec)} · ` : ''}{b.equipment ? <span className="sb-build-items" {...tip(() => <PresetIcons session={session} preset={b.equipment} />)}>{Object.values(b.equipment).filter(Boolean).length} itens</span> : null}{b.equipment ? ' · ' : ''}{b.priorities.length} regras · {points} nós{b.huntMode ? ` · ${HUNT_MODE_LABEL[b.huntMode]}` : ''}
            </span>
            <span className="sb-spacer" />
            {pending === b.id ? (
              <>
                <span className="sb-small">{plan.points && inRest ? `Devolve ${plan.refunded} pontos por ${plan.cost} ouro.` : 'Aplicar?'}</span>
                <button className="sb-chip danger" onClick={() => { session.loadBuild(b.id); setPending(null); }}>Confirmar</button>
                <button className="sb-chip" onClick={() => setPending(null)}>Cancelar</button>
              </>
            ) : (
              <button className="sb-chip" disabled={inRest && plan.points && !plan.ok} title={plan.reason ?? (plan.points && !inRest ? 'Em combate só equipamento e prioridades mudam' : undefined)}
                onClick={() => (plan.points && inRest && plan.refunded > 0 ? setPending(b.id) : session.loadBuild(b.id))}>Aplicar</button>
            )}
            <button className="sb-chip" onClick={() => session.deleteBuild(b.id)}>Excluir</button>
          </div>
          );
        })}
      </div>
      <div className="sb-muted sb-small">A build guarda equipamento, prioridades, habilidades ativas, talentos, árvore da classe, aprimoramentos e a especialização. Talentos e habilidades só trocam na Área de Descanso, pagando a redistribuição dos pontos removidos; em combate só mudam equipamento e prioridades.</div>
    </div>
  );
}
