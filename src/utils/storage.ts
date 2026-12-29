import {
  AppBackup,
  ClientInfo,
  DocCounters,
  DocumentData,
  PaymentInfo,
  SenderProfile,
} from '../types/document'
import { EMPTY_PAYMENT_INFO, EMPTY_SENDER } from '../data/presets'
import { getTodayIso } from './format'

const KEYS = {
  sender: 'qrg_sender',
  paymentDefaults: 'qrg_payment_defaults',
  clients: 'qrg_clients',
  history: 'qrg_history',
  counters: 'qrg_counters',
  draft: 'qrg_draft',
  theme: 'qrg_theme',
} as const

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function loadSender(): SenderProfile {
  const saved = readJson<Partial<SenderProfile>>(KEYS.sender, {})
  return { ...EMPTY_SENDER, ...saved }
}

export function saveSender(sender: SenderProfile): boolean {
  return writeJson(KEYS.sender, sender)
}

export function loadPaymentDefaults(): PaymentInfo {
  const saved = readJson<Partial<PaymentInfo>>(KEYS.paymentDefaults, {})
  return { ...EMPTY_PAYMENT_INFO, ...saved }
}

export function savePaymentDefaults(info: PaymentInfo): boolean {
  return writeJson(KEYS.paymentDefaults, info)
}

export function loadSavedClients(): ClientInfo[] {
  const saved = readJson<unknown>(KEYS.clients, [])
  return Array.isArray(saved) ? (saved as ClientInfo[]) : []
}

export function saveSavedClients(clients: ClientInfo[]): boolean {
  return writeJson(KEYS.clients, clients)
}

export function loadHistory(): DocumentData[] {
  const saved = readJson<unknown>(KEYS.history, [])
  return Array.isArray(saved) ? (saved as DocumentData[]) : []
}

export function saveHistory(history: DocumentData[]): boolean {
  return writeJson(KEYS.history, history)
}

export function loadCounters(): DocCounters {
  const saved = readJson<Partial<DocCounters>>(KEYS.counters, {})
  return {
    invoice: typeof saved.invoice === 'number' && saved.invoice >= 1 ? saved.invoice : 1,
    receipt: typeof saved.receipt === 'number' && saved.receipt >= 1 ? saved.receipt : 1,
  }
}

export function saveCounters(counters: DocCounters): boolean {
  return writeJson(KEYS.counters, counters)
}

export function loadDraft(): DocumentData | null {
  const saved = readJson<DocumentData | null>(KEYS.draft, null)
  if (!saved || typeof saved !== 'object' || !Array.isArray(saved.items)) return null
  return saved
}

export function saveDraft(doc: DocumentData): boolean {
  return writeJson(KEYS.draft, doc)
}

export type ThemeMode = 'light' | 'dark'

export function loadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(KEYS.theme)
    if (raw === 'dark' || raw === 'light') return raw
    return 'light'
  } catch {
    return 'light'
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(KEYS.theme, theme)
  } catch {
    // ignore storage errors
  }
}

export async function processLogoFile(file: File): Promise<string> {
  const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml', 'image/webp']
  if (!validTypes.includes(file.type)) {
    throw new Error('Please upload a PNG, JPG, SVG, or WebP image.')
  }
  const maxBytes = 5 * 1024 * 1024
  if (file.size > maxBytes) {
    throw new Error('Logo image must be smaller than 5 MB.')
  }

  if (file.type === 'image/svg+xml') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result)
        else reject(new Error('Could not read SVG file.'))
      }
      reader.onerror = () => reject(new Error('Failed to read SVG file.'))
      reader.readAsDataURL(file)
    })
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not read image file.'))
        return
      }
      const img = new Image()
      img.onload = () => {
        const maxWidth = 420
        const maxHeight = 200
        let { width, height } = img
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width)
          width = maxWidth
        }
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height)
          height = maxHeight
        }
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, width)
        canvas.height = Math.max(1, height)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(reader.result as string)
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/png'))
      }
      img.onerror = () => reject(new Error('Invalid image file.'))
      img.src = reader.result
    }
    reader.onerror = () => reject(new Error('Failed to read image file.'))
    reader.readAsDataURL(file)
  })
}

export function exportBackupJson(backup: AppBackup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `quick-invoice-backup-${getTodayIso()}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function parseBackupJson(text: string): AppBackup {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('The selected file is not valid JSON.')
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup format.')
  }
  const obj = parsed as Partial<AppBackup>
  if (!obj.sender || typeof obj.sender !== 'object') {
    throw new Error('Backup is missing sender profile.')
  }
  if (!Array.isArray(obj.history)) {
    throw new Error('Backup is missing document history.')
  }
  return {
    version: 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    sender: { ...EMPTY_SENDER, ...obj.sender },
    defaultPaymentInfo: { ...EMPTY_PAYMENT_INFO, ...(obj.defaultPaymentInfo ?? {}) },
    savedClients: Array.isArray(obj.savedClients) ? obj.savedClients : [],
    history: obj.history,
    counters: {
      invoice:
        obj.counters && typeof obj.counters.invoice === 'number' && obj.counters.invoice >= 1
          ? obj.counters.invoice
          : 1,
      receipt:
        obj.counters && typeof obj.counters.receipt === 'number' && obj.counters.receipt >= 1
          ? obj.counters.receipt
          : 1,
    },
  }
}
