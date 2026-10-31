import { useMemo, useState } from 'react'
import { CalendarDays, Gift, MessageCircle, TrendingUp, UsersRound } from 'lucide-react'
import { BarList } from '../components/dashboard/BarList'
import { GrowthChart } from '../components/dashboard/GrowthChart'
import { KpiCard } from '../components/dashboard/KpiCard'
import { Card } from '../components/ui/Card'
import { ageFilterOptions, successfulMessageStatuses } from '../data/appConfig'
import { buildAnalytics } from '../utils/analytics'
import { formatDisplayDate, getAgeGroup, getCustomerAge, getTodayInputValue, toComparableDate } from '../utils/format'

const dateFilters = ['All Dates', 'Today', 'Yesterday', 'Last 7 Days', 'Last 30 Days', 'This Month']

function dateMatches(filter, value) {
  if (filter === 'All Dates') return true
  const date = toComparableDate(value)
  if (!date) return false

  const today = new Date(`${getTodayInputValue()}T00:00:00`)
  const target = new Date(`${date}T00:00:00`)
  const diffDays = Math.floor((today - target) / 86400000)

  if (filter === 'Today') return diffDays === 0
  if (filter === 'Yesterday') return diffDays === 1
  if (filter === 'Last 7 Days') return diffDays >= 0 && diffDays <= 7
  if (filter === 'Last 30 Days') return diffDays >= 0 && diffDays <= 30
  if (filter === 'This Month') return today.getFullYear() === target.getFullYear() && today.getMonth() === target.getMonth()
  return true
}

function toDateObject(value) {
  if (!value) return null
  const rawValue = typeof value?.toDate === 'function' ? value.toDate() : value
  const date = rawValue instanceof Date
    ? rawValue
    : new Date(String(rawValue).includes('T') ? rawValue : `${rawValue}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

function buildDayStats(customers) {
  const map = customers.reduce((acc, customer) => {
    const key = toComparableDate(customer.purchaseDate || customer.createdAt)
    if (!key) return acc
    acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})

  return Object.entries(map)
    .map(([date, value]) => ({ label: formatDisplayDate(date), value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 7)
}

function buildHourStats(customers) {
  const map = customers.reduce((acc, customer) => {
    const date = toDateObject(customer.createdAt || customer.purchaseDate)
    if (!date) return acc
    const hour = date.getHours()
    const label = new Intl.DateTimeFormat('en-IN', { hour: 'numeric' }).format(new Date(2026, 0, 1, hour))
    acc[label] = (acc[label] || 0) + 1
    return acc
  }, {})

  return Object.entries(map)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 7)
}

export function Analytics({ customers, messages = [] }) {
  const [dateFilter, setDateFilter] = useState('All Dates')
  const [ageFilter, setAgeFilter] = useState('All Ages')
  const filteredCustomers = useMemo(
    () => customers.filter((customer) => {
      if (!dateMatches(dateFilter, customer.purchaseDate || customer.createdAt)) return false
      if (ageFilter !== 'All Ages' && getAgeGroup(getCustomerAge(customer)) !== ageFilter) return false
      return true
    }),
    [ageFilter, customers, dateFilter],
  )
  const filteredMessages = useMemo(
    () => messages.filter((message) => dateMatches(dateFilter, message.createdAt || message.sentAt)),
    [messages, dateFilter],
  )
  const analytics = buildAnalytics(filteredCustomers)
  const dayStats = buildDayStats(filteredCustomers)
  const hourStats = buildHourStats(filteredCustomers)
  const busiestDay = dayStats[0]
  const busiestHour = hourStats[0]
  const todayMonthDay = getTodayInputValue().slice(5)
  const birthdayCustomers = customers
    .filter((customer) => toComparableDate(customer.dob).slice(5) === todayMonthDay)
    .map((customer) => ({ ...customer, calculatedAge: getCustomerAge(customer) }))
  const sendRate = filteredMessages.length
    ? ((filteredMessages.filter((message) => successfulMessageStatuses.includes(message.status)).length / filteredMessages.length) * 100).toFixed(1)
    : '0.0'

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-normal text-[#18181B]">Analytics</h1>
          <p className="mt-1 text-sm font-semibold text-[#71717A]">Customer intelligence for campaigns and showroom planning.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-3 py-2">
            <CalendarDays className="h-4 w-4 text-[#E11D2E]" />
            <select
              autoComplete="off"
              className="bg-transparent text-sm font-medium text-[#18181B] outline-none"
              id="analytics-date-filter"
              name="analyticsDateFilter"
              onChange={(event) => setDateFilter(event.target.value)}
              value={dateFilter}
            >
              {dateFilters.map((filter) => <option key={filter} value={filter}>{filter}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-3 py-2">
            <UsersRound className="h-4 w-4 text-[#E11D2E]" />
            <select
              autoComplete="off"
              className="bg-transparent text-sm font-medium text-[#18181B] outline-none"
              id="analytics-age-filter"
              name="analyticsAgeFilter"
              onChange={(event) => setAgeFilter(event.target.value)}
              value={ageFilter}
            >
              {ageFilterOptions.map((filter) => <option key={filter} value={filter}>{filter}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={UsersRound} note={dateFilter.toLowerCase()} title="Customers" value={filteredCustomers.length.toLocaleString('en-IN')} />
        <KpiCard accent="amber" icon={MessageCircle} note="WhatsApp actions" title="Messages" value={filteredMessages.length.toLocaleString('en-IN')} />
        <KpiCard accent="green" icon={TrendingUp} note="send rate" title="Send Rate" value={`${sendRate}%`} />
        <KpiCard accent="zinc" icon={CalendarDays} note="new today in view" title="Today" value={`+${analytics.todayCustomers}`} />
      </div>

      <Card className="p-5" glass>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#18181B]">Today's Birthdays</h2>
            <p className="mt-1 text-sm font-medium text-[#71717A]">Customers with DOB matching today.</p>
          </div>
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-red-50 text-[#E11D2E]">
            <Gift className="h-5 w-5" />
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {birthdayCustomers.length ? birthdayCustomers.map((customer) => (
            <div className="rounded-xl border border-[#E4E4E7] bg-white/90 p-3" key={customer.id}>
              <p className="font-medium text-[#18181B]">{customer.name}</p>
              <p className="mt-1 text-sm text-[#71717A]">
                {customer.calculatedAge ?? '-'} years - {customer.city || 'City not added'}
              </p>
            </div>
          )) : (
            <p className="rounded-xl border border-[#E4E4E7] bg-white/90 p-4 text-sm font-medium text-[#71717A] sm:col-span-2 xl:col-span-3">
              No customer birthdays today.
            </p>
          )}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-2 text-lg font-black text-[#18181B]">Busiest Customer Day</h2>
          <p className="mb-5 text-sm font-semibold text-[#71717A]">
            {busiestDay ? `${busiestDay.label} has the highest customer entries in this view.` : 'Day-wise activity appears after customers are saved.'}
          </p>
          {dayStats.length ? <BarList items={dayStats} /> : null}
        </Card>
        <Card className="p-5">
          <h2 className="mb-2 text-lg font-black text-[#18181B]">Peak Entry Time</h2>
          <p className="mb-5 text-sm font-semibold text-[#71717A]">
            {busiestHour ? `${busiestHour.label} is currently the strongest customer-entry time.` : 'Time-wise activity appears after timestamped customer entries are saved.'}
          </p>
          {hourStats.length ? <BarList items={hourStats} /> : null}
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
        <Card className="p-5">
          <h2 className="mb-5 text-lg font-black text-[#18181B]">Customer Growth</h2>
          <GrowthChart points={analytics.growthPoints} />
        </Card>
        <div className="grid gap-5">
          <Card className="p-5">
            <h2 className="mb-5 text-lg font-black text-[#18181B]">Age Groups</h2>
            <BarList items={analytics.ageGroups} />
          </Card>
          <Card className="p-5">
            <h2 className="mb-5 text-lg font-black text-[#18181B]">Top Cities</h2>
            {analytics.cityStats.length ? (
              <BarList items={analytics.cityStats} />
            ) : (
              <p className="rounded-lg border border-[#E4E4E7] bg-zinc-50 p-4 text-sm font-semibold text-[#71717A]">
                City analytics will appear after customers are saved.
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
