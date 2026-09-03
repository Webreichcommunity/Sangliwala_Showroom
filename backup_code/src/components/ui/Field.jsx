import { cn } from '../../utils/classNames'

export function Field({ label, error, children, className }) {
  return (
    <label className={cn('grid gap-2 text-sm font-medium text-[#18181B]', className)}>
      <span>{label}</span>
      {children}
      {error ? <span className="text-xs font-semibold text-[#DC2626]">{error}</span> : null}
    </label>
  )
}

export const inputClassName =
  'h-11 w-full rounded-xl border border-[#E4E4E7] bg-white/90 px-3 text-base font-normal text-[#18181B] outline-none transition placeholder:text-zinc-400 focus:border-[#E11D2E] focus:ring-4 focus:ring-red-100 sm:text-sm'
