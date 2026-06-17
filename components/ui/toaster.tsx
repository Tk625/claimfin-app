"use client";

import * as React from 'react';
import { cn } from '@/lib/utils';

export type ToastVariant = 'default' | 'success' | 'destructive';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = React.createContext<ToastContextValue>({
  toast: () => {},
});

export function ToasterProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const toast = React.useCallback((message: string, variant: ToastVariant = 'default') => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    setToasts((prev) => [...prev, { id, message, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-3">
        {toasts.map((toastItem) => (
          <div
            key={toastItem.id}
            className={cn(
              'max-w-sm rounded-2xl border px-4 py-3 shadow-xl transition-all duration-200',
              toastItem.variant === 'success' && 'border-emerald-200 bg-emerald-50 text-emerald-950',
              toastItem.variant === 'destructive' && 'border-red-200 bg-red-50 text-red-950',
              toastItem.variant === 'default' && 'border-slate-200 bg-white text-slate-900'
            )}
          >
            {toastItem.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return React.useContext(ToastContext);
}
