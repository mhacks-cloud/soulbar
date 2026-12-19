// Árvore geral de talentos: SVG com conexões, zoom e arraste.
import { useRef, useState } from 'react';
import { TALENTS } from '@/game/data';
import { canAllocate } from '@/game/progression/talents';
import type { GameSession } from '@/game/session';
import type { TalentNode } from '@/game/types';

const CAT_COLOR: Record<string, string> = { core: '#f4f0ec', combat: '#d93a4b', defense: '#b5bac8', experience: '#e0b04f', economy: '#86cc48', utility: '#7cc3d8' };
const CAT_NAME: Record<string, string> = { core: 'Núcleo', combat: 'Combate', defense: 'Defesa', experience: 'Experiência', economy: 'Economia', utility: 'Utilidade' };
const SIZE_R = { minor: 6, notable: 9, keystone: 12 };

export function TalentsMenu({ session }: { session: GameSession }) {
  const c = session.state.character;
  const [view, setView] = useState({ x: 0, y: -30, z: 0.55 });
  const [hover, setHover] = useState<TalentNode | null>(null);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const W = 390, H = 168;

  const onWheel = (e: React.WheelEvent) => setView((v) => ({ ...v, z: Math.min(2, Math.max(0.3, v.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15))) }));
  const onDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s') || '1') || 1;
    setView((v) => ({ ...v, x: d.vx - (e.clientX - d.x) / (v.z * s), y: d.vy - (e.clientY - d.y) / (v.z * s) }));
  };

  return (
    <div className="sb-talents">
      <div className="sb-talent-side">
        <div className="sb-section">Pontos: {c.talentPoints}</div>
        {Object.entries(CAT_NAME).map(([k, n]) => (
          <div key={k} className="sb-legend"><i style={{ background: CAT_COLOR[k] }} />{n}</div>
        ))}
        <div className="sb-zoom">
          <button className="sb-chip" onClick={() => setView((v) => ({ ...v, z: Math.min(2, v.z * 1.25) }))}>+</button>
          <button className="sb-chip" onClick={() => setView((v) => ({ ...v, z: Math.max(0.3, v.z / 1.25) }))}>−</button>
          <button className="sb-chip" onClick={() => setView({ x: 0, y: -30, z: 0.55 })}>⟲</button>
        </div>
        <div className="sb-muted sb-small">Amostra: {TALENTS.length} nós. Estrutura pronta para 200–300 talentos.</div>
      </div>
      <svg
        className="sb-talent-svg"
        width={W}
        height={H}
        viewBox={`${view.x - W / 2 / view.z} ${view.y - H / 2 / view.z} ${W / view.z} ${H / view.z}`}
        onWheel={onWheel}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => (drag.current = null)}
        shapeRendering="crispEdges"
      >
        {TALENTS.flatMap((n) =>
          n.links.map((l) => {
            const m = TALENTS.find((t) => t.id === l)!;
            const on = (c.talents[n.id] ?? 0) > 0 && (c.talents[l] ?? 0) > 0;
            return <line key={`${n.id}-${l}`} x1={n.x} y1={n.y} x2={m.x} y2={m.y} stroke={on ? '#d93a4b' : '#4a444a'} strokeWidth={on ? 3 : 2} />;
          }),
        )}
        {TALENTS.map((n) => {
          const rank = c.talents[n.id] ?? 0;
          const can = canAllocate(c.talents, n.id, c.talentPoints).ok;
          const r = SIZE_R[n.size];
          return (
            <g
              key={n.id}
              className="sb-tnode"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => session.allocateTalent(n.id)}
              onPointerEnter={() => setHover(n)}
              onPointerLeave={() => setHover(null)}
            >
              <rect x={n.x - r} y={n.y - r} width={r * 2} height={r * 2} transform={n.size === 'minor' ? undefined : `rotate(45 ${n.x} ${n.y})`}
                fill={rank > 0 ? CAT_COLOR[n.category] : '#1a1418'} stroke={can ? '#fbf8f4' : CAT_COLOR[n.category]} strokeWidth={can ? 2.5 : 1.5} />
              {n.maxRank > 1 && <text x={n.x} y={n.y + r + 9} textAnchor="middle" className="sb-tnode-rank">{rank}/{n.maxRank}</text>}
            </g>
          );
        })}
      </svg>
      <div className="sb-talent-info">
        {hover ? (
          <>
            <div className="sb-strong" style={{ color: CAT_COLOR[hover.category] }}>{hover.name}</div>
            <div className="sb-muted">{CAT_NAME[hover.category]} · {hover.size === 'minor' ? 'Menor' : hover.size === 'notable' ? 'Intermediário' : 'Grande'}</div>
            {hover.mods.map((m, i) => (
              <div key={i} className="sb-small">{m.op === 'mul' || Math.abs(m.value) < 1 ? `+${(m.value * 100).toFixed(1)}%` : `+${m.value}`} {m.stat}</div>
            ))}
            <div className="sb-small">Nível {c.talents[hover.id] ?? 0}/{hover.maxRank}</div>
          </>
        ) : (
          <div className="sb-muted sb-small">Passe o mouse sobre um nó. Clique para investir. Arraste para mover, role para zoom.</div>
        )}
      </div>
    </div>
  );
}
