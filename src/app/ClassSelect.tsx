// Seletor inicial de classe (escolha permanente).
import { useState } from 'react';
import { CLASSES } from '@/game/data';
import type { GameSession } from '@/game/session';
import { CLASS_IDS, type ClassId } from '@/game/types';
import { SpriteAnim } from './sprites';

const ROW_LABEL = { front: 'Linha de frente', mid: 'Linha intermediária', back: 'Retaguarda' };

export function ClassSelect({ session, visible }: { session: GameSession; visible: boolean }) {
  const [sel, setSel] = useState<ClassId>('warrior');
  const [preview, setPreview] = useState('idle');
  const cls = CLASSES[sel];
  return (
    <div className="sb-panel sb-class-select" data-solid>
      <div className="sb-panel-head">
        <span className="sb-panel-title">Desperte sua alma — escolha sua classe</span>
      </div>
      <div className="sb-class-body">
        <div className="sb-class-cards">
          {CLASS_IDS.map((id) => (
            <button key={id} className={`sb-class-card ${sel === id ? 'sel' : ''}`} onClick={() => setSel(id)}>
              <SpriteAnim anim={`hero_${id}_${sel === id ? preview : 'idle'}`} scale={1} box={64} playing={visible && (!session.state.settings.reducedEffects || sel === id)} />
              <span>{CLASSES[id].name}</span>
            </button>
          ))}
        </div>
        <div className="sb-class-info">
          <div className="sb-class-name">
            {cls.name} <small>— {cls.title}</small>
          </div>
          <p>{cls.description}</p>
          <p className="sb-muted">
            {ROW_LABEL[cls.row]} · Especializações por investimento: {cls.specializations.map((s) => s.name).join(', ')}
          </p>
          <div className="sb-anim-row">
            {['idle', 'walk', 'run', 'attack', 'cast', 'defend', 'hurt', 'death', 'rest'].map((a) => (
              <button key={a} className={`sb-chip ${preview === a ? 'on' : ''}`} onClick={() => setPreview(a)}>
                {a}
              </button>
            ))}
          </div>
          <button className="sb-primary" onClick={() => session.selectClass(sel)}>
            Escolher {cls.name} (permanente)
          </button>
        </div>
      </div>
    </div>
  );
}
