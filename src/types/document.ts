export type DocType = 'invoice' | 'receipt'

export type CurrencyCode = 'BDT' | 'USD' | 'EUR' | 'GBP'

export type PresetId = 'general' | 'freelance' | 'tutoring'

export type MobileChannelType = 'Personal' | 'Merchant' | 'Agent'

export interface SenderProfile {
  name: string
  address: string
  phone: string
  email: string
  website: string
  logoDataUrl: string
}

export interface ClientInfo {
  id?: string
  name: string
  company: string
  email: string
  phone: string
  address: string
}

export interface LineItem {
  id: string
  description: string
  qty: number
  unit: string
  rate: number
}

export interface ColumnVisibility {
  showQty: boolean
  showRate: boolean
  showUnit: boolean
}

export interface DiscountConfig {
  enabled: boolean
  type: 'flat' | 'percent'
  value: number
}

export interface TaxConfig {
  enabled: boolean
  label: string
  rate: number
}

export interface DepositConfig {
  enabled: boolean
  amount: number
}

export interface PaymentInfo {
  bankName: string
  accountName: string
  accountNumber: string
  branchRouting: string
  bkashNumber: string
  bkashType: MobileChannelType
  nagadNumber: string
  nagadType: MobileChannelType
  payoneerOrLink: string
  otherInstructions: string
}

export interface SignatureConfig {
  enabled: boolean
  mode: 'text' | 'draw'
  typedName: string
  subtitle: string
  drawnDataUrl: string
}

export interface DocumentData {
  id: string
  type: DocType
  number: string
  accentColor: string
  currency: CurrencyCode
  issueDate: string
  dueDate: string
  paymentTerms: string
  paymentDate: string
  paymentMethod: string
  billingPeriod: string
  client: ClientInfo
  items: LineItem[]
  columns: ColumnVisibility
  discount: DiscountConfig
  tax: TaxConfig
  deposit: DepositConfig
  paymentInfo: PaymentInfo
  notes: string
  signature: SignatureConfig
  updatedAt: string
}

export interface DocCounters {
  invoice: number
  receipt: number
}

export interface AppBackup {
  version: 1
  exportedAt: string
  sender: SenderProfile
  defaultPaymentInfo: PaymentInfo
  savedClients: ClientInfo[]
  history: DocumentData[]
  counters: DocCounters
}
