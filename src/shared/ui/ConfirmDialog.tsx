import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { ScreenToast } from '@/shared/ui/ScreenToast';

interface ConfirmDialogProps {
  title: string;
  message?: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  closeLabel?: string;
  busy?: boolean;
  error?: string | null;
  confirmClassName?: string;
  alignEnd?: boolean;
  hideCancel?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  title,
  message,
  children,
  confirmLabel,
  cancelLabel,
  closeLabel = 'Cerrar',
  busy = false,
  hideCancel = false,
  error = null,
  confirmClassName = 'btn',
  onConfirm,
  onCancel
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) {
      return;
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    dialog.showModal();
    panelRef.current?.focus();
    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      onCancel={event => {
        event.preventDefault();
        if (!busy) {
          onCancel();
        }
      }}
      onClick={event => {
        if (event.target === event.currentTarget && !busy) {
          onCancel();
        }
      }}
    >
      <div ref={panelRef} className="modal-panel" tabIndex={-1}>
      {hideCancel ? (
        <div className="modal-toolbar">
          <h2>{title}</h2>
          <button className="modal-x" type="button" aria-label={closeLabel} disabled={busy} onClick={onCancel}>
            <X aria-hidden="true" strokeWidth={1.8} />
          </button>
        </div>
      ) : (
        <h2>{title}</h2>
      )}
      {message ? <p>{message}</p> : null}
      {children}
      {error ? <ScreenToast tone="error" message={error} onDone={() => undefined} /> : null}
      <div className="modal-actions modal-actions-end">
        {hideCancel ? null : (
          <button className="btn btn-secondary" type="button" disabled={busy} onClick={onCancel}>
            {cancelLabel}
          </button>
        )}
        <button className={confirmClassName} type="button" disabled={busy} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
      </div>
    </dialog>
  );
}
