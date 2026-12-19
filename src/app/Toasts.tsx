import type { Toast } from '@/game/session';

export function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="sb-toasts">
      {toasts.map((t) => (
        <div key={t.id} className={`sb-toast sb-toast-${t.kind}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}
