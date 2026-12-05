// ============================================================
//  src/pages/RepairTickets/TicketsPage.tsx
//  Repair Tickets with status filter pills + counts, inline
//  status dropdown, 1-click Convert to Bill, Drawer form,
//  and responsive mobile cards
// ============================================================
import { useEffect, useState, useCallback, useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  Plus,
  Search,
  Wrench,
  Receipt,
  Pencil,
  UserPlus,
  Eye,
} from 'lucide-react'
import { ticketsApi, customersApi } from '../../api'
import type {
  TicketSummaryDto,
  TicketStatus,
  CustomerDto,
  CreateTicketRequest,
  UpdateTicketRequest,
} from '../../types'
import { formatDate, formatINR, ticketBadgeVariant } from '../../utils/format'
import {
  Card,
  Button,
  Badge,
  Drawer,
  SkeletonTable,
} from '../../components/ui'
import { EmptyState } from '../../components/common/EmptyState'

const ALL_STATUSES: TicketStatus[] = [
  'Received',
  'In Repair',
  'Waiting for Parts',
  'Ready for Pickup',
  'Billed',
  'Cancelled',
]

const EDITABLE_STATUSES: TicketStatus[] = [
  'Received',
  'In Repair',
  'Waiting for Parts',
  'Ready for Pickup',
  'Cancelled',
]

// ── Slide-Over Ticket Drawer (Create / Edit) ─────────────────
function TicketDrawer({
  ticket,
  customers,
  onCustomerAdded,
  open,
  onClose,
  onDone,
}: {
  ticket: TicketSummaryDto | null
  customers: CustomerDto[]
  onCustomerAdded: (c: CustomerDto) => void
  open: boolean
  onClose: () => void
  onDone: () => void
}) {
  const isEdit = !!ticket
  type FormData = CreateTicketRequest & UpdateTicketRequest
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FormData>()
  const [submitting, setSubmitting] = useState(false)

  // Quick Add Customer inline toggle
  const [showQuickCustomer, setShowQuickCustomer] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [savingCustomer, setSavingCustomer] = useState(false)

  useEffect(() => {
    if (!open) return
    setShowQuickCustomer(false)
    if (ticket) {
      ticketsApi
        .getById(ticket.id)
        .then(full => {
          reset({
            deviceName: full.deviceName,
            reportedIssue: full.reportedIssue,
            estimatedCost: full.estimatedCost,
            expectedDeliveryDate: full.expectedDeliveryDate?.slice(0, 10) ?? '',
            notes: full.notes ?? '',
          })
        })
        .catch(() => {
          reset({
            deviceName: ticket.deviceName,
            reportedIssue: '',
            estimatedCost: ticket.estimatedCost,
            expectedDeliveryDate: ticket.expectedDeliveryDate?.slice(0, 10) ?? '',
          })
        })
    } else {
      reset({
        deviceName: '',
        reportedIssue: '',
        notes: '',
      })
    }
  }, [ticket, open, reset])

  const handleQuickCustomer = async () => {
    if (!newName.trim() || !newPhone.trim()) {
      toast.error('Name and phone are required.')
      return
    }
    setSavingCustomer(true)
    try {
      const created = await customersApi.create({
        fullName: newName.trim(),
        phone: newPhone.trim(),
      })
      onCustomerAdded(created)
      setValue('customerId', created.id, { shouldValidate: true })
      setNewName('')
      setNewPhone('')
      setShowQuickCustomer(false)
      toast.success(`Added ${created.fullName}`)
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Could not add customer.')
    } finally {
      setSavingCustomer(false)
    }
  }

  const onSubmit = async (data: FormData) => {
    setSubmitting(true)
    try {
      const estimatedCost =
        typeof data.estimatedCost === 'number' && Number.isFinite(data.estimatedCost)
          ? data.estimatedCost
          : undefined

      if (isEdit && ticket) {
        await ticketsApi.update(ticket.id, {
          deviceName: data.deviceName.trim(),
          reportedIssue: data.reportedIssue.trim(),
          estimatedCost,
          expectedDeliveryDate: data.expectedDeliveryDate || undefined,
          notes: data.notes?.trim() || undefined,
        })
        toast.success(`Updated ${ticket.ticketNumber}`)
      } else {
        const created = await ticketsApi.create({
          customerId: data.customerId,
          deviceName: data.deviceName.trim(),
          reportedIssue: data.reportedIssue.trim(),
          estimatedCost,
          expectedDeliveryDate: data.expectedDeliveryDate || undefined,
          notes: data.notes?.trim() || undefined,
        })
        toast.success(`Created ticket ${created.ticketNumber}`)
      }
      onDone()
      onClose()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to save ticket.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${ticket?.ticketNumber}` : 'New Repair Ticket'}
      subtitle={
        isEdit
          ? 'Update device details, issue, or estimated cost'
          : 'Log a repair job card and track its progress'
      }
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="ticket-drawer-form"
            loading={submitting}
            leftIcon={<Wrench className="h-4 w-4" />}
          >
            {isEdit ? 'Save Changes' : 'Create Ticket'}
          </Button>
        </>
      }
    >
      <form id="ticket-drawer-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {!isEdit && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Customer *
              </label>
              <button
                type="button"
                onClick={() => setShowQuickCustomer(v => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {showQuickCustomer ? 'Cancel' : '+ Quick Add'}
              </button>
            </div>

            {showQuickCustomer && (
              <div className="mb-3 rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    placeholder="Full name *"
                    className="input bg-white"
                  />
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={e => setNewPhone(e.target.value)}
                    placeholder="Phone *"
                    className="input bg-white"
                  />
                </div>
                <div className="flex justify-end">
                  <Button size="xs" loading={savingCustomer} onClick={handleQuickCustomer}>
                    Save &amp; Select
                  </Button>
                </div>
              </div>
            )}

            <select
              className="input"
              {...register('customerId', {
                required: 'Please select a customer',
                valueAsNumber: true,
              })}
            >
              <option value="">— Select customer —</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>
                  {c.fullName} · {c.phone}
                </option>
              ))}
            </select>
            {errors.customerId && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.customerId.message}</p>
            )}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Device Name *
          </label>
          <input
            className="input"
            placeholder='e.g. Bosch Angle Grinder 4"'
            {...register('deviceName', { required: 'Device name is required' })}
          />
          {errors.deviceName && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.deviceName.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Reported Issue *
          </label>
          <textarea
            rows={3}
            className="input resize-none"
            placeholder="Describe the fault, sparking, motor issue..."
            {...register('reportedIssue', { required: 'Issue description is required' })}
          />
          {errors.reportedIssue && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.reportedIssue.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Estimated Cost (₹)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              placeholder="0.00"
              className="input tabular-nums"
              {...register('estimatedCost', { valueAsNumber: true })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Expected Delivery
            </label>
            <input type="date" className="input tabular-nums" {...register('expectedDeliveryDate')} />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Notes
          </label>
          <textarea
            rows={2}
            className="input resize-none"
            placeholder="Optional shop notes..."
            {...register('notes')}
          />
        </div>
      </form>
    </Drawer>
  )
}

// ── Main Repair Tickets Page ─────────────────────────────────
export default function TicketsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tickets, setTickets] = useState<TicketSummaryDto[]>([])
  const [customers, setCustomers] = useState<CustomerDto[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get('status') ?? '')
  const [search, setSearch] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [editTicket, setEditTicket] = useState<TicketSummaryDto | null>(null)
  const [showForm, setShowForm] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    Promise.all([ticketsApi.getAll(), customersApi.getAll()])
      .then(([t, c]) => {
        setTickets(t)
        setCustomers(c)
      })
      .catch(() => toast.error('Failed to load repair tickets.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
    const onRefresh = () => load()
    window.addEventListener('cmt:refresh', onRefresh)
    return () => window.removeEventListener('cmt:refresh', onRefresh)
  }, [load])

  const countsByStatus = useMemo(() => {
    const map: Record<string, number> = { '': tickets.length }
    for (const s of ALL_STATUSES) map[s] = 0
    for (const t of tickets) {
      map[t.status] = (map[t.status] ?? 0) + 1
    }
    return map
  }, [tickets])

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tickets.filter(t => {
      if (statusFilter && t.status !== statusFilter) return false
      if (!q) return true
      return (
        t.ticketNumber.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        t.customerPhone.includes(q) ||
        t.deviceName.toLowerCase().includes(q)
      )
    })
  }, [tickets, statusFilter, search])

  const handleStatusChange = async (id: number, nextStatus: string) => {
    setUpdatingId(id)
    try {
      await ticketsApi.updateStatus(id, nextStatus)
      setTickets(prev =>
        prev.map(t => (t.id === id ? { ...t, status: nextStatus as TicketStatus } : t))
      )
      toast.success(`Ticket moved to "${nextStatus}"`)
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to update status.')
    } finally {
      setUpdatingId(null)
    }
  }

  const selectFilter = (s: string) => {
    setStatusFilter(s)
    if (s) setSearchParams({ status: s })
    else setSearchParams({})
  }

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            Track repair intake, status pipeline, and convert ready jobs directly to bills.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search ticket #, customer, device..."
              className="input pl-9"
            />
          </div>
          <Button
            variant="primary"
            onClick={() => {
              setEditTicket(null)
              setShowForm(true)
            }}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            New Ticket
          </Button>
        </div>
      </div>

      {/* Status Filter Pills with Live Counts */}
      <div className="flex flex-wrap gap-2">
        {['', ...ALL_STATUSES].map(s => {
          const active = statusFilter === s
          const count = countsByStatus[s] ?? 0
          return (
            <button
              key={s || 'all'}
              type="button"
              onClick={() => selectFilter(s)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span>{s || 'All'}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Table / Mobile Cards */}
      {loading ? (
        <SkeletonTable rows={6} cols={7} />
      ) : (
        <Card className="overflow-hidden">
          {filteredTickets.length === 0 ? (
            <EmptyState
              icon={<Wrench className="h-6 w-6" />}
              message="No repair tickets found."
              description="Try clearing the status filter or create a new repair job card."
            />
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="table-th">Ticket #</th>
                      <th className="table-th">Customer</th>
                      <th className="table-th">Device</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Received</th>
                      <th className="table-th">Expected</th>
                      <th className="table-th text-right">Est. Cost</th>
                      <th className="table-th text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTickets.map(t => {
                      const locked = t.status === 'Billed' || t.status === 'Cancelled'
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="table-td">
                            <Link
                              to={`/tickets/${t.id}`}
                              className="font-semibold text-blue-600 hover:underline tabular-nums"
                            >
                              {t.ticketNumber}
                            </Link>
                          </td>
                          <td className="table-td">
                            <p className="font-medium text-slate-900">{t.customerName}</p>
                            <p className="text-xs text-slate-500 tabular-nums">{t.customerPhone}</p>
                          </td>
                          <td className="table-td font-medium text-slate-800 max-w-[200px] truncate">
                            {t.deviceName}
                          </td>
                          <td className="table-td">
                            {locked ? (
                              <Badge variant={ticketBadgeVariant(t.status)} dot>
                                {t.status}
                              </Badge>
                            ) : (
                              <select
                                aria-label={`Update status for ${t.ticketNumber}`}
                                value={t.status}
                                disabled={updatingId === t.id}
                                onChange={e => handleStatusChange(t.id, e.target.value)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:opacity-50 cursor-pointer"
                              >
                                {EDITABLE_STATUSES.map(s => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>
                          <td className="table-td text-slate-500 tabular-nums">
                            {formatDate(t.receivedDate)}
                          </td>
                          <td className="table-td text-slate-500 tabular-nums">
                            {formatDate(t.expectedDeliveryDate)}
                          </td>
                          <td className="table-td text-right font-semibold text-slate-900 tabular-nums">
                            {t.estimatedCost ? formatINR(t.estimatedCost) : '—'}
                          </td>
                          <td className="table-td text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {t.status === 'Ready for Pickup' && (
                                <Button
                                  size="xs"
                                  variant="success"
                                  onClick={() => navigate('/billing', { state: { ticketId: t.id } })}
                                  leftIcon={<Receipt className="h-3 w-3" />}
                                >
                                  Convert to Bill
                                </Button>
                              )}
                              {!locked && (
                                <Button
                                  size="xs"
                                  variant="ghost"
                                  onClick={() => {
                                    setEditTicket(t)
                                    setShowForm(true)
                                  }}
                                  leftIcon={<Pencil className="h-3.5 w-3.5" />}
                                >
                                  Edit
                                </Button>
                              )}
                              <Link
                                to={`/tickets/${t.id}`}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="lg:hidden divide-y divide-slate-100">
                {filteredTickets.map(t => {
                  const locked = t.status === 'Billed' || t.status === 'Cancelled'
                  return (
                    <div key={t.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            to={`/tickets/${t.id}`}
                            className="text-sm font-bold text-blue-600 tabular-nums"
                          >
                            {t.ticketNumber}
                          </Link>
                          <p className="text-sm font-semibold text-slate-900 mt-0.5">
                            {t.deviceName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {t.customerName} · <span className="tabular-nums">{t.customerPhone}</span>
                          </p>
                        </div>
                        <span className="text-sm font-bold text-slate-900 tabular-nums">
                          {t.estimatedCost ? formatINR(t.estimatedCost) : '—'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {locked ? (
                          <Badge variant={ticketBadgeVariant(t.status)} dot>
                            {t.status}
                          </Badge>
                        ) : (
                          <select
                            aria-label={`Update status for ${t.ticketNumber}`}
                            value={t.status}
                            disabled={updatingId === t.id}
                            onChange={e => handleStatusChange(t.id, e.target.value)}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800"
                          >
                            {EDITABLE_STATUSES.map(s => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        )}

                        <div className="flex items-center gap-1.5">
                          {t.status === 'Ready for Pickup' && (
                            <Button
                              size="xs"
                              variant="success"
                              onClick={() => navigate('/billing', { state: { ticketId: t.id } })}
                              leftIcon={<Receipt className="h-3 w-3" />}
                            >
                              Convert to Bill
                            </Button>
                          )}
                          {!locked && (
                            <Button
                              size="xs"
                              variant="secondary"
                              onClick={() => {
                                setEditTicket(t)
                                setShowForm(true)
                              }}
                              leftIcon={<Pencil className="h-3 w-3" />}
                            >
                              Edit
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </Card>
      )}

      <TicketDrawer
        ticket={editTicket}
        customers={customers}
        onCustomerAdded={c => setCustomers(prev => [c, ...prev])}
        open={showForm}
        onClose={() => setShowForm(false)}
        onDone={load}
      />
    </div>
  )
}
