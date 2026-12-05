// ============================================================
//  src/pages/Inventory/InventoryPage.tsx
//  Spare Parts Inventory with stock status filter pills + counts,
//  1-click "+ Restock" button, Slide-Over Stock In & Product Drawers,
//  and responsive mobile cards
// ============================================================
import { useEffect, useState, useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  Plus,
  Search,
  PackagePlus,
  Package,
  Pencil,
} from 'lucide-react'
import { productsApi } from '../../api'
import type {
  ProductDto,
  CreateProductRequest,
  UpdateProductRequest,
  StockInRequest,
} from '../../types'
import { formatINR } from '../../utils/format'
import { useAuth } from '../../context/AuthContext'
import {
  Card,
  Button,
  Badge,
  Drawer,
  SkeletonTable,
} from '../../components/ui'
import { EmptyState } from '../../components/common/EmptyState'

type StockFilter = 'all' | 'low' | 'out' | 'healthy'

// ── Stock In Slide-Over Drawer ───────────────────────────────
function StockInDrawer({
  product,
  open,
  onClose,
  onDone,
}: {
  product: ProductDto | null
  open: boolean
  onClose: () => void
  onDone: () => void
}) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<StockInRequest>({ defaultValues: { quantity: 10, notes: '' } })
  const [submitting, setSubmitting] = useState(false)
  const qty = watch('quantity')

  useEffect(() => {
    if (open) reset({ quantity: 10, notes: '' })
  }, [open, reset])

  const onSubmit = async (data: StockInRequest) => {
    if (!product) return
    setSubmitting(true)
    try {
      await productsApi.stockIn(product.id, data)
      toast.success(`Added +${data.quantity} unit(s) to ${product.name}`)
      onDone()
      onClose()
    } catch {
      toast.error('Failed to add stock.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Restock — ${product?.name ?? ''}`}
      subtitle={product ? `${product.sku} · ${product.category}` : undefined}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="inventory-stockin-form"
            loading={submitting}
            leftIcon={<PackagePlus className="h-4 w-4" />}
          >
            Add Stock
          </Button>
        </>
      }
    >
      <form id="inventory-stockin-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {product && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">Current Stock</p>
              <p className="text-lg font-bold text-slate-900 tabular-nums">
                {product.stockQuantity}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">After Restock</p>
              <p className="text-lg font-bold text-emerald-700 tabular-nums">
                {product.stockQuantity + (Number(qty) || 0)}
              </p>
            </div>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Quantity to Add *
          </label>
          <div className="flex gap-2 mb-2">
            {[5, 10, 25, 50].map(preset => (
              <button
                key={preset}
                type="button"
                onClick={() => setValue('quantity', preset, { shouldValidate: true })}
                className={`rounded-lg border px-3 py-1 text-xs font-semibold tabular-nums cursor-pointer ${
                  Number(qty) === preset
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
            className="input tabular-nums"
            {...register('quantity', {
              required: 'Quantity is required',
              min: { value: 1, message: 'Minimum 1' },
              valueAsNumber: true,
            })}
          />
          {errors.quantity && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.quantity.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Notes
          </label>
          <input
            type="text"
            className="input"
            placeholder="e.g. Restock from supplier invoice"
            {...register('notes')}
          />
        </div>
      </form>
    </Drawer>
  )
}

// ── Product Create/Edit Drawer (Admin) ───────────────────────
type ProductFormData = CreateProductRequest & { id?: number }

function ProductDrawer({
  product,
  categories,
  open,
  onClose,
  onDone,
}: {
  product: ProductDto | null
  categories: string[]
  open: boolean
  onClose: () => void
  onDone: () => void
}) {
  const isEdit = !!product
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProductFormData>()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    if (product) reset({ ...product })
    else reset({ stockQuantity: 0, lowStockThreshold: 5, purchasePrice: 0, sellingPrice: 0 })
  }, [product, open, reset])

  const onSubmit = async (data: ProductFormData) => {
    setSubmitting(true)
    try {
      if (isEdit && product) {
        await productsApi.update(product.id, data as UpdateProductRequest)
        toast.success('Product updated.')
      } else {
        await productsApi.create(data as CreateProductRequest)
        toast.success('Product created.')
      }
      onDone()
      onClose()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to save product.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${product?.name}` : 'Add Spare Part'}
      subtitle="Pricing in ₹ INR (Non-GST)"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="product-drawer-form" loading={submitting}>
            {isEdit ? 'Save Changes' : 'Create Product'}
          </Button>
        </>
      }
    >
      <form id="product-drawer-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              SKU *
            </label>
            <input
              className="input tabular-nums"
              placeholder="e.g. ARM-004"
              {...register('sku', { required: 'SKU is required' })}
            />
            {errors.sku && <p className="mt-1 text-xs text-rose-600">{errors.sku.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Brand
            </label>
            <input className="input" placeholder="e.g. Bosch, SKF" {...register('brand')} />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Part Name *
          </label>
          <input
            className="input"
            placeholder='e.g. Angle Grinder Armature 4"'
            {...register('name', { required: 'Name is required' })}
          />
          {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Category *
          </label>
          <input
            type="text"
            className="input"
            list="cmt-cats"
            placeholder="Armature, Bearing, Coil, Carbon Brush..."
            {...register('category', { required: 'Category is required' })}
          />
          <datalist id="cmt-cats">
            {categories.map(c => (
              <option key={c} value={c} />
            ))}
          </datalist>
          {errors.category && (
            <p className="mt-1 text-xs text-rose-600">{errors.category.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Purchase Price (₹) *
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              className="input tabular-nums"
              {...register('purchasePrice', { required: true, valueAsNumber: true })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Selling Price (₹) *
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              className="input tabular-nums"
              {...register('sellingPrice', { required: true, valueAsNumber: true })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {!isEdit && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Opening Stock
              </label>
              <input
                type="number"
                min={0}
                className="input tabular-nums"
                {...register('stockQuantity', { valueAsNumber: true })}
              />
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Low Stock Threshold
            </label>
            <input
              type="number"
              min={0}
              className="input tabular-nums"
              {...register('lowStockThreshold', { valueAsNumber: true })}
            />
          </div>
        </div>
      </form>
    </Drawer>
  )
}

// ── Main Inventory Page ──────────────────────────────────────
export default function InventoryPage() {
  const { isAdmin } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const [products, setProducts] = useState<ProductDto[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const [category, setCategory] = useState('')
  const [stockFilter, setStockFilter] = useState<StockFilter>(
    searchParams.get('lowStock') === '1' ? 'low' : 'all'
  )

  const [editProduct, setEditProduct] = useState<ProductDto | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [stockTarget, setStockTarget] = useState<ProductDto | null>(null)

  // Sync URL search param if QuickSearch navigates here
  useEffect(() => {
    const s = searchParams.get('search')
    if (s !== null) setSearch(s)
    if (searchParams.get('lowStock') === '1') setStockFilter('low')
  }, [searchParams])

  const load = useCallback(() => {
    setLoading(true)
    Promise.all([productsApi.getAll(), productsApi.getCategories()])
      .then(([p, c]) => {
        setProducts(p)
        setCategories(c)
      })
      .catch(() => toast.error('Failed to load inventory.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
    const onRefresh = () => load()
    window.addEventListener('cmt:refresh', onRefresh)
    return () => window.removeEventListener('cmt:refresh', onRefresh)
  }, [load])

  const counts = useMemo(() => {
    let low = 0
    let out = 0
    let healthy = 0
    for (const p of products) {
      if (p.stockQuantity === 0) out++
      if (p.isLowStock) low++
      else healthy++
    }
    return { all: products.length, low, out, healthy }
  }, [products])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter(p => {
      if (category && p.category !== category) return false
      if (stockFilter === 'low' && !p.isLowStock) return false
      if (stockFilter === 'out' && p.stockQuantity !== 0) return false
      if (stockFilter === 'healthy' && p.isLowStock) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.brand?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [products, category, stockFilter, search])

  const filterPills: { key: StockFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All Parts', count: counts.all },
    { key: 'low', label: 'Low Stock', count: counts.low },
    { key: 'out', label: 'Out of Stock', count: counts.out },
    { key: 'healthy', label: 'In Stock', count: counts.healthy },
  ]

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Manage spare parts pricing (₹), stock thresholds, and 1-click supplier restocks.
        </p>

        {isAdmin && (
          <Button
            variant="primary"
            onClick={() => {
              setEditProduct(null)
              setShowForm(true)
            }}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Spare Part
          </Button>
        )}
      </div>

      {/* Status Pills + Search + Category */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {filterPills.map(pill => {
            const active = stockFilter === pill.key
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => {
                  setStockFilter(pill.key)
                  if (pill.key !== 'low' && searchParams.get('lowStock')) {
                    setSearchParams({})
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`rounded-full px-1.5 text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Search name, SKU, brand..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="input sm:w-44"
            value={category}
            onChange={e => setCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table / Mobile Cards */}
      {loading ? (
        <SkeletonTable rows={6} cols={7} />
      ) : (
        <Card className="overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              message="No spare parts match your filter."
              description="Adjust your search or category filter, or add a new spare part."
            />
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="table-th">SKU</th>
                      <th className="table-th">Part Name</th>
                      <th className="table-th">Category</th>
                      <th className="table-th">Brand</th>
                      <th className="table-th">Stock Level</th>
                      <th className="table-th text-right">Selling Price</th>
                      <th className="table-th text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map(p => (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="table-td font-mono text-xs text-slate-600 tabular-nums">
                          {p.sku}
                        </td>
                        <td className="table-td">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">{p.name}</span>
                            {p.stockQuantity === 0 ? (
                              <Badge variant="danger" dot>
                                Out of Stock
                              </Badge>
                            ) : (
                              p.isLowStock && (
                                <Badge variant="warning" dot>
                                  Low Stock
                                </Badge>
                              )
                            )}
                          </div>
                        </td>
                        <td className="table-td text-slate-600">{p.category}</td>
                        <td className="table-td text-slate-500">{p.brand ?? '—'}</td>
                        <td className="table-td tabular-nums">
                          <span
                            className={`font-bold ${
                              p.stockQuantity === 0
                                ? 'text-rose-600'
                                : p.isLowStock
                                ? 'text-amber-600'
                                : 'text-slate-900'
                            }`}
                          >
                            {p.stockQuantity}
                          </span>
                          <span className="text-xs text-slate-400">
                            {' '}
                            / min {p.lowStockThreshold}
                          </span>
                        </td>
                        <td className="table-td text-right font-semibold text-slate-900 tabular-nums">
                          {formatINR(p.sellingPrice)}
                        </td>
                        <td className="table-td text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="xs"
                              variant="secondary"
                              onClick={() => setStockTarget(p)}
                              leftIcon={<PackagePlus className="h-3.5 w-3.5 text-emerald-600" />}
                            >
                              Restock
                            </Button>
                            {isAdmin && (
                              <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => {
                                  setEditProduct(p)
                                  setShowForm(true)
                                }}
                                leftIcon={<Pencil className="h-3.5 w-3.5" />}
                              >
                                Edit
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {filtered.map(p => (
                  <div key={p.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {p.sku} · {p.category}
                          {p.brand ? ` · ${p.brand}` : ''}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-slate-900 tabular-nums shrink-0">
                        {formatINR(p.sellingPrice)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Badge
                        variant={
                          p.stockQuantity === 0
                            ? 'danger'
                            : p.isLowStock
                            ? 'warning'
                            : 'success'
                        }
                        dot
                        className="tabular-nums"
                      >
                        Stock: {p.stockQuantity} / min {p.lowStockThreshold}
                      </Badge>

                      <div className="flex items-center gap-1.5">
                        <Button
                          size="xs"
                          variant="secondary"
                          onClick={() => setStockTarget(p)}
                          leftIcon={<PackagePlus className="h-3 w-3 text-emerald-600" />}
                        >
                          Restock
                        </Button>
                        {isAdmin && (
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => {
                              setEditProduct(p)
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
                ))}
              </div>
            </>
          )}
        </Card>
      )}

      <ProductDrawer
        product={editProduct}
        categories={categories}
        open={showForm}
        onClose={() => setShowForm(false)}
        onDone={load}
      />

      <StockInDrawer
        product={stockTarget}
        open={!!stockTarget}
        onClose={() => setStockTarget(null)}
        onDone={load}
      />
    </div>
  )
}
