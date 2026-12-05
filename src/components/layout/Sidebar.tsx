// ============================================================
//  src/components/layout/Sidebar.tsx
//  Deep Slate collapsible desktop sidebar, mobile drawer,
//  and mobile bottom quick-nav bar
// ============================================================
import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  Wrench,
  Receipt,
  FileText,
  Users,
  Settings,
  ShieldCheck,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  HandCoins,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import imageicon from '../../../public/cmt_favicon.png'

interface NavItem {
  label: string
  to: string
  icon: React.ComponentType<{ className?: string }>
  adminOnly?: boolean
  section?: 'main' | 'admin'
}

const navItems: NavItem[] = [
  { label: 'Dashboard',      to: '/',          icon: LayoutDashboard, section: 'main' },
  { label: 'Billing / POS',  to: '/billing',   icon: Receipt,         section: 'main' },
  { label: 'Repair Tickets', to: '/tickets',   icon: Wrench,          section: 'main' },
  { label: 'Inventory',      to: '/inventory', icon: Package,         section: 'main' },
  { label: 'Invoices',       to: '/invoices',  icon: FileText,        section: 'main' },
  { label: 'Borrow & Lend',  to: '/credits',   icon: HandCoins,       section: 'main' },
  { label: 'Customers',      to: '/customers', icon: Users,           section: 'main' },
  { label: 'Services',       to: '/services',  icon: Settings,        section: 'admin', adminOnly: true },
  { label: 'Users',          to: '/users',     icon: ShieldCheck,     section: 'admin', adminOnly: true },
]

function SidebarContent({
  collapsed = false,
  onToggleCollapse,
  onClose,
}: {
  collapsed?: boolean
  onToggleCollapse?: () => void
  onClose?: () => void
}) {
  const { isAdmin, user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    onClose?.()
    navigate('/login')
  }

  const visibleItems = navItems.filter(item => !item.adminOnly || isAdmin)
  const mainItems = visibleItems.filter(i => i.section === 'main')
  const adminItems = visibleItems.filter(i => i.section === 'admin')

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center ${collapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2.5 rounded-r-lg text-sm font-medium transition-colors border-l-2 ${
      isActive
        ? 'bg-blue-600/15 text-blue-400 border-blue-500'
        : 'text-slate-400 border-transparent hover:bg-slate-800/70 hover:text-slate-100'
    }`

  return (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      {/* Brand header */}
      <div
        className={`flex h-16 items-center border-b border-slate-800 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {/* <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 shadow-md shadow-blue-600/25"> */}
            {/* <Zap className="h-5 w-5 text-white" /> */}
          {/* </div> */}
          <img src={imageicon} alt="CMT Logo" className="h-9 w-9 shrink-0 rounded-xl" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight text-white leading-tight truncate">
                CMT
              </p>
              <p className="text-[11px] text-slate-400 leading-tight truncate">
                Electrical &amp; Repair
              </p>
            </div>
          )}
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation links */}
      <nav className="flex-1 overflow-y-auto py-4 pr-2 space-y-5">
        <div className="space-y-0.5">
          {!collapsed && (
            <p className="px-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Workspace
            </p>
          )}
          {mainItems.map(item => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                title={collapsed ? item.label : undefined}
                className={linkClass}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            )
          })}
        </div>

        {adminItems.length > 0 && (
          <div className="space-y-0.5">
            {!collapsed && (
              <p className="px-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Administration
              </p>
            )}
            {adminItems.map(item => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  title={collapsed ? item.label : undefined}
                  className={linkClass}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              )
            })}
          </div>
        )}
      </nav>

      {/* Collapse toggle + User footer */}
      <div className="border-t border-slate-800 p-3 space-y-2">
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`flex w-full items-center ${
              collapsed ? 'justify-center px-2' : 'gap-2.5 px-3'
            } rounded-lg py-2 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors cursor-pointer`}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        )}

        <div
          className={`flex items-center ${
            collapsed ? 'justify-center' : 'justify-between gap-2'
          } rounded-xl bg-slate-800/70 px-2.5 py-2`}
        >
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-100 truncate">{user?.fullName}</p>
              <p className="text-[11px] text-slate-400 truncate">{user?.role}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700 hover:text-rose-400 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

// Desktop collapsible sidebar (240px expanded / 72px collapsed)
export function Sidebar({
  collapsed,
  onToggleCollapse,
}: {
  collapsed: boolean
  onToggleCollapse: () => void
}) {
  return (
    <aside
      className={`no-print hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 z-30 border-r border-slate-800 bg-slate-900 transition-all duration-200 ${
        collapsed ? 'lg:w-[72px]' : 'lg:w-60'
      }`}
    >
      <SidebarContent collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
    </aside>
  )
}

// Mobile slide-out drawer trigger
export function MobileNav() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <aside className="relative flex h-full w-64 flex-col bg-slate-900 shadow-2xl">
            <SidebarContent onClose={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  )
}

// Mobile bottom quick-nav bar (1-tap shop operations)
const bottomNavItems = [
  { label: 'Dashboard', to: '/',          icon: LayoutDashboard },
  { label: 'Billing',   to: '/billing',   icon: Receipt },
  { label: 'Tickets',   to: '/tickets',   icon: Wrench },
  { label: 'Inventory', to: '/inventory', icon: Package },
]

export function MobileBottomNav() {
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85"
    >
      <div className="grid grid-cols-4 h-16">
        {bottomNavItems.map(item => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-blue-600' : 'text-slate-500 hover:text-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                      isActive ? 'bg-blue-50 text-blue-600' : ''
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
