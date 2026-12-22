import { useEffect, useState } from 'react';
import type { GameSession, Toast } from '@/game/session';
import { UiIcon } from './sprites';
import { itemIcon, rarityOf } from './ui/items';

export function Toasts({ session }: { session: GameSession }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  useEffect(() => {
    const timers = new Set<number>();
    const stop = session.toasts.on((toast) => {
      setToasts((items) => [...items.slice(-3), toast]);
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        setToasts((items) => items.filter((item) => item.id !== toast.id));
      }, 3800);
      timers.add(timer);
    });
    return () => {
      stop();
      for (const timer of timers) clearTimeout(timer);
    };
  }, [session]);
  return (
    <div className="sb-toasts" role="status">
      {toasts.map((t) => (
        <div key={t.id} className={`sb-toast sb-toast-${t.kind}`} style={t.item ? { borderColor: rarityOf(t.item)?.color } : undefined}>
          {t.item && <UiIcon name={itemIcon(t.item)} className="sb-toast-icon" />}
          {t.text}
        </div>
      ))}
    </div>
  );
}
