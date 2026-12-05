// ============================================================
//  src/pages/RepairTickets/TicketDetailPage.tsx
//  Detailed repair ticket workflow pipeline & actions
// ============================================================
import { useEffect, useState, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  Wrench,
  CheckCircle2,
  Clock,
  User,
  Smartphone,
  Pencil,
  Receipt,
  Phone,
  Check,
} from 'lucide-react'
import { ticketsApi } from '../../api'
import type { TicketDto, TicketStatus, UpdateTicketRequest } from '../../types'
import { formatDate, formatINR, ticketBadgeVariant } from '../../utils/format'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Button,
  Drawer,
  Skeleton,
} from '../../components/ui'

const PIPELINE_STATUSES: TicketStatus[] = [
  'Received',
  'In Repair',
  'Waiting for Parts',
  'Ready for Pickup',
  'Billed',
]

const STATUS_OPTIONS: TicketStatus[] = [
  'Received',
  'In Repair',
  'Waiting for Parts',
  'Ready for Pickup',
  'Cancelled',
]

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const ticketId = parseInt(id ?? '0', 10)

  const [ticket, setTicket] = useState<TicketDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [showEditDrawer, setShowEditDrawer] = useState(false)

  const loadTicket = useCallback(() => {
    if (!ticketId) return
    setLoading(true)
    ticketsApi
      .getById(ticketId)
      .then(setTicket)
      .catch(() => toast.error('Failed to load repair ticket.'))
      .finally(() => setLoading(false))
  }, [ticketId])

  useEffect(() => {
    loadTicket()
  }, [loadTicket])

  const handleStatusChange = async (newStatus: string) => {
    if (!ticket) return
    setUpdatingStatus(true)
    try {
      await ticketsApi.updateStatus(ticket.id, newStatus)
      toast.success(`Status updated to ${newStatus}`)
      loadTicket()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to update status.')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const { register, handleSubmit, reset } = useForm<UpdateTicketRequest>()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (ticket) {
      reset({
        deviceName: ticket.deviceName,
        reportedIssue: ticket.reportedIssue,
        estimatedCost: ticket.estimatedCost,
        expectedDeliveryDate: ticket.expectedDeliveryDate
          ? ticket.expectedDeliveryDate.slice(0, 10)
          : '',
        notes: ticket.notes || '',
      })
    }
  }, [ticket, reset])

  const onSaveEdit = async (data: UpdateTicketRequest) => {
    if (!ticket) return
    setSaving(true)
    try {
      await ticketsApi.update(ticket.id, {
        ...data,
        estimatedCost:
          typeof data.estimatedCost === 'number' && Number.isFinite(data.estimatedCost)
            ? data.estimatedCost
            : undefined,
        expectedDeliveryDate: data.expectedDeliveryDate || undefined,
      })
      toast.success('Ticket details updated.')
      setShowEditDrawer(false)
      loadTicket()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to update ticket.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-5">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-36 w-full rounded-xl" />
        <div className="grid md:grid-cols-3 gap-6">
          <Skeleton className="md:col-span-2 h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    )
  }

  if (!ticket) {
    return (
      <Card className="max-w-xl mx-auto p-10 text-center space-y-3">
        <p className="text-sm text-slate-500">Ticket not found.</p>
        <Link to="/tickets" className="btn-secondary inline-flex">
          <ArrowLeft className="h-4 w-4" /> Back to Tickets
        </Link>
      </Card>
    )
  }

  const currentIdx = PIPELINE_STATUSES.indexOf(ticket.status as TicketStatus)

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to="/tickets"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600 mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Repair Tickets
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tabular-nums">
              {ticket.ticketNumber}
            </h1>
            <Badge variant={ticketBadgeVariant(ticket.status)} dot>
              {ticket.status}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Received on <span className="tabular-nums">{formatDate(ticket.receivedDate)}</span> · Logged by{' '}
            {ticket.createdByName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ticket.status !== 'Billed' && ticket.status !== 'Cancelled' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowEditDrawer(true)}
              leftIcon={<Pencil className="h-3.5 w-3.5" />}
            >
              Edit Details
            </Button>
          )}

          {ticket.status === 'Ready for Pickup' && (
            <Button
              variant="success"
              size="sm"
              onClick={() => navigate('/billing', { state: { ticketId: ticket.id } })}
              leftIcon={<Receipt className="h-4 w-4" />}
            >
              Convert to Bill
            </Button>
          )}

          {ticket.status === 'Billed' && ticket.invoiceId && (
            <Link to={`/invoices/${ticket.invoiceId}`} className="btn-primary">
              View Invoice ({ticket.invoiceNumber})
            </Link>
          )}
        </div>
      </div>

      {/* Visual Status Pipeline */}
      {ticket.status !== 'Cancelled' && (
        <Card>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Repair Workflow Stage
              </p>
              {ticket.status !== 'Billed' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Quick Status:</span>
                  <select
                    disabled={updatingStatus}
                    value={ticket.status}
                    onChange={e => handleStatusChange(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:opacity-50 cursor-pointer"
                  >
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="relative pt-1">
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden mb-4">
                <div
                  style={{
                    width: `${Math.max(10, ((currentIdx + 1) / PIPELINE_STATUSES.length) * 100)}%`,
                  }}
                  className="h-full bg-blue-600 transition-all duration-500 rounded-full"
                />
              </div>

              <div className="grid grid-cols-5 gap-1 text-center">
                {PIPELINE_STATUSES.map((step, idx) => {
                  const isPassed = currentIdx > idx
                  const isCurrent = currentIdx === idx
                  return (
                    <div key={step} className="flex flex-col items-center">
                      <div
                        className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold mb-1.5 transition-colors ${
                          isCurrent
                            ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                            : isPassed
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {isPassed || isCurrent ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                      </div>
                      <span
                        className={`text-[10px] sm:text-xs leading-tight ${
                          isCurrent
                            ? 'text-blue-700 font-semibold'
                            : isPassed
                            ? 'text-slate-700 font-medium'
                            : 'text-slate-400'
                        }`}
                      >
                        {step}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-blue-600" />
                <CardTitle>Device &amp; Fault Details</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Device Name / Model</p>
                <p className="text-base font-semibold text-slate-900 mt-0.5">{ticket.deviceName}</p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">Reported Issue</p>
                <div className="mt-1.5 rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 text-sm text-slate-800 whitespace-pre-wrap">
                  {ticket.reportedIssue}
                </div>
              </div>

              {ticket.notes && (
                <div>
                  <p className="text-xs font-medium text-slate-500">Technician Notes</p>
                  <div className="mt-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700 whitespace-pre-wrap">
                    {ticket.notes}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-600" />
                <CardTitle>Timeline</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Received Date</p>
                  <p className="font-semibold text-slate-900 mt-1 tabular-nums">
                    {formatDate(ticket.receivedDate)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Expected Delivery</p>
                  <p className="font-semibold text-slate-900 mt-1 tabular-nums">
                    {ticket.expectedDeliveryDate
                      ? formatDate(ticket.expectedDeliveryDate)
                      : 'Not specified'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Completed Date</p>
                  <p className="font-semibold text-slate-900 mt-1 tabular-nums">
                    {ticket.completedDate ? formatDate(ticket.completedDate) : 'Pending'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-blue-600" />
                <CardTitle>Customer</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Link
                  to={`/customers/${ticket.customerId}`}
                  className="text-base font-bold text-blue-600 hover:underline"
                >
                  {ticket.customerName}
                </Link>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-slate-600 tabular-nums block">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {ticket.customerPhone}
                </p>
              </div>
              <Link
                to={`/customers/${ticket.customerId}`}
                className="inline-flex text-xs font-semibold text-blue-600 hover:underline"
              >
                View Purchase &amp; Ticket History →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-blue-600" />
                <CardTitle>Repair Estimate</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-xs text-slate-500">Estimated Cost</p>
                <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {ticket.estimatedCost ? formatINR(ticket.estimatedCost) : '₹0.00'}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Non-GST estimated repair &amp; labor charge
                </p>
              </div>

              {ticket.status === 'Billed' && ticket.invoiceNumber && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" /> Billed Successfully
                  </div>
                  <p className="text-emerald-700 tabular-nums">Invoice: {ticket.invoiceNumber}</p>
                  <Link
                    to={`/invoices/${ticket.invoiceId}`}
                    className="inline-block font-semibold text-blue-600 hover:underline"
                  >
                    Open Invoice Bill →
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Edit Ticket Drawer */}
      <Drawer
        open={showEditDrawer}
        onClose={() => setShowEditDrawer(false)}
        title={`Edit ${ticket.ticketNumber}`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowEditDrawer(false)}>
              Cancel
            </Button>
            <Button type="submit" form="ticket-detail-edit" loading={saving}>
              Save Changes
            </Button>
          </>
        }
      >
        <form id="ticket-detail-edit" onSubmit={handleSubmit(onSaveEdit)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Device Name *
            </label>
            <input className="input" {...register('deviceName', { required: true })} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Reported Issue *
            </label>
            <textarea
              rows={3}
              className="input resize-none"
              {...register('reportedIssue', { required: true })}
            />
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
            <textarea rows={2} className="input resize-none" {...register('notes')} />
          </div>
        </form>
      </Drawer>
    </div>
  )
}

export default TicketDetailPage
