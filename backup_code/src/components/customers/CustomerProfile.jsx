import { ArrowLeft, CalendarDays, MessageSquareText, Send, UserRound } from 'lucide-react'
import { formatDisplayDate, withCountryCode } from '../../utils/format'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { StatusBadge } from '../ui/StatusBadge'

export function CustomerProfile({ customer, messages, onBack, onSendMessage }) {
  const customerMessages = messages.filter((message) => message.customerId === customer.id)

  return (
    <div className="grid gap-5">
      <Button className="w-fit" onClick={onBack} variant="ghost">
        <ArrowLeft className="h-4 w-4" />
        Back to Customers
      </Button>

      <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
        <Card className="p-6" glass>
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-zinc-900 text-white">
              <UserRound className="h-7 w-7" />
            </span>
            <div>
              <h1 className="text-2xl font-black tracking-normal">{customer.name}</h1>
              <p className="mt-2 text-sm font-semibold text-[#71717A]">{withCountryCode(customer.phone)}</p>
              <p className="text-sm font-semibold text-[#71717A]">
                {customer.city}, {customer.state || 'Maharashtra'}
              </p>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-[#E4E4E7] bg-white p-4">
              <p className="text-xs font-black uppercase tracking-wide text-[#71717A]">Gender</p>
              <p className="mt-3 text-2xl font-black">{customer.gender || '-'}</p>
            </div>
            <div className="rounded-lg border border-[#E4E4E7] bg-white p-4">
              <p className="text-xs font-black uppercase tracking-wide text-[#71717A]">Messages</p>
              <p className="mt-3 text-2xl font-black">{customer.totalMessages || 0} times</p>
            </div>
            <div className="col-span-2 rounded-lg border border-[#E4E4E7] bg-white p-4">
              <p className="text-xs font-black uppercase tracking-wide text-[#71717A]">Customer Since</p>
              <p className="mt-3 flex items-center gap-2 text-lg font-black">
                <CalendarDays className="h-5 w-5 text-zinc-900" />
                {formatDisplayDate(customer.purchaseDate || customer.createdAt)}
              </p>
            </div>
          </div>

          <Button className="mt-6 w-full" onClick={() => onSendMessage(customer)}>
            <Send className="h-4 w-4" />
            Send WhatsApp Message
          </Button>
        </Card>

        <Card className="p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-sm font-black uppercase tracking-wide text-[#71717A]">Activity</h2>
            <MessageSquareText className="h-5 w-5 text-[#71717A]" />
          </div>
          <div className="divide-y divide-[#E4E4E7]">
            {customerMessages.map((message) => (
              <div className="grid gap-2 py-4 first:pt-0 last:pb-0" key={message.id}>
                <p className="text-sm font-bold text-[#71717A]">{formatDisplayDate(message.createdAt || message.sentAt)}</p>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-base font-black text-[#18181B]">{message.templateName || 'WhatsApp Message'}</p>
                  <StatusBadge status={message.status} />
                </div>
                <p className="line-clamp-2 text-xs font-semibold text-[#71717A]">{message.message}</p>
              </div>
            ))}
            {!customerMessages.length ? (
              <p className="py-6 text-sm font-semibold text-[#71717A]">
                WhatsApp activity for this customer will appear here.
              </p>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  )
}
