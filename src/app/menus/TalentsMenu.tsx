// Árvore geral de talentos (240 nós). O desenho fica num canvas PixiJS
// próprio (src/render/talentTree.ts); aqui só ficam a barra de ferramentas,
// a busca, os filtros e a dica. O React re-renderiza com a sessão, mas a
// árvore só é redesenhada quando a distribuição, os pontos, a busca, o filtro
// ou o caminho destacado mudam.
import { useEffect, useMemo, useRef, useState } from 'react';
import { TALENTS } from '@/game/data';
import {
  canAllocate, canRemove, categoryPoints, pathTo, respecCost, spentTalentPoints, talentNode, talentPointsTotal,
} from '@/game/progression/talents';
import type { GameSession } from '@/game/session';
import type { TalentCategory, TalentNode } from '@/game/types';
import { TalentTreeView, ZOOMS } from '@/render/talentTree';
import { NodeIcon } from '../sprites';

export const CATEGORY: Record<Exclude<TalentCategory, 'core'>, { name: string; color: string }> = {
  physical: { name: 'Físico', color: '#d93a4b' },
  magical: { name: 'Mágico', color: '#b07ce0' },
  defense: { name: 'Defesa', color: '#b5bac8' },
  support: { name: 'Suporte', color: '#fbf8f4' },
  experience: { name: 'Experiência', color: '#7cc3d8' },
  economy: { name: 'Ouro', color: '#e0b04f' },
  utility: { name: 'Utilidade', color: '#86cc48' },
  idle: { name: 'Idle', color: '#f39a3d' },
};
const SIZE_NAME = { minor: 'Menor', notable: 'Intermediário', keystone: 'Principal' };
const SIZES = { normal: { w: 540, h: 150 }, expanded: { w: 558, h: 368 } };

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

interface Tip { id: string; x: number; y: number }

export function TalentsMenu({ session, expanded, onExpand }: { session: GameSession; expanded: boolean; onExpand: (on: boolean) => void }) {
  const c = session.state.character;
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<TalentTreeView | null>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Set<string>>(new Set());
  const [zoom, setZoom] = useState(2);
  const [confirm, setConfirm] = useState(false);
  const scale = session.state.settings.scale;
  const size = expanded ? SIZES.expanded : SIZES.normal;
  const inRest = session.mode === 'rest';

  // chave da distribuição: só ela (e busca/filtro/caminho) redesenha a árvore
  const allocKey = JSON.stringify([c.talents, c.talentPoints, c.level]);
  const hoverId = tip?.id ?? null;
  const path = useMemo(() => {
    if (!hoverId || (c.talents[hoverId] ?? 0) > 0) return [] as string[];
    return pathTo(c.talents, hoverId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoverId, allocKey]);

  const dimmed = useMemo(() => {
    const q = norm(query.trim());
    if (!q && !filter.size) return null;
    const out = new Set<string>();
    for (const t of TALENTS) {
      const matchQ = !q || norm(`${t.name} ${t.description}`).includes(q);
      const matchF = !filter.size || filter.has(t.category);
      if (!(matchQ && matchF)) out.add(t.id);
    }
    return out;
  }, [query, filter]);

  // cria a Application ao abrir e destrói ao fechar
  useEffect(() => {
    const v = new TalentTreeView(TALENTS, {
      hover: (id, x, y) => setTip(id ? { id, x, y } : null),
      click: (id, e) => click(id, e.button, e.shift),
    }, size.w, size.h, scale);
    view.current = v;
    void v.init(host.current!);
    return () => {
      v.destroy();
      view.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => view.current?.resize(size.w, size.h, scale), [size.w, size.h, scale]);

  useEffect(() => {
    const alloc = session.state.character.talents;
    const points = session.state.character.talentPoints;
    const level = session.state.character.level;
    const available = new Set(TALENTS.filter((t) => canAllocate(alloc, t.id, points, level).ok).map((t) => t.id));
    view.current?.setVisual({ ranks: { ...alloc }, available, path: new Set(path), dimmed });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allocKey, path, dimmed]);

  function click(id: string, button: number, shift: boolean) {
    const s = session.state.character;
    if (button === 2) {
      session.removeTalent(id);
      return;
    }
    if (shift && !(s.talents[id] ?? 0)) {
      // Shift+clique: investe o caminho todo, nó a nó, enquanto houver pontos
      for (const step of pathTo(s.talents, id)) if (!(s.talents[step] ?? 0) && !session.allocateTalent(step)) break;
      return;
    }
    session.allocateTalent(id);
  }

  const spent = spentTalentPoints(c.talents);
  const total = talentPointsTotal(c.level);
  const cost = respecCost(spent, c.level);
  const node = tip ? talentNode(tip.id) : undefined;
  const zoomBy = (d: 1 | -1) => {
    view.current?.zoomStep(d);
    setZoom((z) => Math.max(0, Math.min(ZOOMS.length - 1, z + d)));
  };
  const toggle = (cat: string) => setFilter((f) => {
    const n = new Set(f);
    if (n.has(cat)) n.delete(cat);
    else n.add(cat);
    return n;
  });

  return (
    <div className="sb-tree">
      <div className="sb-tree-bar">
        <span className="sb-tree-pts" title="Pontos disponíveis / investidos / ganhos até o nível">
          Disponíveis <b>{c.talentPoints}</b> · investidos {spent} de {total}
        </span>
        <input className="sb-input sb-tree-search" placeholder="Buscar nome ou atributo" value={query} onChange={(e) => setQuery(e.target.value)} />
        <span className="sb-spacer" />
        <button className="sb-chip" onClick={() => zoomBy(-1)} disabled={zoom <= 0} title="Afastar">−</button>
        <span className="sb-small sb-muted">{Math.round(ZOOMS[zoom] * 100)}%</span>
        <button className="sb-chip" onClick={() => zoomBy(1)} disabled={zoom >= ZOOMS.length - 1} title="Aproximar">+</button>
        <button className="sb-chip" onClick={() => { view.current?.center(); setZoom(2); }} title="Centralizar no Núcleo">Núcleo</button>
        <button className="sb-chip" onClick={() => onExpand(!expanded)} title={expanded ? 'Voltar ao painel' : 'Abrir em tela maior'}>{expanded ? 'Recolher' : 'Expandir'}</button>
      </div>
      <div className="sb-tree-filters">
        {Object.entries(CATEGORY).map(([k, v]) => (
          <button key={k} className={`sb-chip sb-cat ${filter.has(k) ? 'on' : ''}`} onClick={() => toggle(k)} title={`Mostrar só ${v.name}`}>
            <i style={{ background: v.color }} />{v.name}
          </button>
        ))}
        {filter.size > 0 && <button className="sb-chip sb-cat" onClick={() => setFilter(new Set())}>Todas</button>}
      </div>
      <div className="sb-tree-host" ref={host} style={{ width: size.w, height: size.h }} />
      <div className="sb-tree-foot">
        <span className="sb-small sb-muted">Clique investe · Shift+clique: caminho todo · Direito remove · Arraste e role</span>
        <span className="sb-spacer" />
        {confirm ? (
          <>
            <span className="sb-small">Devolver {spent} pontos por {cost} de ouro?</span>
            <button className="sb-chip danger" onClick={() => { session.respecTalents(); setConfirm(false); }}>Confirmar</button>
            <button className="sb-chip" onClick={() => setConfirm(false)}>Cancelar</button>
          </>
        ) : (
          <button className="sb-chip" disabled={!inRest || spent === 0 || c.gold < cost} onClick={() => setConfirm(true)}
            title={inRest ? `Custa ${cost} de ouro (${Math.ceil(cost / Math.max(1, spent))} por ponto)` : 'Só na Área de Descanso'}>
            Redistribuir ({cost} ouro)
          </button>
        )}
      </div>
      {node && tip && <TalentTip node={node} session={session} path={path} x={tip.x} y={tip.y} />}
    </div>
  );
}

function TalentTip({ node, session, path, x, y }: { node: TalentNode; session: GameSession; path: string[]; x: number; y: number }) {
  const c = session.state.character;
  const rank = c.talents[node.id] ?? 0;
  const check = canAllocate(c.talents, node.id, c.talentPoints, c.level);
  const removable = rank > 0 && canRemove(c.talents, node.id, c.level).ok;
  const cat = node.category === 'core' ? { name: 'Núcleo', color: '#fbf8f4' } : CATEGORY[node.category];
  const pathCost = path.reduce((s, id) => s + (talentNode(id)?.cost ?? 0), 0);
  const ref = useRef<HTMLDivElement>(null);
  // a dica fica dentro do painel escalado: converte a posição da tela para px do jogo
  const [pos, setPos] = useState({ left: 0, top: 0 });
  useEffect(() => {
    const el = ref.current;
    const parent = el?.offsetParent as HTMLElement | null;
    if (!el || !parent) return;
    const r = parent.getBoundingClientRect();
    const k = parent.offsetWidth / (r.width || 1);
    let left = (x - r.left) * k + 10;
    let top = (y - r.top) * k + 10;
    if (left + el.offsetWidth > parent.offsetWidth - 4) left = (x - r.left) * k - el.offsetWidth - 10;
    if (top + el.offsetHeight > parent.offsetHeight - 4) top = Math.max(2, parent.offsetHeight - el.offsetHeight - 4);
    setPos({ left: Math.max(2, left), top });
  }, [x, y, node.id]);
  return (
    <div className="sb-tip" ref={ref} style={pos}>
      <div className="sb-tip-head">
        <NodeIcon size={node.size} state={rank ? 'on' : check.ok ? 'open' : 'locked'} icon={node.icon} />
        <div>
          <div className="sb-strong">{node.name}</div>
          <div className="sb-small" style={{ color: cat.color }}>{cat.name} · {SIZE_NAME[node.size]}</div>
        </div>
      </div>
      <div className="sb-tip-desc">{node.description}</div>
      <div className="sb-small">Nível {rank}/{node.maxRank} · custo {node.cost} por nível</div>
      {node.requires?.categoryPoints && node.category !== 'core' && (
        <div className="sb-small" style={{ color: categoryPoints(c.talents, node.category, node.id) >= node.requires.categoryPoints ? '#86cc48' : '#d93a4b' }}>
          Requer {node.requires.categoryPoints} pontos em {cat.name} ({categoryPoints(c.talents, node.category, node.id)})
        </div>
      )}
      {node.exclusive?.length ? <div className="sb-small" style={{ color: '#e0b04f' }}>Exclusivo com: {node.exclusive.map((e) => talentNode(e)?.name).join(', ')}</div> : null}
      {!check.ok && rank < node.maxRank && <div className="sb-small" style={{ color: '#d93a4b' }}>{check.reason}</div>}
      {path.length > 1 && <div className="sb-small sb-muted">Caminho até aqui: {path.length} talentos, {pathCost} pontos</div>}
      {removable && <div className="sb-small sb-muted">Botão direito remove 1 nível ({respecCost(node.cost, c.level)} de ouro)</div>}
    </div>
  );
}
