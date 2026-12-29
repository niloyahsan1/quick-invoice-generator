import { DocumentData, SenderProfile } from '../types/document'
import {
  calculateTotals,
  formatBillingPeriod,
  formatCurrency,
  formatDisplayDate,
  getLineTotal,
  hasAnyPaymentInfo,
} from '../utils/format'

interface PreviewSheetProps {
  doc: DocumentData
  sender: SenderProfile
}

export function PreviewSheet({ doc, sender }: PreviewSheetProps) {
  const totals = calculateTotals(doc)
  const isReceipt = doc.type === 'receipt'
  const accent = /^#[0-9a-fA-F]{6}$/.test(doc.accentColor) ? doc.accentColor : '#0f172a'
  const accentSoftBg = `${accent}12`
  const accentSoftBorder = `${accent}28`

  const senderLines = [
    sender.address.trim(),
    [sender.phone.trim(), sender.email.trim()].filter(Boolean).join(' • '),
    sender.website.trim(),
  ].filter(Boolean)

  const hasClient = Boolean(
    doc.client.name.trim() ||
      doc.client.company.trim() ||
      doc.client.email.trim() ||
      doc.client.phone.trim() ||
      doc.client.address.trim(),
  )

  const showPaymentBox = !isReceipt && hasAnyPaymentInfo(doc.paymentInfo)
  const hasNotes = Boolean(doc.notes.trim())
  const showSignature =
    doc.signature.enabled &&
    ((doc.signature.mode === 'text' && Boolean(doc.signature.typedName.trim())) ||
      (doc.signature.mode === 'draw' && Boolean(doc.signature.drawnDataUrl)))

  const { showQty, showRate, showUnit } = doc.columns

  const metaRows: Array<{ label: string; value: string }> = isReceipt
    ? [
        ...(doc.paymentDate
          ? [{ label: 'Payment Date', value: formatDisplayDate(doc.paymentDate) }]
          : []),
        ...(doc.paymentMethod.trim()
          ? [{ label: 'Payment Method', value: doc.paymentMethod.trim() }]
          : []),
        ...(doc.billingPeriod
          ? [{ label: 'Billing Period', value: formatBillingPeriod(doc.billingPeriod) }]
          : []),
      ]
    : [
        ...(doc.issueDate
          ? [{ label: 'Issue Date', value: formatDisplayDate(doc.issueDate) }]
          : []),
        ...(doc.dueDate
          ? [{ label: 'Due Date', value: formatDisplayDate(doc.dueDate) }]
          : []),
        ...(doc.paymentTerms.trim()
          ? [{ label: 'Terms', value: doc.paymentTerms.trim() }]
          : []),
        ...(doc.billingPeriod
          ? [{ label: 'Billing Period', value: formatBillingPeriod(doc.billingPeriod) }]
          : []),
      ]

  const hasBankInfo = Boolean(
    doc.paymentInfo.bankName.trim() ||
      doc.paymentInfo.accountName.trim() ||
      doc.paymentInfo.accountNumber.trim() ||
      doc.paymentInfo.branchRouting.trim(),
  )

  const finalLabel = isReceipt
    ? 'Amount Paid'
    : totals.depositAmount > 0
      ? 'Balance Due'
      : 'Total Due'

  const finalAmount = isReceipt ? totals.grandTotal : totals.balanceDue

  const visibleItems = doc.items.filter(
    (item) => item.description.trim() !== '' || item.rate > 0,
  )

  return (
    <article
      className="print-sheet relative flex w-[794px] min-h-[1123px] flex-col bg-white text-slate-900 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.18)] ring-1 ring-slate-200/80"
      style={{ colorScheme: 'light' }}
    >
      {/* Top accent bar */}
      <div className="h-[6px] w-full shrink-0" style={{ backgroundColor: accent }} />

      <div className="flex flex-1 flex-col px-12 pt-11 pb-10">
        {/* Header */}
        <header className="flex items-start justify-between gap-8 pb-8">
          <div className="max-w-[58%] space-y-2.5">
            {sender.logoDataUrl && (
              <img
                src={sender.logoDataUrl}
                alt={sender.name || 'Business logo'}
                className="max-h-14 max-w-[220px] object-contain object-left"
              />
            )}
            <div>
              {sender.name.trim() ? (
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  {sender.name.trim()}
                </h2>
              ) : (
                !sender.logoDataUrl && (
                  <p className="text-lg font-semibold text-slate-300">Your Business Name</p>
                )
              )}
              {senderLines.length > 0 && (
                <div className="mt-1.5 space-y-0.5 text-[12.5px] leading-relaxed text-slate-600">
                  {senderLines.map((line, idx) => (
                    <p key={idx} className="whitespace-pre-line">
                      {line}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="relative flex shrink-0 flex-col items-end text-right">
            <h1
              className="text-[32px] font-bold tracking-[0.06em] uppercase leading-none"
              style={{ color: accent }}
            >
              {isReceipt ? 'Receipt' : 'Invoice'}
            </h1>
            {doc.number.trim() && (
              <span
                className="mt-2.5 inline-flex items-center rounded-md border px-2.5 py-1 text-[12.5px] font-semibold tracking-wide tabular-nums"
                style={{
                  backgroundColor: accentSoftBg,
                  borderColor: accentSoftBorder,
                  color: accent,
                }}
              >
                {doc.number.trim()}
              </span>
            )}

            {isReceipt && (
              <div
                aria-label="Paid stamp"
                className="mt-4 -rotate-6 select-none rounded-md border-2 border-emerald-600 px-3.5 py-1 text-center text-sm font-bold tracking-[0.22em] text-emerald-700"
                style={{ backgroundColor: 'rgba(16, 185, 129, 0.08)' }}
              >
                PAID
              </div>
            )}
          </div>
        </header>

        <div className="h-px w-full bg-slate-200" />

        {/* Parties & Meta */}
        <section className="grid grid-cols-[1.2fr_1fr] gap-8 py-7">
          <div>
            <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
              {isReceipt ? 'Received From' : 'Bill To'}
            </p>
            {hasClient ? (
              <div className="mt-2 space-y-0.5 text-[13px] leading-relaxed text-slate-700">
                {doc.client.name.trim() && (
                  <p className="text-[15px] font-semibold text-slate-900">
                    {doc.client.name.trim()}
                  </p>
                )}
                {doc.client.company.trim() && (
                  <p className={doc.client.name.trim() ? 'font-medium text-slate-700' : 'text-[15px] font-semibold text-slate-900'}>
                    {doc.client.company.trim()}
                  </p>
                )}
                {doc.client.address.trim() && (
                  <p className="whitespace-pre-line text-slate-600">
                    {doc.client.address.trim()}
                  </p>
                )}
                {(doc.client.email.trim() || doc.client.phone.trim()) && (
                  <p className="text-slate-600">
                    {[doc.client.phone.trim(), doc.client.email.trim()].filter(Boolean).join(' • ')}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-2 text-[13px] text-slate-300">Client details will appear here</p>
            )}
          </div>

          <div className="flex flex-col items-end justify-start">
            {metaRows.length > 0 && (
              <dl className="w-full max-w-[260px] space-y-2 text-[12.5px]">
                {metaRows.map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-4">
                    <dt className="font-medium text-slate-500">{row.label}</dt>
                    <dd className="text-right font-semibold text-slate-900 tabular-nums">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>

        {/* Line Items Table */}
        <section className="mt-2">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr
                className="text-[11px] font-semibold tracking-[0.08em] uppercase"
                style={{
                  backgroundColor: accentSoftBg,
                  color: accent,
                }}
              >
                <th className="rounded-l-md px-3.5 py-2.5 text-left">Description</th>
                {showQty && (
                  <th className="w-[100px] px-3 py-2.5 text-right">Qty</th>
                )}
                {showUnit && !showQty && (
                  <th className="w-[100px] px-3 py-2.5 text-right">Unit</th>
                )}
                {showRate && (
                  <th className="w-[130px] px-3 py-2.5 text-right">Rate</th>
                )}
                <th className="w-[140px] rounded-r-md px-3.5 py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {visibleItems.length > 0 ? (
                visibleItems.map((item) => {
                  const lineTotal = getLineTotal(item, showQty)
                  return (
                    <tr key={item.id} className="print-avoid-break">
                      <td className="px-3.5 py-3.5 align-top font-medium text-slate-800 whitespace-pre-line">
                        {item.description.trim() || 'Item'}
                      </td>
                      {showQty && (
                        <td className="px-3 py-3.5 text-right align-top text-slate-600 tabular-nums">
                          {item.qty}
                          {showUnit && item.unit.trim() ? (
                            <span className="ml-1 text-[11.5px] text-slate-400">
                              {item.unit.trim()}
                            </span>
                          ) : null}
                        </td>
                      )}
                      {showUnit && !showQty && (
                        <td className="px-3 py-3.5 text-right align-top text-slate-600">
                          {item.unit.trim() || '—'}
                        </td>
                      )}
                      {showRate && (
                        <td className="px-3 py-3.5 text-right align-top text-slate-600 tabular-nums">
                          {formatCurrency(item.rate, doc.currency)}
                        </td>
                      )}
                      <td className="px-3.5 py-3.5 text-right align-top font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(lineTotal, doc.currency)}
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td
                    colSpan={1 + (showQty || showUnit ? 1 : 0) + (showRate ? 1 : 0) + 1}
                    className="px-3.5 py-8 text-center text-xs text-slate-300"
                  >
                    Add line items in the editor to populate this table
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <div className="h-px w-full bg-slate-200" />
        </section>

        {/* Bottom 2-column summary: Payment/Notes left, Totals right */}
        <section className="mt-8 grid grid-cols-[1.15fr_1fr] items-start gap-8">
          <div className="space-y-5">
            {showPaymentBox && (
              <div className="print-avoid-break rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
                  Payment Instructions
                </p>
                <div className="mt-2.5 space-y-2 text-[12px] leading-relaxed text-slate-700">
                  {hasBankInfo && (
                    <div>
                      <p className="font-semibold text-slate-800">Bank Transfer</p>
                      <div className="mt-0.5 space-y-0.5 text-slate-600">
                        {doc.paymentInfo.bankName.trim() && <p>{doc.paymentInfo.bankName.trim()}</p>}
                        {doc.paymentInfo.accountName.trim() && (
                          <p>Account Name: {doc.paymentInfo.accountName.trim()}</p>
                        )}
                        {doc.paymentInfo.accountNumber.trim() && (
                          <p className="tabular-nums">
                            Account No: {doc.paymentInfo.accountNumber.trim()}
                          </p>
                        )}
                        {doc.paymentInfo.branchRouting.trim() && (
                          <p>{doc.paymentInfo.branchRouting.trim()}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {(doc.paymentInfo.bkashNumber.trim() || doc.paymentInfo.nagadNumber.trim()) && (
                    <div className="space-y-1">
                      {doc.paymentInfo.bkashNumber.trim() && (
                        <p className="tabular-nums">
                          <span className="font-semibold text-slate-800">bKash</span>{' '}
                          <span className="text-slate-500">({doc.paymentInfo.bkashType}):</span>{' '}
                          {doc.paymentInfo.bkashNumber.trim()}
                        </p>
                      )}
                      {doc.paymentInfo.nagadNumber.trim() && (
                        <p className="tabular-nums">
                          <span className="font-semibold text-slate-800">Nagad</span>{' '}
                          <span className="text-slate-500">({doc.paymentInfo.nagadType}):</span>{' '}
                          {doc.paymentInfo.nagadNumber.trim()}
                        </p>
                      )}
                    </div>
                  )}

                  {doc.paymentInfo.payoneerOrLink.trim() && (
                    <p>
                      <span className="font-semibold text-slate-800">Payoneer / Link:</span>{' '}
                      <span className="break-all text-slate-600">
                        {doc.paymentInfo.payoneerOrLink.trim()}
                      </span>
                    </p>
                  )}

                  {doc.paymentInfo.otherInstructions.trim() && (
                    <p className="whitespace-pre-line text-slate-600">
                      {doc.paymentInfo.otherInstructions.trim()}
                    </p>
                  )}
                </div>
              </div>
            )}

            {hasNotes && (
              <div className="print-avoid-break">
                <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
                  Notes &amp; Terms
                </p>
                <p className="mt-1.5 whitespace-pre-line text-[12.5px] leading-relaxed text-slate-600">
                  {doc.notes.trim()}
                </p>
              </div>
            )}
          </div>

          {/* Totals Breakdown */}
          <div className="print-avoid-break space-y-2.5 text-[13px]">
            <div className="flex items-center justify-between px-1 text-slate-600">
              <span>Subtotal</span>
              <span className="font-medium text-slate-900 tabular-nums">
                {formatCurrency(totals.subtotal, doc.currency)}
              </span>
            </div>

            {totals.discountAmount > 0 && (
              <div className="flex items-center justify-between px-1 text-slate-600">
                <span>
                  Discount
                  {doc.discount.type === 'percent' ? ` (${doc.discount.value}%)` : ''}
                </span>
                <span className="font-medium text-emerald-700 tabular-nums">
                  -{formatCurrency(totals.discountAmount, doc.currency)}
                </span>
              </div>
            )}

            {totals.taxAmount > 0 && (
              <div className="flex items-center justify-between px-1 text-slate-600">
                <span>
                  {doc.tax.label.trim() || 'Tax'} ({doc.tax.rate}%)
                </span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {formatCurrency(totals.taxAmount, doc.currency)}
                </span>
              </div>
            )}

            {totals.depositAmount > 0 && (
              <>
                <div className="h-px w-full bg-slate-200" />
                <div className="flex items-center justify-between px-1 text-slate-700">
                  <span className="font-medium">Total</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(totals.grandTotal, doc.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-1 text-slate-600">
                  <span>Advance / Deposit Paid</span>
                  <span className="font-medium text-emerald-700 tabular-nums">
                    -{formatCurrency(totals.depositAmount, doc.currency)}
                  </span>
                </div>
              </>
            )}

            <div
              className="mt-3 flex items-center justify-between rounded-lg px-4 py-3.5 text-white"
              style={{ backgroundColor: accent }}
            >
              <span className="text-[12px] font-semibold tracking-[0.08em] uppercase opacity-90">
                {finalLabel}
              </span>
              <span className="text-lg font-bold tabular-nums">
                {formatCurrency(finalAmount, doc.currency)}
              </span>
            </div>
          </div>
        </section>

        {/* Bottom spacer + Signature */}
        <div className="mt-auto pt-12">
          {showSignature && (
            <div className="print-avoid-break flex justify-end">
              <div className="w-[220px] text-center">
                <div className="flex h-16 items-end justify-center pb-1.5">
                  {doc.signature.mode === 'draw' ? (
                    <img
                      src={doc.signature.drawnDataUrl}
                      alt="Authorized signature"
                      className="max-h-14 max-w-[200px] object-contain"
                    />
                  ) : (
                    <span className="font-signature text-3xl leading-none text-slate-900">
                      {doc.signature.typedName.trim()}
                    </span>
                  )}
                </div>
                <div className="h-px w-full bg-slate-300" />
                <p className="mt-1.5 text-[11px] font-semibold text-slate-700">
                  {doc.signature.mode === 'text' && doc.signature.typedName.trim()
                    ? doc.signature.typedName.trim()
                    : 'Authorized Signature'}
                </p>
                {doc.signature.subtitle.trim() && (
                  <p className="text-[10.5px] text-slate-500">
                    {doc.signature.subtitle.trim()}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
