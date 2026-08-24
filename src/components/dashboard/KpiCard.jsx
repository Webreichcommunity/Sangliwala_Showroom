import { cn } from '../../utils/classNames'

export function KpiCard({ title, value, note, trend, icon: Icon, accent = 'red' }) {
  const accentMap = {
    red: 'bg-gradient-to-br from-[#E11D2E] via-[#C026D3] to-[#F97316] text-white',
    green: 'bg-green-50 text-[#16A34A]',
    amber: 'bg-amber-50 text-[#F59E0B]',
    zinc: 'bg-zinc-100 text-zinc-700',
  }

  return (
    <article className="rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-[0_8px_30px_rgba(0,0,0,.035)] sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <span className="text-xs font-black uppercase tracking-wide text-[#71717A]">{title}</span>
        {Icon ? (
          <span className={cn('grid h-10 w-10 place-items-center rounded-xl', accentMap[accent])}>
            <Icon className="h-5 w-5" />
          </span>
        ) : null}
      </div>
      <div className="mt-5 text-3xl font-black tracking-normal text-[#18181B] sm:text-4xl">{value}</div>
      <div className="mt-3 flex items-center gap-2 text-sm font-semibold">
        {trend ? <span className="text-[#16A34A]">{trend}</span> : null}
        <span className="text-[#71717A]">{note}</span>
      </div>
    </article>
  )
}
