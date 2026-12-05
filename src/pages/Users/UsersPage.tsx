// ============================================================
//  src/pages/Users/UsersPage.tsx
//  Admin-only User management & role assignment
// ============================================================
import { useEffect, useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Search, ShieldCheck, Pencil, Users as UsersIcon } from 'lucide-react'
import { usersApi } from '../../api'
import type { UserDto, CreateUserRequest, UpdateUserRequest } from '../../types'
import { formatDate } from '../../utils/format'
import { useAuth } from '../../context/AuthContext'
import {
  Card,
  Button,
  Badge,
  Drawer,
  SkeletonTable,
} from '../../components/ui'
import { EmptyState } from '../../components/common/EmptyState'

function UserDrawer({
  user,
  open,
  onClose,
  onDone,
}: {
  user: UserDto | null
  open: boolean
  onClose: () => void
  onDone: () => void
}) {
  const isEdit = !!user
  type FormData = CreateUserRequest & { isActive?: boolean }
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    if (user) {
      reset({
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        password: '',
      })
    } else {
      reset({
        fullName: '',
        email: '',
        role: 'Staff',
        isActive: true,
        password: '',
      })
    }
  }, [user, open, reset])

  const onSubmit = async (data: FormData) => {
    setSubmitting(true)
    try {
      if (isEdit && user) {
        await usersApi.update(user.id, {
          fullName: data.fullName.trim(),
          email: data.email.trim(),
          role: data.role,
          isActive: data.isActive ?? true,
        } as UpdateUserRequest)
        toast.success('User updated successfully.')
      } else {
        await usersApi.create({
          fullName: data.fullName.trim(),
          email: data.email.trim(),
          password: data.password,
          role: data.role,
        })
        toast.success('User created successfully.')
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
      title={isEdit ? `Edit ${user?.fullName}` : 'Add Staff / Admin User'}
      subtitle="Manage role-based access to CMT operations"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="user-drawer-form" loading={submitting}>
            {isEdit ? 'Save Changes' : 'Create User'}
          </Button>
        </>
      }
    >
      <form id="user-drawer-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
            <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Email Address *
          </label>
          <input
            type="email"
            className="input"
            placeholder="user@cmt.local"
            {...register('email', { required: 'Email is required' })}
          />
          {errors.email && (
            <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
          )}
        </div>

        {!isEdit && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Password *
            </label>
            <input
              type="password"
              className="input"
              placeholder="Min 6 characters"
              {...register('password', {
                required: !isEdit ? 'Password is required' : false,
                minLength: { value: 6, message: 'Password must be at least 6 characters' },
              })}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
            )}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Role *
          </label>
          <select className="input" {...register('role', { required: true })}>
            <option value="Staff">Staff (Billing, Tickets, Inventory)</option>
            <option value="Admin">Admin (Full Control + Users &amp; Services)</option>
          </select>
        </div>

        {isEdit && (
          <label className="flex items-center gap-2.5 pt-1 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              {...register('isActive')}
            />
            Account active (able to sign in)
          </label>
        )}
      </form>
    </Drawer>
  )
}

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<UserDto[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editUser, setEditUser] = useState<UserDto | null>(null)
  const [showModal, setShowModal] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    usersApi
      .getAll()
      .then(setUsers)
      .catch(() => toast.error('Failed to load users.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = users.filter(
    u =>
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Control staff logins, role permissions, and account status.
        </p>
        <Button
          variant="primary"
          onClick={() => {
            setEditUser(null)
            setShowModal(true)
          }}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Add User
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          className="input pl-9"
          placeholder="Search by name, email, or role..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <SkeletonTable rows={5} cols={5} />
      ) : (
        <Card className="overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState icon={<UsersIcon className="h-6 w-6" />} message="No users found." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="table-th">User</th>
                    <th className="table-th">Role</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Created</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map(u => {
                    const isSelf = currentUser?.id === u.id
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="table-td">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white shrink-0">
                              {u.fullName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900">
                                {u.fullName}{' '}
                                {isSelf && (
                                  <span className="ml-1 text-xs font-medium text-blue-600">
                                    (You)
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-slate-500">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="table-td">
                          <Badge variant={u.role === 'Admin' ? 'brand' : 'info'}>
                            {u.role === 'Admin' && <ShieldCheck className="h-3 w-3" />}
                            {u.role}
                          </Badge>
                        </td>
                        <td className="table-td">
                          <Badge variant={u.isActive ? 'success' : 'danger'} dot>
                            {u.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="table-td text-slate-500 tabular-nums">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="table-td text-right">
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => {
                              setEditUser(u)
                              setShowModal(true)
                            }}
                            leftIcon={<Pencil className="h-3.5 w-3.5" />}
                          >
                            Edit
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      <UserDrawer
        user={editUser}
        open={showModal}
        onClose={() => setShowModal(false)}
        onDone={load}
      />
    </div>
  )
}
