import { Check, Clock3, TriangleAlert, Send } from 'lucide-react'
import { cn } from '../../utils/classNames'

const statusConfig = {
  Sent: {
    icon: Send,
    className: 'bg-blue-50 text-blue-700 ring-blue-100',
  },
  'Opened WhatsApp': {
    icon: Send,
    className: 'bg-green-50 text-[#16A34A] ring-green-100',
  },
  'Saved Only': {
    icon: Check,
    className: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
  },
  'Not Sent': {
    icon: Clock3,
    className: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
  },
  Failed: {
    icon: TriangleAlert,
    className: 'bg-red-50 text-[#DC2626] ring-red-100',
  },
  Pending: {
    icon: Clock3,
    className: 'bg-amber-50 text-[#F59E0B] ring-amber-100',
  },
}

export function StatusBadge({ status = 'Pending', compact = false }) {
  const config = statusConfig[status] || statusConfig.Pending
  const Icon = config.icon || Check

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1',
        config.className,
      )}
    >
      <Icon className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      {status}
    </span>
  )
}
