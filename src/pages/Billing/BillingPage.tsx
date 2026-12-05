// ============================================================
//  src/pages/Billing/BillingPage.tsx
//  2-Column Hybrid Non-GST POS & Billing Screen
//  – Customer selector + Inline "+ Quick Add" Customer
//  – Fast Spare Parts (live stock pill) + Repair Services catalog
//  – Sticky Right Checkout Card: +/- steppers, editable rates,
//    SubTotal, Discount, Grand Total (₹), Payment pills
//  – Opens InvoicePreviewModal on save for instant Print / Email
// ============================================================
import { useEffect, useState, useMemo } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  Search,
  UserPlus,
  Package,
  Wrench,
  Plus,
  Minus,
  Trash2,
  Receipt,
  CheckCircle2,
  AlertTriangle,
  Banknote,
  Smartphone,
  CreditCard,
} from 'lucide-react'
import {
  customersApi,
  productsApi,
  servicesApi,
  ticketsApi,
  invoicesApi,
} from '../../api'
import type {
  CustomerDto,
  ProductDto,
  RepairServiceDto,
  TicketDto,
  InvoiceItemRequest,
  CreateInvoiceRequest,
} from '../../types'
import { formatINR } from '../../utils/format'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Badge,
  Skeleton,
} from '../../components/ui'
import { InvoicePreviewModal } from '../../components/invoice/InvoicePreviewModal'

interface LineItem extends InvoiceItemRequest {
  key: number
  maxStock?: number
}

let _key = 0
const nextKey = () => ++_key

const PAYMENT_METHODS = [
  { value: 'Cash', label: 'Cash', icon: Banknote },
  { value: 'UPI', label: 'UPI', icon: Smartphone },
  { value: 'Card', label: 'Card', icon: CreditCard },
] as const

const PAYMENT_STATUSES = ['Paid', 'Pending', 'Partial'] as const

export default function BillingPage() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const stateTicketId: number | undefined = (location.state as any)?.ticketId
  const queryTicketId = searchParams.get('ticketId')
    ? Number(searchParams.get('ticketId'))
    : undefined
  const preTicketId = stateTicketId ?? queryTicketId

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Reference data
  const [customers, setCustomers] = useState<CustomerDto[]>([])
  const [products, setProducts] = useState<ProductDto[]>([])
  const [services, setServices] = useState<RepairServiceDto[]>([])

  // Catalog filter UI
  const [catalogTab, setCatalogTab] = useState<'parts' | 'services'>('parts')
  const [catalogSearch, setCatalogSearch] = useState('')

  // Inline Quick-Add Customer
  const [showQuickCustomer, setShowQuickCustomer] = useState(false)
  const [newCustName, setNewCustName] = useState('')
  const [newCustPhone, setNewCustPhone] = useState('')
  const [newCustEmail, setNewCustEmail] = useState('')
  const [savingCustomer, setSavingCustomer] = useState(false)

  // Invoice Form state (exact existing billing calculations)
  const [customerId, setCustomerId] = useState<number>(0)
  const [ticketId, setTicketId] = useState<number | undefined>(preTicketId)
  const [ticket, setTicket] = useState<TicketDto | null>(null)
  const [items, setItems] = useState<LineItem[]>([])
  const [discount, setDiscount] = useState<number>(0)
  const [payStatus, setPayStatus] = useState<string>('Paid')
  const [payMethod, setPayMethod] = useState<string>('Cash')
  const [paidNow, setPaidNow] = useState<number>(0)
  const [notes, setNotes] = useState('')
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10))

  // Post-save Invoice Preview Modal
  const [createdInvoiceId, setCreatedInvoiceId] = useState<number | null>(null)

  const loadCatalog = async () => {
    try {
      const [c, p, s] = await Promise.all([
        customersApi.getAll(),
        productsApi.getAll(),
        servicesApi.getAll(),
      ])
      setCustomers(c)
      setProducts(p)
      setServices(s)
    } catch {
      toast.error('Failed to load billing catalog.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCatalog()
  }, [])

  // Pre-fill when arriving from "Convert to Bill" on a ticket
  useEffect(() => {
    if (!preTicketId) return
    ticketsApi
      .getById(preTicketId)
      .then(t => {
        setTicket(t)
        setCustomerId(t.customerId)
        setTicketId(t.id)
        if (t.estimatedCost && t.estimatedCost > 0) {
          setItems([
            {
              key: nextKey(),
              itemType: 'Service',
              itemName: `Repair: ${t.deviceName}`,
              quantity: 1,
              unitPrice: t.estimatedCost,
            },
          ])
        }
      })
      .catch(() => toast.error('Failed to load linked ticket.'))
  }, [preTicketId])

  // Track quantity already allocated in cart per product
  const cartQtyByProductId = useMemo(() => {
    const map = new Map<number, number>()
    for (const item of items) {
      if (item.itemType === 'Product' && item.productId) {
        map.set(item.productId, (map.get(item.productId) ?? 0) + item.quantity)
      }
    }
    return map
  }, [items])

  // Non-GST Totals (SubTotal, Discount, GrandTotal in ₹)
  const subTotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0)
  const grandTotal = Math.max(0, subTotal - discount)

  const filteredProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase()
    if (!q) return products
    return products.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.brand?.toLowerCase().includes(q) ?? false)
    )
  }, [products, catalogSearch])

  const filteredServices = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase()
    if (!q) return services
    return services.filter(
      s =>
        s.serviceName.toLowerCase().includes(q) ||
        (s.description?.toLowerCase().includes(q) ?? false)
    )
  }, [services, catalogSearch])

  const addProduct = (p: ProductDto) => {
    const inCart = cartQtyByProductId.get(p.id) ?? 0
    if (inCart >= p.stockQuantity) {
      toast.error(`Only ${p.stockQuantity} in stock for ${p.name}.`)
      return
    }
    setItems(prev => {
      const existing = prev.find(i => i.itemType === 'Product' && i.productId === p.id)
      if (existing) {
        return prev.map(i =>
          i.key === existing.key ? { ...i, quantity: i.quantity + 1 } : i
        )
      }
      return [
        ...prev,
        {
          key: nextKey(),
          itemType: 'Product',
          productId: p.id,
          itemName: p.name,
          quantity: 1,
          unitPrice: p.sellingPrice,
          maxStock: p.stockQuantity,
        },
      ]
    })
  }

  const addService = (s: RepairServiceDto) => {
    setItems(prev => [
      ...prev,
      {
        key: nextKey(),
        itemType: 'Service',
        serviceId: s.id,
        itemName: s.serviceName,
        quantity: 1,
        unitPrice: s.baseCharge,
      },
    ])
  }

  const addCustomLine = () => {
    setItems(prev => [
      ...prev,
      {
        key: nextKey(),
        itemType: 'Service',
        itemName: 'Custom Labor / Charge',
        quantity: 1,
        unitPrice: 0,
      },
    ])
  }

  const updateItem = (key: number, field: keyof LineItem, value: any) => {
    setItems(prev => prev.map(i => (i.key === key ? { ...i, [field]: value } : i)))
  }

  const stepQuantity = (item: LineItem, delta: number) => {
    const nextQty = Math.max(1, Math.round((item.quantity + delta) * 1000) / 1000)
    if (item.itemType === 'Product' && item.maxStock !== undefined && nextQty > item.maxStock) {
      toast.error(`Max available stock is ${item.maxStock}.`)
      return
    }
    updateItem(item.key, 'quantity', nextQty)
  }

  const removeItem = (key: number) => {
    setItems(prev => prev.filter(i => i.key !== key))
  }

  const handleQuickCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCustName.trim() || !newCustPhone.trim()) {
      toast.error('Name and phone are required.')
      return
    }
    setSavingCustomer(true)
    try {
      const created = await customersApi.create({
        fullName: newCustName.trim(),
        phone: newCustPhone.trim(),
        email: newCustEmail.trim() || undefined,
      })
      setCustomers(prev => [created, ...prev])
      setCustomerId(created.id)
      setNewCustName('')
      setNewCustPhone('')
      setNewCustEmail('')
      setShowQuickCustomer(false)
      toast.success(`Customer ${created.fullName} added`)
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to add customer.')
    } finally {
      setSavingCustomer(false)
    }
  }

  const handleSubmit = async () => {
    if (!customerId) {
      toast.error('Please select or add a customer.')
      return
    }
    if (items.length === 0) {
      toast.error('Add at least one spare part or repair service.')
      return
    }
    if (items.some(i => !i.itemName.trim())) {
      toast.error('All line items must have a description.')
      return
    }
    if (grandTotal < 0) {
      toast.error('Grand total cannot be negative.')
      return
    }
    if (payStatus === 'Partial' && (paidNow <= 0 || paidNow >= grandTotal)) {
      toast.error('For Partial payment, Paid Now must be between ₹0.01 and Grand Total.')
      return
    }

    setSubmitting(true)
    try {
      const effectivePaid =
        payStatus === 'Paid' ? grandTotal : payStatus === 'Partial' ? paidNow : 0
      const payload: CreateInvoiceRequest = {
        customerId,
        ticketId,
        invoiceDate,
        subTotal,
        discount,
        grandTotal,
        paidAmount: effectivePaid,
        paymentStatus: payStatus,
        paymentMethod: payMethod || undefined,
        notes: notes || undefined,
        items: items.map(({ key: _k, maxStock: _m, ...rest }) => rest),
      }
      const result = await invoicesApi.create(payload)
      toast.success(`Bill ${result.newInvoiceNumber} saved!`)
      setCreatedInvoiceId(result.newInvoiceId)
      // Refresh catalog so remaining stock updates immediately
      loadCatalog()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to create invoice.')
    } finally {
      setSubmitting(false)
    }
  }

  const resetForNewBill = () => {
    setCreatedInvoiceId(null)
    setItems([])
    setDiscount(0)
    setNotes('')
    setTicket(null)
    setTicketId(undefined)
    setCustomerId(0)
    setPayStatus('Paid')
    setPayMethod('Cash')
    setPaidNow(0)
  }

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
        <div className="lg:col-span-5">
          <Skeleton className="h-[500px] w-full rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Linked Repair Ticket Banner */}
      {ticket && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
              <Wrench className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Billing Repair Ticket{' '}
                <span className="tabular-nums text-sky-700">{ticket.ticketNumber}</span>
              </p>
              <p className="text-xs text-slate-600">
                {ticket.deviceName} · Issue: {ticket.reportedIssue}
              </p>
            </div>
          </div>
          <Badge variant="info" dot>
            {ticket.status}
          </Badge>
        </div>
      )}

      {/* 2-Column POS Layout */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: Customer + Fast Catalog */}
        <div className="lg:col-span-7 space-y-5">
          {/* Customer & Invoice Date Card */}
          <Card>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-12 items-end">
                <div className="sm:col-span-8">
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Customer *
                    </label>
                    {!ticket && (
                      <button
                        type="button"
                        onClick={() => setShowQuickCustomer(v => !v)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        {showQuickCustomer ? 'Close' : '+ Quick Add'}
                      </button>
                    )}
                  </div>

                  {ticket ? (
                    <div className="flex h-9.5 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800">
                      {customers.find(c => c.id === customerId)?.fullName ?? '—'}
                    </div>
                  ) : (
                    <select
                      className="input"
                      value={customerId || ''}
                      onChange={e => setCustomerId(Number(e.target.value))}
                    >
                      <option value="">— Select customer —</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.fullName} · {c.phone}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="sm:col-span-4">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Invoice Date
                  </label>
                  <input
                    type="date"
                    className="input tabular-nums"
                    value={invoiceDate}
                    onChange={e => setInvoiceDate(e.target.value)}
                  />
                </div>
              </div>

              {/* Inline Quick Add Customer Form */}
              {showQuickCustomer && !ticket && (
                <form
                  onSubmit={handleQuickCreateCustomer}
                  className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-blue-900">Quick Add Customer</p>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={newCustName}
                      onChange={e => setNewCustName(e.target.value)}
                      placeholder="Full Name *"
                      className="input bg-white"
                    />
                    <input
                      type="tel"
                      required
                      value={newCustPhone}
                      onChange={e => setNewCustPhone(e.target.value)}
                      placeholder="Phone *"
                      className="input bg-white tabular-nums"
                    />
                    <input
                      type="email"
                      value={newCustEmail}
                      onChange={e => setNewCustEmail(e.target.value)}
                      placeholder="Email (optional)"
                      className="input bg-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => setShowQuickCustomer(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="xs" loading={savingCustomer}>
                      Save &amp; Select
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Fast-Search Catalog: Spare Parts & Repair Services */}
          <Card className="overflow-hidden">
            <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Segmented Tabs */}
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setCatalogTab('parts')}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    catalogTab === 'parts'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Package className="h-3.5 w-3.5 text-sky-600" />
                  Spare Parts ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCatalogTab('services')}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    catalogTab === 'services'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Wrench className="h-3.5 w-3.5 text-blue-600" />
                  Repair Services ({services.length})
                </button>
              </div>

              <Button
                size="sm"
                variant="secondary"
                onClick={addCustomLine}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Custom Charge
              </Button>
            </CardHeader>

            <div className="border-b border-slate-100 px-5 py-3 bg-slate-50/50">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={e => setCatalogSearch(e.target.value)}
                  placeholder={
                    catalogTab === 'parts'
                      ? 'Quick search spare parts by name, SKU, or brand...'
                      : 'Search repair services or labor charges...'
                  }
                  className="input pl-9 bg-white"
                />
              </div>
            </div>

            <div className="max-h-[440px] overflow-y-auto p-4">
              {catalogTab === 'parts' ? (
                filteredProducts.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    No matching spare parts found.
                  </p>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {filteredProducts.map(p => {
                      const inCart = cartQtyByProductId.get(p.id) ?? 0
                      const remaining = Math.max(0, p.stockQuantity - inCart)
                      const outOfStock = remaining <= 0
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={outOfStock}
                          onClick={() => addProduct(p)}
                          className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
                            outOfStock
                              ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                              : 'border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm active:scale-[0.99] cursor-pointer'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 line-clamp-1">
                                {p.name}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                                {p.sku} · {p.category}
                                {p.brand ? ` · ${p.brand}` : ''}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-lg bg-slate-100 p-1.5 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                              <Plus className="h-3.5 w-3.5" />
                            </span>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            <Badge
                              variant={
                                outOfStock
                                  ? 'danger'
                                  : remaining <= p.lowStockThreshold
                                  ? 'warning'
                                  : 'success'
                              }
                              className="tabular-nums"
                            >
                              {outOfStock
                                ? 'Out of stock'
                                : `${remaining} in stock`}
                            </Badge>
                            <span className="text-sm font-bold text-slate-900 tabular-nums">
                              {formatINR(p.sellingPrice)}
                            </span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )
              ) : filteredServices.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No matching repair services found.
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {filteredServices.map(s => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => addService(s)}
                      className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-left hover:border-blue-400 hover:shadow-sm active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 line-clamp-1">
                            {s.serviceName}
                          </p>
                          {s.description && (
                            <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                              {s.description}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 rounded-lg bg-slate-100 p-1.5 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                          <Plus className="h-3.5 w-3.5" />
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <Badge variant="brand">Labor / Service</Badge>
                        <span className="text-sm font-bold text-slate-900 tabular-nums">
                          {formatINR(s.baseCharge)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* RIGHT COLUMN: Sticky Checkout & Bill Summary */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <Card className="overflow-hidden">
            <CardHeader className="bg-slate-900 text-white border-slate-800">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-blue-400" />
                <CardTitle className="text-white">Bill Summary</CardTitle>
              </div>
              <Badge variant="neutral" className="bg-slate-800 text-slate-200 border-slate-700 tabular-nums">
                {items.length} {items.length === 1 ? 'item' : 'items'}
              </Badge>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Line Items */}
              {items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-8 px-4 text-center">
                  <p className="text-sm font-medium text-slate-600">No items added yet</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Click any Spare Part or Repair Service on the left to add it to the bill.
                  </p>
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 pr-1">
                  {items.map(item => {
                    const overStock =
                      item.itemType === 'Product' &&
                      item.maxStock !== undefined &&
                      item.quantity > item.maxStock
                    return (
                      <div key={item.key} className="py-3 first:pt-0 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-1">
                              <Badge variant={item.itemType === 'Product' ? 'info' : 'brand'}>
                                {item.itemType === 'Product' ? 'Part' : 'Service'}
                              </Badge>
                              {overStock && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600">
                                  <AlertTriangle className="h-3 w-3" /> Max {item.maxStock}
                                </span>
                              )}
                            </div>
                            <input
                              type="text"
                              value={item.itemName}
                              onChange={e => updateItem(item.key, 'itemName', e.target.value)}
                              className="w-full rounded-md border border-transparent hover:border-slate-200 focus:border-blue-600 focus:outline-none px-1.5 py-0.5 text-sm font-medium text-slate-900 bg-transparent focus:bg-white transition"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            aria-label="Remove item"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 pl-1">
                          {/* Quantity stepper */}
                          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                            <button
                              type="button"
                              onClick={() => stepQuantity(item, -1)}
                              aria-label="Decrease quantity"
                              className="px-2 py-1 text-slate-600 hover:bg-slate-200/70 rounded-l-lg cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input
                              type="number"
                              min={0.001}
                              step={1}
                              value={item.quantity}
                              onChange={e =>
                                updateItem(
                                  item.key,
                                  'quantity',
                                  Math.max(0, parseFloat(e.target.value) || 0)
                                )
                              }
                              className="w-12 bg-transparent text-center text-xs font-semibold text-slate-900 tabular-nums focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => stepQuantity(item, 1)}
                              aria-label="Increase quantity"
                              className="px-2 py-1 text-slate-600 hover:bg-slate-200/70 rounded-r-lg cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {/* Editable Unit / Labor Price */}
                          <div className="flex items-center gap-1">
                            <span className="text-xs text-slate-400">₹</span>
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={item.unitPrice}
                              onChange={e =>
                                updateItem(
                                  item.key,
                                  'unitPrice',
                                  Math.max(0, parseFloat(e.target.value) || 0)
                                )
                              }
                              className="w-20 rounded-md border border-slate-200 px-2 py-1 text-right text-xs font-medium text-slate-800 tabular-nums focus:outline-none focus:border-blue-600"
                            />
                          </div>

                          {/* Line Total */}
                          <span className="w-24 text-right text-sm font-bold text-slate-900 tabular-nums">
                            {formatINR(item.quantity * item.unitPrice)}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Non-GST Totals (SubTotal, Discount, Grand Total) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatINR(subTotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-slate-600">
                  <span>Discount (₹)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={discount}
                    onChange={e => setDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right text-sm font-medium text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>

                <div className="border-t border-slate-200 pt-2.5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-900">Grand Total</p>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                      Non-GST Estimate / Bill
                    </p>
                  </div>
                  <span className="text-xl font-bold text-blue-600 tabular-nums">
                    {formatINR(grandTotal)}
                  </span>
                </div>
              </div>

              {/* Payment Method Pills */}
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Payment Method
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_METHODS.map(({ value, label, icon: Icon }) => {
                    const active = payMethod === value
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setPayMethod(value)}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-xs'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Payment Status Pills */}
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Payment Status
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_STATUSES.map(status => {
                    const active = payStatus === status
                    const activeStyle =
                      status === 'Paid'
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                        : status === 'Pending'
                        ? 'border-rose-500 bg-rose-50 text-rose-700'
                        : 'border-amber-500 bg-amber-50 text-amber-700'
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => {
                          setPayStatus(status)
                          if (status === 'Partial' && paidNow <= 0 && grandTotal > 0) {
                            setPaidNow(Math.round((grandTotal / 2) * 100) / 100)
                          }
                        }}
                        className={`rounded-lg border py-2 text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? `${activeStyle} shadow-xs`
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {status}
                      </button>
                    )
                  })}
                </div>

                {payStatus === 'Partial' && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-amber-900">
                        Paid Now (₹) *
                      </label>
                      <button
                        type="button"
                        onClick={() => setPaidNow(Math.round((grandTotal / 2) * 100) / 100)}
                        className="rounded border border-amber-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                      >
                        50%
                      </button>
                    </div>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={grandTotal}
                      value={paidNow}
                      onChange={e =>
                        setPaidNow(Math.max(0, parseFloat(e.target.value) || 0))
                      }
                      className="input bg-white tabular-nums"
                    />
                    <div className="flex items-center justify-between text-xs pt-0.5">
                      <span className="font-medium text-amber-900">
                        Balance Due (Customer Lend / Udhar):
                      </span>
                      <span className="font-bold text-rose-700 tabular-nums">
                        {formatINR(Math.max(0, grandTotal - paidNow))}
                      </span>
                    </div>
                  </div>
                )}

                {payStatus === 'Pending' && grandTotal > 0 && (
                  <p className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
                    Full {formatINR(grandTotal)} will be recorded automatically in the Borrow &amp; Lend (Udhar) ledger.
                  </p>
                )}
              </div>

              {/* Notes */}
              <div>
                <input
                  type="text"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Optional bill notes or warranty terms..."
                  className="input"
                />
              </div>

              {/* Primary Save & Generate Bill */}
              <Button
                variant="primary"
                size="lg"
                loading={submitting}
                disabled={items.length === 0 || !customerId}
                onClick={handleSubmit}
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
                className="w-full"
              >
                {submitting ? 'Generating Bill...' : 'Save & Generate Bill'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Post-Save Invoice Preview / Print / Email Modal */}
      <InvoicePreviewModal
        invoiceId={createdInvoiceId}
        open={createdInvoiceId !== null}
        justCreated
        onClose={() => setCreatedInvoiceId(null)}
        onNewBill={resetForNewBill}
      />
    </div>
  )
}
