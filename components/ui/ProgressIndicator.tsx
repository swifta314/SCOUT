import { cn } from '@/lib/utils/cn'

interface ProgressIndicatorProps {
  value: number // 0-100
  label?: string
  showValue?: boolean
  size?: 'sm' | 'md' | 'lg'
  variant?: 'primary' | 'success' | 'warning' | 'cyan'
}

export default function ProgressIndicator({
  value,
  label,
  showValue = true,
  size = 'md',
  variant = 'primary',
}: ProgressIndicatorProps) {
  const clampedValue = Math.min(100, Math.max(0, value))

  const sizeClasses = {
    sm: 'h-2',
    md: 'h-3',
    lg: 'h-4',
  }

  const variantClasses = {
    primary: 'bg-orange-500',
    success: 'bg-success-500',
    warning: 'bg-yellow-500',
    cyan: 'bg-cyan-500',
  }

  // Determine color based on value if primary variant
  const getColorClass = () => {
    if (variant !== 'primary') return variantClasses[variant]

    if (clampedValue >= 85) return 'bg-success-500'
    if (clampedValue >= 70) return 'bg-cyan-500'
    if (clampedValue >= 55) return 'bg-orange-500'
    if (clampedValue >= 40) return 'bg-yellow-500'
    return 'bg-navy-400'
  }

  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-navy-700">{label}</span>
          {showValue && (
            <span className="text-sm font-semibold text-navy-900">{clampedValue}%</span>
          )}
        </div>
      )}
      <div className="w-full bg-navy-100 rounded-full overflow-hidden">
        <div
          className={cn(
            'transition-all duration-500 ease-out rounded-full',
            sizeClasses[size],
            getColorClass()
          )}
          style={{ width: `${clampedValue}%` }}
        />
      </div>
    </div>
  )
}
