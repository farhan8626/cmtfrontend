// ============================================================
//  src/components/invoice/InvoicePreviewModal.tsx
//  Non-GST CMT Invoice Preview Modal with Print, PDF & Email
// ============================================================
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  Printer,
  Download,
  Mail,
  CheckCircle2,
  ExternalLink,
  Plus,
} from 'lucide-react'
import client from '../../api/client'
import { invoicesApi } from '../../api'
import type { InvoiceDto } from '../../types'
import { formatDate, formatINR, paymentBadgeVariant } from '../../utils/format'
import { Modal, Button, Badge, Skeleton } from '../ui'

interface InvoicePreviewModalProps {
  invoiceId: number | null
  open: boolean
  onClose: () => void
  justCreated?: boolean
  onNewBill?: () => void
}

export function InvoicePreviewModal({
  invoiceId,
  open,
  onClose,
  justCreated = false,
  onNewBill,
}: InvoicePreviewModalProps) {
  const [invoice, setInvoice] = useState<InvoiceDto | null>(null)
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [emailing, setEmailing] = useState(false)
  const [emailSent, setEmailSent] = useState(false)

  useEffect(() => {
    if (!open || !invoiceId) return
    setLoading(true)
    setEmailSent(false)
    invoicesApi
      .getById(invoiceId)
      .then(setInvoice)
      .catch(() => toast.error('Could not load invoice details.'))
      .finally(() => setLoading(false))
  }, [open, invoiceId])

  const handleDownloadPdf = async () => {
    if (!invoice) return
    setDownloading(true)
    try {
      const res = await client.get(`/invoices/${invoice.id}/pdf`, {
        responseType: 'blob',
      })
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${invoice.invoiceNumber}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success(`Downloaded ${invoice.invoiceNumber}.pdf`)
    } catch {
      toast.error('Failed to download PDF.')
    } finally {
      setDownloading(false)
    }
  }

  const handleSendEmail = async () => {
    if (!invoice) return
    if (!invoice.customerEmail) {
      toast.error('Customer does not have an email address on file.')
      return
    }
    setEmailing(true)
    try {
      await invoicesApi.sendEmail(invoice.id)
      setEmailSent(true)
      toast.success(`Invoice emailed to ${invoice.customerEmail}`)
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to email invoice.')
    } finally {
      setEmailing(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={invoice ? `Invoice ${invoice.invoiceNumber}` : 'Invoice Preview'}
      subtitle={justCreated ? 'Bill saved and inventory updated' : 'Non-GST Estimate & Bill'}
      size="lg"
      footer={
        <div className="no-print flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {onNewBill && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onNewBill}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                New Bill
              </Button>
            )}
            {invoice && (
              <Link
                to={`/invoices/${invoice.id}`}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                Full Page <ExternalLink className="h-3 w-3" />
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleDownloadPdf}
              loading={downloading}
              disabled={!invoice}
              leftIcon={<Download className="h-3.5 w-3.5" />}
            >
              PDF
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePrint}
              disabled={!invoice}
              leftIcon={<Printer className="h-3.5 w-3.5" />}
            >
              Print
            </Button>
            <Button
              variant={emailSent ? 'success' : 'primary'}
              size="sm"
              onClick={handleSendEmail}
              loading={emailing}
              disabled={!invoice || !invoice.customerEmail}
              title={
                invoice && !invoice.customerEmail
                  ? 'Customer has no email address'
                  : 'Send PDF bill via email'
              }
              leftIcon={
                emailSent ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Mail className="h-3.5 w-3.5" />
                )
              }
            >
              {emailSent ? 'Emailed' : 'Send via Email'}
            </Button>
          </div>
        </div>
      }
    >
      {loading ? (
        <div className="space-y-4">
          <div className="flex justify-between">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-28" />
          </div>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : !invoice ? (
        <p className="py-8 text-center text-sm text-slate-500">Invoice could not be loaded.</p>
      ) : (
        <div className="space-y-5 print:p-0" id="invoice-modal-print">
          {justCreated && (
            <div className="no-print flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                Invoice <strong className="tabular-nums">{invoice.invoiceNumber}</strong> generated
                successfully. Stock &amp; ticket records have been updated.
              </span>
            </div>
          )}

          {/* Invoice Sheet */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            {/* Shop & Invoice Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-start gap-3">
                <img
                  src="/cmt_favicon.png"
                  alt="CMT Logo"
                  className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1"
                />
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-slate-900">CMT</h3>
                  <p className="text-xs text-slate-500">
                    Electrical Spare Parts &amp; Repair Shop
                  </p>
                  <span className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                    Non-GST Estimate / Bill
                  </span>
                </div>
              </div>

              <div className="sm:text-right space-y-1">
                <p className="text-sm font-bold text-slate-900 tabular-nums">
                  {invoice.invoiceNumber}
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {formatDate(invoice.invoiceDate)}
                </p>
                <div className="flex sm:justify-end gap-1.5 pt-0.5">
                  <Badge variant={paymentBadgeVariant(invoice.paymentStatus)} dot>
                    {invoice.paymentStatus}
                  </Badge>
                  {invoice.paymentMethod && (
                    <Badge variant="neutral">{invoice.paymentMethod}</Badge>
                  )}
                </div>
                {invoice.ticketNumber && (
                  <p className="text-xs text-slate-500 tabular-nums">
                    Job Ticket:{' '}
                    <span className="font-semibold text-blue-600">{invoice.ticketNumber}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Customer Details */}
            <div className="rounded-lg bg-slate-50 border border-slate-100 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Billed To
              </p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">{invoice.customerName}</p>
              <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-500">
                <span className="tabular-nums">{invoice.customerPhone}</span>
                {invoice.customerEmail && <span>{invoice.customerEmail}</span>}
                {invoice.customerAddress && <span>{invoice.customerAddress}</span>}
              </div>
            </div>

            {/* Line Items: Desktop + Print Table */}
            <div className="hidden sm:block print:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-2">Item / Service</th>
                    <th className="py-2 pr-2">Type</th>
                    <th className="py-2 px-2 text-right">Qty</th>
                    <th className="py-2 px-2 text-right">Rate</th>
                    <th className="py-2 pl-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoice.items.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-2 text-xs text-slate-400 tabular-nums">{idx + 1}</td>
                      <td className="py-2.5 pr-2 font-medium text-slate-800">{item.itemName}</td>
                      <td className="py-2.5 pr-2">
                        <Badge variant={item.itemType === 'Product' ? 'info' : 'brand'}>
                          {item.itemType}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-600 tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-600 tabular-nums">
                        {formatINR(item.unitPrice)}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-semibold text-slate-900 tabular-nums">
                        {formatINR(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Line Items: Mobile Stacked Cards */}
            <div className="sm:hidden print:hidden divide-y divide-slate-100 rounded-xl border border-slate-200">
              {invoice.items.map((item, idx) => (
                <div key={item.id} className="p-3 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">
                      <span className="text-slate-400 mr-1 tabular-nums">#{idx + 1}</span>
                      {item.itemName}
                    </p>
                    <Badge variant={item.itemType === 'Product' ? 'info' : 'brand'}>
                      {item.itemType}
                    </Badge>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500 tabular-nums">
                    <span>
                      {item.quantity} × {formatINR(item.unitPrice)}
                    </span>
                    <span className="font-bold text-slate-900">{formatINR(item.lineTotal)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Non-GST Totals */}
            <div className="border-t border-slate-200 pt-4 flex flex-col items-end gap-1.5 text-sm">
              <div className="flex w-full sm:max-w-xs justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-medium tabular-nums">{formatINR(invoice.subTotal)}</span>
              </div>
              {invoice.discount > 0 && (
                <div className="flex w-full sm:max-w-xs justify-between text-rose-600">
                  <span>Discount</span>
                  <span className="font-medium tabular-nums">− {formatINR(invoice.discount)}</span>
                </div>
              )}
              <div className="flex w-full sm:max-w-xs justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <span>Grand Total</span>
                <span className="text-blue-600 tabular-nums">{formatINR(invoice.grandTotal)}</span>
              </div>
              {(invoice.paymentStatus !== 'Paid' || invoice.balanceDue > 0) && (
                <>
                  <div className="flex w-full sm:max-w-xs justify-between text-xs text-emerald-700 pt-1">
                    <span>Amount Paid</span>
                    <span className="font-semibold tabular-nums">{formatINR(invoice.paidAmount)}</span>
                  </div>
                  <div className="flex w-full sm:max-w-xs justify-between text-xs font-bold text-rose-600">
                    <span>Balance Due (Udhar)</span>
                    <span className="tabular-nums">{formatINR(invoice.balanceDue)}</span>
                  </div>
                </>
              )}
            </div>

            {invoice.notes && (
              <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Notes: </span>
                {invoice.notes}
              </div>
            )}

            <p className="border-t border-slate-100 pt-3 text-center text-[11px] text-slate-400">
              Thank you for choosing CMT Electrical Spare Parts &amp; Repair Shop.
            </p>
          </div>
        </div>
      )}
    </Modal>
  )
}
