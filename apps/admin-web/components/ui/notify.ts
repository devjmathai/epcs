import { useToast } from './Toast';

type Opts = { title?: string; timeoutMs?: number };

export function useNotify() {
  const { show } = useToast();
  return {
    success: (message: string, opts: Opts = {}) => show({ type: 'success', message, ...opts }),
    error: (message: string, opts: Opts = {}) => show({ type: 'error', message, ...opts }),
    info: (message: string, opts: Opts = {}) => show({ type: 'info', message, ...opts }),
  };
}

