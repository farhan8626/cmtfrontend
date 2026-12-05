// ============================================================
//  src/pages/Invoice/InvoicesListPage.tsx
//  Invoices list with status filter pills, 1-click Preview/Print,
//  Email Bill, and responsive mobile cards
// ============================================================
import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Eye, Printer, Mail, Plus, Search, FileText, IndianRupee } from 'lucide-react'
import { invoicesApi } from '../../api'
import type { InvoiceSummaryDto } from '../../types'
import { formatDate, formatINR, paymentBadgeVariant } from '../../utils/format'
import { Card, Badge, Button, SkeletonTable } from '../../components/ui'
import { EmptyState } from '../../components/common/EmptyState'
import { InvoicePreviewModal } from '../../components/invoice/InvoicePreviewModal'
import { RecordInvoicePaymentModal } from '../../components/invoice/RecordInvoicePaymentModal'

const STATUS_FILTERS = ['', 'Paid', 'Pending', 'Partial'] as const

export function InvoicesListPage() {
  const [invoices, setInvoices] = useState<InvoiceSummaryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [previewId, setPreviewId] = useState<number | null>(null)
  const [payTarget, setPayTarget] = useState<InvoiceSummaryDto | null>(null)
  const [emailingId, setEmailingId] = useState<number | null>(null)

  const load = useCallback(() => {
    setLoading(true)
    invoicesApi
      .getAll({
        paymentStatus: statusFilter || undefined,
        page,
        pageSize: 25,
      })
      .then(setInvoices)
      .catch(() => toast.error('Failed to load invoices.'))
      .finally(() => setLoading(false))
  }, [page, statusFilter])

  useEffect(() => {
    load()
  }, [load])

  const handleQuickEmail = async (inv: InvoiceSummaryDto) => {
    setEmailingId(inv.id)
    try {
      await invoicesApi.sendEmail(inv.id)
      toast.success(`Emailed ${inv.invoiceNumber} to customer!`)
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Customer has no email or SMTP failed.')
    } finally {
      setEmailingId(null)
    }
  }

  const filtered = invoices.filter(inv => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.customerName.toLowerCase().includes(q) ||
      (inv.ticketNumber?.toLowerCase().includes(q) ?? false)
    )
  })

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map(s => {
            const active = statusFilter === s
            return (
              <button
                key={s || 'all'}
                type="button"
                onClick={() => {
                  setStatusFilter(s)
                  setPage(1)
                }}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {s || 'All Invoices'}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Filter invoice #, customer..."
              className="input pl-9"
            />
          </div>
          <Link to="/billing" className="btn-primary shrink-0">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">New Bill</span>
          </Link>
        </div>
      </div>

      {/* Invoices Table / Mobile Cards */}
      {loading ? (
        <SkeletonTable rows={6} cols={7} />
      ) : (
        <Card className="overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              message="No invoices found."
              description="Create a new spare-part or repair bill to see it here."
            />
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="table-th">Invoice #</th>
                      <th className="table-th">Date</th>
                      <th className="table-th">Customer</th>
                      <th className="table-th">Ticket</th>
                      <th className="table-th">Method</th>
                      <th className="table-th">Status</th>
                      <th className="table-th text-right">Amount</th>
                      <th className="table-th text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map(inv => (
                      <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="table-td">
                          <Link
                            to={`/invoices/${inv.id}`}
                            className="font-semibold text-blue-600 hover:underline tabular-nums"
                          >
                            {inv.invoiceNumber}
                          </Link>
                        </td>
                        <td className="table-td text-slate-500 tabular-nums">
                          {formatDate(inv.invoiceDate)}
                        </td>
                        <td className="table-td font-medium text-slate-800">{inv.customerName}</td>
                        <td className="table-td text-xs text-slate-500 tabular-nums">
                          {inv.ticketNumber ? (
                            <Link
                              to={`/tickets/${inv.ticketId}`}
                              className="text-sky-600 hover:underline font-medium"
                            >
                              {inv.ticketNumber}
                            </Link>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="table-td text-slate-600">{inv.paymentMethod ?? '—'}</td>
                        <td className="table-td">
                          <Badge variant={paymentBadgeVariant(inv.paymentStatus)} dot>
                            {inv.paymentStatus}
                          </Badge>
                        </td>
                        <td className="table-td text-right font-semibold text-slate-900 tabular-nums">
                          {formatINR(inv.grandTotal)}
                          {inv.balanceDue > 0 && (
                            <div className="text-[11px] font-medium text-rose-600">
                              Due: {formatINR(inv.balanceDue)}
                            </div>
                          )}
                        </td>
                        <td className="table-td text-right">
                          <div className="inline-flex items-center gap-1">
                            {inv.balanceDue > 0 && (
                              <Button
                                size="xs"
                                variant="primary"
                                onClick={() => setPayTarget(inv)}
                                leftIcon={<IndianRupee className="h-3 w-3" />}
                              >
                                Pay
                              </Button>
                            )}
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => setPreviewId(inv.id)}
                              leftIcon={<Printer className="h-3.5 w-3.5" />}
                            >
                              View / Print
                            </Button>
                            <Button
                              size="xs"
                              variant="ghost"
                              loading={emailingId === inv.id}
                              onClick={() => handleQuickEmail(inv)}
                              leftIcon={<Mail className="h-3.5 w-3.5" />}
                            >
                              Email
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {filtered.map(inv => (
                  <div key={inv.id} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/invoices/${inv.id}`}
                        className="text-sm font-semibold text-blue-600 tabular-nums"
                      >
                        {inv.invoiceNumber}
                      </Link>
                      <Badge variant={paymentBadgeVariant(inv.paymentStatus)} dot>
                        {inv.paymentStatus}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-800">{inv.customerName}</span>
                      <span className="text-sm font-bold text-slate-900 tabular-nums">
                        {formatINR(inv.grandTotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="tabular-nums">
                        {formatDate(inv.invoiceDate)} · {inv.paymentMethod ?? 'N/A'}
                      </span>
                      <div className="flex gap-1.5">
                        {inv.balanceDue > 0 && (
                          <Button
                            size="xs"
                            variant="primary"
                            onClick={() => setPayTarget(inv)}
                            leftIcon={<IndianRupee className="h-3 w-3" />}
                          >
                            Pay
                          </Button>
                        )}
                        <Button
                          size="xs"
                          variant="secondary"
                          onClick={() => setPreviewId(inv.id)}
                          leftIcon={<Eye className="h-3 w-3" />}
                        >
                          Print
                        </Button>
                        <Button
                          size="xs"
                          variant="secondary"
                          loading={emailingId === inv.id}
                          onClick={() => handleQuickEmail(inv)}
                          leftIcon={<Mail className="h-3 w-3" />}
                        >
                          Email
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      )}

      {invoices.length === 25 && (
        <div className="flex justify-center gap-2">
          {page > 1 && (
            <Button variant="secondary" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))}>
              Previous
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => setPage(p => p + 1)}>
            Load Next Page
          </Button>
        </div>
      )}

      <InvoicePreviewModal
        invoiceId={previewId}
        open={previewId !== null}
        onClose={() => setPreviewId(null)}
      />

      <RecordInvoicePaymentModal
        invoiceId={payTarget?.id ?? null}
        invoiceNumber={payTarget?.invoiceNumber}
        grandTotal={payTarget?.grandTotal ?? 0}
        paidAmount={payTarget?.paidAmount ?? 0}
        balanceDue={payTarget?.balanceDue ?? 0}
        open={payTarget !== null}
        onClose={() => setPayTarget(null)}
        onSuccess={load}
      />
    </div>
  )
}
