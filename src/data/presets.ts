import {
  ClientInfo,
  DocType,
  DocumentData,
  LineItem,
  PaymentInfo,
  PresetId,
  SenderProfile,
} from '../types/document'
import {
  computeDueDate,
  createId,
  formatDocNumber,
  getCurrentYearMonth,
  getTodayIso,
} from '../utils/format'

export const ACCENT_PRESETS: Array<{ name: string; hex: string }> = [
  { name: 'Slate Black', hex: '#0f172a' },
  { name: 'Royal Blue', hex: '#2563eb' },
  { name: 'Emerald', hex: '#059669' },
  { name: 'Coral', hex: '#e14d43' },
  { name: 'Deep Indigo', hex: '#4f46e5' },
]

export const PAYMENT_TERMS_OPTIONS = [
  'Due on Receipt',
  'Net 7',
  'Net 15',
  'Net 30',
  'Custom',
] as const

export const PAYMENT_METHOD_OPTIONS = [
  'Bank Transfer',
  'bKash',
  'Nagad',
  'Cash',
  'Payoneer',
  'Stripe',
  'Card',
] as const

export const EMPTY_SENDER: SenderProfile = {
  name: '',
  address: '',
  phone: '',
  email: '',
  website: '',
  logoDataUrl: '',
}

export const EMPTY_CLIENT: ClientInfo = {
  name: '',
  company: '',
  email: '',
  phone: '',
  address: '',
}

export const EMPTY_PAYMENT_INFO: PaymentInfo = {
  bankName: '',
  accountName: '',
  accountNumber: '',
  branchRouting: '',
  bkashNumber: '',
  bkashType: 'Personal',
  nagadNumber: '',
  nagadType: 'Personal',
  payoneerOrLink: '',
  otherInstructions: '',
}

export function createEmptyLineItem(partial?: Partial<LineItem>): LineItem {
  return {
    id: createId(),
    description: partial?.description ?? '',
    qty: partial?.qty ?? 1,
    unit: partial?.unit ?? '',
    rate: partial?.rate ?? 0,
  }
}

export function createFreshDocument(
  type: DocType,
  seq: number,
  defaultPaymentInfo: PaymentInfo,
  accentColor = '#0f172a',
  currency: DocumentData['currency'] = 'BDT',
): DocumentData {
  const issueDate = getTodayIso()
  const paymentTerms = 'Net 7'
  return {
    id: createId(),
    type,
    number: formatDocNumber(type, seq),
    accentColor,
    currency,
    issueDate,
    dueDate: computeDueDate(issueDate, paymentTerms),
    paymentTerms,
    paymentDate: issueDate,
    paymentMethod: 'Bank Transfer',
    billingPeriod: '',
    client: { ...EMPTY_CLIENT },
    items: [createEmptyLineItem()],
    columns: {
      showQty: true,
      showRate: true,
      showUnit: false,
    },
    discount: {
      enabled: false,
      type: 'percent',
      value: 0,
    },
    tax: {
      enabled: false,
      label: 'VAT',
      rate: 0,
    },
    deposit: {
      enabled: false,
      amount: 0,
    },
    paymentInfo: { ...defaultPaymentInfo },
    notes: 'Thank you for your business!',
    signature: {
      enabled: false,
      mode: 'text',
      typedName: '',
      subtitle: '',
      drawnDataUrl: '',
    },
    updatedAt: new Date().toISOString(),
  }
}

export function createStarterDocument(
  defaultPaymentInfo: PaymentInfo,
): DocumentData {
  const doc = createFreshDocument('invoice', 1, defaultPaymentInfo, '#0f172a', 'BDT')
  doc.client = {
    name: '',
    company: '',
    email: '',
    phone: '',
    address: '',
  }
  doc.items = [
    createEmptyLineItem({
      description: 'Consulting / Service Fee',
      qty: 1,
      unit: 'hrs',
      rate: 0,
    }),
  ]
  return doc
}

export const PRESET_META: Array<{ id: PresetId; label: string; hint: string }> = [
  { id: 'general', label: 'General', hint: 'Standard itemized layout' },
  { id: 'freelance', label: 'Freelance', hint: 'Milestones + deposit deduction' },
  { id: 'tutoring', label: 'Tutoring', hint: 'Monthly billing + sessions' },
]

export function applyPreset(current: DocumentData, presetId: PresetId): DocumentData {
  const base: DocumentData = {
    ...current,
    updatedAt: new Date().toISOString(),
  }

  if (presetId === 'general') {
    return {
      ...base,
      billingPeriod: '',
      columns: { showQty: true, showRate: true, showUnit: false },
      items: [
        createEmptyLineItem({ description: 'Product or service description', qty: 1, unit: 'pcs', rate: 0 }),
      ],
      discount: { ...current.discount, enabled: false },
      deposit: { ...current.deposit, enabled: false, amount: 0 },
      notes: 'Thank you for your business!',
    }
  }

  if (presetId === 'freelance') {
    return {
      ...base,
      billingPeriod: '',
      columns: { showQty: true, showRate: true, showUnit: true },
      items: [
        createEmptyLineItem({ description: 'Discovery & UI/UX Design', qty: 1, unit: 'milestone', rate: 15000 }),
        createEmptyLineItem({ description: 'Frontend Development & Integration', qty: 1, unit: 'milestone', rate: 25000 }),
        createEmptyLineItem({ description: 'Revisions & Final Handoff', qty: 4, unit: 'hrs', rate: 1200 }),
      ],
      discount: { ...current.discount, enabled: false },
      deposit: { enabled: true, amount: 15000 },
      notes: 'Payment due within 7 days. Thank you for working with me!',
    }
  }

  // tutoring
  return {
    ...base,
    billingPeriod: getCurrentYearMonth(),
    columns: { showQty: true, showRate: true, showUnit: true },
    items: [
      createEmptyLineItem({ description: 'Mathematics — Weekly 1-on-1 Sessions', qty: 8, unit: 'sessions', rate: 800 }),
      createEmptyLineItem({ description: 'Physics — Exam Prep & Review', qty: 4, unit: 'sessions', rate: 800 }),
    ],
    discount: { ...current.discount, enabled: false },
    deposit: { ...current.deposit, enabled: false, amount: 0 },
    notes: 'Monthly tuition fee. Thank you!',
  }
}
