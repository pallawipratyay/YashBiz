// ============================================================
//  YashBiz Marketing - Toast
//  A lightweight global notification system.
//  Exports a `toast(message, type)` function that can be called
//  from anywhere (pages, components, even after awaits).
//  A single <ToastHost /> is mounted once in the app shell.
// ============================================================
import { useEffect, useState } from 'react';

let push = null; // holds the registered setter so `toast()` works anywhere

export function toast(message, type = 'success') {
  push?.({ id: Date.now(), message, type });
}

export default function ToastHost() {
  const [items, setItems] = useState([]);
  const toastItems = Array.isArray(items) ? items : [];

  // Register the setter so the exported `toast()` can push new items.
  useEffect(() => {
    push = (item) => {
      setItems((previousItems) => [
        ...(Array.isArray(previousItems) ? previousItems : []),
        item,
      ]);
    };
    return () => { push = null; };
  }, []);

  const dismiss = (id) => setItems((previousItems) => (
    (Array.isArray(previousItems) ? previousItems : []).filter((toastItem) => toastItem.id !== id)
  ));

  // Auto-dismiss each toast after 3.5s.
  useEffect(() => {
    if (!toastItems.length) return;
    const timers = toastItems.map((toastItem) => setTimeout(() => dismiss(toastItem.id), 3500));
    return () => timers.forEach(clearTimeout);
  }, [items]);

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[60] flex w-full max-w-sm flex-col gap-3">
      {toastItems.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg backdrop-blur ${
            t.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/80 dark:text-rose-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200'
          }`}
        >
          <span className="mt-0.5">{t.type === 'error' ? '⚠️' : '✅'}</span>
          <span className="flex-1">{t.message}</span>
          <button
            aria-label="Dismiss notification"
            onClick={() => dismiss(t.id)}
            className="text-slate-400 transition hover:text-slate-600"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
