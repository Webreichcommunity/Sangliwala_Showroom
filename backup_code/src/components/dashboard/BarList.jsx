export function BarList({ items, maxValue, suffix = '' }) {
  const largest = maxValue || Math.max(...items.map((item) => item.value), 1)

  return (
    <div className="grid gap-4">
      {items.map((item) => (
        <div className="grid gap-2" key={item.label}>
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="font-bold text-[#18181B]">{item.label}</span>
            <span className="font-semibold text-[#71717A]">
              {item.value}
              {suffix}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#E11D2E] via-[#C026D3] to-[#F97316]"
              style={{ width: `${Math.max(6, (item.value / largest) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
