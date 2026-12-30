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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#302B46]/35 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#EAE4F2] bg-white p-6 shadow-elevated space-y-4 br-fade-in">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FDF0F5] border border-[#F0B4CA] text-[#B0456E]">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h2 id="confirm-dialog-title" className="text-base font-bold text-[#302B46]">
                {title}
              </h2>
              <p className="mt-1 text-sm text-[#777087] leading-relaxed">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-full text-[#777087] hover:bg-[#FDF0F5] hover:text-[#302B46] transition-colors"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" disabled={busy} onClick={onCancel} className="br-btn-secondary">
            {cancelLabel}
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className="br-btn-danger">
            {busy ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
