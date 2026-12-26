import { X } from 'lucide-react';
import { useEffect } from 'react';

export interface ToastData {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  toast: ToastData | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => onDismiss(), 4200);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 flex justify-center pointer-events-none md:bottom-6 md:justify-end md:inset-x-6"
    >
      <div className="pointer-events-auto animate-fade-in-up flex items-center gap-2 rounded-2xl bg-stone-900 px-4 py-2 text-sm text-stone-50 shadow-lg ring-1 ring-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:ring-stone-200 max-w-md w-full md:w-auto">
        <span className="flex-1 py-1 leading-snug">{toast.message}</span>
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={() => {
              toast.onAction?.();
              onDismiss();
            }}
            className="min-h-[44px] shrink-0 rounded-xl px-3 font-medium text-amber-300 transition hover:bg-stone-800 active:scale-[0.98] dark:text-amber-700 dark:hover:bg-stone-200"
          >
            {toast.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar aviso"
          className="min-h-[44px] min-w-[44px] -mr-2 flex shrink-0 items-center justify-center rounded-xl text-stone-400 transition hover:bg-stone-800 hover:text-stone-100 dark:text-stone-500 dark:hover:bg-stone-200 dark:hover:text-stone-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
