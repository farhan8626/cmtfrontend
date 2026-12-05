// ============================================================
//  src/components/common/Spinner.tsx
// ============================================================
import { Loader2 } from 'lucide-react'

export function Spinner({ size = 'md', className = '' }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const sz = { sm: 'h-4 w-4', md: 'h-7 w-7', lg: 'h-10 w-10' }[size]
  return <Loader2 className={`${sz} animate-spin text-blue-600 ${className}`} />
}

export function PageLoader() {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-3">
      <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      <p className="text-xs font-medium text-slate-500">Loading workspace...</p>
    </div>
  )
}
