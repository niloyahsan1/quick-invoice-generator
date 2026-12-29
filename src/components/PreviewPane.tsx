import { useEffect, useRef, useState } from 'react'
import { Maximize2, Minimize2, Printer } from 'lucide-react'
import { DocumentData, SenderProfile } from '../types/document'
import { PreviewSheet } from './PreviewSheet'

interface PreviewPaneProps {
  doc: DocumentData
  sender: SenderProfile
  onDownloadPdf: () => void
  hiddenOnMobile: boolean
}

const A4_WIDTH_PX = 794
const A4_HEIGHT_PX = 1123

export function PreviewPane({
  doc,
  sender,
  onDownloadPdf,
  hiddenOnMobile,
}: PreviewPaneProps) {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)
  const [zoomMode, setZoomMode] = useState<'fit' | 'actual'>('fit')
  const [scale, setScale] = useState(0.75)
  const [sheetHeight, setSheetHeight] = useState(A4_HEIGHT_PX)

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const updateScale = () => {
      const padding = 36
      const available = Math.max(280, stage.clientWidth - padding)
      const nextScale = zoomMode === 'fit' ? Math.min(1, available / A4_WIDTH_PX) : 1
      setScale(nextScale)
    }

    updateScale()
    const observer = new ResizeObserver(updateScale)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [zoomMode, hiddenOnMobile])

  useEffect(() => {
    const node = contentRef.current
    if (!node) return
    const updateHeight = () => {
      setSheetHeight(Math.max(A4_HEIGHT_PX, node.offsetHeight))
    }
    updateHeight()
    const observer = new ResizeObserver(updateHeight)
    observer.observe(node)
    return () => observer.disconnect()
  }, [doc, sender])

  return (
    <section
      className={`print-root preview-dots thin-scroll flex flex-1 flex-col overflow-auto bg-slate-100/90 dark:bg-zinc-950 ${
        hiddenOnMobile ? 'hidden lg:flex' : 'flex'
      }`}
    >
      {/* Top preview toolbar */}
      <div className="no-print sticky top-0 z-10 flex items-center justify-between border-b border-slate-200/70 bg-slate-100/85 px-4 py-2 backdrop-blur dark:border-zinc-800/80 dark:bg-zinc-950/85">
        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
          <span>Live A4 Preview • 210 × 297 mm</span>
          <span className="hidden text-slate-400 sm:inline dark:text-zinc-500">
            ({Math.round(scale * 100)}%)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoomMode((m) => (m === 'fit' ? 'actual' : 'fit'))}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {zoomMode === 'fit' ? (
              <>
                <Maximize2 className="h-3 w-3" />
                <span>100%</span>
              </>
            ) : (
              <>
                <Minimize2 className="h-3 w-3" />
                <span>Fit</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Printer className="h-3 w-3" />
            <span className="hidden sm:inline">Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Centered scaled A4 stage */}
      <div
        ref={stageRef}
        className="print-root flex flex-1 justify-center px-4 py-6 sm:py-8"
      >
        <div
          className="print-scale-box shrink-0"
          style={{
            width: `${Math.round(A4_WIDTH_PX * scale)}px`,
            height: `${Math.round(sheetHeight * scale)}px`,
          }}
        >
          <div
            ref={contentRef}
            className="print-unscale origin-top-left"
            style={{
              width: `${A4_WIDTH_PX}px`,
              transform: `scale(${scale})`,
            }}
          >
            <PreviewSheet doc={doc} sender={sender} />
          </div>
        </div>
      </div>
    </section>
  )
}
