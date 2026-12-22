// Camada de sobreposição da janela: dicas (tooltips) e o ícone arrastado.
// Fica acima dos painéis e do jogo, em px do jogo (570 x 440), e nunca
// recebe cliques (os cliques continuam chegando ao que está embaixo).
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { placeTooltip, WINDOW_BOUNDS, type Rect } from './panels';
import { UiIcon } from '../sprites';

type Listener = () => void;
function store<T>(initial: T) {
  let value = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe(l: Listener) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

/** Escala atual da janela e o canto dela na página (o navegador de prévia desloca a janela). */
const frame = { scale: 1, el: null as HTMLElement | null };
export function setOverlayFrame(scale: number, el: HTMLElement | null) {
  frame.scale = scale;
  frame.el = el;
}
/** Converte um retângulo da página para px do jogo dentro da janela. */
export function toLocal(r: DOMRect | { left: number; top: number; width: number; height: number }): Rect {
  const o = frame.el?.getBoundingClientRect() ?? { left: 0, top: 0 };
  const s = frame.scale || 1;
  return { x: (r.left - o.left) / s, y: (r.top - o.top) / s, w: r.width / s, h: r.height / s };
}
export function pointToLocal(clientX: number, clientY: number) {
  const r = toLocal({ left: clientX, top: clientY, width: 0, height: 0 });
  return { x: r.x, y: r.y };
}

// ------------------------------------------------------------------ dicas
interface Tip { anchor: Rect; content: ReactNode; id: number }
const tipStore = store<Tip | null>(null);
let tipSeq = 0;

export function showTip(el: Element, content: ReactNode) {
  if (dragStore.get()) return; // sem dicas durante o arraste
  tipStore.set({ anchor: toLocal(el.getBoundingClientRect()), content, id: ++tipSeq });
}
export function hideTip() {
  if (tipStore.get()) tipStore.set(null);
}

/** Props para um elemento com dica. O conteúdo só é montado ao passar o mouse. */
export function tip(render: () => ReactNode) {
  return {
    onPointerEnter: (e: React.PointerEvent) => showTip(e.currentTarget, render()),
    onPointerLeave: hideTip,
  };
}

function TipBox({ value }: { value: Tip }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setPos(placeTooltip(value.anchor, { w: el.offsetWidth, h: el.offsetHeight }, WINDOW_BOUNDS));
  }, [value]);
  return (
    <div ref={ref} className="sb-tooltip" role="tooltip" style={{ left: pos?.x ?? 0, top: pos?.y ?? 0, visibility: pos ? 'visible' : 'hidden' }}>
      {value.content}
    </div>
  );
}

// ------------------------------------------------------------------ arrastar e soltar
export interface DragPayload { uid: string; icon: string; from: 'bag' | 'slot'; slot?: string }
interface DragState { payload: DragPayload; x: number; y: number }
const dragStore = store<DragState | null>(null);
type DropHandler = (payload: DragPayload) => void;
const dropTargets = new Map<string, DropHandler>();

/** Registra um alvo de soltura; o elemento precisa de `data-drop={id}`. */
export function registerDrop(id: string, handler: DropHandler) {
  dropTargets.set(id, handler);
  return () => {
    if (dropTargets.get(id) === handler) dropTargets.delete(id);
  };
}
export const currentDrag = () => dragStore.get()?.payload ?? null;
export const useDrag = () => useSyncExternalStore(dragStore.subscribe, dragStore.get, dragStore.get);

/**
 * Começa um possível arraste. Só vira arraste depois de 4 px de movimento;
 * antes disso, soltar o botão conta como clique normal.
 */
export function beginDrag(e: React.PointerEvent, payload: DragPayload) {
  if (e.button !== 0) return;
  const x0 = e.clientX, y0 = e.clientY;
  let active = false;
  const move = (ev: PointerEvent) => {
    if (!active && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
    if (!active) hideTip();
    active = true;
    const p = pointToLocal(ev.clientX, ev.clientY);
    dragStore.set({ payload, x: p.x, y: p.y });
  };
  const up = (ev: PointerEvent) => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    if (!active) return;
    dragStore.set(null);
    const target = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-drop]');
    const handler = target && dropTargets.get(target.dataset.drop!);
    if (handler) handler(payload);
    hideTip();
    // o clique que encerra o arraste não deve selecionar nada
    const swallow = (ce: MouseEvent) => { ce.stopPropagation(); ce.preventDefault(); };
    window.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
  };
  const cancel = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    dragStore.set(null);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
}

export function OverlayLayer() {
  const tipValue = useSyncExternalStore(tipStore.subscribe, tipStore.get, tipStore.get);
  // qualquer clique ou rolagem esconde a dica (o conteúdo pode ter mudado)
  useEffect(() => {
    window.addEventListener('pointerdown', hideTip, true);
    window.addEventListener('wheel', hideTip, true);
    return () => {
      window.removeEventListener('pointerdown', hideTip, true);
      window.removeEventListener('wheel', hideTip, true);
    };
  }, []);
  const drag = useDrag();
  return (
    <div className="sb-overlay" aria-hidden={!tipValue && !drag}>
      {tipValue && !drag && <TipBox key={tipValue.id} value={tipValue} />}
      {drag && (
        <div className="sb-drag-ghost" style={{ left: Math.round(drag.x - 8), top: Math.round(drag.y - 8) }}>
          <UiIcon name={drag.payload.icon} />
        </div>
      )}
    </div>
  );
}
