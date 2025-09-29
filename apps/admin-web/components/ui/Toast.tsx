import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

type ToastType = 'success' | 'error' | 'info';
export type Toast = {
  id: string;
  title?: string;
  message: string;
  type?: ToastType;
  timeoutMs?: number;
};

type ToastContextType = {
  toasts: Toast[];
  show: (t: Omit<Toast, 'id'>) => string;
  dismiss: (id: string) => void;
};

const ToastContext = createContext<ToastContextType | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const show = useCallback((t: Omit<Toast, 'id'>) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const toast: Toast = { id, type: 'info', timeoutMs: 3000, ...t };
    setToasts(prev => [...prev, toast]);
    if (toast.timeoutMs && toast.timeoutMs > 0) {
      setTimeout(() => dismiss(id), toast.timeoutMs);
    }
    return id;
  }, [dismiss]);

  const value = useMemo(() => ({ toasts, show, dismiss }), [toasts, show, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Toaster />
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};

export const Toaster: React.FC = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) return null;
  const { toasts, dismiss } = ctx;
  return (
    <div className="fixed inset-x-0 top-0 z-50 flex flex-col items-center space-y-2 p-4 pointer-events-none">
      {toasts.map(t => (
        <div
          key={t.id}
          className={[
            'pointer-events-auto w-full max-w-md rounded-md border shadow-lg px-4 py-3 text-sm',
            'bg-white dark:bg-gray-900',
            t.type === 'success' ? 'border-green-300 text-green-800 dark:text-green-300' : '',
            t.type === 'error' ? 'border-red-300 text-red-800 dark:text-red-300' : '',
            (!t.type || t.type === 'info') ? 'border-gray-200 text-gray-800 dark:text-gray-200' : '',
          ].join(' ')}
          role="status"
          aria-live="polite"
        >
          {t.title && <div className="font-semibold mb-0.5">{t.title}</div>}
          <div className="flex items-start justify-between gap-4">
            <p className="leading-snug">{t.message}</p>
            <button onClick={() => dismiss(t.id)} className="text-xs opacity-70 hover:opacity-100">Dismiss</button>
          </div>
        </div>
      ))}
    </div>
  );
};

