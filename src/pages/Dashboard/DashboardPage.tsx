// ============================================================
//  src/pages/Dashboard/DashboardPage.tsx
//  Modern SaaS Dashboard: Clickable KPIs, Urgent & Ready Tickets,
//  Low-Stock Quick Restock, and Recent Invoices with Print/Email
// ============================================================
import { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  IndianRupee,
  TrendingUp,
  Wrench,
  AlertTriangle,
  ArrowUpRight,
  PackagePlus,
  Receipt,
  Eye,
  RefreshCw,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import { dashboardApi, productsApi, ticketsApi } from '../../api'
import type { DashboardSummaryDto, LowStockProductDto, TicketSummaryDto } from '../../types'
import { formatINR, formatDate, ticketBadgeVariant, paymentBadgeVariant } from '../../utils/format'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Button,
  Modal,
  SkeletonCard,
  SkeletonTable,
} from '../../components/ui'
import { EmptyState } from '../../components/common/EmptyState'
import { InvoicePreviewModal } from '../../components/invoice/InvoicePreviewModal'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardSummaryDto | null>(null)
  const [readyTickets, setReadyTickets] = useState<TicketSummaryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  // Quick Restock modal state
  const [restockTarget, setRestockTarget] = useState<LowStockProductDto | null>(null)
  const [restockQty, setRestockQty] = useState(10)
  const [restockNotes, setRestockNotes] = useState('')
  const [restocking, setRestocking] = useState(false)

  // Invoice preview modal state
  const [previewInvoiceId, setPreviewInvoiceId] = useState<number | null>(null)

  const load = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true)
    try {
      const [summary, ready] = await Promise.all([
        dashboardApi.getSummary(),
        ticketsApi.getAll('Ready for Pickup').catch(() => [] as TicketSummaryDto[]),
      ])
      setData(summary)
      setReadyTickets(ready)
    } catch {
      toast.error('Failed to load dashboard summary.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    load()
    const onRefresh = () => load()
    window.addEventListener('cmt:refresh', onRefresh)
    return () => window.removeEventListener('cmt:refresh', onRefresh)
  }, [load])

  const handleRestock = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!restockTarget || restockQty < 1) return
    setRestocking(true)
    try {
      await productsApi.stockIn(restockTarget.id, {
        quantity: restockQty,
        notes: restockNotes.trim() || 'Restocked from Dashboard alert',
      })
      toast.success(`Added +${restockQty} units to ${restockTarget.name}`)
      setRestockTarget(null)
      setRestockNotes('')
      setRestockQty(10)
      load()
    } catch {
      toast.error('Failed to add stock.')
    } finally {
      setRestocking(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <SkeletonTable rows={4} cols={3} />
          <SkeletonTable rows={4} cols={3} />
        </div>
        <SkeletonTable rows={5} cols={5} />
      </div>
    )
  }

  if (!data) {
    return (
      <Card>
        <EmptyState
          message="Dashboard data unavailable."
          action={
            <Button size="sm" onClick={() => load(true)}>
              Retry
            </Button>
          }
        />
      </Card>
    )
  }

  const { kpi, recentInvoices, lowStockProducts, urgentTickets } = data

  // Merge Ready for Pickup tickets + Urgent/Overdue tickets without duplicating IDs
  const readyIds = new Set(readyTickets.map(t => t.id))
  const overdueOnly = urgentTickets.filter(t => !readyIds.has(t.id) && t.daysOverdue > 0)

  const kpiCards = [
    {
      label: "Today's Sales",
      value: formatINR(kpi.todaysSales),
      sub: `${kpi.todaysInvoiceCount} invoice(s) today`,
      to: '/invoices',
      icon: IndianRupee,
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    },
    {
      label: 'Monthly Revenue',
      value: formatINR(kpi.monthlyRevenue),
      sub: `${kpi.monthlyInvoiceCount} invoice(s) this month`,
      to: '/invoices',
      icon: TrendingUp,
      iconBg: 'bg-blue-50 text-blue-600 border-blue-200',
    },
    {
      label: 'Active Repair Tickets',
      value: String(kpi.activeRepairTickets),
      sub: `${kpi.readyForPickup} ready for pickup`,
      to: '/tickets',
      icon: Wrench,
      iconBg: 'bg-sky-50 text-sky-600 border-sky-200',
    },
    {
      label: 'Low Stock Items',
      value: String(kpi.lowStockItemCount),
      sub:
        kpi.overdueTickets > 0
          ? `${kpi.overdueTickets} overdue ticket(s)`
          : `${kpi.totalProducts} total SKUs`,
      to: '/inventory?lowStock=1',
      icon: AlertTriangle,
      iconBg:
        kpi.lowStockItemCount > 0
          ? 'bg-amber-50 text-amber-600 border-amber-200'
          : 'bg-slate-100 text-slate-600 border-slate-200',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            Real-time overview of sales, repair jobs, and spare part stock.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => load(true)}
            loading={refreshing}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/billing')}
            leftIcon={<Receipt className="h-3.5 w-3.5" />}
          >
            Open POS
          </Button>
        </div>
      </div>

      {/* 4 Crisp KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map(card => {
          const Icon = card.icon
          return (
            <Link
              key={card.label}
              to={card.to}
              className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-300 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </p>
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border ${card.iconBg}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {card.value}
              </p>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>{card.sub}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-600 transition-colors" />
              </div>
            </Link>
          )
        })}
      </div>

      {/* 2-Column Actionable Section: Urgent/Ready Tickets & Low Stock Alerts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Urgent & Ready Repair Tickets */}
        <Card className="flex flex-col">
          <CardHeader>
            <div>
              <CardTitle>Urgent &amp; Ready Repair Tickets</CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                Ready jobs to bill immediately and overdue repairs
              </p>
            </div>
            <Link
              to="/tickets"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              All Tickets <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="p-0 flex-1">
            {readyTickets.length === 0 && overdueOnly.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6 text-emerald-500" />}
                message="No ready or overdue repair tickets"
                description="All active jobs are on schedule."
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {readyTickets.slice(0, 5).map(t => (
                  <div
                    key={`ready-${t.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={`/tickets/${t.id}`}
                          className="text-sm font-semibold text-slate-900 hover:text-blue-600 tabular-nums"
                        >
                          {t.ticketNumber}
                        </Link>
                        <Badge variant="success" dot>
                          Ready for Pickup
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 truncate">
                        {t.deviceName} · <span className="text-slate-500">{t.customerName}</span>
                      </p>
                    </div>
                    <Button
                      size="xs"
                      variant="primary"
                      onClick={() => navigate('/billing', { state: { ticketId: t.id } })}
                      leftIcon={<Receipt className="h-3 w-3" />}
                    >
                      Convert to Bill
                    </Button>
                  </div>
                ))}

                {overdueOnly.slice(0, 5).map(t => (
                  <div
                    key={`overdue-${t.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={`/tickets/${t.id}`}
                          className="text-sm font-semibold text-slate-900 hover:text-blue-600 tabular-nums"
                        >
                          {t.ticketNumber}
                        </Link>
                        <Badge variant={ticketBadgeVariant(t.status)}>{t.status}</Badge>
                        <Badge variant="danger">
                          <Clock className="h-3 w-3" /> {t.daysOverdue}d overdue
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 truncate">
                        {t.deviceName} · <span className="text-slate-500">{t.customerName}</span>
                      </p>
                    </div>
                    <Link
                      to={`/tickets/${t.id}`}
                      className="text-xs font-medium text-slate-600 hover:text-blue-600"
                    >
                      Open →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Low Stock Alerts */}
        <Card className="flex flex-col">
          <CardHeader>
            <div>
              <CardTitle>Low Stock Alerts</CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                Spare parts at or below reorder threshold
              </p>
            </div>
            <Link
              to="/inventory?lowStock=1"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              Inventory <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="p-0 flex-1">
            {lowStockProducts.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6 text-emerald-500" />}
                message="All stock levels look healthy"
                description="No spare parts are below their threshold."
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {lowStockProducts.map(p => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-slate-900 truncate">{p.name}</p>
                        <Badge
                          variant={p.stockQuantity === 0 ? 'danger' : 'warning'}
                          className="tabular-nums"
                        >
                          {p.stockQuantity === 0 ? 'Out of stock' : `${p.stockQuantity} left`}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {p.sku} · {p.category} · Min {p.lowStockThreshold}
                      </p>
                    </div>
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => {
                        setRestockTarget(p)
                        setRestockQty(Math.max(5, p.shortfallQty || 5))
                      }}
                      leftIcon={<PackagePlus className="h-3.5 w-3.5 text-blue-600" />}
                    >
                      Restock
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Section: Recent Invoices */}
      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Recent Invoices</CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest Non-GST spare part &amp; repair bills
            </p>
          </div>
          <Link
            to="/invoices"
            className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
          >
            View All <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>

        {recentInvoices.length === 0 ? (
          <EmptyState message="No invoices created yet." />
        ) : (
          <>
            {/* Desktop Table */}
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
                    <th className="table-th text-right">Grand Total</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentInvoices.map(inv => (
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
                      </td>
                      <td className="table-td text-right">
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => setPreviewInvoiceId(inv.id)}
                          leftIcon={<Eye className="h-3.5 w-3.5" />}
                        >
                          Preview / Print
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {recentInvoices.map(inv => (
                <div key={inv.id} className="p-4 space-y-2">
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
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-medium text-slate-800">{inv.customerName}</span>
                    <span className="font-bold text-sm text-slate-900 tabular-nums">
                      {formatINR(inv.grandTotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {formatDate(inv.invoiceDate)} · {inv.paymentMethod ?? 'N/A'}
                    </span>
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => setPreviewInvoiceId(inv.id)}
                      leftIcon={<Eye className="h-3 w-3" />}
                    >
                      View / Print
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>

      {/* Quick Restock Modal */}
      <Modal
        open={!!restockTarget}
        onClose={() => setRestockTarget(null)}
        title={`Restock — ${restockTarget?.name ?? ''}`}
        subtitle={
          restockTarget
            ? `Current stock: ${restockTarget.stockQuantity} · Threshold: ${restockTarget.lowStockThreshold}`
            : undefined
        }
        size="sm"
      >
        <form onSubmit={handleRestock} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Quantity to Add *
            </label>
            <div className="flex gap-2 mb-2">
              {[5, 10, 20, 50].map(q => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setRestockQty(q)}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold tabular-nums cursor-pointer ${
                    restockQty === q
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  +{q}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={1}
              required
              value={restockQty}
              onChange={e => setRestockQty(Math.max(1, Number(e.target.value) || 0))}
              className="input tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Notes
            </label>
            <input
              type="text"
              value={restockNotes}
              onChange={e => setRestockNotes(e.target.value)}
              placeholder="Supplier invoice / batch note..."
              className="input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setRestockTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={restocking}>
              Add Stock
            </Button>
          </div>
        </form>
      </Modal>

      {/* 1-Click Invoice Preview / Print / Email Modal */}
      <InvoicePreviewModal
        invoiceId={previewInvoiceId}
        open={previewInvoiceId !== null}
        onClose={() => setPreviewInvoiceId(null)}
      />
    </div>
  )
}
