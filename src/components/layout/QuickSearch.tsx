// ============================================================
//  src/components/layout/QuickSearch.tsx
//  Global header instant search for Customers, Tickets & Parts
// ============================================================
import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Users, Wrench, Package, Loader2, X } from 'lucide-react'
import { customersApi, productsApi, ticketsApi } from '../../api'
import type { CustomerDto, ProductDto, TicketSummaryDto } from '../../types'
import { formatINR, ticketBadgeVariant } from '../../utils/format'
import { Badge } from '../ui'

export function QuickSearch() {
  const navigate = useNavigate()
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [customers, setCustomers] = useState<CustomerDto[]>([])
  const [products, setProducts] = useState<ProductDto[]>([])
  const [tickets, setTickets] = useState<TicketSummaryDto[]>([])

  // Ctrl+K or / keyboard shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      } else if (e.key === 'Escape') {
        setOpen(false)
        inputRef.current?.blur()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  // Close on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  // Debounced search
  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setCustomers([])
      setProducts([])
      setTickets([])
      return
    }

    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const [custRes, prodRes, tktRes] = await Promise.all([
          customersApi.getAll(trimmed).catch(() => [] as CustomerDto[]),
          productsApi.getAll(trimmed).catch(() => [] as ProductDto[]),
          ticketsApi.getAll().catch(() => [] as TicketSummaryDto[]),
        ])
        const lower = trimmed.toLowerCase()
        const filteredTkts = tktRes.filter(
          t =>
            t.ticketNumber.toLowerCase().includes(lower) ||
            t.customerName.toLowerCase().includes(lower) ||
            t.deviceName.toLowerCase().includes(lower) ||
            t.customerPhone.includes(lower)
        )
        setCustomers(custRes.slice(0, 4))
        setProducts(prodRes.slice(0, 4))
        setTickets(filteredTkts.slice(0, 4))
      } finally {
        setLoading(false)
      }
    }, 240)

    return () => clearTimeout(timer)
  }, [query])

  const go = (path: string) => {
    setOpen(false)
    setQuery('')
    navigate(path)
  }

  const hasResults = customers.length > 0 || products.length > 0 || tickets.length > 0

  return (
    <div ref={containerRef} className="relative w-full max-w-xs sm:max-w-sm">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={e => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          placeholder="Search customers, tickets, parts..."
          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-14 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              inputRef.current?.focus()
            }}
            aria-label="Clear search"
            className="absolute right-2 rounded p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2.5 hidden sm:inline-flex items-center rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
            Ctrl K
          </kbd>
        )}
      </div>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-11 z-50 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl divide-y divide-slate-100">
          {loading && !hasResults && (
            <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              Searching shop records...
            </div>
          )}

          {!loading && !hasResults && (
            <div className="py-6 px-4 text-center text-xs text-slate-500">
              No customers, tickets, or parts matched "{query}".
            </div>
          )}

          {customers.length > 0 && (
            <div className="p-2">
              <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Customers
              </p>
              {customers.map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => go(`/customers/${c.id}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Users className="h-4 w-4 text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{c.fullName}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums">{c.phone}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {tickets.length > 0 && (
            <div className="p-2">
              <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Repair Tickets
              </p>
              {tickets.map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => go(`/tickets/${t.id}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Wrench className="h-4 w-4 text-sky-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        <span className="tabular-nums font-semibold">{t.ticketNumber}</span> · {t.deviceName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{t.customerName}</p>
                    </div>
                  </div>
                  <Badge variant={ticketBadgeVariant(t.status)}>{t.status}</Badge>
                </button>
              ))}
            </div>
          )}

          {products.length > 0 && (
            <div className="p-2">
              <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Spare Parts
              </p>
              {products.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => go(`/inventory?search=${encodeURIComponent(p.sku)}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Package className="h-4 w-4 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{p.name}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {p.sku} · Stock: {p.stockQuantity}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                    {formatINR(p.sellingPrice)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
