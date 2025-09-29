import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

type ConfirmOptions = {
  title?: string;
  message?: string | React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'default';
};

type InternalState = ConfirmOptions & { open: boolean };

type ConfirmContextType = {
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
};

const ConfirmContext = createContext<ConfirmContextType | null>(null);

export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<InternalState>({ open: false });
  const resolverRef = useRef<(value: boolean) => void>();

  const confirm = useCallback((opts: ConfirmOptions) => {
    setState({ open: true, ...opts });
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const resolve = (val: boolean) => {
    if (resolverRef.current) resolverRef.current(val);
    setState({ open: false });
  };

  const value = useMemo(() => ({ confirm }), [confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {state.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => resolve(false)} />
          <div className="relative w-full max-w-md rounded-md border bg-white dark:bg-gray-900 dark:border-gray-700 shadow-xl p-4">
            {state.title && <h3 className="text-lg font-semibold mb-2">{state.title}</h3>}
            {state.message && <div className="text-sm text-gray-700 dark:text-gray-300 mb-4">{state.message}</div>}
            <div className="flex justify-end gap-2">
              <button className="px-3 py-1.5 text-sm rounded-md border bg-gray-100 dark:bg-gray-800 dark:border-gray-700" onClick={() => resolve(false)}>
                {state.cancelText || 'Cancel'}
              </button>
              <button
                className={[
                  'px-3 py-1.5 text-sm rounded-md border',
                  state.variant === 'danger'
                    ? 'bg-red-600 text-white border-red-700 hover:bg-red-700'
                    : 'bg-blue-600 text-white border-blue-700 hover:bg-blue-700',
                ].join(' ')}
                onClick={() => resolve(true)}
              >
                {state.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
};

export const useConfirm = () => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider');
  return ctx.confirm;
};

