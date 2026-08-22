import { cn } from '../../utils/classNames'

const variants = {
  primary: 'bg-[#E11D2E] text-white shadow-sm shadow-red-900/10 hover:bg-[#B91C1C]',
  secondary: 'border border-[#E4E4E7] bg-white text-[#18181B] hover:border-zinc-300 hover:bg-zinc-50',
  ghost: 'text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]',
  success: 'bg-[#16A34A] text-white hover:bg-green-700',
}

export function Button({
  children,
  className,
  variant = 'primary',
  type = 'button',
  disabled = false,
  ...props
}) {
  return (
    <button
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-red-100 disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        className,
      )}
      disabled={disabled}
      type={type}
      {...props}
    >
      {children}
    </button>
  )
}
