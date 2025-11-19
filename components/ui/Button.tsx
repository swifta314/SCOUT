import { ReactNode, ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils/cn'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'success' | 'cyan'
  size?: 'sm' | 'md' | 'lg'
  icon?: ReactNode
  iconPosition?: 'left' | 'right'
  loading?: boolean
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  loading = false,
  className,
  disabled,
  ...props
}: ButtonProps) {
  const baseClasses = 'inline-flex items-center justify-center gap-2 font-semibold rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed'

  const variantClasses = {
    primary: 'bg-orange-500 text-white hover:bg-orange-600 focus:ring-orange-500 active:scale-95 hover:shadow-lg hover:shadow-orange-500/30',
    secondary: 'bg-navy-900 text-white hover:bg-navy-800 focus:ring-navy-900 active:scale-95 hover:shadow-lg',
    outline: 'border-2 border-navy-300 text-navy-900 hover:bg-navy-50 focus:ring-navy-500 hover:border-navy-400',
    ghost: 'text-navy-700 hover:bg-navy-100 focus:ring-navy-500',
    success: 'bg-success-500 text-white hover:bg-success-600 focus:ring-success-500 active:scale-95 hover:shadow-lg hover:shadow-success-500/30',
    cyan: 'bg-cyan-500 text-white hover:bg-cyan-600 focus:ring-cyan-500 active:scale-95 hover:shadow-lg hover:shadow-cyan-500/30',
  }

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2.5 text-base',
    lg: 'px-6 py-3 text-lg',
  }

  return (
    <button
      className={cn(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {!loading && icon && iconPosition === 'left' && icon}
      {children}
      {!loading && icon && iconPosition === 'right' && icon}
    </button>
  )
}
