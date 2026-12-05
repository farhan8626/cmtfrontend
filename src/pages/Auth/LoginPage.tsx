// ============================================================
//  src/pages/Auth/LoginPage.tsx  –  Split-screen SaaS Login
// ============================================================
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  Zap, Mail, Lock, Eye, EyeOff, AlertCircle,
  Package, Wrench, Receipt, ArrowRight,
} from 'lucide-react'
import { authApi } from '../../api'
import { useAuth } from '../../context/AuthContext'
import type { LoginRequest } from '../../types'
import { Button } from '../../components/ui'

const highlights = [
  {
    icon: Package,
    title: 'Spare Parts Inventory',
    desc: 'SKU search, stock logs, and automatic low-stock alerts.',
  },
  {
    icon: Wrench,
    title: 'Repair Job Tracking',
    desc: 'Track motors & power tools from intake to ready for pickup.',
  },
  {
    icon: Receipt,
    title: 'Instant INR Billing',
    desc: 'Combined spare parts + labor estimates with PDF & email.',
  },
]

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginRequest>()

  const onSubmit = async (data: LoginRequest) => {
    setLoading(true)
    setServerError(null)
    try {
      const res = await authApi.login(data)
      login(res)
      toast.success(`Welcome back, ${res.fullName}!`)
      navigate('/', { replace: true })
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Invalid email or password. Please try again.'
      setServerError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      {/* Left Brand Panel (Desktop 50% / Mobile compact header) */}
      <div className="relative lg:w-1/2 bg-slate-900 text-white overflow-hidden flex flex-col justify-between px-6 py-7 sm:px-10 lg:p-12 xl:p-16">
        {/* Subtle grid & radial accent */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="pointer-events-none absolute -top-28 -left-28 h-80 w-80 rounded-full bg-blue-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-sky-500/15 blur-3xl" />

        {/* Brand mark */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-600/30">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">CMT</span>
            <span className="ml-2 rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium text-slate-300">
              Shop Suite
            </span>
          </div>
        </div>

        {/* Center copy (full on desktop, concise on mobile) */}
        <div className="relative z-10 mt-6 lg:my-auto max-w-md">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight">
            Electrical Spare Parts &amp; Repair Operations
          </h1>
          <p className="mt-2.5 text-sm sm:text-base font-medium text-blue-400">
            Inventory • Repair Tickets • Instant Billing
          </p>

          <div className="hidden lg:mt-10 lg:space-y-5 lg:block">
            {highlights.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/80 text-blue-400">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-100">{title}</p>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="relative z-10 hidden lg:block text-xs text-slate-500">
          © {new Date().getFullYear()} CMT Electrical Spare Parts &amp; Repair Shop
        </p>
      </div>

      {/* Right Login Card */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="mb-6">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Sign in to your workspace
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter your CMT staff or admin credentials to continue.
              </p>
            </div>

            {serverError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="admin@cmt.local"
                    className={`input pl-9 ${errors.email ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500' : ''}`}
                    {...register('email', { required: 'Email address is required' })}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className={`input pl-9 pr-10 ${errors.password ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500' : ''}`}
                    {...register('password', { required: 'Password is required' })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={loading}
                rightIcon={!loading ? <ArrowRight className="h-4 w-4" /> : undefined}
                className="w-full mt-2"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </div>

          <p className="mt-5 text-center text-xs text-slate-400 lg:hidden">
            © {new Date().getFullYear()} CMT Electrical Shop
          </p>
        </div>
      </div>
    </div>
  )
}
