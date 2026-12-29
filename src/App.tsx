import { useCallback, useEffect, useState } from 'react'
import {
  AppBackup,
  ClientInfo,
  DocCounters,
  DocType,
  DocumentData,
  PaymentInfo,
  PresetId,
  SenderProfile,
} from './types/document'
import {
  applyPreset,
  createFreshDocument,
  createStarterDocument,
} from './data/presets'
import {
  advanceMonth,
  buildPdfFilename,
  createId,
  extractSeqNumber,
  formatDocNumber,
  getTodayIso,
} from './utils/format'
import {
  ThemeMode,
  exportBackupJson,
  loadCounters,
  loadDraft,
  loadHistory,
  loadPaymentDefaults,
  loadSavedClients,
  loadSender,
  loadTheme,
  parseBackupJson,
  saveCounters,
  saveDraft,
  saveHistory,
  savePaymentDefaults,
  saveSavedClients,
  saveSender,
  saveTheme,
} from './utils/storage'
import { Header } from './components/Header'
import { EditorPanel } from './components/EditorPanel'
import { PreviewPane } from './components/PreviewPane'
import { HistoryDrawer } from './components/HistoryDrawer'
import { ConfirmModal } from './components/ConfirmModal'
import { ToastMessage, ToastStack } from './components/Toast'

interface ConfirmState {
  title: string
  message: string
  confirmLabel: string
  destructive: boolean
  onConfirm: () => void
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme())
  const [sender, setSender] = useState<SenderProfile>(() => loadSender())
  const [defaultPaymentInfo, setDefaultPaymentInfo] = useState<PaymentInfo>(() =>
    loadPaymentDefaults(),
  )
  const [savedClients, setSavedClients] = useState<ClientInfo[]>(() => loadSavedClients())
  const [history, setHistory] = useState<DocumentData[]>(() => loadHistory())
  const [counters, setCounters] = useState<DocCounters>(() => loadCounters())
  const [doc, setDoc] = useState<DocumentData>(() => {
    const draft = loadDraft()
    if (draft) return draft
    return createStarterDocument(loadPaymentDefaults())
  })

  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const notify = useCallback(
    (text: string, kind: ToastMessage['kind'] = 'success') => {
      const id = createId()
      setToasts((prev) => [...prev.slice(-2), { id, text, kind }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 3000)
    },
    [],
  )

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Theme class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    saveTheme(theme)
  }, [theme])

  // Persist local state automatically
  useEffect(() => {
    saveSender(sender)
  }, [sender])

  useEffect(() => {
    savePaymentDefaults(defaultPaymentInfo)
  }, [defaultPaymentInfo])

  useEffect(() => {
    saveSavedClients(savedClients)
  }, [savedClients])

  useEffect(() => {
    saveHistory(history)
  }, [history])

  useEffect(() => {
    saveCounters(counters)
  }, [counters])

  useEffect(() => {
    saveDraft(doc)
  }, [doc])

  const updateDoc = useCallback((updater: (prev: DocumentData) => DocumentData) => {
    setDoc((prev) => {
      const next = updater(prev)
      return { ...next, updatedAt: new Date().toISOString() }
    })
  }, [])

  const updatePaymentInfo = useCallback(
    (updater: (prev: PaymentInfo) => PaymentInfo) => {
      setDoc((prev) => {
        const nextInfo = updater(prev.paymentInfo)
        setDefaultPaymentInfo(nextInfo)
        return {
          ...prev,
          paymentInfo: nextInfo,
          updatedAt: new Date().toISOString(),
        }
      })
    },
    [],
  )

  const handleChangeDocType = useCallback(
    (nextType: DocType) => {
      setDoc((prev) => {
        if (prev.type === nextType) return prev
        const autoPrefixOld = prev.type === 'invoice' ? 'INV-' : 'REC-'
        const shouldSwapNumber =
          !prev.number.trim() || prev.number.toUpperCase().startsWith(autoPrefixOld)
        return {
          ...prev,
          type: nextType,
          number: shouldSwapNumber
            ? formatDocNumber(nextType, counters[nextType])
            : prev.number,
          updatedAt: new Date().toISOString(),
        }
      })
    },
    [counters],
  )

  const handleApplyPreset = useCallback(
    (presetId: PresetId) => {
      setDoc((prev) => applyPreset(prev, presetId))
      const label =
        presetId === 'general'
          ? 'General'
          : presetId === 'freelance'
            ? 'Freelance'
            : 'Tutoring'
      notify(`Applied ${label} preset`, 'info')
    },
    [notify],
  )

  const upsertClientIfNamed = useCallback((client: ClientInfo) => {
    const key = (client.name.trim() || client.company.trim()).toLowerCase()
    if (!key) return
    setSavedClients((prev) => {
      const existingIdx = prev.findIndex(
        (c) => (c.name.trim() || c.company.trim()).toLowerCase() === key,
      )
      const entry: ClientInfo = {
        ...client,
        id: existingIdx >= 0 ? prev[existingIdx].id || createId() : createId(),
      }
      if (existingIdx >= 0) {
        const copy = [...prev]
        copy[existingIdx] = entry
        return copy
      }
      return [entry, ...prev].slice(0, 50)
    })
  }, [])

  const persistDocumentToHistory = useCallback(
    (target: DocumentData, showToast: boolean) => {
      const stamped: DocumentData = {
        ...target,
        updatedAt: new Date().toISOString(),
      }

      setHistory((prev) => {
        const idx = prev.findIndex((item) => item.id === stamped.id)
        if (idx >= 0) {
          const copy = [...prev]
          copy[idx] = stamped
          return copy
        }
        return [stamped, ...prev]
      })

      upsertClientIfNamed(stamped.client)

      const seq = extractSeqNumber(stamped.number)
      if (seq !== null) {
        setCounters((prev) => {
          if (seq >= prev[stamped.type]) {
            return { ...prev, [stamped.type]: seq + 1 }
          }
          return prev
        })
      }

      if (showToast) {
        notify(`Saved ${stamped.number || stamped.type} locally`)
      }
    },
    [notify, upsertClientIfNamed],
  )

  const handleSave = useCallback(() => {
    persistDocumentToHistory(doc, true)
  }, [doc, persistDocumentToHistory])

  const handleDownloadPdf = useCallback(() => {
    persistDocumentToHistory(doc, false)
    const originalTitle = document.title
    const pdfName = buildPdfFilename(doc)
    document.title = pdfName

    let restored = false
    const restore = () => {
      if (restored) return
      restored = true
      document.title = originalTitle
      window.removeEventListener('afterprint', restore)
    }

    window.addEventListener('afterprint', restore)
    window.setTimeout(() => {
      window.print()
      window.setTimeout(restore, 1500)
    }, 60)
  }, [doc, persistDocumentToHistory])

  const handleNewDocument = useCallback(() => {
    setDoc((prev) =>
      createFreshDocument(
        prev.type,
        counters[prev.type],
        defaultPaymentInfo,
        prev.accentColor,
        prev.currency,
      ),
    )
    notify(`Created ${formatDocNumber(doc.type, counters[doc.type])}`, 'info')
  }, [counters, defaultPaymentInfo, doc.type, notify])

  const handleRequestReset = useCallback(() => {
    setConfirmState({
      title: 'Reset current document?',
      message:
        'This will clear the current line items, client details, and notes. Your saved business profile, logo, and history will stay safe.',
      confirmLabel: 'Reset Document',
      destructive: true,
      onConfirm: () => {
        setConfirmState(null)
        setDoc((prev) =>
          createFreshDocument(
            prev.type,
            counters[prev.type],
            defaultPaymentInfo,
            prev.accentColor,
            prev.currency,
          ),
        )
        notify('Document cleared', 'info')
      },
    })
  }, [counters, defaultPaymentInfo, notify])

  const handleAutoNextNumber = useCallback(() => {
    setDoc((prev) => {
      const currentSeq = extractSeqNumber(prev.number)
      const nextSeq = Math.max(
        counters[prev.type],
        currentSeq !== null ? currentSeq + 1 : 1,
      )
      return {
        ...prev,
        number: formatDocNumber(prev.type, nextSeq),
        updatedAt: new Date().toISOString(),
      }
    })
  }, [counters])

  const handleSaveClient = useCallback(() => {
    if (!doc.client.name.trim() && !doc.client.company.trim()) {
      notify('Enter a client name or company first', 'info')
      return
    }
    upsertClientIfNamed(doc.client)
    notify('Client saved for quick-fill')
  }, [doc.client, notify, upsertClientIfNamed])

  const handleSelectClient = useCallback(
    (client: ClientInfo) => {
      updateDoc((prev) => ({ ...prev, client: { ...client } }))
      notify(`Loaded ${client.name || client.company}`, 'info')
    },
    [notify, updateDoc],
  )

  const handleDeleteClient = useCallback(
    (index: number) => {
      setSavedClients((prev) => prev.filter((_, i) => i !== index))
      notify('Removed saved client', 'info')
    },
    [notify],
  )

  const handleLoadFromHistory = useCallback(
    (item: DocumentData) => {
      setDoc({ ...item, updatedAt: new Date().toISOString() })
      setHistoryOpen(false)
      notify(`Loaded ${item.number}`, 'info')
    },
    [notify],
  )

  const handleCloneForNewMonth = useCallback(
    (item: DocumentData) => {
      const nextNum = formatDocNumber(item.type, counters[item.type])
      const today = getTodayIso()
      const cloned: DocumentData = {
        ...item,
        id: createId(),
        number: nextNum,
        issueDate: today,
        paymentDate: today,
        billingPeriod: item.billingPeriod ? advanceMonth(item.billingPeriod) : '',
        items: item.items.map((line) => ({ ...line, id: createId() })),
        updatedAt: new Date().toISOString(),
      }
      setDoc(cloned)
      setCounters((prev) => ({ ...prev, [item.type]: prev[item.type] + 1 }))
      setHistoryOpen(false)
      notify(`Cloned as ${nextNum}`, 'success')
    },
    [counters, notify],
  )

  const handleDeleteFromHistory = useCallback(
    (item: DocumentData) => {
      setConfirmState({
        title: `Delete ${item.number || item.type}?`,
        message: 'This removes the saved record from your local browser history.',
        confirmLabel: 'Delete',
        destructive: true,
        onConfirm: () => {
          setConfirmState(null)
          setHistory((prev) => prev.filter((h) => h.id !== item.id))
          notify('Document deleted', 'info')
        },
      })
    },
    [notify],
  )

  const handleExportBackup = useCallback(() => {
    const backup: AppBackup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      sender,
      defaultPaymentInfo,
      savedClients,
      history,
      counters,
    }
    exportBackupJson(backup)
    notify('Backup JSON exported')
  }, [counters, defaultPaymentInfo, history, notify, savedClients, sender])

  const handleImportBackupFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text()
        const backup = parseBackupJson(text)
        setConfirmState({
          title: 'Import backup file?',
          message: `Restore business profile, ${backup.savedClients.length} saved clients, and ${backup.history.length} documents? This will replace your current saved data.`,
          confirmLabel: 'Restore Backup',
          destructive: false,
          onConfirm: () => {
            setConfirmState(null)
            setSender(backup.sender)
            setDefaultPaymentInfo(backup.defaultPaymentInfo)
            setSavedClients(backup.savedClients)
            setHistory(backup.history)
            setCounters(backup.counters)
            notify('Backup restored successfully')
          },
        })
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Invalid backup file', 'error')
      }
    },
    [notify],
  )

  return (
    <div className="print-root flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:h-screen lg:overflow-hidden dark:bg-zinc-950 dark:text-zinc-100">
      <Header
        docType={doc.type}
        onChangeDocType={handleChangeDocType}
        historyCount={history.length}
        onOpenHistory={() => setHistoryOpen(true)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onSave={handleSave}
        onDownloadPdf={handleDownloadPdf}
        mobileTab={mobileTab}
        onChangeMobileTab={setMobileTab}
        accentColor={doc.accentColor}
      />

      <main className="print-root flex flex-1 flex-col lg:min-h-0 lg:flex-row lg:overflow-hidden">
        <EditorPanel
          doc={doc}
          sender={sender}
          savedClients={savedClients}
          onUpdateDoc={updateDoc}
          onUpdateSender={setSender}
          onUpdatePaymentInfo={updatePaymentInfo}
          onApplyPreset={handleApplyPreset}
          onNewDocument={handleNewDocument}
          onRequestReset={handleRequestReset}
          onAutoNextNumber={handleAutoNextNumber}
          onSaveClient={handleSaveClient}
          onSelectClient={handleSelectClient}
          onDeleteClient={handleDeleteClient}
          onNotify={notify}
          hiddenOnMobile={mobileTab !== 'edit'}
        />

        <PreviewPane
          doc={doc}
          sender={sender}
          onDownloadPdf={handleDownloadPdf}
          hiddenOnMobile={mobileTab !== 'preview'}
        />
      </main>

      <HistoryDrawer
        open={historyOpen}
        history={history}
        activeDocId={doc.id}
        onClose={() => setHistoryOpen(false)}
        onLoad={handleLoadFromHistory}
        onCloneForNewMonth={handleCloneForNewMonth}
        onDelete={handleDeleteFromHistory}
        onExportBackup={handleExportBackup}
        onImportBackupFile={handleImportBackupFile}
      />

      <ConfirmModal
        open={confirmState !== null}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
