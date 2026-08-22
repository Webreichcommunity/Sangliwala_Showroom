import { cn } from '../../utils/classNames'

export function Card({ children, className, glass = false }) {
  return (
    <section
      className={cn(
        glass
          ? 'rounded-[20px] border border-white/65 bg-white/80 shadow-[0_8px_30px_rgba(0,0,0,.05)] backdrop-blur-xl'
          : 'rounded-lg border border-[#E4E4E7] bg-white',
        className,
      )}
    >
      {children}
    </section>
  )
}
