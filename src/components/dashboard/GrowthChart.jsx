const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function GrowthChart({ labels = monthLabels, points }) {
  const max = Math.max(...points, 1)

  return (
    <div className="flex h-64 items-end gap-2 rounded-lg border border-[#E4E4E7] bg-white p-4 sm:p-5">
      {points.map((point, index) => (
        <div className="flex flex-1 flex-col items-center gap-2" key={`${point}-${index}`}>
          <div
            className="w-full rounded-t-lg bg-gradient-to-t from-[#E11D2E] via-[#C026D3] to-[#F97316]"
            style={{ height: `${Math.max(10, (point / max) * 190)}px` }}
            title={`${point} customers`}
          />
          <span className="text-[10px] font-bold text-[#71717A] sm:text-[11px]">{labels[index] || index + 1}</span>
        </div>
      ))}
    </div>
  )
}
