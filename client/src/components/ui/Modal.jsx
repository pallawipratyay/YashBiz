// ============================================================
//  YashBiz Marketing - Modal
//  A reusable base modal dialog used across the entire app.
//  Provides:
//    - Overlay + centered panel
//    - Click-outside to close
//    - ESC key to close
//    - Big title + subtitle header
//    - Children slot for form/body content
//    - Footer slot for actions (Save / Cancel buttons)
// ============================================================
import { useEffect } from 'react';

export default function Modal({ open, title, subtitle, onClose, footer, children }) {
  // Close on ESC key press
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
    >
      {/* Overlay: click outside to close */}
<button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-slate-950/50 backdrop-blur-sm"
      />

      {/* Panel */}
      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl transition dark:bg-slate-900">
        {(title || subtitle) && (
          <div className="mb-5">
            {title && <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">{title}</h2>}
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          </div>
        )}
        {children}
        {footer && <div className="mt-6 flex justify-end gap-3">{footer}</div>}
      </div>
    </div>
  );
}

