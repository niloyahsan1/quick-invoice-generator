import { useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  FilePlus2,
  GripVertical,
  ImagePlus,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import {
  ClientInfo,
  CurrencyCode,
  DocumentData,
  LineItem,
  MobileChannelType,
  PaymentInfo,
  PresetId,
  SenderProfile,
} from '../types/document'
import {
  ACCENT_PRESETS,
  PAYMENT_METHOD_OPTIONS,
  PAYMENT_TERMS_OPTIONS,
  PRESET_META,
  createEmptyLineItem,
} from '../data/presets'
import {
  CURRENCY_LIST,
  calculateTotals,
  computeDueDate,
  formatCurrency,
  getLineTotal,
} from '../utils/format'
import { processLogoFile } from '../utils/storage'
import { SignaturePad } from './SignaturePad'

interface EditorPanelProps {
  doc: DocumentData
  sender: SenderProfile
  savedClients: ClientInfo[]
  onUpdateDoc: (updater: (prev: DocumentData) => DocumentData) => void
  onUpdateSender: (updater: (prev: SenderProfile) => SenderProfile) => void
  onUpdatePaymentInfo: (updater: (prev: PaymentInfo) => PaymentInfo) => void
  onApplyPreset: (presetId: PresetId) => void
  onNewDocument: () => void
  onRequestReset: () => void
  onAutoNextNumber: () => void
  onSaveClient: () => void
  onSelectClient: (client: ClientInfo) => void
  onDeleteClient: (index: number) => void
  onNotify: (text: string, kind?: 'success' | 'info' | 'error') => void
  hiddenOnMobile: boolean
}

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200/70 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 dark:focus:ring-zinc-700/60'

const labelClass =
  'mb-1 block text-[11px] font-medium text-slate-600 dark:text-zinc-400'

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
        checked ? 'bg-slate-900 dark:bg-zinc-100' : 'bg-slate-200 dark:bg-zinc-700'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform dark:bg-zinc-900 ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

function SectionCard({
  title,
  badge,
  defaultOpen = true,
  collapsible = false,
  forceOpenKey,
  rightAction,
  children,
}: {
  title: string
  badge?: string
  defaultOpen?: boolean
  collapsible?: boolean
  forceOpenKey?: string
  rightAction?: React.ReactNode
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [prevKey, setPrevKey] = useState(forceOpenKey)

  if (forceOpenKey !== undefined && forceOpenKey !== prevKey) {
    setPrevKey(forceOpenKey)
    setOpen(defaultOpen)
  }

  return (
    <section className="rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        {collapsible ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <h2 className="truncate text-xs font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
              {title}
            </h2>
            {badge && (
              <span className="truncate rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-zinc-800 dark:text-zinc-400">
                {badge}
              </span>
            )}
            <span className="ml-auto text-slate-400">
              {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </span>
          </button>
        ) : (
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-xs font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
              {title}
            </h2>
            {badge && (
              <span className="truncate rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-zinc-800 dark:text-zinc-400">
                {badge}
              </span>
            )}
          </div>
        )}
        {rightAction && <div className="shrink-0">{rightAction}</div>}
      </div>
      {(!collapsible || open) && (
        <div className="border-t border-slate-100 px-4 py-3.5 dark:border-zinc-800/80">
          {children}
        </div>
      )}
    </section>
  )
}

export function EditorPanel({
  doc,
  sender,
  savedClients,
  onUpdateDoc,
  onUpdateSender,
  onUpdatePaymentInfo,
  onApplyPreset,
  onNewDocument,
  onRequestReset,
  onAutoNextNumber,
  onSaveClient,
  onSelectClient,
  onDeleteClient,
  onNotify,
  hiddenOnMobile,
}: EditorPanelProps) {
  const logoInputRef = useRef<HTMLInputElement | null>(null)
  const [draggingLogo, setDraggingLogo] = useState(false)
  const [clientMenuOpen, setClientMenuOpen] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [hexDraft, setHexDraft] = useState(doc.accentColor)

  // Keep hexDraft synced when preset swatch changes
  if (
    /^#[0-9a-fA-F]{6}$/.test(doc.accentColor) &&
    doc.accentColor.toLowerCase() !== hexDraft.toLowerCase() &&
    /^#[0-9a-fA-F]{6}$/.test(hexDraft)
  ) {
    setHexDraft(doc.accentColor)
  }

  const isReceipt = doc.type === 'receipt'
  const totals = calculateTotals(doc)

  const handleLogoFile = async (file: File) => {
    try {
      const dataUrl = await processLogoFile(file)
      onUpdateSender((prev) => ({ ...prev, logoDataUrl: dataUrl }))
      onNotify('Logo saved to browser storage')
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load logo', 'error')
    }
  }

  const updateLineItem = (id: string, patch: Partial<LineItem>) => {
    onUpdateDoc((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }))
  }

  const addLineItem = () => {
    onUpdateDoc((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        createEmptyLineItem({
          unit: prev.items[prev.items.length - 1]?.unit || '',
        }),
      ],
    }))
  }

  const removeLineItem = (id: string) => {
    onUpdateDoc((prev) => {
      if (prev.items.length <= 1) {
        return { ...prev, items: [createEmptyLineItem()] }
      }
      return { ...prev, items: prev.items.filter((item) => item.id !== id) }
    })
  }

  const moveLineItem = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= doc.items.length || fromIndex === toIndex) return
    onUpdateDoc((prev) => {
      const copy = [...prev.items]
      const [moved] = copy.splice(fromIndex, 1)
      copy.splice(toIndex, 0, moved)
      return { ...prev, items: copy }
    })
  }

  const handlePaymentTermsChange = (terms: string) => {
    onUpdateDoc((prev) => {
      const nextDue =
        terms === 'Custom' ? prev.dueDate : computeDueDate(prev.issueDate, terms) || prev.dueDate
      return { ...prev, paymentTerms: terms, dueDate: nextDue }
    })
  }

  const handleIssueDateChange = (issueDate: string) => {
    onUpdateDoc((prev) => {
      const nextDue =
        prev.paymentTerms === 'Custom'
          ? prev.dueDate
          : computeDueDate(issueDate, prev.paymentTerms) || prev.dueDate
      return { ...prev, issueDate, dueDate: nextDue }
    })
  }

  const isCustomPaymentMethod =
    doc.paymentMethod !== '' &&
    !PAYMENT_METHOD_OPTIONS.includes(
      doc.paymentMethod as (typeof PAYMENT_METHOD_OPTIONS)[number],
    )

  return (
    <aside
      className={`no-print thin-scroll w-full shrink-0 overflow-y-auto border-r border-slate-200/80 bg-slate-50/70 lg:w-[460px] xl:w-[500px] dark:border-zinc-800 dark:bg-zinc-950 ${
        hiddenOnMobile ? 'hidden lg:block' : 'block'
      }`}
    >
      <div className="space-y-4 p-4 pb-12">
        {/* Quick Preset Bar + New / Reset */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600 uppercase dark:text-zinc-400">
              <Sparkles className="h-3 w-3" />
              Quick Presets
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onNewDocument}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <FilePlus2 className="h-3 w-3" />
                New
              </button>
              <button
                type="button"
                onClick={onRequestReset}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {PRESET_META.map((preset) => (
              <button
                key={preset.id}
                type="button"
                title={preset.hint}
                onClick={() => onApplyPreset(preset.id)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-center text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Branding & Details */}
        <SectionCard title="Branding & Details">
          <div className="space-y-4">
            {/* Logo Upload */}
            <div>
              <span className={labelClass}>Business Logo (optional)</span>
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDraggingLogo(true)
                }}
                onDragLeave={() => setDraggingLogo(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDraggingLogo(false)
                  const file = e.dataTransfer.files?.[0]
                  if (file) void handleLogoFile(file)
                }}
                onClick={() => {
                  if (!sender.logoDataUrl) logoInputRef.current?.click()
                }}
                className={`flex items-center justify-between gap-3 rounded-lg border border-dashed px-3 py-2.5 transition ${
                  draggingLogo
                    ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/20'
                    : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 dark:border-zinc-700 dark:bg-zinc-950/50 dark:hover:border-zinc-500'
                } ${!sender.logoDataUrl ? 'cursor-pointer' : ''}`}
              >
                {sender.logoDataUrl ? (
                  <>
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-20 shrink-0 items-center justify-center rounded border border-slate-200 bg-white p-1">
                        <img
                          src={sender.logoDataUrl}
                          alt="Uploaded logo"
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <span className="truncate text-xs text-slate-600 dark:text-zinc-300">
                        Logo saved locally
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSender((prev) => ({ ...prev, logoDataUrl: '' }))
                        }
                        aria-label="Remove logo"
                        className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2.5 text-slate-500 dark:text-zinc-400">
                    <ImagePlus className="h-4 w-4 shrink-0" />
                    <div className="text-[11px] leading-snug">
                      <span className="font-medium text-slate-700 dark:text-zinc-200">
                        Click or drop logo here
                      </span>
                      <span className="block text-slate-400 dark:text-zinc-500">
                        PNG, JPG, SVG or WebP (stored in browser)
                      </span>
                    </div>
                  </div>
                )}
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void handleLogoFile(file)
                    e.target.value = ''
                  }}
                />
              </div>
            </div>

            {/* Accent Color + Currency */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.3fr_1fr]">
              <div>
                <span className={labelClass}>Accent Color</span>
                <div className="flex items-center gap-1.5">
                  {ACCENT_PRESETS.map((swatch) => {
                    const active =
                      doc.accentColor.toLowerCase() === swatch.hex.toLowerCase()
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={swatch.name}
                        aria-label={`Accent color ${swatch.name}`}
                        onClick={() => {
                          setHexDraft(swatch.hex)
                          onUpdateDoc((prev) => ({ ...prev, accentColor: swatch.hex }))
                        }}
                        className={`h-6 w-6 shrink-0 rounded-full transition ${
                          active
                            ? 'ring-2 ring-slate-900 ring-offset-2 dark:ring-zinc-100 dark:ring-offset-zinc-900'
                            : 'hover:scale-110'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    )
                  })}
                  <label
                    className="ml-1 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-slate-300 dark:border-zinc-600"
                    title="Custom color"
                  >
                    <input
                      type="color"
                      value={
                        /^#[0-9a-fA-F]{6}$/.test(doc.accentColor)
                          ? doc.accentColor
                          : '#0f172a'
                      }
                      onChange={(e) => {
                        setHexDraft(e.target.value)
                        onUpdateDoc((prev) => ({ ...prev, accentColor: e.target.value }))
                      }}
                      className="h-8 w-8 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  <input
                    type="text"
                    value={hexDraft}
                    maxLength={7}
                    aria-label="Custom hex color"
                    onChange={(e) => {
                      const val = e.target.value
                      setHexDraft(val)
                      if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                        onUpdateDoc((prev) => ({ ...prev, accentColor: val }))
                      }
                    }}
                    className="w-[70px] rounded-md border border-slate-200 bg-white px-1.5 py-1 font-mono text-[11px] text-slate-700 outline-none focus:border-slate-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="doc-currency" className={labelClass}>
                  Currency
                </label>
                <select
                  id="doc-currency"
                  value={doc.currency}
                  onChange={(e) =>
                    onUpdateDoc((prev) => ({
                      ...prev,
                      currency: e.target.value as CurrencyCode,
                    }))
                  }
                  className={inputClass}
                >
                  {CURRENCY_LIST.map((cur) => (
                    <option key={cur.code} value={cur.code}>
                      {cur.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Number & Billing Month */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="doc-number" className={labelClass}>
                  {isReceipt ? 'Receipt Number' : 'Invoice Number'}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="doc-number"
                    type="text"
                    value={doc.number}
                    onChange={(e) =>
                      onUpdateDoc((prev) => ({ ...prev, number: e.target.value }))
                    }
                    placeholder={isReceipt ? 'REC-2026-001' : 'INV-2026-001'}
                    className={`${inputClass} tabular-nums font-medium`}
                  />
                  <button
                    type="button"
                    onClick={onAutoNextNumber}
                    title="Auto-increment to next number"
                    aria-label="Auto-increment to next number"
                    className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="doc-billing-period" className={labelClass}>
                  Billing Month (optional)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    id="doc-billing-period"
                    type="month"
                    value={doc.billingPeriod}
                    onChange={(e) =>
                      onUpdateDoc((prev) => ({ ...prev, billingPeriod: e.target.value }))
                    }
                    className={inputClass}
                  />
                  {doc.billingPeriod && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDoc((prev) => ({ ...prev, billingPeriod: '' }))
                      }
                      aria-label="Clear billing month"
                      className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Conditional Invoice vs Receipt Dates */}
            {isReceipt ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="doc-payment-date" className={labelClass}>
                    Payment Date
                  </label>
                  <input
                    id="doc-payment-date"
                    type="date"
                    value={doc.paymentDate}
                    onChange={(e) =>
                      onUpdateDoc((prev) => ({ ...prev, paymentDate: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="doc-payment-method" className={labelClass}>
                    Payment Method
                  </label>
                  <select
                    id="doc-payment-method"
                    value={
                      isCustomPaymentMethod ? '__custom__' : doc.paymentMethod
                    }
                    onChange={(e) => {
                      const val = e.target.value
                      onUpdateDoc((prev) => ({
                        ...prev,
                        paymentMethod: val === '__custom__' ? 'Other' : val,
                      }))
                    }}
                    className={inputClass}
                  >
                    {PAYMENT_METHOD_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                    <option value="__custom__">Other...</option>
                  </select>
                  {isCustomPaymentMethod && (
                    <input
                      type="text"
                      value={doc.paymentMethod}
                      onChange={(e) =>
                        onUpdateDoc((prev) => ({ ...prev, paymentMethod: e.target.value }))
                      }
                      placeholder="Specify method"
                      className={`${inputClass} mt-1.5`}
                    />
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="doc-issue-date" className={labelClass}>
                    Issue Date
                  </label>
                  <input
                    id="doc-issue-date"
                    type="date"
                    value={doc.issueDate}
                    onChange={(e) => handleIssueDateChange(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="doc-terms" className={labelClass}>
                    Payment Terms
                  </label>
                  <select
                    id="doc-terms"
                    value={doc.paymentTerms}
                    onChange={(e) => handlePaymentTermsChange(e.target.value)}
                    className={inputClass}
                  >
                    {PAYMENT_TERMS_OPTIONS.map((term) => (
                      <option key={term} value={term}>
                        {term}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="doc-due-date" className={labelClass}>
                    Due Date
                  </label>
                  <input
                    id="doc-due-date"
                    type="date"
                    value={doc.dueDate}
                    onChange={(e) =>
                      onUpdateDoc((prev) => ({
                        ...prev,
                        dueDate: e.target.value,
                        paymentTerms: 'Custom',
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </div>
        </SectionCard>

        {/* From (Your Details) */}
        <SectionCard
          title="From (Your Details)"
          badge={sender.name.trim() ? sender.name.trim() : 'Saved permanently'}
          collapsible
          defaultOpen={!sender.name.trim()}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="sender-name" className={labelClass}>
                Business / Personal Name
              </label>
              <input
                id="sender-name"
                type="text"
                value={sender.name}
                onChange={(e) =>
                  onUpdateSender((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. Studio Niloy / Alex Rahman"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="sender-email" className={labelClass}>
                Email
              </label>
              <input
                id="sender-email"
                type="email"
                value={sender.email}
                onChange={(e) =>
                  onUpdateSender((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="hello@example.com"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="sender-phone" className={labelClass}>
                Phone
              </label>
              <input
                id="sender-phone"
                type="tel"
                value={sender.phone}
                onChange={(e) =>
                  onUpdateSender((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="+880 17XX-XXXXXX"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="sender-website" className={labelClass}>
                Website / Social
              </label>
              <input
                id="sender-website"
                type="text"
                value={sender.website}
                onChange={(e) =>
                  onUpdateSender((prev) => ({ ...prev, website: e.target.value }))
                }
                placeholder="https://yoursite.com"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="sender-address" className={labelClass}>
                Address / City
              </label>
              <textarea
                id="sender-address"
                rows={2}
                value={sender.address}
                onChange={(e) =>
                  onUpdateSender((prev) => ({ ...prev, address: e.target.value }))
                }
                placeholder="Dhanmondi, Dhaka 1209, Bangladesh"
                className={`${inputClass} resize-none`}
              />
            </div>
          </div>
        </SectionCard>

        {/* Bill To / Received From */}
        <SectionCard
          title={isReceipt ? 'Received From (Client)' : 'Bill To (Client)'}
          rightAction={
            <div className="relative flex items-center gap-1.5">
              {savedClients.length > 0 && (
                <button
                  type="button"
                  onClick={() => setClientMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  <Users className="h-3 w-3" />
                  Saved ({savedClients.length})
                </button>
              )}
              <button
                type="button"
                onClick={onSaveClient}
                title="Save client to quick-fill list"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <UserPlus className="h-3 w-3" />
                Save
              </button>

              {clientMenuOpen && savedClients.length > 0 && (
                <div className="absolute top-8 right-0 z-20 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
                  <div className="flex items-center justify-between px-2 py-1">
                    <span className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                      Quick-Fill Client
                    </span>
                    <button
                      type="button"
                      onClick={() => setClientMenuOpen(false)}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <ul className="max-h-48 overflow-y-auto">
                    {savedClients.map((client, idx) => (
                      <li
                        key={client.id || `${client.name}-${idx}`}
                        className="flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectClient(client)
                            setClientMenuOpen(false)
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-xs font-medium text-slate-800 dark:text-zinc-100">
                            {client.name || client.company}
                          </p>
                          {(client.company && client.name) || client.email ? (
                            <p className="truncate text-[10.5px] text-slate-500 dark:text-zinc-400">
                              {[client.company, client.email].filter(Boolean).join(' • ')}
                            </p>
                          ) : null}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteClient(idx)}
                          aria-label="Delete saved client"
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="client-name" className={labelClass}>
                Client Name
              </label>
              <input
                id="client-name"
                type="text"
                value={doc.client.name}
                onChange={(e) =>
                  onUpdateDoc((prev) => ({
                    ...prev,
                    client: { ...prev.client, name: e.target.value },
                  }))
                }
                placeholder="e.g. Sarah Ahmed"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="client-company" className={labelClass}>
                Company / Org (optional)
              </label>
              <input
                id="client-company"
                type="text"
                value={doc.client.company}
                onChange={(e) =>
                  onUpdateDoc((prev) => ({
                    ...prev,
                    client: { ...prev.client, company: e.target.value },
                  }))
                }
                placeholder="e.g. Acme Corp"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="client-email" className={labelClass}>
                Email
              </label>
              <input
                id="client-email"
                type="email"
                value={doc.client.email}
                onChange={(e) =>
                  onUpdateDoc((prev) => ({
                    ...prev,
                    client: { ...prev.client, email: e.target.value },
                  }))
                }
                placeholder="client@company.com"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="client-phone" className={labelClass}>
                Phone
              </label>
              <input
                id="client-phone"
                type="tel"
                value={doc.client.phone}
                onChange={(e) =>
                  onUpdateDoc((prev) => ({
                    ...prev,
                    client: { ...prev.client, phone: e.target.value },
                  }))
                }
                placeholder="+880 1XXX-XXXXXX"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="client-address" className={labelClass}>
                Address (optional)
              </label>
              <textarea
                id="client-address"
                rows={2}
                value={doc.client.address}
                onChange={(e) =>
                  onUpdateDoc((prev) => ({
                    ...prev,
                    client: { ...prev.client, address: e.target.value },
                  }))
                }
                placeholder="Client street address, city"
                className={`${inputClass} resize-none`}
              />
            </div>
          </div>
        </SectionCard>

        {/* Line Items */}
        <SectionCard
          title="Line Items"
          rightAction={
            <div className="flex items-center gap-1">
              {(
                [
                  { key: 'showQty', label: 'Qty' },
                  { key: 'showUnit', label: 'Unit' },
                  { key: 'showRate', label: 'Rate' },
                ] as const
              ).map((col) => {
                const active = doc.columns[col.key]
                return (
                  <button
                    key={col.key}
                    type="button"
                    onClick={() =>
                      onUpdateDoc((prev) => ({
                        ...prev,
                        columns: {
                          ...prev.columns,
                          [col.key]: !prev.columns[col.key],
                        },
                      }))
                    }
                    className={`rounded-md border px-2 py-0.5 text-[10.5px] font-medium transition ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
                    }`}
                  >
                    {col.label}
                  </button>
                )
              })}
            </div>
          }
        >
          <div className="space-y-2.5">
            {doc.items.map((item, idx) => {
              const lineTotal = getLineTotal(item, doc.columns.showQty)
              const isDropTarget = dragOverIndex === idx && dragIndex !== idx
              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragOverIndex(idx)
                  }}
                  onDragLeave={() => setDragOverIndex(null)}
                  onDrop={() => {
                    if (dragIndex !== null) moveLineItem(dragIndex, idx)
                    setDragIndex(null)
                    setDragOverIndex(null)
                  }}
                  onDragEnd={() => {
                    setDragIndex(null)
                    setDragOverIndex(null)
                  }}
                  className={`rounded-lg border p-2.5 transition ${
                    isDropTarget
                      ? 'border-blue-400 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20'
                      : 'border-slate-200 bg-slate-50/60 dark:border-zinc-800 dark:bg-zinc-950/50'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <div
                      title="Drag to reorder"
                      className="mt-1.5 cursor-grab text-slate-400 active:cursor-grabbing dark:text-zinc-500"
                    >
                      <GripVertical className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          updateLineItem(item.id, { description: e.target.value })
                        }
                        placeholder="Item or service description"
                        aria-label={`Item ${idx + 1} description`}
                        className={inputClass}
                      />

                      <div className="flex flex-wrap items-end gap-2">
                        {doc.columns.showQty && (
                          <div className="w-[74px]">
                            <label className={labelClass}>Qty</label>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={item.qty}
                              onChange={(e) =>
                                updateLineItem(item.id, {
                                  qty: parseFloat(e.target.value) || 0,
                                })
                              }
                              className={`${inputClass} tabular-nums`}
                            />
                          </div>
                        )}

                        {doc.columns.showUnit && (
                          <div className="w-[88px]">
                            <label className={labelClass}>Unit</label>
                            <input
                              type="text"
                              value={item.unit}
                              onChange={(e) =>
                                updateLineItem(item.id, { unit: e.target.value })
                              }
                              placeholder="hrs / pcs"
                              className={inputClass}
                            />
                          </div>
                        )}

                        <div className="min-w-[100px] flex-1">
                          <label className={labelClass}>
                            {doc.columns.showQty ? 'Unit Price / Rate' : 'Amount'}
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={item.rate === 0 ? '' : item.rate}
                            placeholder="0.00"
                            onChange={(e) =>
                              updateLineItem(item.id, {
                                rate: parseFloat(e.target.value) || 0,
                              })
                            }
                            className={`${inputClass} tabular-nums`}
                          />
                        </div>

                        <div className="ml-auto flex flex-col items-end pb-1">
                          <span className="text-[10px] font-medium text-slate-400">
                            Total
                          </span>
                          <span className="text-xs font-semibold text-slate-900 tabular-nums dark:text-zinc-100">
                            {formatCurrency(lineTotal, doc.currency)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveLineItem(idx, idx - 1)}
                        aria-label="Move item up"
                        className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === doc.items.length - 1}
                        onClick={() => moveLineItem(idx, idx + 1)}
                        aria-label="Move item down"
                        className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeLineItem(item.id)}
                        aria-label="Remove item"
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}

            <button
              type="button"
              onClick={addLineItem}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white py-2 text-xs font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Line Item
            </button>
          </div>
        </SectionCard>

        {/* Adjustments & Totals */}
        <SectionCard title="Adjustments & Totals">
          <div className="space-y-3">
            {/* Discount */}
            <div className="space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-800 dark:text-zinc-200">
                  Discount
                </span>
                <ToggleSwitch
                  checked={doc.discount.enabled}
                  label="Toggle discount"
                  onChange={(enabled) =>
                    onUpdateDoc((prev) => ({
                      ...prev,
                      discount: { ...prev.discount, enabled },
                    }))
                  }
                />
              </div>
              {doc.discount.enabled && (
                <div className="flex items-center gap-2 pt-1">
                  <div className="flex shrink-0 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-900">
                    {(['percent', 'flat'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() =>
                          onUpdateDoc((prev) => ({
                            ...prev,
                            discount: { ...prev.discount, type: mode },
                          }))
                        }
                        className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                          doc.discount.type === mode
                            ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                            : 'text-slate-600 dark:text-zinc-400'
                        }`}
                      >
                        {mode === 'percent' ? '%' : 'Flat'}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={doc.discount.value === 0 ? '' : doc.discount.value}
                    placeholder="0"
                    onChange={(e) =>
                      onUpdateDoc((prev) => ({
                        ...prev,
                        discount: {
                          ...prev.discount,
                          value: parseFloat(e.target.value) || 0,
                        },
                      }))
                    }
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
              )}
            </div>

            {/* Tax / VAT */}
            <div className="space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-800 dark:text-zinc-200">
                  Tax / VAT
                </span>
                <ToggleSwitch
                  checked={doc.tax.enabled}
                  label="Toggle tax"
                  onChange={(enabled) =>
                    onUpdateDoc((prev) => ({
                      ...prev,
                      tax: { ...prev.tax, enabled },
                    }))
                  }
                />
              </div>
              {doc.tax.enabled && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <input
                    type="text"
                    value={doc.tax.label}
                    placeholder="VAT / Tax / GST"
                    onChange={(e) =>
                      onUpdateDoc((prev) => ({
                        ...prev,
                        tax: { ...prev.tax, label: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={doc.tax.rate === 0 ? '' : doc.tax.rate}
                      placeholder="0"
                      onChange={(e) =>
                        onUpdateDoc((prev) => ({
                          ...prev,
                          tax: {
                            ...prev.tax,
                            rate: parseFloat(e.target.value) || 0,
                          },
                        }))
                      }
                      className={`${inputClass} pr-7 tabular-nums`}
                    />
                    <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-slate-400">
                      %
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Advance / Deposit Paid */}
            <div className="space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-800 dark:text-zinc-200">
                  Advance / Deposit Paid
                </span>
                <ToggleSwitch
                  checked={doc.deposit.enabled}
                  label="Toggle advance deposit"
                  onChange={(enabled) =>
                    onUpdateDoc((prev) => ({
                      ...prev,
                      deposit: { ...prev.deposit, enabled },
                    }))
                  }
                />
              </div>
              {doc.deposit.enabled && (
                <div className="pt-1">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={doc.deposit.amount === 0 ? '' : doc.deposit.amount}
                    placeholder="0.00"
                    onChange={(e) =>
                      onUpdateDoc((prev) => ({
                        ...prev,
                        deposit: {
                          ...prev.deposit,
                          amount: parseFloat(e.target.value) || 0,
                        },
                      }))
                    }
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
              )}
            </div>

            {/* Mini Summary */}
            <div className="space-y-1.5 rounded-lg bg-slate-100/80 px-3 py-2.5 text-xs dark:bg-zinc-800/70">
              <div className="flex justify-between text-slate-600 dark:text-zinc-400">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-slate-900 dark:text-zinc-100">
                  {formatCurrency(totals.subtotal, doc.currency)}
                </span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Discount</span>
                  <span className="tabular-nums">
                    -{formatCurrency(totals.discountAmount, doc.currency)}
                  </span>
                </div>
              )}
              {totals.taxAmount > 0 && (
                <div className="flex justify-between text-slate-600 dark:text-zinc-400">
                  <span>
                    {doc.tax.label.trim() || 'Tax'} ({doc.tax.rate}%)
                  </span>
                  <span className="tabular-nums">
                    {formatCurrency(totals.taxAmount, doc.currency)}
                  </span>
                </div>
              )}
              {totals.depositAmount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Deposit Paid</span>
                  <span className="tabular-nums">
                    -{formatCurrency(totals.depositAmount, doc.currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-1.5 font-semibold text-slate-900 dark:border-zinc-700 dark:text-zinc-100">
                <span>
                  {isReceipt
                    ? 'Amount Paid'
                    : totals.depositAmount > 0
                      ? 'Balance Due'
                      : 'Total Due'}
                </span>
                <span className="tabular-nums">
                  {formatCurrency(
                    isReceipt ? totals.grandTotal : totals.balanceDue,
                    doc.currency,
                  )}
                </span>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* Payment Instructions */}
        <SectionCard
          title="Payment Instructions"
          badge="Auto-saved as default"
          collapsible
          defaultOpen={!isReceipt}
          forceOpenKey={doc.type}
        >
          <div className="space-y-3">
            {isReceipt && (
              <p className="rounded-md bg-slate-100 px-2.5 py-1.5 text-[11px] text-slate-600 dark:bg-zinc-800 dark:text-zinc-400">
                Payment Instructions are displayed on <strong>Invoices</strong>. Receipts show the Payment Method badge at the top instead.
              </p>
            )}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label htmlFor="pay-bank" className={labelClass}>
                  Bank Name
                </label>
                <input
                  id="pay-bank"
                  type="text"
                  value={doc.paymentInfo.bankName}
                  onChange={(e) =>
                    onUpdatePaymentInfo((prev) => ({ ...prev, bankName: e.target.value }))
                  }
                  placeholder="e.g. Dutch-Bangla Bank"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pay-acc-name" className={labelClass}>
                  Account Name
                </label>
                <input
                  id="pay-acc-name"
                  type="text"
                  value={doc.paymentInfo.accountName}
                  onChange={(e) =>
                    onUpdatePaymentInfo((prev) => ({
                      ...prev,
                      accountName: e.target.value,
                    }))
                  }
                  placeholder="Account holder name"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pay-acc-no" className={labelClass}>
                  Account Number
                </label>
                <input
                  id="pay-acc-no"
                  type="text"
                  value={doc.paymentInfo.accountNumber}
                  onChange={(e) =>
                    onUpdatePaymentInfo((prev) => ({
                      ...prev,
                      accountNumber: e.target.value,
                    }))
                  }
                  placeholder="123.456.7890"
                  className={`${inputClass} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="pay-routing" className={labelClass}>
                  Branch / Routing / SWIFT
                </label>
                <input
                  id="pay-routing"
                  type="text"
                  value={doc.paymentInfo.branchRouting}
                  onChange={(e) =>
                    onUpdatePaymentInfo((prev) => ({
                      ...prev,
                      branchRouting: e.target.value,
                    }))
                  }
                  placeholder="Branch / Routing no."
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1.5fr_1fr]">
              <div>
                <label htmlFor="pay-bkash" className={labelClass}>
                  bKash Number
                </label>
                <input
                  id="pay-bkash"
                  type="tel"
                  value={doc.paymentInfo.bkashNumber}
                  onChange={(e) =>
                    onUpdatePaymentInfo((prev) => ({
                      ...prev,
                      bkashNumber: e.target.value,
                    }))
                  }
                  placeholder="01XXXXXXXXX"
                  className={`${inputClass} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="pay-bkash-type" className={labelClass}>
                  bKash Type
                </label>
                <select
                  id="pay-bkash-type"
                  value={doc.paymentInfo.bkashType}
                  onChange={(e) =>
                    onUpdatePaymentInfo((prev) => ({
                      ...prev,
                      bkashType: e.target.value as MobileChannelType,
                    }))
                  }
                  className={inputClass}
                >
                  <option value="Personal">Personal</option>
                  <option value="Merchant">Merchant</option>
                  <option value="Agent">Agent</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1.5fr_1fr]">
              <div>
                <label htmlFor="pay-nagad" className={labelClass}>
                  Nagad Number
                </label>
                <input
                  id="pay-nagad"
                  type="tel"
                  value={doc.paymentInfo.nagadNumber}
                  onChange={(e) =>
                    onUpdatePaymentInfo((prev) => ({
                      ...prev,
                      nagadNumber: e.target.value,
                    }))
                  }
                  placeholder="01XXXXXXXXX"
                  className={`${inputClass} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="pay-nagad-type" className={labelClass}>
                  Nagad Type
                </label>
                <select
                  id="pay-nagad-type"
                  value={doc.paymentInfo.nagadType}
                  onChange={(e) =>
                    onUpdatePaymentInfo((prev) => ({
                      ...prev,
                      nagadType: e.target.value as MobileChannelType,
                    }))
                  }
                  className={inputClass}
                >
                  <option value="Personal">Personal</option>
                  <option value="Merchant">Merchant</option>
                  <option value="Agent">Agent</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="pay-link" className={labelClass}>
                Payoneer / Stripe / Payment Link
              </label>
              <input
                id="pay-link"
                type="text"
                value={doc.paymentInfo.payoneerOrLink}
                onChange={(e) =>
                  onUpdatePaymentInfo((prev) => ({
                    ...prev,
                    payoneerOrLink: e.target.value,
                  }))
                }
                placeholder="https://pay.stripe.com/... or Payoneer email"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="pay-other" className={labelClass}>
                Other Payment Note
              </label>
              <input
                id="pay-other"
                type="text"
                value={doc.paymentInfo.otherInstructions}
                onChange={(e) =>
                  onUpdatePaymentInfo((prev) => ({
                    ...prev,
                    otherInstructions: e.target.value,
                  }))
                }
                placeholder="e.g. Please include invoice number as reference"
                className={inputClass}
              />
            </div>
          </div>
        </SectionCard>

        {/* Notes & Signature */}
        <SectionCard title="Notes & Signature">
          <div className="space-y-4">
            <div>
              <label htmlFor="doc-notes" className={labelClass}>
                Notes &amp; Terms
              </label>
              <textarea
                id="doc-notes"
                rows={3}
                value={doc.notes}
                onChange={(e) =>
                  onUpdateDoc((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="Thank you for your business!"
                className={`${inputClass} resize-y`}
              />
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-zinc-800">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-800 dark:text-zinc-200">
                    Signature Line
                  </p>
                  <p className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                    Optional typed or hand-drawn signature
                  </p>
                </div>
                <ToggleSwitch
                  checked={doc.signature.enabled}
                  label="Toggle signature line"
                  onChange={(enabled) =>
                    onUpdateDoc((prev) => ({
                      ...prev,
                      signature: { ...prev.signature, enabled },
                    }))
                  }
                />
              </div>

              {doc.signature.enabled && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-zinc-700 dark:bg-zinc-800">
                    {(['text', 'draw'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() =>
                          onUpdateDoc((prev) => ({
                            ...prev,
                            signature: { ...prev.signature, mode },
                          }))
                        }
                        className={`rounded-md py-1 text-[11px] font-medium transition ${
                          doc.signature.mode === mode
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                            : 'text-slate-600 dark:text-zinc-400'
                        }`}
                      >
                        {mode === 'text' ? 'Typed Signature' : 'Draw Signature'}
                      </button>
                    ))}
                  </div>

                  {doc.signature.mode === 'text' ? (
                    <input
                      type="text"
                      value={doc.signature.typedName}
                      onChange={(e) =>
                        onUpdateDoc((prev) => ({
                          ...prev,
                          signature: { ...prev.signature, typedName: e.target.value },
                        }))
                      }
                      placeholder="Your full name"
                      className={inputClass}
                    />
                  ) : (
                    <SignaturePad
                      value={doc.signature.drawnDataUrl}
                      onChange={(drawnDataUrl) =>
                        onUpdateDoc((prev) => ({
                          ...prev,
                          signature: { ...prev.signature, drawnDataUrl },
                        }))
                      }
                    />
                  )}

                  <input
                    type="text"
                    value={doc.signature.subtitle}
                    onChange={(e) =>
                      onUpdateDoc((prev) => ({
                        ...prev,
                        signature: { ...prev.signature, subtitle: e.target.value },
                      }))
                    }
                    placeholder="Title / role (optional, e.g. Proprietor, Freelance Designer)"
                    className={inputClass}
                  />
                </div>
              )}
            </div>
          </div>
        </SectionCard>
      </div>
    </aside>
  )
}
