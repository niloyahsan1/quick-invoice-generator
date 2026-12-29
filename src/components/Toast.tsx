import { CheckCircle2, Info, X } from 'lucide-react'

export interface ToastMessage {
  id: string
  text: string
  kind?: 'success' | 'info' | 'error'
}

interface ToastStackProps {
  toasts: ToastMessage[]
  onDismiss: (id: string) => void
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null

  return (
    <div className="no-print pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => {
        const isError = toast.kind === 'error'
        const isInfo = toast.kind === 'info'
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 shadow-lg dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            {isInfo ? (
              <Info className="h-4 w-4 shrink-0 text-blue-500" />
            ) : isError ? (
              <Info className="h-4 w-4 shrink-0 text-red-500" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
            )}
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss"
              className="ml-1 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
