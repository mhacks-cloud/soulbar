// Gerenciador de painéis: vários painéis abertos ao mesmo tempo, arrastáveis,
// com ordem de sobreposição, dentro dos limites da janela. Fechar um painel
// desmonta o conteúdo (nenhuma animação ou renderização fica rodando).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppContext } from '../boot';
import { useSession } from '../App';
import { MENU_HEADROOM } from '@/desktop/layout';
import { arrangeRow, bringToFront, clampRect, PANEL_GAP, placePanel, WINDOW_BOUNDS, type Rect } from '../ui/panels';
import { PANEL_BY_ID, type MenuId } from '../ui/panelDefs';
import { PanelFrame } from '../ui/PanelFrame';
import { hideTip } from '../ui/overlay';
import { PanelContext, type PanelApi } from './itemView';
import { WorldPanel } from './WorldPanel';
import { InventoryPanel } from './InventoryPanel';
import { CharacterPanel } from './CharacterPanel';
import { SkillsPanel } from './SkillsPanel';
import { TalentsMenu } from '../menus/TalentsMenu';
import { BuildsMenu } from '../menus/BuildsMenu';
import { PartyMenu } from '../menus/PartyMenu';
import { SettingsMenu } from '../menus/SettingsMenu';

export interface OpenPanel extends Rect { id: MenuId; wide: boolean; /** arrastado pelo jogador: não é reorganizado */ moved?: boolean }

/** Abre um painel: lado a lado com os outros quando cabem, senão no primeiro espaço livre. */
export function openPanel(list: OpenPanel[], id: MenuId, saved?: { x: number; y: number }): OpenPanel[] {
  const def = PANEL_BY_ID[id];
  const size = { w: def.width, h: def.height };
  if (!saved && list.every((p) => !p.moved)) {
    const row = arrangeRow([...list, size]);
    if (row) return [...list, { id, wide: false, ...size, x: 0, y: 0 }].map((p, i) => ({ ...p, ...row[i] }));
  }
  const pos = saved ?? placePanel(size, list);
  return [...list, { id, wide: false, moved: !!saved, ...clampRect({ ...size, ...pos }, WINDOW_BOUNDS) }];
}

/** Estado do gerenciador. A lista está na ordem de sobreposição (último = primeiro plano). */
export function usePanels() {
  const [panels, setPanels] = useState<OpenPanel[]>([]);
  const lastPos = useRef<Partial<Record<MenuId, { x: number; y: number }>>>({});

  const open = useCallback((id: MenuId) => {
    setPanels((list) => {
      if (list.some((p) => p.id === id)) return bringOpen(list, id);
      return openPanel(list, id, lastPos.current[id]);
    });
  }, []);
  const close = useCallback((id: MenuId) => {
    hideTip();
    setPanels((list) => {
      const p = list.find((x) => x.id === id);
      if (p?.moved) lastPos.current[id] = { x: p.x, y: p.y };
      return list.filter((x) => x.id !== id);
    });
  }, []);
  /** Atalho da barra: abre; se já estiver aberto e na frente, fecha; senão traz para a frente. */
  const toggle = useCallback((id: MenuId) => {
    setPanels((list) => {
      const top = list[list.length - 1];
      if (top?.id === id) {
        if (top.moved) lastPos.current[id] = { x: top.x, y: top.y };
        hideTip();
        return list.slice(0, -1);
      }
      if (list.some((p) => p.id === id)) return bringOpen(list, id);
      return openPanel(list, id, lastPos.current[id]);
    });
  }, []);
  const focus = useCallback((id: MenuId) => setPanels((list) => bringOpen(list, id)), []);
  const patch = useCallback((id: MenuId, change: Partial<OpenPanel>) => {
    setPanels((list) => {
      const i = list.findIndex((p) => p.id === id);
      if (i < 0) return list;
      const next = clampRect({ ...list[i], ...change }, WINDOW_BOUNDS);
      if (next.x === list[i].x && next.y === list[i].y && next.w === list[i].w && next.h === list[i].h && next.wide === list[i].wide && next.moved === list[i].moved) return list;
      const copy = [...list];
      copy[i] = next;
      return copy;
    });
  }, []);
  const closeAll = useCallback(() => { hideTip(); setPanels([]); }, []);
  return { panels, open, close, toggle, focus, patch, closeAll };
}

function bringOpen(list: OpenPanel[], id: MenuId): OpenPanel[] {
  const order = bringToFront(list.map((p) => p.id), id);
  if (order === list.map((p) => p.id) || list[list.length - 1]?.id === id) return list;
  return order.map((pid) => list.find((p) => p.id === pid)!);
}

export function PanelLayer({ ctx, manager, scale, expanded, onExpand }: {
  ctx: AppContext; manager: ReturnType<typeof usePanels>; scale: number; expanded: boolean; onExpand: (on: boolean) => void;
}) {
  const session = useSession(ctx);
  const { panels, close, focus, patch, open } = manager;
  // API estável por painel (o conteúdo usa em efeitos sem disparar novas renderizações)
  const apis = useRef(new Map<MenuId, PanelApi>());
  const api = (id: MenuId): PanelApi => {
    let a = apis.current.get(id);
    if (!a) {
      a = { open, close: () => close(id), setWide: (on: boolean) => patch(id, { wide: on }) };
      apis.current.set(id, a);
    }
    return a;
  };
  // Esc fecha o painel do primeiro plano
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !panels.length) return;
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'SELECT') return;
      close(panels[panels.length - 1].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panels, close]);
  const top = panels[panels.length - 1]?.id;
  const content = useMemo(() => ({
    worlds: (id: MenuId) => <WorldPanel session={session} onDone={() => close(id)} />,
    character: () => <CharacterPanel session={session} />,
    inventory: () => <InventoryPanel session={session} />,
    skills: () => <SkillsPanel session={session} />,
    talents: () => <TalentsMenu session={session} expanded={expanded} onExpand={onExpand} />,
    settings: () => <SettingsMenu ctx={ctx} session={session} onSwitch={open} />,
    builds: () => <BuildsMenu session={session} />,
    party: () => <PartyMenu session={session} />,
  }), [session, close, ctx, open, expanded, onExpand]);

  return (
    <div className="sb-panel-layer">
      {panels.map((p, z) => {
        const def = PANEL_BY_ID[p.id];
        const isExpanded = p.id === 'talents' && expanded;
        return (
          <PanelContext.Provider key={p.id} value={api(p.id)}>
            <PanelFrame
              def={def}
              x={p.x}
              y={p.y}
              z={10 + z}
              width={p.wide && def.wideWidth ? def.wideWidth : def.width}
              focused={top === p.id}
              scale={scale}
              expanded={isExpanded}
              onFocus={() => { if (top !== p.id) focus(p.id); }}
              onClose={() => close(p.id)}
              onMove={(x, y) => patch(p.id, { x, y, moved: true })}
              onSize={(w, h) => patch(p.id, p.moved || isExpanded ? { w, h } : { w, h, y: Math.max(0, MENU_HEADROOM - h - PANEL_GAP) })}
            >
              {content[p.id](p.id)}
            </PanelFrame>
          </PanelContext.Provider>
        );
      })}
    </div>
  );
}
