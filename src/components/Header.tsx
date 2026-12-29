import {
  FileText,
  History,
  Moon,
  Printer,
  Receipt,
  Save,
  ShieldCheck,
  Sun,
} from 'lucide-react'
import { DocType } from '../types/document'
import { ThemeMode } from '../utils/storage'

interface HeaderProps {
  docType: DocType
  onChangeDocType: (type: DocType) => void
  historyCount: number
  onOpenHistory: () => void
  theme: ThemeMode
  onToggleTheme: () => void
  onSave: () => void
  onDownloadPdf: () => void
  mobileTab: 'edit' | 'preview'
  onChangeMobileTab: (tab: 'edit' | 'preview') => void
  accentColor: string
}

export function Header({
  docType,
  onChangeDocType,
  historyCount,
  onOpenHistory,
  theme,
  onToggleTheme,
  onSave,
  onDownloadPdf,
  mobileTab,
  onChangeMobileTab,
  accentColor,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
      <div className="flex h-14 items-center justify-between gap-2 px-3 sm:px-4">
        {/* Brand + Privacy badge */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white shadow-sm"
            style={{ backgroundColor: accentColor }}
          >
            {docType === 'invoice' ? (
              <FileText className="h-4 w-4" />
            ) : (
              <Receipt className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
              Quick Invoice
            </h1>
            <p className="hidden items-center gap-1 text-[11px] text-slate-500 sm:flex dark:text-zinc-400">
              <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="truncate">100% Client-Side • Your data stays in your browser</span>
            </p>
          </div>
        </div>

        {/* Center Document Type Toggle */}
        <div
          className="flex shrink-0 items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-zinc-700 dark:bg-zinc-800"
          role="tablist"
          aria-label="Document type"
        >
          <button
            type="button"
            role="tab"
            aria-selected={docType === 'invoice'}
            onClick={() => onChangeDocType('invoice')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all sm:px-3 ${
              docType === 'invoice'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Invoice</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={docType === 'receipt'}
            onClick={() => onChangeDocType('receipt')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all sm:px-3 ${
              docType === 'receipt'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Receipt</span>
          </button>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenHistory}
            title="Recent documents & backups"
            className="relative flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 sm:px-2.5 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden md:inline">History</span>
            {historyCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                {historyCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onSave}
            title="Save to local history"
            className="hidden h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 sm:flex dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={onDownloadPdf}
            className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 sm:px-3.5"
            style={{ backgroundColor: accentColor }}
          >
            <Printer className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download PDF</span>
            <span className="sm:hidden">PDF</span>
          </button>
        </div>
      </div>

      {/* Mobile Edit | Preview Toggle */}
      <div className="flex border-t border-slate-200/80 px-3 py-2 lg:hidden dark:border-zinc-800">
        <div className="grid w-full grid-cols-2 rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-zinc-700 dark:bg-zinc-800">
          <button
            type="button"
            onClick={() => onChangeMobileTab('edit')}
            className={`rounded-md py-1.5 text-xs font-medium transition ${
              mobileTab === 'edit'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                : 'text-slate-600 dark:text-zinc-400'
            }`}
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onChangeMobileTab('preview')}
            className={`rounded-md py-1.5 text-xs font-medium transition ${
              mobileTab === 'preview'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                : 'text-slate-600 dark:text-zinc-400'
            }`}
          >
            Preview
          </button>
        </div>
      </div>
    </header>
  )
}
