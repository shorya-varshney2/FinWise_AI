import { AlertTriangle, RotateCcw } from 'lucide-react';
import Modal from './Modal';

/**
 * Reusable confirmation dialog for destructive actions (delete) and plan resets.
 */
export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  confirmDisabled = false,
  children,
}) {
  const isDanger = variant === 'danger';
  const Icon = isDanger ? AlertTriangle : RotateCcw;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="md">
      <div className="space-y-4">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isDanger
                ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <p className="text-sm leading-relaxed text-[#6E5660]">{message}</p>
        </div>

        {children}

        <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#54152B]/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#54152B]/15 bg-white px-4 py-2 text-xs font-semibold text-[#54152B] transition hover:bg-[#FFF8EC]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={confirmDisabled}
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
              isDanger
                ? 'bg-rose-700 hover:bg-rose-800'
                : 'bg-[#54152B] hover:bg-[#7A1F3D]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
