// ============================================================
//  src/pages/Credits/CreditsPage.tsx
//  Borrow (Payable) & Lend (Receivable / Udhar) Management
//  with Partial Payment Installments & Full Audit History
// ============================================================
import { useEffect, useState, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  HandCoins,
  ArrowDownLeft,
  ArrowUpRight,
  Scale,
  Plus,
  Search,
  History,
  IndianRupee,
  Trash2,
  CheckCircle2,
  Clock,
  Banknote,
  Smartphone,
  CreditCard,
} from 'lucide-react'
import { creditsApi, customersApi } from '../../api'
import type {
  CreditLedgerDto,
  CreditLedgerDetailDto,
  CreditSummaryDto,
  CreditEntryType,
  CreditStatus,
  CustomerDto,
  CreateCreditLedgerRequest,
  RecordCreditPaymentRequest,
} from '../../types'
import { formatDate, formatINR } from '../../utils/format'
import { useAuth } from '../../context/AuthContext'
import {
  Card,
  Button,
  Badge,
  Drawer,
  SkeletonCard,
  SkeletonTable,
} from '../../components/ui'
import { EmptyState } from '../../components/common/EmptyState'

function statusVariant(status: CreditStatus) {
  if (status === 'Settled') return 'success'
  if (status === 'Partial') return 'warning'
  return 'danger'
}

// ── Create Borrow / Lend Slide-Over Drawer ───────────────────
function CreateCreditDrawer({
  customers,
  open,
  onClose,
  onCreated,
}: {
  customers: CustomerDto[]
  open: boolean
  onClose: () => void
  onCreated: () => void
}) {
  const [entryType, setEntryType] = useState<CreditEntryType>('Lend')
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateCreditLedgerRequest>({
    defaultValues: {
      entryType: 'Lend',
      initialPaidAmount: 0,
      paymentMethod: 'Cash',
      transactionDate: new Date().toISOString().slice(0, 10),
    },
  })

  const totalAmount = watch('totalAmount') || 0
  const initialPaid = watch('initialPaidAmount') || 0

  useEffect(() => {
    if (!open) return
    setEntryType('Lend')
    setSelectedCustomerId('')
    reset({
      entryType: 'Lend',
      partyName: '',
      partyPhone: '',
      title: '',
      totalAmount: undefined,
      initialPaidAmount: 0,
      paymentMethod: 'Cash',
      transactionDate: new Date().toISOString().slice(0, 10),
      dueDate: '',
      notes: '',
    })
  }, [open, reset])

  const handleCustomerPick = (idStr: string) => {
    setSelectedCustomerId(idStr)
    if (!idStr) return
    const cust = customers.find(c => c.id === Number(idStr))
    if (cust) {
      setValue('partyName', cust.fullName, { shouldValidate: true })
      setValue('partyPhone', cust.phone)
    }
  }

  const onSubmit = async (data: CreateCreditLedgerRequest) => {
    if ((data.initialPaidAmount || 0) > data.totalAmount) {
      toast.error('Initial paid amount cannot exceed total amount.')
      return
    }
    setSubmitting(true)
    try {
      await creditsApi.create({
        ...data,
        entryType,
        customerId: selectedCustomerId ? Number(selectedCustomerId) : undefined,
        initialPaidAmount: Number(data.initialPaidAmount) || 0,
        dueDate: data.dueDate || undefined,
        notes: data.notes?.trim() || undefined,
      })
      toast.success(
        entryType === 'Lend'
          ? 'Lend (Receivable) record created.'
          : 'Borrow (Payable) record created.'
      )
      onCreated()
      onClose()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to create credit record.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="New Borrow / Lend Entry"
      subtitle="Track money lent to customers or borrowed from suppliers/lenders"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-credit-form"
            loading={submitting}
            leftIcon={<HandCoins className="h-4 w-4" />}
          >
            Save Entry
          </Button>
        </>
      }
    >
      <form id="create-credit-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Entry Type Toggle */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Transaction Type *
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setEntryType('Lend')}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                entryType === 'Lend'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4" />
              Lend (To Receive)
            </button>
            <button
              type="button"
              onClick={() => setEntryType('Borrow')}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                entryType === 'Borrow'
                  ? 'border-rose-500 bg-rose-50 text-rose-700 shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              Borrow (To Pay)
            </button>
          </div>
        </div>

        {/* Optional Customer Picker (for Lend) */}
        {entryType === 'Lend' && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Link Existing Customer (Optional)
            </label>
            <select
              className="input"
              value={selectedCustomerId}
              onChange={e => handleCustomerPick(e.target.value)}
            >
              <option value="">— External party / walk-in —</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>
                  {c.fullName} · {c.phone}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              {entryType === 'Lend' ? 'Borrower / Customer Name *' : 'Lender / Supplier Name *'}
            </label>
            <input
              className="input"
              placeholder={entryType === 'Lend' ? 'e.g. Suresh Electricals' : 'e.g. Bosch Distributor'}
              {...register('partyName', { required: 'Party name is required' })}
            />
            {errors.partyName && (
              <p className="mt-1 text-xs text-rose-600">{errors.partyName.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Phone Number
            </label>
            <input
              type="tel"
              className="input tabular-nums"
              placeholder="9876543210"
              {...register('partyPhone')}
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Description / Reason *
          </label>
          <input
            className="input"
            placeholder={
              entryType === 'Lend'
                ? 'e.g. Motor winding credit / Cash advance'
                : 'e.g. Armature & bearing bulk stock credit'
            }
            {...register('title', { required: 'Description is required' })}
          />
          {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Total Amount (₹) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="input tabular-nums"
              placeholder="0.00"
              {...register('totalAmount', {
                required: 'Total amount is required',
                min: { value: 0.01, message: 'Must be greater than 0' },
                valueAsNumber: true,
              })}
            />
            {errors.totalAmount && (
              <p className="mt-1 text-xs text-rose-600">{errors.totalAmount.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Paid Upfront (₹)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              className="input tabular-nums"
              placeholder="0.00"
              {...register('initialPaidAmount', { valueAsNumber: true })}
            />
          </div>
        </div>

        {totalAmount > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">
              Remaining Balance ({entryType === 'Lend' ? 'To Receive' : 'To Pay'})
            </span>
            <span className="text-sm font-bold text-slate-900 tabular-nums">
              {formatINR(Math.max(0, totalAmount - (Number(initialPaid) || 0)))}
            </span>
          </div>
        )}

        {Number(initialPaid) > 0 && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Initial Payment Method
            </label>
            <select className="input" {...register('paymentMethod')}>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Transaction Date
            </label>
            <input type="date" className="input tabular-nums" {...register('transactionDate')} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Due Date (Optional)
            </label>
            <input type="date" className="input tabular-nums" {...register('dueDate')} />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Notes
          </label>
          <textarea
            rows={2}
            className="input resize-none"
            placeholder="Optional terms or reference..."
            {...register('notes')}
          />
        </div>
      </form>
    </Drawer>
  )
}

// ── Payment Recording & Full Timeline Drawer ─────────────────
function CreditDetailDrawer({
  ledgerId,
  open,
  onClose,
  onUpdated,
}: {
  ledgerId: number | null
  open: boolean
  onClose: () => void
  onUpdated: () => void
}) {
  const { isAdmin } = useAuth()
  const [detail, setDetail] = useState<CreditLedgerDetailDto | null>(null)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<'Cash' | 'UPI' | 'Card'>('Cash')
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')

  const loadDetail = useCallback(() => {
    if (!ledgerId) return
    setLoading(true)
    creditsApi
      .getById(ledgerId)
      .then(d => {
        setDetail(d)
        setAmount(d.remainingBalance > 0 ? String(d.remainingBalance) : '')
        setNotes('')
      })
      .catch(() => toast.error('Failed to load credit details.'))
      .finally(() => setLoading(false))
  }, [ledgerId])

  useEffect(() => {
    if (open && ledgerId) loadDetail()
  }, [open, ledgerId, loadDetail])

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!detail) return
    const num = parseFloat(amount)
    if (!num || num <= 0) {
      toast.error('Enter a valid payment amount.')
      return
    }
    if (num > detail.remainingBalance) {
      toast.error(`Cannot exceed remaining balance (${formatINR(detail.remainingBalance)}).`)
      return
    }

    setSubmitting(true)
    try {
      const payload: RecordCreditPaymentRequest = {
        amount: num,
        paymentMethod: method,
        paymentDate: payDate || undefined,
        notes: notes.trim() || undefined,
      }
      const updated = await creditsApi.recordPayment(detail.id, payload)
      setDetail(updated)
      setAmount(updated.remainingBalance > 0 ? String(updated.remainingBalance) : '')
      setNotes('')
      toast.success(`Recorded ${formatINR(num)} payment`)
      onUpdated()
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to record payment.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!detail) return
    setDeleting(true)
    try {
      await creditsApi.remove(detail.id)
      toast.success(`Deleted ${detail.ledgerNumber}`)
      onUpdated()
      onClose()
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Could not delete record.')
    } finally {
      setDeleting(false)
    }
  }

  const pct =
    detail && detail.totalAmount > 0
      ? Math.min(100, Math.round((detail.paidAmount / detail.totalAmount) * 100))
      : 0

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={detail ? `${detail.ledgerNumber} — ${detail.partyName}` : 'Credit Record'}
      subtitle={detail ? detail.title : undefined}
      size="md"
    >
      {loading || !detail ? (
        <div className="py-12 text-center text-xs text-slate-500">Loading payment record...</div>
      ) : (
        <div className="space-y-6">
          {/* Summary Box */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant={detail.entryType === 'Lend' ? 'info' : 'danger'}>
                  {detail.entryType === 'Lend' ? 'Lend (To Receive)' : 'Borrow (To Pay)'}
                </Badge>
                <Badge variant={statusVariant(detail.status)} dot>
                  {detail.status}
                </Badge>
              </div>
              {detail.invoiceId && detail.invoiceNumber && (
                <Link
                  to={`/invoices/${detail.invoiceId}`}
                  onClick={onClose}
                  className="text-xs font-semibold text-blue-600 hover:underline tabular-nums"
                >
                  {detail.invoiceNumber} →
                </Link>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Total</p>
                <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                  {formatINR(detail.totalAmount)}
                </p>
              </div>
              <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Paid</p>
                <p className="text-sm font-bold text-emerald-700 tabular-nums mt-0.5">
                  {formatINR(detail.paidAmount)}
                </p>
              </div>
              <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Balance</p>
                <p className="text-sm font-bold text-rose-600 tabular-nums mt-0.5">
                  {formatINR(detail.remainingBalance)}
                </p>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-500 mb-1 tabular-nums">
                <span>Settlement Progress</span>
                <span className="font-semibold text-slate-700">{pct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    pct >= 100 ? 'bg-emerald-500' : 'bg-blue-600'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-500 pt-1">
              <span>Date: {formatDate(detail.transactionDate)}</span>
              {detail.dueDate && <span>Due: {formatDate(detail.dueDate)}</span>}
              {detail.partyPhone && <span className="tabular-nums">Phone: {detail.partyPhone}</span>}
            </div>
          </div>

          {/* Record Partial / Full Installment Form */}
          {detail.remainingBalance > 0 ? (
            <form
              onSubmit={handleRecordPayment}
              className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  {detail.entryType === 'Lend'
                    ? 'Record Partial / Full Receipt'
                    : 'Record Partial / Full Repayment'}
                </h3>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setAmount((Math.round((detail.remainingBalance / 2) * 100) / 100).toString())
                    }
                    className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => setAmount(String(detail.remainingBalance))}
                    className="rounded border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                  >
                    Full Balance
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={detail.remainingBalance}
                    required
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    className="input bg-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={e => setPayDate(e.target.value)}
                    className="input bg-white tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { val: 'Cash', icon: Banknote },
                    { val: 'UPI', icon: Smartphone },
                    { val: 'Card', icon: CreditCard },
                  ] as const
                ).map(({ val, icon: Icon }) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setMethod(val)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${
                      method === val
                        ? 'border-blue-600 bg-white text-blue-700 shadow-xs'
                        : 'border-slate-200 bg-white/70 text-slate-600'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {val}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Installment note / UPI ref (optional)"
                className="input bg-white"
              />

              <Button
                type="submit"
                variant="primary"
                loading={submitting}
                leftIcon={<IndianRupee className="h-4 w-4" />}
                className="w-full"
              >
                Save Payment
              </Button>
            </form>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              This credit record is 100% settled.
            </div>
          )}

          {/* Complete Installment Payment History */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <History className="h-3.5 w-3.5" />
                Payment History ({detail.payments.length})
              </h3>
            </div>

            {detail.payments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-500">
                No partial payments recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {detail.payments.map(p => (
                  <div key={p.id} className="p-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-emerald-700 tabular-nums">
                          {formatINR(p.amount)}
                        </span>
                        <Badge variant="neutral">{p.paymentMethod}</Badge>
                      </div>
                      {p.notes && <p className="text-xs text-slate-600 mt-1">{p.notes}</p>}
                      <p className="text-[11px] text-slate-400 mt-1">
                        Recorded by {p.recordedByName}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-500 tabular-nums shrink-0">
                      {formatDate(p.paymentDate)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Admin delete for standalone entries */}
          {isAdmin && !detail.invoiceId && (
            <div className="pt-2 border-t border-slate-200 flex justify-end">
              <Button
                size="xs"
                variant="danger"
                loading={deleting}
                onClick={handleDelete}
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              >
                Delete Entry
              </Button>
            </div>
          )}
        </div>
      )}
    </Drawer>
  )
}

// ── Main Borrow & Lend Page ──────────────────────────────────
export default function CreditsPage() {
  const [items, setItems] = useState<CreditLedgerDto[]>([])
  const [summary, setSummary] = useState<CreditSummaryDto>({
    totalLendOutstanding: 0,
    totalBorrowOutstanding: 0,
    netBalance: 0,
    openLendCount: 0,
    openBorrowCount: 0,
  })
  const [customers, setCustomers] = useState<CustomerDto[]>([])
  const [loading, setLoading] = useState(true)

  const [typeFilter, setTypeFilter] = useState<'' | CreditEntryType>('')
  const [statusFilter, setStatusFilter] = useState<'' | CreditStatus>('')
  const [search, setSearch] = useState('')

  const [showCreate, setShowCreate] = useState(false)
  const [activeLedgerId, setActiveLedgerId] = useState<number | null>(null)

  const load = useCallback(() => {
    setLoading(true)
    Promise.all([creditsApi.getAll(), customersApi.getAll()])
      .then(([res, custs]) => {
        setSummary(res.summary)
        setItems(res.items)
        setCustomers(custs)
      })
      .catch(() => toast.error('Failed to load Borrow & Lend ledger.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const counts = useMemo(() => {
    const lend = items.filter(i => i.entryType === 'Lend').length
    const borrow = items.filter(i => i.entryType === 'Borrow').length
    return { all: items.length, lend, borrow }
  }, [items])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter(i => {
      if (typeFilter && i.entryType !== typeFilter) return false
      if (statusFilter && i.status !== statusFilter) return false
      if (!q) return true
      return (
        i.partyName.toLowerCase().includes(q) ||
        (i.partyPhone?.toLowerCase().includes(q) ?? false) ||
        i.ledgerNumber.toLowerCase().includes(q) ||
        i.title.toLowerCase().includes(q) ||
        (i.invoiceNumber?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [items, typeFilter, statusFilter, search])

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Track customer credit lent (Udhar), money borrowed from suppliers, and every partial payment installment.
        </p>
        <Button
          variant="primary"
          onClick={() => setShowCreate(true)}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          New Borrow / Lend
        </Button>
      </div>

      {/* 3 KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                To Receive (Lent / Udhar)
              </p>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600">
                <ArrowDownLeft className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-emerald-700 tabular-nums">
              {formatINR(summary.totalLendOutstanding)}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {summary.openLendCount} open receivable record(s)
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                To Pay (Borrowed / Credit)
              </p>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600">
                <ArrowUpRight className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-rose-600 tabular-nums">
              {formatINR(summary.totalBorrowOutstanding)}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {summary.openBorrowCount} open payable record(s)
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Net Credit Position
              </p>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600">
                <Scale className="h-4 w-4" />
              </div>
            </div>
            <p
              className={`mt-3 text-2xl font-bold tabular-nums ${
                summary.netBalance >= 0 ? 'text-slate-900' : 'text-rose-600'
              }`}
            >
              {formatINR(summary.netBalance)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {summary.netBalance >= 0 ? 'Net receivable in your favor' : 'Net payable owed'}
            </p>
          </Card>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
            {(
              [
                { key: '', label: `All (${counts.all})` },
                { key: 'Lend', label: `Lent (${counts.lend})` },
                { key: 'Borrow', label: `Borrowed (${counts.borrow})` },
              ] as const
            ).map(tab => (
              <button
                key={tab.key || 'all'}
                type="button"
                onClick={() => setTypeFilter(tab.key)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  typeFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['', 'Open', 'Partial', 'Settled'] as const).map(st => (
              <button
                key={st || 'all-st'}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {st || 'All Status'}
              </button>
            ))}
          </div>
        </div>

        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search party, phone, ledger #, invoice..."
            className="input pl-9"
          />
        </div>
      </div>

      {/* Ledger Table / Mobile Cards */}
      {loading ? (
        <SkeletonTable rows={6} cols={7} />
      ) : (
        <Card className="overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<HandCoins className="h-6 w-6" />}
              message="No borrow or lend records found."
              description="Partial or pending invoices appear here automatically, or add a manual entry."
            />
          ) : (
            <>
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="table-th">Ledger #</th>
                      <th className="table-th">Type</th>
                      <th className="table-th">Party</th>
                      <th className="table-th">Description / Ref</th>
                      <th className="table-th text-right">Total</th>
                      <th className="table-th text-right">Paid</th>
                      <th className="table-th text-right">Balance Due</th>
                      <th className="table-th">Status</th>
                      <th className="table-th text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map(item => (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="table-td font-semibold text-slate-900 tabular-nums">
                          {item.ledgerNumber}
                          <div className="text-[11px] font-normal text-slate-400">
                            {formatDate(item.transactionDate)}
                          </div>
                        </td>
                        <td className="table-td">
                          <Badge variant={item.entryType === 'Lend' ? 'info' : 'danger'}>
                            {item.entryType === 'Lend' ? 'Lend (In)' : 'Borrow (Out)'}
                          </Badge>
                        </td>
                        <td className="table-td">
                          {item.customerId ? (
                            <Link
                              to={`/customers/${item.customerId}`}
                              className="font-semibold text-blue-600 hover:underline"
                            >
                              {item.partyName}
                            </Link>
                          ) : (
                            <span className="font-semibold text-slate-900">{item.partyName}</span>
                          )}
                          {item.partyPhone && (
                            <div className="text-xs text-slate-500 tabular-nums">
                              {item.partyPhone}
                            </div>
                          )}
                        </td>
                        <td className="table-td max-w-[220px]">
                          <p className="truncate font-medium text-slate-800">{item.title}</p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400">
                            {item.invoiceId && item.invoiceNumber && (
                              <Link
                                to={`/invoices/${item.invoiceId}`}
                                className="text-blue-600 hover:underline tabular-nums"
                              >
                                {item.invoiceNumber}
                              </Link>
                            )}
                            {item.dueDate && (
                              <span className="inline-flex items-center gap-0.5 tabular-nums">
                                <Clock className="h-3 w-3" /> Due {formatDate(item.dueDate)}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="table-td text-right font-medium text-slate-700 tabular-nums">
                          {formatINR(item.totalAmount)}
                        </td>
                        <td className="table-td text-right font-medium text-emerald-700 tabular-nums">
                          {formatINR(item.paidAmount)}
                        </td>
                        <td className="table-td text-right font-bold text-slate-900 tabular-nums">
                          {formatINR(item.remainingBalance)}
                        </td>
                        <td className="table-td">
                          <Badge variant={statusVariant(item.status)} dot>
                            {item.status}
                          </Badge>
                        </td>
                        <td className="table-td text-right">
                          <Button
                            size="xs"
                            variant={item.remainingBalance > 0 ? 'primary' : 'secondary'}
                            onClick={() => setActiveLedgerId(item.id)}
                            leftIcon={
                              item.remainingBalance > 0 ? (
                                <IndianRupee className="h-3 w-3" />
                              ) : (
                                <History className="h-3 w-3" />
                              )
                            }
                          >
                            {item.remainingBalance > 0
                              ? `Pay (${item.paymentCount})`
                              : `History (${item.paymentCount})`}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="lg:hidden divide-y divide-slate-100">
                {filtered.map(item => (
                  <div key={item.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-700 tabular-nums">
                            {item.ledgerNumber}
                          </span>
                          <Badge variant={item.entryType === 'Lend' ? 'info' : 'danger'}>
                            {item.entryType}
                          </Badge>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 mt-1">
                          {item.partyName}
                        </p>
                        <p className="text-xs text-slate-500">{item.title}</p>
                      </div>
                      <Badge variant={statusVariant(item.status)} dot>
                        {item.status}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs tabular-nums">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Total</span>
                        <span className="font-semibold text-slate-800">
                          {formatINR(item.totalAmount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Paid</span>
                        <span className="font-semibold text-emerald-700">
                          {formatINR(item.paidAmount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Balance</span>
                        <span className="font-bold text-rose-600">
                          {formatINR(item.remainingBalance)}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Button
                        size="xs"
                        variant={item.remainingBalance > 0 ? 'primary' : 'secondary'}
                        onClick={() => setActiveLedgerId(item.id)}
                        leftIcon={<History className="h-3 w-3" />}
                      >
                        {item.remainingBalance > 0
                          ? 'Record Payment / History'
                          : `View History (${item.paymentCount})`}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      )}

      <CreateCreditDrawer
        customers={customers}
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={load}
      />

      <CreditDetailDrawer
        ledgerId={activeLedgerId}
        open={activeLedgerId !== null}
        onClose={() => setActiveLedgerId(null)}
        onUpdated={load}
      />
    </div>
  )
}
