import { MessageCircle, TrendingUp, UserPlus, UsersRound } from 'lucide-react'
import { BarList } from '../components/dashboard/BarList'
import { GrowthChart } from '../components/dashboard/GrowthChart'
import { KpiCard } from '../components/dashboard/KpiCard'
import { Card } from '../components/ui/Card'
import { StatusBadge } from '../components/ui/StatusBadge'
import { formatDisplayDate } from '../utils/format'
import { buildAnalytics } from '../utils/analytics'
import { emptyAnalytics, successfulMessageStatuses } from '../data/appConfig'

export function Dashboard({ customers, messages }) {
  const analytics = buildAnalytics(customers)
  const sentCount = messages.filter((message) => successfulMessageStatuses.includes(message.status)).length
  const sendRate = messages.length ? ((sentCount / messages.length) * 100).toFixed(1) : '0.0'
  const cityStats = analytics.cityStats.length ? analytics.cityStats : emptyAnalytics.cityStats
  const hasCustomers = customers.length > 0

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-black tracking-normal text-[#18181B]">Good afternoon</h1>
        <p className="mt-1 text-sm font-semibold text-[#71717A]">Here is today's customer activity.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          accent="zinc"
          icon={UsersRound}
          note="total customers"
          title="Total Customers"
          trend={hasCustomers ? 'Live' : ''}
          value={customers.length.toLocaleString('en-IN')}
        />
        <KpiCard accent="zinc" icon={UserPlus} note="new customers" title="Today" value={`+${analytics.todayCustomers}`} />
        <KpiCard accent="amber" icon={MessageCircle} note="WhatsApp attempts" title="Messages" value={messages.length.toLocaleString('en-IN')} />
        <KpiCard accent="green" icon={TrendingUp} note="send rate" title="WhatsApp Rate" value={`${sendRate}%`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_.85fr]">
        <Card className="p-5">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-[#18181B]">Customer Growth</h2>
              <p className="mt-1 text-sm font-semibold text-[#71717A]">Daily captures across this month</p>
            </div>
            <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-black text-[#71717A]">
              {hasCustomers ? 'Live' : 'No data'}
            </span>
          </div>
          <GrowthChart points={analytics.growthPoints} />
        </Card>

        <div className="grid gap-5">
          <Card className="p-5">
            <h2 className="mb-5 text-lg font-black text-[#18181B]">Customer Distribution</h2>
            <BarList items={analytics.ageGroups} />
          </Card>
          <Card className="p-5">
            <h2 className="mb-5 text-lg font-black text-[#18181B]">Top Cities</h2>
            {cityStats.length ? (
              <BarList items={cityStats} />
            ) : (
              <p className="rounded-lg border border-[#E4E4E7] bg-zinc-50 p-4 text-sm font-semibold text-[#71717A]">
                City analytics will appear after customers are saved.
              </p>
            )}
          </Card>
        </div>
      </div>

      <Card className="p-5">
        <h2 className="mb-4 text-lg font-black text-[#18181B]">Recent Activity</h2>
        <div className="grid gap-3">
          {messages.length ? messages.slice(0, 4).map((message) => {
            const customer = customers.find((item) => item.id === message.customerId)
            return (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E4E4E7] bg-white p-3" key={message.id}>
                <div>
                  <p className="font-black">{customer?.name || message.customerName || 'Customer'}</p>
                  <p className="text-sm font-semibold text-[#71717A]">
                    WhatsApp message on {formatDisplayDate(message.createdAt || message.sentAt)}
                  </p>
                </div>
                <StatusBadge status={message.status} />
              </div>
            )
          }) : (
            <p className="rounded-lg border border-[#E4E4E7] bg-zinc-50 p-4 text-sm font-semibold text-[#71717A]">
              Recent WhatsApp activity will appear here after you start saving customers.
            </p>
          )}
        </div>
      </Card>
    </div>
  )
}
