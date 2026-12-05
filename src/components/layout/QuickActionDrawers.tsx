// ============================================================
//  src/components/layout/QuickActionDrawers.tsx
//  Global slide-over drawers for 1-click Ticket & Stock In
//  plus Change Password modal
// ============================================================
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { UserPlus, PackagePlus, Wrench, KeyRound, Search } from 'lucide-react'
import { authApi, customersApi, productsApi, ticketsApi } from '../../api'
import type { CreateTicketRequest, CustomerDto, ProductDto } from '../../types'
import { Drawer, Modal, Button, Badge } from '../ui'

const triggerRefresh = () => {
  window.dispatchEvent(new CustomEvent('cmt:refresh'))
}

// ── Quick New Repair Ticket Drawer ───────────────────────────
export function QuickTicketDrawer({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [customers, setCustomers] = useState<CustomerDto[]>([])
  const [loadingCustomers, setLoadingCustomers] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Inline Quick Add Customer state
  const [showNewCustomer, setShowNewCustomer] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [creatingCustomer, setCreatingCustomer] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CreateTicketRequest>()

  useEffect(() => {
    if (!open) return
    setLoadingCustomers(true)
    customersApi
      .getAll()
      .then(setCustomers)
      .catch(() => {})
      .finally(() => setLoadingCustomers(false))
  }, [open])

  const handleQuickAddCustomer = async () => {
    if (!newName.trim() || !newPhone.trim()) {
      toast.error('Customer name and phone are required.')
      return
    }
    setCreatingCustomer(true)
    try {
      const created = await customersApi.create({
        fullName: newName.trim(),
        phone: newPhone.trim(),
      })
      setCustomers(prev => [created, ...prev])
      setValue('customerId', created.id, { shouldValidate: true })
      setNewName('')
      setNewPhone('')
      setShowNewCustomer(false)
      toast.success(`Added customer ${created.fullName}`)
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Could not add customer.')
    } finally {
      setCreatingCustomer(false)
    }
  }

  const onSubmit = async (form: CreateTicketRequest) => {
    setSubmitting(true)
    try {
      const payload: CreateTicketRequest = {
        customerId: form.customerId,
        deviceName: form.deviceName.trim(),
        reportedIssue: form.reportedIssue.trim(),
        estimatedCost:
          typeof form.estimatedCost === 'number' && Number.isFinite(form.estimatedCost)
            ? form.estimatedCost
            : undefined,
        expectedDeliveryDate: form.expectedDeliveryDate || undefined,
        notes: form.notes?.trim() || undefined,
      }
      const created = await ticketsApi.create(payload)
      toast.success(`Ticket ${created.ticketNumber} created`)
      reset()
      triggerRefresh()
      onClose()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to create ticket.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="New Repair Ticket"
      subtitle="Log a motor or power-tool job card without leaving your page"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="quick-ticket-form"
            loading={submitting}
            leftIcon={<Wrench className="h-4 w-4" />}
          >
            Create Ticket
          </Button>
        </>
      }
    >
      <form id="quick-ticket-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Customer *
            </label>
            <button
              type="button"
              onClick={() => setShowNewCustomer(v => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {showNewCustomer ? 'Cancel Quick Add' : '+ Quick Add Customer'}
            </button>
          </div>

          {showNewCustomer && (
            <div className="mb-3 rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-2.5">
              <p className="text-xs font-semibold text-blue-900">Quick Add Customer</p>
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
                  placeholder="Phone number *"
                  className="input bg-white"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  size="xs"
                  loading={creatingCustomer}
                  onClick={handleQuickAddCustomer}
                >
                  Save &amp; Select
                </Button>
              </div>
            </div>
          )}

          <select
            className="input"
            disabled={loadingCustomers}
            {...register('customerId', {
              required: 'Please select a customer',
              valueAsNumber: true,
            })}
          >
            <option value="">
              {loadingCustomers ? 'Loading customers...' : '— Select customer —'}
            </option>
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

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Device / Equipment *
          </label>
          <input
            type="text"
            placeholder='e.g. Bosch Angle Grinder 4" or 1HP Water Motor'
            className="input"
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
            placeholder="Describe fault, sparking, winding burn, bearing noise..."
            className="input resize-none"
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
            <input type="date" className="input" {...register('expectedDeliveryDate')} />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Internal Notes
          </label>
          <textarea
            rows={2}
            placeholder="Optional technician notes or accessories received..."
            className="input resize-none"
            {...register('notes')}
          />
        </div>
      </form>
    </Drawer>
  )
}

// ── Quick Stock In Drawer ────────────────────────────────────
export function QuickStockInDrawer({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [products, setProducts] = useState<ProductDto[]>([])
  const [search, setSearch] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<ProductDto | null>(null)
  const [quantity, setQuantity] = useState<number>(5)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    productsApi
      .getAll()
      .then(list => {
        setProducts(list)
        if (list.length > 0 && !selectedProduct) {
          const lowFirst = list.find(p => p.isLowStock) ?? list[0]
          setSelectedProduct(lowFirst)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = products.filter(p => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    )
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProduct) {
      toast.error('Select a spare part first.')
      return
    }
    if (!quantity || quantity < 1) {
      toast.error('Quantity must be at least 1.')
      return
    }
    setSubmitting(true)
    try {
      await productsApi.stockIn(selectedProduct.id, {
        quantity,
        notes: notes.trim() || undefined,
      })
      toast.success(`Added +${quantity} to ${selectedProduct.name}`)
      setNotes('')
      setQuantity(5)
      triggerRefresh()
      onClose()
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to update stock.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Quick Stock In"
      subtitle="Add received spare parts stock & log stock movement"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="quick-stockin-form"
            loading={submitting}
            disabled={!selectedProduct}
            leftIcon={<PackagePlus className="h-4 w-4" />}
          >
            Confirm Stock In
          </Button>
        </>
      }
    >
      <form id="quick-stockin-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Find Spare Part
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by SKU, name, or category..."
              className="input pl-9"
            />
          </div>
        </div>

        <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading spare parts...</div>
          ) : filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">No matching parts found.</div>
          ) : (
            filtered.slice(0, 25).map(p => {
              const isSelected = selectedProduct?.id === p.id
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedProduct(p)}
                  className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className={`text-sm font-medium truncate ${isSelected ? 'text-blue-700' : 'text-slate-900'}`}>
                      {p.name}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {p.sku} · {p.category}
                    </p>
                  </div>
                  <Badge
                    variant={
                      p.stockQuantity === 0
                        ? 'danger'
                        : p.isLowStock
                        ? 'warning'
                        : 'neutral'
                    }
                    className="tabular-nums shrink-0"
                  >
                    Stock: {p.stockQuantity}
                  </Badge>
                </button>
              )
            })
          )}
        </div>

        {selectedProduct && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">Selected Part</p>
              <p className="text-sm font-semibold text-slate-900 truncate">{selectedProduct.name}</p>
            </div>
            <div className="text-right tabular-nums shrink-0">
              <p className="text-xs text-slate-500">New Stock</p>
              <p className="text-sm font-bold text-emerald-700">
                {selectedProduct.stockQuantity} → {selectedProduct.stockQuantity + (quantity || 0)}
              </p>
            </div>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Quantity to Add *
          </label>
          <div className="flex items-center gap-2 mb-2">
            {[1, 5, 10, 25].map(preset => (
              <button
                key={preset}
                type="button"
                onClick={() => setQuantity(preset)}
                className={`rounded-lg border px-3 py-1 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                  quantity === preset
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                +{preset}
              </button>
            ))}
          </div>
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={e => setQuantity(Math.max(1, Number(e.target.value) || 0))}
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
            placeholder="e.g. Supplier invoice #402 restock"
            className="input"
          />
        </div>
      </form>
    </Drawer>
  )
}

// ── Change Password Modal ────────────────────────────────────
export function ChangePasswordModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [submitting, setSubmitting] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<{ currentPassword: string; newPassword: string }>()

  const onSubmit = async (vals: { currentPassword: string; newPassword: string }) => {
    setSubmitting(true)
    try {
      await authApi.changePassword(vals)
      toast.success('Password updated successfully.')
      reset()
      onClose()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Could not change password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Change Password" size="sm">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Current Password
          </label>
          <input
            type="password"
            className="input"
            {...register('currentPassword', { required: 'Current password is required' })}
          />
          {errors.currentPassword && (
            <p className="mt-1 text-xs text-rose-600">{errors.currentPassword.message}</p>
          )}
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            New Password
          </label>
          <input
            type="password"
            className="input"
            {...register('newPassword', {
              required: 'New password is required',
              minLength: { value: 6, message: 'Minimum 6 characters' },
            })}
          />
          {errors.newPassword && (
            <p className="mt-1 text-xs text-rose-600">{errors.newPassword.message}</p>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} leftIcon={<KeyRound className="h-4 w-4" />}>
            Update Password
          </Button>
        </div>
      </form>
    </Modal>
  )
}
