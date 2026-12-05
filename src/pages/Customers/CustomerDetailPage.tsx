// ============================================================
//  src/pages/Customers/CustomerDetailPage.tsx
//  Customer profile, KPIs, tabbed invoice & ticket history
//  with 1-click Invoice Preview/Print & Convert to Bill
// ============================================================
import { useEffect, useState, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  FileText,
  Wrench,
  IndianRupee,
  Pencil,
  Plus,
  Eye,
  Receipt,
} from 'lucide-react'
import { customersApi, ticketsApi } from '../../api'
import type {
  CustomerDetailDto,
  InvoiceSummaryDto,
  TicketSummaryDto,
  UpdateCustomerRequest,
  CreateTicketRequest,
} from '../../types'
import {
  formatDate,
  formatINR,
  paymentBadgeVariant,
  ticketBadgeVariant,
} from '../../utils/format'
import {
  Card,
  Badge,
  Button,
  Drawer,
  Skeleton,
} from '../../components/ui'
import { EmptyState } from '../../components/common/EmptyState'
import { InvoicePreviewModal } from '../../components/invoice/InvoicePreviewModal'
import { RecordInvoicePaymentModal } from '../../components/invoice/RecordInvoicePaymentModal'

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const customerId = parseInt(id ?? '0', 10)

  const [customer, setCustomer] = useState<CustomerDetailDto | null>(null)
  const [invoices, setInvoices] = useState<InvoiceSummaryDto[]>([])
  const [tickets, setTickets] = useState<TicketSummaryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'invoices' | 'tickets'>('invoices')

  const [showEditCustomer, setShowEditCustomer] = useState(false)
  const [showNewTicket, setShowNewTicket] = useState(false)
  const [previewInvoiceId, setPreviewInvoiceId] = useState<number | null>(null)
  const [payInvoice, setPayInvoice] = useState<InvoiceSummaryDto | null>(null)

  const loadData = useCallback(() => {
    if (!customerId) return
    setLoading(true)
    Promise.all([
      customersApi.getById(customerId),
      customersApi.getInvoices(customerId),
      customersApi.getTickets(customerId),
    ])
      .then(([c, inv, tkt]) => {
        setCustomer(c)
        setInvoices(inv)
        setTickets(tkt)
      })
      .catch(() => toast.error('Failed to load customer profile.'))
      .finally(() => setLoading(false))
  }, [customerId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const {
    register: regCustomer,
    handleSubmit: handleCustomerSubmit,
    reset: resetCustomer,
  } = useForm<UpdateCustomerRequest>()
  const [savingCustomer, setSavingCustomer] = useState(false)

  useEffect(() => {
    if (customer) {
      resetCustomer({
        fullName: customer.fullName,
        phone: customer.phone,
        email: customer.email || '',
        address: customer.address || '',
      })
    }
  }, [customer, resetCustomer])

  const onSaveCustomer = async (data: UpdateCustomerRequest) => {
    if (!customer) return
    setSavingCustomer(true)
    try {
      await customersApi.update(customer.id, {
        fullName: data.fullName.trim(),
        phone: data.phone.trim(),
        email: data.email?.trim() || undefined,
        address: data.address?.trim() || undefined,
      })
      toast.success('Customer updated.')
      setShowEditCustomer(false)
      loadData()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to update customer.')
    } finally {
      setSavingCustomer(false)
    }
  }

  const {
    register: regTicket,
    handleSubmit: handleTicketSubmit,
    reset: resetTicket,
  } = useForm<CreateTicketRequest>()
  const [creatingTicket, setCreatingTicket] = useState(false)

  const onCreateTicket = async (data: CreateTicketRequest) => {
    if (!customer) return
    setCreatingTicket(true)
    try {
      await ticketsApi.create({
        customerId: customer.id,
        deviceName: data.deviceName.trim(),
        reportedIssue: data.reportedIssue.trim(),
        estimatedCost:
          typeof data.estimatedCost === 'number' && Number.isFinite(data.estimatedCost)
            ? data.estimatedCost
            : undefined,
        expectedDeliveryDate: data.expectedDeliveryDate || undefined,
        notes: data.notes?.trim() || undefined,
      })
      toast.success('Repair ticket created.')
      resetTicket({})
      setShowNewTicket(false)
      loadData()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to create ticket.')
    } finally {
      setCreatingTicket(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-5">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    )
  }

  if (!customer) {
    return (
      <Card className="max-w-xl mx-auto p-10 text-center space-y-3">
        <p className="text-sm text-slate-500">Customer not found.</p>
        <Link to="/customers" className="btn-secondary inline-flex">
          <ArrowLeft className="h-4 w-4" /> Back to Customers
        </Link>
      </Card>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to="/customers"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600 mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All Customers
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">{customer.fullName}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Customer since <span className="tabular-nums">{formatDate(customer.createdAt)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowEditCustomer(true)}
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
          >
            Edit Profile
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowNewTicket(true)}
            leftIcon={<Wrench className="h-3.5 w-3.5 text-sky-600" />}
          >
            New Ticket
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/billing')}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
          >
            Create Bill
          </Button>
        </div>
      </div>

      {/* Contact + KPI Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4 space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Contact Details
          </p>
          <div className="space-y-2 text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="font-medium tabular-nums">{customer.phone}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{customer.email || 'No email on file'}</span>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed text-slate-500">
                {customer.address || 'No address on file'}
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Invoices</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {customer.totalInvoices}
            </p>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600">
            <IndianRupee className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Spent</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {formatINR(customer.totalSpent)}
            </p>
            {(customer.outstandingCredit ?? 0) > 0 && (
              <Link
                to="/credits"
                className="mt-1 inline-block text-xs font-semibold text-rose-600 hover:underline tabular-nums"
              >
                Udhar Due: {formatINR(customer.outstandingCredit ?? 0)} →
              </Link>
            )}
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-600">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Repair Tickets</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {customer.totalTickets}
            </p>
          </div>
        </Card>
      </div>

      {/* History Tabs */}
      <div className="space-y-4">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('invoices')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'invoices'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Invoice History ({invoices.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tickets')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'tickets'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Repair Tickets ({tickets.length})
          </button>
        </div>

        {/* Invoices Tab */}
        {activeTab === 'invoices' && (
          <Card className="overflow-hidden">
            {invoices.length === 0 ? (
              <EmptyState message="No invoices recorded for this customer." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="table-th">Invoice #</th>
                      <th className="table-th">Date</th>
                      <th className="table-th">Ticket Ref</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Method</th>
                      <th className="table-th text-right">Total (₹)</th>
                      <th className="table-th text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoices.map(inv => (
                      <tr key={inv.id} className="hover:bg-slate-50/70">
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
                        <td className="table-td">
                          <Badge variant={paymentBadgeVariant(inv.paymentStatus)} dot>
                            {inv.paymentStatus}
                          </Badge>
                        </td>
                        <td className="table-td text-slate-600">{inv.paymentMethod || '—'}</td>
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
                                onClick={() => setPayInvoice(inv)}
                                leftIcon={<IndianRupee className="h-3 w-3" />}
                              >
                                Pay
                              </Button>
                            )}
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => setPreviewInvoiceId(inv.id)}
                              leftIcon={<Eye className="h-3.5 w-3.5" />}
                            >
                              Preview / Print
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        {/* Tickets Tab */}
        {activeTab === 'tickets' && (
          <Card className="overflow-hidden">
            {tickets.length === 0 ? (
              <EmptyState message="No repair tickets recorded for this customer." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="table-th">Ticket #</th>
                      <th className="table-th">Device</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Received</th>
                      <th className="table-th text-right">Est. Cost</th>
                      <th className="table-th text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tickets.map(tkt => (
                      <tr key={tkt.id} className="hover:bg-slate-50/70">
                        <td className="table-td">
                          <Link
                            to={`/tickets/${tkt.id}`}
                            className="font-semibold text-blue-600 hover:underline tabular-nums"
                          >
                            {tkt.ticketNumber}
                          </Link>
                        </td>
                        <td className="table-td font-medium text-slate-800">{tkt.deviceName}</td>
                        <td className="table-td">
                          <Badge variant={ticketBadgeVariant(tkt.status)} dot>
                            {tkt.status}
                          </Badge>
                        </td>
                        <td className="table-td text-slate-500 tabular-nums">
                          {formatDate(tkt.receivedDate)}
                        </td>
                        <td className="table-td text-right font-semibold text-slate-900 tabular-nums">
                          {tkt.estimatedCost ? formatINR(tkt.estimatedCost) : '—'}
                        </td>
                        <td className="table-td text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {tkt.status === 'Ready for Pickup' && (
                              <Button
                                size="xs"
                                variant="success"
                                onClick={() =>
                                  navigate('/billing', { state: { ticketId: tkt.id } })
                                }
                                leftIcon={<Receipt className="h-3 w-3" />}
                              >
                                Convert to Bill
                              </Button>
                            )}
                            <Link
                              to={`/tickets/${tkt.id}`}
                              className="text-xs font-medium text-blue-600 hover:underline px-2"
                            >
                              Details →
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}
      </div>

      {/* Edit Customer Drawer */}
      <Drawer
        open={showEditCustomer}
        onClose={() => setShowEditCustomer(false)}
        title="Edit Customer Profile"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowEditCustomer(false)}>
              Cancel
            </Button>
            <Button type="submit" form="cust-detail-edit" loading={savingCustomer}>
              Save Changes
            </Button>
          </>
        }
      >
        <form
          id="cust-detail-edit"
          onSubmit={handleCustomerSubmit(onSaveCustomer)}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Full Name *
            </label>
            <input className="input" {...regCustomer('fullName', { required: true })} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Phone *
            </label>
            <input className="input tabular-nums" type="tel" {...regCustomer('phone', { required: true })} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Email
            </label>
            <input className="input" type="email" {...regCustomer('email')} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Address
            </label>
            <textarea rows={3} className="input resize-none" {...regCustomer('address')} />
          </div>
        </form>
      </Drawer>

      {/* New Ticket Drawer */}
      <Drawer
        open={showNewTicket}
        onClose={() => setShowNewTicket(false)}
        title={`New Ticket — ${customer.fullName}`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowNewTicket(false)}>
              Cancel
            </Button>
            <Button type="submit" form="cust-detail-ticket" loading={creatingTicket}>
              Create Ticket
            </Button>
          </>
        }
      >
        <form
          id="cust-detail-ticket"
          onSubmit={handleTicketSubmit(onCreateTicket)}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Device Name *
            </label>
            <input
              className="input"
              placeholder="e.g. 1HP Water Pump Motor"
              {...regTicket('deviceName', { required: true })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Reported Issue *
            </label>
            <textarea
              rows={3}
              className="input resize-none"
              placeholder="Coil burnt, noise, etc."
              {...regTicket('reportedIssue', { required: true })}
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
                {...regTicket('estimatedCost', { valueAsNumber: true })}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Expected Delivery
              </label>
              <input type="date" className="input tabular-nums" {...regTicket('expectedDeliveryDate')} />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Notes
            </label>
            <textarea rows={2} className="input resize-none" {...regTicket('notes')} />
          </div>
        </form>
      </Drawer>

      <InvoicePreviewModal
        invoiceId={previewInvoiceId}
        open={previewInvoiceId !== null}
        onClose={() => setPreviewInvoiceId(null)}
      />

      <RecordInvoicePaymentModal
        invoiceId={payInvoice?.id ?? null}
        invoiceNumber={payInvoice?.invoiceNumber}
        grandTotal={payInvoice?.grandTotal ?? 0}
        paidAmount={payInvoice?.paidAmount ?? 0}
        balanceDue={payInvoice?.balanceDue ?? 0}
        open={payInvoice !== null}
        onClose={() => setPayInvoice(null)}
        onSuccess={loadData}
      />
    </div>
  )
}

export default CustomerDetailPage
