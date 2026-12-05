// ============================================================
//  src/components/layout/Layout.tsx
//  Responsive App Shell: Collapsible Sidebar, Sticky Quick-Action
//  Top Bar, Profile Menu, Slide-over Action Drawers, Bottom Nav
// ============================================================
import { useState, useEffect, useRef } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Plus,
  Wrench,
  PackagePlus,
  ChevronDown,
  KeyRound,
  LogOut,
  Receipt,
} from 'lucide-react'
import { Sidebar, MobileNav, MobileBottomNav } from './Sidebar'
import { QuickSearch } from './QuickSearch'
import {
  QuickTicketDrawer,
  QuickStockInDrawer,
  ChangePasswordModal,
} from './QuickActionDrawers'
import { useAuth } from '../../context/AuthContext'
import { Badge, Button } from '../ui'

function getPageTitle(pathname: string): string {
  if (pathname === '/') return 'Dashboard'
  if (pathname.startsWith('/billing')) return 'Billing & POS'
  if (pathname.startsWith('/tickets/')) return 'Ticket Details'
  if (pathname.startsWith('/tickets')) return 'Repair Tickets'
  if (pathname.startsWith('/inventory')) return 'Inventory'
  if (pathname.startsWith('/invoices/')) return 'Invoice Details'
  if (pathname.startsWith('/invoices')) return 'Invoices'
  if (pathname.startsWith('/credits')) return 'Borrow & Lend Ledger'
  if (pathname.startsWith('/customers/')) return 'Customer Profile'
  if (pathname.startsWith('/customers')) return 'Customers'
  if (pathname.startsWith('/services')) return 'Repair Services'
  if (pathname.startsWith('/users')) return 'User Management'
  return 'CMT Workspace'
}

export function Layout() {
  const { user, isAdmin, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('cmt_sidebar_collapsed') === 'true'
    } catch {
      return false
    }
  })

  const [ticketDrawerOpen, setTicketDrawerOpen] = useState(false)
  const [stockDrawerOpen, setStockDrawerOpen] = useState(false)
  const [passwordModalOpen, setPasswordModalOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef<HTMLDivElement>(null)

  const toggleCollapse = () => {
    setCollapsed(prev => {
      const next = !prev
      try {
        localStorage.setItem('cmt_sidebar_collapsed', String(next))
      } catch {
        // ignore storage errors
      }
      return next
    })
  }

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [])

  const initials = (user?.fullName ?? 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase())
    .join('')

  const pageTitle = getPageTitle(location.pathname)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop collapsible dark slate sidebar */}
      <Sidebar collapsed={collapsed} onToggleCollapse={toggleCollapse} />

      {/* Main content wrapper */}
      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-60'
        }`}
      >
        {/* Sticky Quick-Action Header Bar */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-2.5 shrink-0">
            <MobileNav />
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap">
              {pageTitle}
            </h1>
          </div>

          {/* Global Quick Search */}
          <div className="hidden md:flex flex-1 justify-center px-2">
            <QuickSearch />
          </div>

          <div className="flex flex-1 md:flex-none items-center justify-end gap-2">
            {/* Persistent 1-click Quick Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setStockDrawerOpen(true)}
                leftIcon={<PackagePlus className="h-3.5 w-3.5 text-amber-600" />}
                className="hidden sm:inline-flex"
              >
                <span className="hidden xl:inline">+ Stock In</span>
                <span className="xl:hidden">Stock</span>
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setTicketDrawerOpen(true)}
                leftIcon={<Wrench className="h-3.5 w-3.5 text-sky-600" />}
              >
                <span className="hidden sm:inline">+ New Ticket</span>
                <span className="sm:hidden">Ticket</span>
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/billing')}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                <span className="hidden sm:inline">New Bill</span>
                <span className="sm:hidden">Bill</span>
              </Button>
            </div>

            {/* User Profile Dropdown */}
            <div ref={profileRef} className="relative pl-1 sm:pl-2 border-l border-slate-200">
              <button
                type="button"
                onClick={() => setProfileOpen(v => !v)}
                className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="User menu"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white select-none">
                  {initials}
                </div>
                <div className="hidden xl:block text-left">
                  <p className="text-xs font-semibold text-slate-800 leading-tight max-w-[110px] truncate">
                    {user?.fullName}
                  </p>
                  <p className="text-[10px] text-slate-500 leading-tight">{user?.role}</p>
                </div>
                <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl z-40">
                  <div className="px-3.5 py-2.5 border-b border-slate-100">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {user?.fullName}
                      </p>
                      <Badge variant={isAdmin ? 'brand' : 'neutral'}>{user?.role}</Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{user?.email}</p>
                  </div>

                  <div className="p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false)
                        navigate('/billing')
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer sm:hidden"
                    >
                      <Receipt className="h-3.5 w-3.5 text-slate-400" />
                      New Bill (POS)
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false)
                        setStockDrawerOpen(true)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer sm:hidden"
                    >
                      <PackagePlus className="h-3.5 w-3.5 text-slate-400" />
                      Quick Stock In
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false)
                        setPasswordModalOpen(true)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                      Change Password
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false)
                        logout()
                        navigate('/login')
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Quick Search strip */}
        <div className="no-print md:hidden border-b border-slate-200 bg-white px-4 py-2.5">
          <QuickSearch />
        </div>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Quick-Nav Bar */}
      <MobileBottomNav />

      {/* Global Slide-Over Action Drawers & Modals */}
      <QuickTicketDrawer open={ticketDrawerOpen} onClose={() => setTicketDrawerOpen(false)} />
      <QuickStockInDrawer open={stockDrawerOpen} onClose={() => setStockDrawerOpen(false)} />
      <ChangePasswordModal open={passwordModalOpen} onClose={() => setPasswordModalOpen(false)} />
    </div>
  )
}
