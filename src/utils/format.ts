import { CurrencyCode, DocType, DocumentData, LineItem } from '../types/document'

export const CURRENCIES: Record<CurrencyCode, { symbol: string; label: string; code: CurrencyCode }> = {
  BDT: { symbol: '৳', label: 'BDT (৳)', code: 'BDT' },
  USD: { symbol: '$', label: 'USD ($)', code: 'USD' },
  EUR: { symbol: '€', label: 'EUR (€)', code: 'EUR' },
  GBP: { symbol: '£', label: 'GBP (£)', code: 'GBP' },
}

export const CURRENCY_LIST: Array<{ symbol: string; label: string; code: CurrencyCode }> = [
  CURRENCIES.BDT,
  CURRENCIES.USD,
  CURRENCIES.EUR,
  CURRENCIES.GBP,
]

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const safe = Number.isFinite(amount) ? amount : 0
  const isNegative = safe < -0.0001
  const abs = Math.abs(safe)
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs)
  const symbol = CURRENCIES[currency].symbol
  return `${isNegative ? '-' : ''}${symbol}${formatted}`
}

export function getLineTotal(item: LineItem, showQty: boolean): number {
  const rate = Number.isFinite(item.rate) ? item.rate : 0
  if (!showQty) return rate
  const qty = Number.isFinite(item.qty) ? item.qty : 0
  return qty * rate
}

export interface DocumentTotals {
  subtotal: number
  discountAmount: number
  taxableSubtotal: number
  taxAmount: number
  grandTotal: number
  depositAmount: number
  balanceDue: number
}

export function calculateTotals(doc: DocumentData): DocumentTotals {
  const subtotal = doc.items.reduce(
    (sum, item) => sum + getLineTotal(item, doc.columns.showQty),
    0,
  )

  let discountAmount = 0
  if (doc.discount.enabled && doc.discount.value > 0) {
    discountAmount =
      doc.discount.type === 'percent'
        ? (subtotal * Math.min(doc.discount.value, 100)) / 100
        : doc.discount.value
    discountAmount = Math.min(discountAmount, subtotal)
  }

  const taxableSubtotal = Math.max(0, subtotal - discountAmount)

  let taxAmount = 0
  if (doc.tax.enabled && doc.tax.rate > 0) {
    taxAmount = (taxableSubtotal * doc.tax.rate) / 100
  }

  const grandTotal = taxableSubtotal + taxAmount

  const depositAmount =
    doc.deposit.enabled && doc.deposit.amount > 0
      ? Math.min(doc.deposit.amount, grandTotal)
      : 0

  const balanceDue = Math.max(0, grandTotal - depositAmount)

  return {
    subtotal,
    discountAmount,
    taxableSubtotal,
    taxAmount,
    grandTotal,
    depositAmount,
    balanceDue,
  }
}

export function getTodayIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getCurrentYearMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return ''
  const parts = isoDate.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate
  const date = new Date(parts[0], parts[1] - 1, parts[2])
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatBillingPeriod(ym: string): string {
  if (!ym) return ''
  const parts = ym.split('-').map(Number)
  if (parts.length !== 2 || parts.some(Number.isNaN)) return ym
  const date = new Date(parts[0], parts[1] - 1, 1)
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
}

export function advanceMonth(ym: string): string {
  const fallback = getCurrentYearMonth()
  const source = ym || fallback
  const parts = source.split('-').map(Number)
  if (parts.length !== 2 || parts.some(Number.isNaN)) return fallback
  const next = new Date(parts[0], parts[1], 1)
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`
}

export function computeDueDate(issueDate: string, paymentTerms: string): string {
  if (!issueDate) return ''
  let offset = -1
  if (paymentTerms === 'Due on Receipt') offset = 0
  else if (paymentTerms === 'Net 7') offset = 7
  else if (paymentTerms === 'Net 15') offset = 15
  else if (paymentTerms === 'Net 30') offset = 30
  if (offset < 0) return ''

  const parts = issueDate.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) return ''
  const date = new Date(parts[0], parts[1] - 1, parts[2])
  date.setDate(date.getDate() + offset)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatDocNumber(type: DocType, seq: number, year = new Date().getFullYear()): string {
  const prefix = type === 'invoice' ? 'INV' : 'REC'
  const safeSeq = Math.max(1, Math.floor(seq))
  return `${prefix}-${year}-${String(safeSeq).padStart(3, '0')}`
}

export function extractSeqNumber(docNumber: string): number | null {
  const match = docNumber.trim().match(/(\d+)$/)
  if (!match) return null
  const num = parseInt(match[1], 10)
  return Number.isFinite(num) ? num : null
}

function sanitizeFileSegment(raw: string): string {
  return raw
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/\s+/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
}

export function buildPdfFilename(doc: DocumentData): string {
  const rawNum = doc.number.trim() || formatDocNumber(doc.type, 1)
  const safeNum = sanitizeFileSegment(rawNum)
  const upperNum = safeNum.toUpperCase()
  const hasPrefix = upperNum.startsWith('INV') || upperNum.startsWith('REC')
  const typeLabel = doc.type === 'invoice' ? 'Invoice' : 'Receipt'

  const clientBase = doc.client.company.trim() || doc.client.name.trim()
  const safeClient = sanitizeFileSegment(clientBase)

  const parts: string[] = []
  if (!hasPrefix) parts.push(typeLabel)
  if (safeNum) parts.push(safeNum)
  if (safeClient) parts.push(safeClient)

  return parts.join('_') || `${typeLabel}_${getTodayIso()}`
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function hasAnyPaymentInfo(info: DocumentData['paymentInfo']): boolean {
  return Boolean(
    info.bankName.trim() ||
      info.accountName.trim() ||
      info.accountNumber.trim() ||
      info.branchRouting.trim() ||
      info.bkashNumber.trim() ||
      info.nagadNumber.trim() ||
      info.payoneerOrLink.trim() ||
      info.otherInstructions.trim(),
  )
}
