// ============================================================
//  src/pages/Services/ServicesPage.tsx
//  Admin-only Repair Services management (base charges in ₹)
// ============================================================
import { useEffect, useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Search, Wrench, Pencil } from 'lucide-react'
import { servicesApi } from '../../api'
import type {
  RepairServiceDto,
  CreateRepairServiceRequest,
  UpdateRepairServiceRequest,
} from '../../types'
import { formatINR } from '../../utils/format'
import {
  Card,
  Button,
  Badge,
  Drawer,
  SkeletonTable,
} from '../../components/ui'
import { EmptyState } from '../../components/common/EmptyState'

function ServiceDrawer({
  service,
  open,
  onClose,
  onDone,
}: {
  service: RepairServiceDto | null
  open: boolean
  onClose: () => void
  onDone: () => void
}) {
  const isEdit = !!service
  type FormData = CreateRepairServiceRequest & { isActive?: boolean }
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    if (service) {
      reset({
        serviceName: service.serviceName,
        description: service.description || '',
        baseCharge: service.baseCharge,
        isActive: service.isActive,
      })
    } else {
      reset({
        serviceName: '',
        description: '',
        baseCharge: 0,
        isActive: true,
      })
    }
  }, [service, open, reset])

  const onSubmit = async (data: FormData) => {
    setSubmitting(true)
    try {
      if (isEdit && service) {
        await servicesApi.update(service.id, {
          serviceName: data.serviceName.trim(),
          description: data.description?.trim() || undefined,
          baseCharge: data.baseCharge,
          isActive: data.isActive ?? true,
        } as UpdateRepairServiceRequest)
        toast.success('Service updated.')
      } else {
        await servicesApi.create({
          serviceName: data.serviceName.trim(),
          description: data.description?.trim() || undefined,
          baseCharge: data.baseCharge,
        })
        toast.success('Repair service created.')
      }
      onDone()
      onClose()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Operation failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Repair Service' : 'Add Repair Service'}
      subtitle="Configure standard labor & repair base charges (₹)"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="service-drawer-form" loading={submitting}>
            {isEdit ? 'Save Changes' : 'Create Service'}
          </Button>
        </>
      }
    >
      <form id="service-drawer-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Service Name *
          </label>
          <input
            className="input"
            placeholder="e.g. Motor Rewinding (1HP)"
            {...register('serviceName', { required: 'Service name is required' })}
          />
          {errors.serviceName && (
            <p className="mt-1 text-xs text-rose-600">{errors.serviceName.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Base Charge (₹) *
          </label>
          <input
            type="number"
            step="0.01"
            min={0}
            className="input tabular-nums"
            {...register('baseCharge', {
              required: 'Base charge required',
              valueAsNumber: true,
            })}
          />
          {errors.baseCharge && (
            <p className="mt-1 text-xs text-rose-600">{errors.baseCharge.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Description
          </label>
          <textarea
            rows={3}
            className="input resize-none"
            placeholder="Details of what this repair service includes..."
            {...register('description')}
          />
        </div>

        {isEdit && (
          <label className="flex items-center gap-2.5 pt-1 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              {...register('isActive')}
            />
            Active service (available in billing catalog)
          </label>
        )}
      </form>
    </Drawer>
  )
}

export default function ServicesPage() {
  const [services, setServices] = useState<RepairServiceDto[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showActiveOnly, setShowActiveOnly] = useState(false)
  const [editService, setEditService] = useState<RepairServiceDto | null>(null)
  const [showModal, setShowModal] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    servicesApi
      .getAll(showActiveOnly)
      .then(setServices)
      .catch(() => toast.error('Failed to load repair services.'))
      .finally(() => setLoading(false))
  }, [showActiveOnly])

  useEffect(() => {
    load()
  }, [load])

  const filtered = services.filter(
    s =>
      s.serviceName.toLowerCase().includes(search.toLowerCase()) ||
      (s.description && s.description.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Manage standard labor charges and electrical repair services.
        </p>
        <Button
          variant="primary"
          onClick={() => {
            setEditService(null)
            setShowModal(true)
          }}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Add Service
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search service name or description..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 select-none cursor-pointer">
          <input
            type="checkbox"
            checked={showActiveOnly}
            onChange={e => setShowActiveOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
          />
          Show Active Only
        </label>
      </div>

      {loading ? (
        <SkeletonTable rows={5} cols={5} />
      ) : (
        <Card className="overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<Wrench className="h-6 w-6" />}
              message="No repair services found."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="table-th">Service Name</th>
                    <th className="table-th">Description</th>
                    <th className="table-th text-right">Base Charge (₹)</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map(s => (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="table-td">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600 shrink-0">
                            <Wrench className="h-3.5 w-3.5" />
                          </div>
                          <span className="font-semibold text-slate-900">{s.serviceName}</span>
                        </div>
                      </td>
                      <td className="table-td text-slate-500 max-w-md truncate">
                        {s.description || '—'}
                      </td>
                      <td className="table-td text-right font-semibold text-slate-900 tabular-nums">
                        {formatINR(s.baseCharge)}
                      </td>
                      <td className="table-td">
                        <Badge variant={s.isActive ? 'success' : 'neutral'} dot>
                          {s.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="table-td text-right">
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => {
                            setEditService(s)
                            setShowModal(true)
                          }}
                          leftIcon={<Pencil className="h-3.5 w-3.5" />}
                        >
                          Edit
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      <ServiceDrawer
        service={editService}
        open={showModal}
        onClose={() => setShowModal(false)}
        onDone={load}
      />
    </div>
  )
}
