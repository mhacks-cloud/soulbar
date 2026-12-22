// Moldura compartilhada dos painéis: título com ícone, botão de fechar,
// arrastar pelo título, primeiro plano ao clicar e medida do tamanho real.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Icon, PixelText } from '../sprites';
import type { PanelDef } from './panelDefs';
import { hideTip } from './overlay';

export interface PanelFrameProps {
  def: PanelDef;
  x: number;
  y: number;
  z: number;
  width: number;
  focused: boolean;
  scale: number;
  expanded?: boolean;
  head?: ReactNode;
  onFocus: () => void;
  onClose: () => void;
  onMove: (x: number, y: number) => void;
  onSize: (w: number, h: number) => void;
  children: ReactNode;
}

export function PanelFrame({ def, x, y, z, width, focused, scale, expanded, head, onFocus, onClose, onMove, onSize, children }: PanelFrameProps) {
  const ref = useRef<HTMLElement>(null);
  const sizeRef = useRef(onSize);
  sizeRef.current = onSize;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const report = () => sizeRef.current(el.offsetWidth, el.offsetHeight);
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const startDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || expanded || (e.target as Element).closest('button, input, select, label, a')) return;
    e.preventDefault();
    hideTip();
    const el = e.currentTarget;
    const sx = e.clientX, sy = e.clientY, ox = x, oy = y;
    el.setPointerCapture(e.pointerId);
    el.classList.add('dragging');
    const move = (ev: PointerEvent) => onMove(ox + (ev.clientX - sx) / scale, oy + (ev.clientY - sy) / scale);
    const end = () => {
      el.classList.remove('dragging');
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', end);
      el.removeEventListener('lostpointercapture', end);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('lostpointercapture', end);
  };

  return (
    <section
      ref={ref}
      className={`sb-win sb-win-${def.id} ${focused ? 'focused' : ''} ${expanded ? 'sb-win-expanded' : ''}`}
      data-solid
      role="dialog"
      aria-label={def.label}
      style={expanded ? { zIndex: z } : { left: x, top: y, zIndex: z, width }}
      onPointerDownCapture={onFocus}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <header className="sb-win-head" onPointerDown={startDrag} title={expanded ? undefined : 'Arraste pelo título para mover'}>
        <Icon name={def.icon} />
        <PixelText text={def.label} className="sb-win-title" />
        <span className="sb-spacer" />
        {head}
        <button className="sb-win-x" onClick={onClose} aria-label={`Fechar ${def.label}`} title="Fechar (Esc)">
          <Icon name="icon_close" />
        </button>
      </header>
      <div className="sb-win-body">{children}</div>
    </section>
  );
}
