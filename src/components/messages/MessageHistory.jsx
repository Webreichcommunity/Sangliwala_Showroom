import { MessageSquareText } from 'lucide-react'
import { formatDisplayDate } from '../../utils/format'
import { Card } from '../ui/Card'
import { StatusBadge } from '../ui/StatusBadge'

export function MessageHistory({ customers, messages }) {
  function customerName(customerId) {
    return customers.find((customer) => customer.id === customerId)?.name || 'Unknown Customer'
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-[#E4E4E7] bg-zinc-50 px-5 py-4">
        <h2 className="text-sm font-black uppercase tracking-wide text-[#71717A]">Message History</h2>
        <MessageSquareText className="h-5 w-5 text-[#71717A]" />
      </div>
      <div className="divide-y divide-[#E4E4E7]">
        {messages.map((message) => (
          <div className="grid gap-3 px-5 py-4 md:grid-cols-[1fr_1fr_.8fr_.7fr] md:items-center" key={message.id}>
            <div>
              <p className="font-black text-[#18181B]">{message.customerName || customerName(message.customerId)}</p>
              <p className="line-clamp-1 text-sm font-semibold text-[#71717A]">{message.message || 'WhatsApp message'}</p>
            </div>
            <p className="text-sm font-semibold text-[#71717A]">{message.phone}</p>
            <p className="text-sm font-semibold text-[#18181B]">{formatDisplayDate(message.createdAt || message.sentAt)}</p>
            <StatusBadge status={message.status} />
          </div>
        ))}
        {!messages.length ? (
          <p className="px-5 py-6 text-sm font-semibold text-[#71717A]">
            Message history will appear after WhatsApp is opened for a customer.
          </p>
        ) : null}
      </div>
    </Card>
  )
}
