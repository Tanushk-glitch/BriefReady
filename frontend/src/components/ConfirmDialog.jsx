import { AlertTriangle, X } from 'lucide-react'

export default function ConfirmDialog({
  title,
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md br-glass-strong p-5 space-y-4 br-fade-in">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div>
              <h2 id="confirm-dialog-title" className="text-sm font-bold text-[#F9F9F9]">
                {title}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#A7A7A7] leading-relaxed">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded-lg text-[#646464] hover:bg-white/[0.06] hover:text-[#F9F9F9] transition-colors"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" disabled={busy} onClick={onCancel} className="br-btn-secondary text-xs">
            {cancelLabel}
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className="br-btn-danger text-xs">
            {busy ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
