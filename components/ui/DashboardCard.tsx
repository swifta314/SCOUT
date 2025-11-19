import { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

interface DashboardCardProps {
  title?: string
  icon?: ReactNode
  children: ReactNode
  className?: string
  hover?: boolean
  onClick?: () => void
}

export default function DashboardCard({
  title,
  icon,
  children,
  className,
  hover = false,
  onClick,
}: DashboardCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-white rounded-xl border border-navy-200 shadow-sm transition-all duration-300',
        hover && 'hover:shadow-lg hover:shadow-cyan-500/10 hover:border-cyan-300 hover:-translate-y-1 cursor-pointer',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {(title || icon) && (
        <div className="px-6 py-4 border-b border-navy-100 flex items-center gap-3">
          {icon && <div className="text-orange-500">{icon}</div>}
          {title && <h3 className="text-lg font-semibold text-navy-900">{title}</h3>}
        </div>
      )}
      <div className="p-6">{children}</div>
    </div>
  )
}
