import { useEffect, useId, useRef } from 'react';

// "Are you sure?" step for actions that cannot be taken back. Uses the native <dialog>,
// so focus is trapped inside and Esc closes it.
export default function ConfirmDialog({
  open, title, children, confirmText = 'Yes, continue', cancelText = 'Go back',
  danger = false, busy = false, onConfirm, onCancel,
}) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="confirm"
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }}
      onClick={(e) => { if (e.target === ref.current && !busy) onCancel(); }}
    >
      {open && (
        <div className="confirm-body">
          <h2 id={titleId}>{title}</h2>
          <div className="confirm-text">{children}</div>
          <div className="confirm-actions">
            <button type="button" className="ghost" disabled={busy} onClick={onCancel} autoFocus>{cancelText}</button>
            <button type="button" className={danger ? 'btn danger' : 'btn'} disabled={busy} onClick={onConfirm}>
              {busy ? 'Please wait…' : confirmText}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
