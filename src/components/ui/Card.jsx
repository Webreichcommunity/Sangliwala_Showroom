import { cn } from '../../utils/classNames'

export function Card({ children, className, glass = false }) {
  return (
    <section
      className={cn(
        glass
          ? 'rounded-[22px] border border-white/70 bg-white/80 shadow-[0_14px_44px_rgba(24,24,27,.07)] backdrop-blur-2xl'
          : 'rounded-lg border border-[#E4E4E7] bg-white shadow-[0_8px_26px_rgba(24,24,27,.025)]',
        className,
      )}
    >
      {children}
    </section>
  )
}
