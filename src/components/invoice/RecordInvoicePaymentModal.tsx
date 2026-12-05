// ============================================================
//  src/components/invoice/RecordInvoicePaymentModal.tsx
//  Record partial or final installment payment on an Invoice
// ============================================================
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { IndianRupee, Banknote, Smartphone, CreditCard } from 'lucide-react'
import { invoicesApi } from '../../api'
import { formatINR } from '../../utils/format'
import { Modal, Button } from '../ui'

interface Props {
  invoiceId: number | null
  invoiceNumber?: string
  grandTotal: number
  paidAmount: number
  balanceDue: number
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

export function RecordInvoicePaymentModal({
  invoiceId,
  invoiceNumber,
  grandTotal,
  paidAmount,
  balanceDue,
  open,
  onClose,
  onSuccess,
}: Props) {
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<'Cash' | 'UPI' | 'Card'>('Cash')
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open) {
      setAmount(balanceDue > 0 ? String(balanceDue) : '')
      setNotes('')
    }
  }, [open, balanceDue])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!invoiceId) return
    const num = parseFloat(amount)
    if (!num || num <= 0) {
      toast.error('Enter a valid amount greater than 0.')
      return
    }
    if (num > balanceDue) {
      toast.error(`Amount cannot exceed balance due (${formatINR(balanceDue)}).`)
      return
    }
    setSubmitting(true)
    try {
      await invoicesApi.recordPayment(invoiceId, {
        amount: num,
        paymentDate: payDate || undefined,
        paymentMethod: method,
        notes: notes.trim() || undefined,
      })
      toast.success(`Recorded ${formatINR(num)} payment on ${invoiceNumber ?? 'invoice'}`)
      onSuccess()
      onClose()
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to record payment.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Record Payment — ${invoiceNumber ?? ''}`}
      subtitle="Recorded automatically in Borrow & Lend (Customer Udhar) ledger"
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs tabular-nums">
          <div>
            <span className="text-[10px] uppercase text-slate-400 block">Total</span>
            <span className="font-bold text-slate-900">{formatINR(grandTotal)}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase text-slate-400 block">Paid</span>
            <span className="font-bold text-emerald-700">{formatINR(paidAmount)}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase text-slate-400 block">Due</span>
            <span className="font-bold text-rose-600">{formatINR(balanceDue)}</span>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Payment Amount (₹) *
            </label>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setAmount((Math.round((balanceDue / 2) * 100) / 100).toString())}
                className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                50%
              </button>
              <button
                type="button"
                onClick={() => setAmount(String(balanceDue))}
                className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
              >
                Full Due
              </button>
            </div>
          </div>
          <input
            type="number"
            step="0.01"
            min="0.01"
            max={balanceDue}
            required
            value={amount}
            onChange={e => setAmount(e.target.value)}
            className="input tabular-nums"
          />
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
              className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold cursor-pointer ${
                method === val
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {val}
            </button>
          ))}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Payment Date
          </label>
          <input
            type="date"
            value={payDate}
            onChange={e => setPayDate(e.target.value)}
            className="input tabular-nums"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Notes
          </label>
          <input
            type="text"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Installment note or reference..."
            className="input"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} leftIcon={<IndianRupee className="h-4 w-4" />}>
            Save Payment
          </Button>
        </div>
      </form>
    </Modal>
  )
}
