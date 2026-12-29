import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Copy,
  Download,
  FileText,
  FolderOpen,
  Receipt,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { DocumentData } from '../types/document'
import { calculateTotals, formatCurrency, formatDisplayDate } from '../utils/format'

interface HistoryDrawerProps {
  open: boolean
  history: DocumentData[]
  activeDocId: string
  onClose: () => void
  onLoad: (doc: DocumentData) => void
  onCloneForNewMonth: (doc: DocumentData) => void
  onDelete: (doc: DocumentData) => void
  onExportBackup: () => void
  onImportBackupFile: (file: File) => void
}

export function HistoryDrawer({
  open,
  history,
  activeDocId,
  onClose,
  onLoad,
  onCloneForNewMonth,
  onDelete,
  onExportBackup,
  onImportBackupFile,
}: HistoryDrawerProps) {
  const [query, setQuery] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'invoice' | 'receipt'>('all')
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return history
      .filter((item) => (filterType === 'all' ? true : item.type === filterType))
      .filter((item) => {
        if (!q) return true
        return (
          item.number.toLowerCase().includes(q) ||
          item.client.name.toLowerCase().includes(q) ||
          item.client.company.toLowerCase().includes(q) ||
          item.notes.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
  }, [history, query, filterType])

  if (!open) return null

  return (
    <div
      className="no-print fixed inset-0 z-40 flex justify-end bg-slate-950/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
        aria-label="Recent documents drawer"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-zinc-800">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Recent Documents
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              Stored locally in your browser ({history.length} saved)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="space-y-2.5 border-b border-slate-200 px-5 py-3 dark:border-zinc-800">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by number or client..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 outline-none transition focus:border-slate-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:border-zinc-500 dark:focus:bg-zinc-900"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {(['all', 'invoice', 'receipt'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterType(tab)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                  filterType === tab
                    ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'
                }`}
              >
                {tab === 'all' ? 'All' : `${tab}s`}
              </button>
            ))}
          </div>
        </div>

        {/* Document List */}
        <div className="thin-scroll flex-1 overflow-y-auto px-5 py-4">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-12 text-center dark:border-zinc-700">
              <FolderOpen className="h-7 w-7 text-slate-300 dark:text-zinc-600" />
              <p className="mt-2.5 text-xs font-medium text-slate-600 dark:text-zinc-300">
                {history.length === 0
                  ? 'No saved documents yet'
                  : 'No matching documents'}
              </p>
              <p className="mt-1 max-w-[220px] text-[11px] text-slate-400 dark:text-zinc-500">
                {history.length === 0
                  ? 'Click Save or Download PDF to add documents to your local history.'
                  : 'Try clearing your search or switching filters.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {filtered.map((item) => {
                const totals = calculateTotals(item)
                const displayAmount =
                  item.type === 'receipt' ? totals.grandTotal : totals.balanceDue
                const isActive = item.id === activeDocId
                const displayDate = item.type === 'receipt' ? item.paymentDate : item.issueDate
                const clientLabel =
                  item.client.company.trim() || item.client.name.trim() || 'No client'

                return (
                  <li
                    key={item.id}
                    className={`rounded-xl border p-3.5 transition ${
                      isActive
                        ? 'border-slate-400 bg-slate-50 dark:border-zinc-500 dark:bg-zinc-800/70'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                              item.type === 'receipt'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                                : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
                            }`}
                          >
                            {item.type === 'receipt' ? (
                              <Receipt className="h-2.5 w-2.5" />
                            ) : (
                              <FileText className="h-2.5 w-2.5" />
                            )}
                            {item.type}
                          </span>
                          <span className="truncate text-xs font-semibold text-slate-900 tabular-nums dark:text-zinc-100">
                            {item.number}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs font-medium text-slate-700 dark:text-zinc-300">
                          {clientLabel}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                          {formatDisplayDate(displayDate)}
                        </p>
                      </div>
                      <p className="shrink-0 text-xs font-bold text-slate-900 tabular-nums dark:text-zinc-100">
                        {formatCurrency(displayAmount, item.currency)}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2.5 dark:border-zinc-800">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onLoad(item)}
                          className="rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onCloneForNewMonth(item)}
                          title="Duplicate with next number and next month"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                        >
                          <Copy className="h-3 w-3" />
                          Clone for new month
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        title="Delete document"
                        aria-label="Delete document"
                        className="rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Backup / Restore Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="mb-2 text-[10.5px] font-semibold tracking-wider text-slate-500 uppercase dark:text-zinc-400">
            Backup &amp; Portability
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export Backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) onImportBackupFile(file)
                e.target.value = ''
              }}
            />
          </div>
        </div>
      </aside>
    </div>
  )
}
