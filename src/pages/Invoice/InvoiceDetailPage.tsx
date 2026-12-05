// ============================================================
//  src/pages/Invoice/InvoiceDetailPage.tsx
//  Full-page Non-GST CMT invoice view, print, JWT PDF download & email
//  Uses CMT favicon logo and responsive mobile card layout
// ============================================================
import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  Download,
  Printer,
  Mail,
  CheckCircle2,
  IndianRupee,
  HandCoins,
} from 'lucide-react'
import client from '../../api/client'
import { invoicesApi } from '../../api'
import type { InvoiceDto } from '../../types'
import { formatDate, formatINR, paymentBadgeVariant } from '../../utils/format'
import { Card, Badge, Button, Skeleton } from '../../components/ui'
import { RecordInvoicePaymentModal } from '../../components/invoice/RecordInvoicePaymentModal'

export function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const invoiceId = parseInt(id ?? '0', 10)
  const [invoice, setInvoice] = useState<InvoiceDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [emailing, setEmailing] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [showPayModal, setShowPayModal] = useState(false)

  const loadInvoice = () => {
    setLoading(true)
    invoicesApi
      .getById(invoiceId)
      .then(setInvoice)
      .catch(() => toast.error('Invoice not found.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadInvoice()
  }, [invoiceId]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleDownloadPdf = async () => {
    if (!invoice) return
    setDownloading(true)
    try {
      const res = await client.get(`/invoices/${invoice.id}/pdf`, { responseType: 'blob' })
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

  const handleEmail = async () => {
    setEmailing(true)
    try {
      await invoicesApi.sendEmail(invoiceId)
      setEmailSent(true)
      toast.success('Invoice emailed to customer!')
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to send email.')
    } finally {
      setEmailing(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-[460px] w-full rounded-xl" />
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="max-w-3xl mx-auto">
        <Card className="p-8 text-center text-sm text-slate-500">Invoice not found.</Card>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5">
      {/* Top Actions Bar (Mobile-friendly grid + desktop flex) */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/invoices"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Invoices
          </Link>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {invoice.invoiceNumber}
          </h1>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          {invoice.balanceDue > 0 && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowPayModal(true)}
              leftIcon={<IndianRupee className="h-4 w-4" />}
              className="col-span-2 sm:col-span-1"
            >
              Record Payment
            </Button>
          )}
          <Link to="/credits" className="btn-secondary justify-center text-xs py-1.5 px-3">
            <HandCoins className="h-3.5 w-3.5" /> Ledger
          </Link>
          <Button
            variant="secondary"
            size="sm"
            loading={downloading}
            onClick={handleDownloadPdf}
            leftIcon={<Download className="h-4 w-4" />}
          >
            <span className="sm:hidden">PDF</span>
            <span className="hidden sm:inline">Download PDF</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => window.print()}
            leftIcon={<Printer className="h-4 w-4" />}
          >
            Print
          </Button>
          {invoice.customerEmail && (
            <Button
              variant={emailSent ? 'success' : 'primary'}
              size="sm"
              loading={emailing}
              onClick={handleEmail}
              leftIcon={
                emailSent ? <CheckCircle2 className="h-4 w-4" /> : <Mail className="h-4 w-4" />
              }
              className="col-span-2 sm:col-span-1"
            >
              {emailSent ? 'Emailed' : 'Email Bill'}
            </Button>
          )}
        </div>
      </div>

      {/* Printable Invoice Card */}
      <Card
        className="p-4 sm:p-8 print:p-6 print:shadow-none print:border-slate-300 space-y-5 sm:space-y-6"
        id="invoice-print"
      >
        {/* Shop Logo & Invoice Meta */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-slate-200 pb-4 sm:pb-5">
          <div className="flex items-center sm:items-start gap-3">
            <img
              src="/cmt_favicon.png"
              alt="CMT Logo"
              className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1 shadow-xs"
            />
            <div>
              <p className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">CMT</p>
              <p className="text-xs sm:text-sm text-slate-500">
                Electrical Spare Parts &amp; Repair Shop
              </p>
              <span className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                Non-GST Estimate &amp; Bill
              </span>
            </div>
          </div>

          <div className="w-full sm:w-auto flex sm:block items-center justify-between border-t sm:border-t-0 border-slate-100 pt-3 sm:pt-0 sm:text-right text-sm space-y-1">
            <div>
              <p className="font-bold text-slate-900 tabular-nums">{invoice.invoiceNumber}</p>
              <p className="text-xs text-slate-500 tabular-nums">{formatDate(invoice.invoiceDate)}</p>
              {invoice.ticketNumber && (
                <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                  Ticket:{' '}
                  <Link
                    to={`/tickets/${invoice.ticketId}`}
                    className="font-semibold text-blue-600 hover:underline"
                  >
                    {invoice.ticketNumber}
                  </Link>
                </p>
              )}
            </div>
            <div className="flex sm:justify-end gap-1.5 pt-0.5">
              <Badge variant={paymentBadgeVariant(invoice.paymentStatus)} dot>
                {invoice.paymentStatus}
              </Badge>
              {invoice.paymentMethod && <Badge variant="neutral">{invoice.paymentMethod}</Badge>}
            </div>
          </div>
        </div>

        {/* Bill To */}
        <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            Bill To
          </p>
          <p className="font-semibold text-slate-900">{invoice.customerName}</p>
          <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs sm:text-sm text-slate-600">
            <span className="tabular-nums">{invoice.customerPhone}</span>
            {invoice.customerEmail && <span className="break-all">{invoice.customerEmail}</span>}
          </div>
          {invoice.customerAddress && (
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{invoice.customerAddress}</p>
          )}
        </div>

        {/* Line Items: Desktop + Print Table */}
        <div className="hidden sm:block print:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="pb-2.5 pr-2">#</th>
                <th className="pb-2.5 pr-2">Description</th>
                <th className="pb-2.5 pr-2">Type</th>
                <th className="pb-2.5 px-2 text-right">Qty</th>
                <th className="pb-2.5 px-2 text-right">Rate</th>
                <th className="pb-2.5 pl-2 text-right">Total</th>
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
                  <td className="py-2.5 px-2 text-right tabular-nums text-slate-600">
                    {item.quantity}
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums text-slate-600">
                    {formatINR(item.unitPrice)}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-semibold tabular-nums text-slate-900">
                    {formatINR(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Line Items: Mobile Stacked Cards */}
        <div className="sm:hidden print:hidden divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {invoice.items.map((item, idx) => (
            <div key={item.id} className="p-3.5 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    <span className="text-xs text-slate-400 mr-1.5 tabular-nums">#{idx + 1}</span>
                    {item.itemName}
                  </p>
                </div>
                <Badge variant={item.itemType === 'Product' ? 'info' : 'brand'}>
                  {item.itemType}
                </Badge>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums pt-0.5">
                <span>
                  {item.quantity} × {formatINR(item.unitPrice)}
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {formatINR(item.lineTotal)}
                </span>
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
            <span className="text-blue-600 text-lg tabular-nums">
              {formatINR(invoice.grandTotal)}
            </span>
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
          <div className="border-t border-slate-100 pt-3 text-xs sm:text-sm text-slate-500">
            <span className="font-semibold text-slate-700">Notes: </span>
            {invoice.notes}
          </div>
        )}

        <p className="text-center text-xs text-slate-400 border-t border-slate-100 pt-4">
          Thank you for your business! — CMT Electrical Spare Parts &amp; Repair Shop
        </p>
      </Card>

      <RecordInvoicePaymentModal
        invoiceId={invoice.id}
        invoiceNumber={invoice.invoiceNumber}
        grandTotal={invoice.grandTotal}
        paidAmount={invoice.paidAmount}
        balanceDue={invoice.balanceDue}
        open={showPayModal}
        onClose={() => setShowPayModal(false)}
        onSuccess={loadInvoice}
      />
    </div>
  )
}
