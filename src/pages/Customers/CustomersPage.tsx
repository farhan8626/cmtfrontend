// ============================================================
//  src/pages/Customers/CustomersPage.tsx
//  Customers directory with slide-over drawer, search,
//  desktop table, and mobile stacked cards
// ============================================================
import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Search, Users, Pencil, Eye, Phone } from 'lucide-react'
import { customersApi } from '../../api'
import type { CustomerDto, CreateCustomerRequest } from '../../types'
import { formatDate } from '../../utils/format'
import {
  Card,
  Button,
  Drawer,
  SkeletonTable,
} from '../../components/ui'
import { EmptyState } from '../../components/common/EmptyState'

function CustomerDrawer({
  customer,
  open,
  onClose,
  onDone,
}: {
  customer: CustomerDto | null
  open: boolean
  onClose: () => void
  onDone: () => void
}) {
  const isEdit = !!customer
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateCustomerRequest>()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    if (customer) {
      reset({
        fullName: customer.fullName,
        phone: customer.phone,
        email: customer.email ?? '',
        address: customer.address ?? '',
      })
    } else {
      reset({ fullName: '', phone: '', email: '', address: '' })
    }
  }, [customer, open, reset])

  const onSubmit = async (data: CreateCustomerRequest) => {
    setSubmitting(true)
    try {
      const payload: CreateCustomerRequest = {
        fullName: data.fullName.trim(),
        phone: data.phone.trim(),
        email: data.email?.trim() || undefined,
        address: data.address?.trim() || undefined,
      }
      if (isEdit && customer) {
        await customersApi.update(customer.id, payload)
        toast.success('Customer updated.')
      } else {
        await customersApi.create(payload)
        toast.success('Customer added.')
      }
      onDone()
      onClose()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to save customer.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${customer?.fullName}` : 'Add Customer'}
      subtitle="Store contact details for instant billing and repair updates"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="customer-drawer-form" loading={submitting}>
            {isEdit ? 'Save Changes' : 'Add Customer'}
          </Button>
        </>
      }
    >
      <form id="customer-drawer-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Full Name *
          </label>
          <input
            className="input"
            placeholder="e.g. Ramesh Kumar"
            {...register('fullName', { required: 'Name is required' })}
          />
          {errors.fullName && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.fullName.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Phone Number *
          </label>
          <input
            className="input tabular-nums"
            type="tel"
            placeholder="e.g. 9876543210"
            {...register('phone', { required: 'Phone number is required' })}
          />
          {errors.phone && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Email Address
          </label>
          <input
            className="input"
            type="email"
            placeholder="Required to email PDF bills"
            {...register('email')}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Address
          </label>
          <textarea
            rows={3}
            className="input resize-none"
            placeholder="Shop or street address..."
            {...register('address')}
          />
        </div>
      </form>
    </Drawer>
  )
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerDto[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editCustomer, setEditCustomer] = useState<CustomerDto | null>(null)
  const [showForm, setShowForm] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    customersApi
      .getAll(search || undefined)
      .then(setCustomers)
      .catch(() => toast.error('Failed to load customers.'))
      .finally(() => setLoading(false))
  }, [search])

  useEffect(() => {
    load()
    const onRefresh = () => load()
    window.addEventListener('cmt:refresh', onRefresh)
    return () => window.removeEventListener('cmt:refresh', onRefresh)
  }, [load])

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          View customer profiles, repair history, and non-GST billing records.
        </p>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Search name or phone..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button
            variant="primary"
            onClick={() => {
              setEditCustomer(null)
              setShowForm(true)
            }}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Customer
          </Button>
        </div>
      </div>

      {/* Table / Mobile Cards */}
      {loading ? (
        <SkeletonTable rows={6} cols={6} />
      ) : (
        <Card className="overflow-hidden">
          {customers.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              message="No customers found."
              description="Add a customer to track purchases and repair job cards."
            />
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="table-th">Name</th>
                      <th className="table-th">Phone</th>
                      <th className="table-th">Email</th>
                      <th className="table-th">Address</th>
                      <th className="table-th">Since</th>
                      <th className="table-th text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customers.map(c => (
                      <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="table-td">
                          <Link
                            to={`/customers/${c.id}`}
                            className="font-semibold text-blue-600 hover:underline"
                          >
                            {c.fullName}
                          </Link>
                        </td>
                        <td className="table-td text-slate-700 tabular-nums">{c.phone}</td>
                        <td className="table-td text-slate-500">{c.email ?? '—'}</td>
                        <td className="table-td text-slate-500 max-w-[220px] truncate">
                          {c.address ?? '—'}
                        </td>
                        <td className="table-td text-slate-500 tabular-nums">
                          {formatDate(c.createdAt)}
                        </td>
                        <td className="table-td text-right">
                          <div className="inline-flex items-center gap-1">
                            <Link
                              to={`/customers/${c.id}`}
                              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Eye className="h-3.5 w-3.5" /> History
                            </Link>
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => {
                                setEditCustomer(c)
                                setShowForm(true)
                              }}
                              leftIcon={<Pencil className="h-3.5 w-3.5" />}
                            >
                              Edit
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
                {customers.map(c => (
                  <div key={c.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/customers/${c.id}`}
                          className="text-sm font-bold text-blue-600"
                        >
                          {c.fullName}
                        </Link>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600 tabular-nums">
                          <Phone className="h-3 w-3 text-slate-400" /> {c.phone}
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {formatDate(c.createdAt)}
                      </span>
                    </div>
                    {(c.email || c.address) && (
                      <p className="text-xs text-slate-500 truncate">
                        {[c.email, c.address].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    <div className="flex items-center justify-end gap-1.5 pt-1">
                      <Link to={`/customers/${c.id}`} className="btn-secondary text-xs py-1 px-2.5">
                        History
                      </Link>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => {
                          setEditCustomer(c)
                          setShowForm(true)
                        }}
                        leftIcon={<Pencil className="h-3 w-3" />}
                      >
                        Edit
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      )}

      <CustomerDrawer
        customer={editCustomer}
        open={showForm}
        onClose={() => setShowForm(false)}
        onDone={load}
      />
    </div>
  )
}
