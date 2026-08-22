import { Download, Edit3, Eye, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { cities, messageStatusOptions } from '../../data/appConfig'
import { cn } from '../../utils/classNames'
import { downloadCustomersCsv } from '../../utils/exportCsv'
import { compactPhone, formatPhone, getTodayInputValue, toComparableDate, withCountryCode } from '../../utils/format'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Field, inputClassName } from '../ui/Field'
import { StatusBadge } from '../ui/StatusBadge'

const filterOptions = {
  date: ['All Dates', 'Today', 'Yesterday', 'Last 7 Days', 'Last 30 Days', 'This Month'],
  city: ['City', ...cities],
  gender: ['Gender', 'Male', 'Female', 'Other'],
  status: messageStatusOptions,
  sort: ['Newest First', 'Name A-Z', 'City', 'Message Status'],
}

const genderOptions = ['Male', 'Female', 'Other']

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
  if (filter === 'This Month') {
    return today.getFullYear() === target.getFullYear() && today.getMonth() === target.getMonth()
  }
  return true
}

export function CustomerTable({ customers, onBulkDelete, onDeleteCustomer, onOpenCustomer, onUpdateCustomer }) {
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState([])
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [saving, setSaving] = useState(false)
  const [filters, setFilters] = useState({
    date: 'All Dates',
    city: 'City',
    gender: 'Gender',
    status: 'All',
    sort: 'Newest First',
  })

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return customers
      .filter((customer) => {
        const searchable = `${customer.name} ${customer.phone} ${customer.city}`.toLowerCase()
        if (query && !searchable.includes(query)) return false
        if (!dateMatches(filters.date, customer.purchaseDate || customer.createdAt)) return false
        if (filters.city !== 'City' && customer.city !== filters.city) return false
        if (filters.gender !== 'Gender' && customer.gender !== filters.gender) return false
        const status = customer.lastMessageStatus || customer.status || 'Not Sent'
        if (filters.status !== 'All' && status !== filters.status) return false
        return true
      })
      .sort((a, b) => {
        if (filters.sort === 'Name A-Z') return a.name.localeCompare(b.name)
        if (filters.sort === 'City') return a.city.localeCompare(b.city)
        if (filters.sort === 'Message Status') {
          return String(a.lastMessageStatus || a.status || '').localeCompare(String(b.lastMessageStatus || b.status || ''))
        }
        return toComparableDate(b.purchaseDate || b.createdAt).localeCompare(toComparableDate(a.purchaseDate || a.createdAt))
      })
  }, [customers, filters, search])

  const allFilteredSelected = filteredCustomers.length > 0 && filteredCustomers.every((customer) => selectedIds.includes(customer.id))

  function setFilter(field, value) {
    setFilters((current) => ({ ...current, [field]: value }))
  }

  function resetFilters() {
    setSearch('')
    setSelectedIds([])
    setFilters({
      date: 'All Dates',
      city: 'City',
      gender: 'Gender',
      status: 'All',
      sort: 'Newest First',
    })
  }

  function toggleCustomer(customerId) {
    setSelectedIds((current) =>
      current.includes(customerId)
        ? current.filter((id) => id !== customerId)
        : [...current, customerId],
    )
  }

  function toggleFiltered() {
    setSelectedIds((current) => {
      if (allFilteredSelected) {
        return current.filter((id) => !filteredCustomers.some((customer) => customer.id === id))
      }
      return Array.from(new Set([...current, ...filteredCustomers.map((customer) => customer.id)]))
    })
  }

  async function deleteSelected() {
    if (!selectedIds.length) return
    if (!window.confirm(`Delete ${selectedIds.length} selected customers?`)) return
    await onBulkDelete(selectedIds)
    setSelectedIds([])
  }

  async function deleteFiltered() {
    if (!filteredCustomers.length) return
    if (!window.confirm(`Delete ${filteredCustomers.length} filtered customers?`)) return
    await onBulkDelete(filteredCustomers.map((customer) => customer.id))
    setSelectedIds([])
  }

  async function saveEdit(event) {
    event.preventDefault()
    if (!editingCustomer) return
    setSaving(true)
    await onUpdateCustomer(editingCustomer.id, {
      ...editingCustomer,
      phone: compactPhone(editingCustomer.phone),
    })
    setSaving(false)
    setEditingCustomer(null)
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-normal text-[#18181B]">Customers</h1>
          <p className="mt-1 text-sm font-semibold text-[#71717A]">
            {customers.length.toLocaleString('en-IN')} total customers, {filteredCustomers.length.toLocaleString('en-IN')} visible
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => downloadCustomersCsv(customers, 'all-customers.csv')} variant="secondary">
            <Download className="h-4 w-4" />
            Export All
          </Button>
          <Button onClick={() => downloadCustomersCsv(filteredCustomers, 'filtered-customers.csv')} variant="secondary">
            <Download className="h-4 w-4" />
            Export Filtered
          </Button>
          <Button onClick={resetFilters} variant="ghost">Reset</Button>
        </div>
      </div>

      <Card className="p-4" glass>
        <div className="grid gap-3">
          <div className="flex items-center gap-3 rounded-xl border border-white/70 bg-white px-3 py-2">
            <Search className="h-4 w-4 text-[#71717A]" />
            <input
              className="h-10 w-full bg-transparent text-base font-semibold outline-none placeholder:text-[#71717A] sm:text-sm"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customers..."
              type="search"
              value={search}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(filterOptions).map(([field, options]) => (
              <select
                className="h-9 rounded-full border border-[#E4E4E7] bg-white px-3 text-xs font-bold text-[#18181B] outline-none focus:border-[#E11D2E] focus:ring-4 focus:ring-red-100"
                key={field}
                onChange={(event) => setFilter(field, event.target.value)}
                value={filters[field]}
              >
                {options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 border-t border-white/70 pt-3">
            <Button disabled={!selectedIds.length} onClick={deleteSelected} variant="secondary">
              <Trash2 className="h-4 w-4" />
              Delete Selected
            </Button>
            <Button disabled={!filteredCustomers.length} onClick={deleteFiltered} variant="secondary">
              <Trash2 className="h-4 w-4" />
              Delete Filtered
            </Button>
          </div>
        </div>
      </Card>

      {editingCustomer ? (
        <Card className="p-5" glass>
          <form className="grid gap-4" onSubmit={saveEdit}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-black">Edit Customer</h2>
              <Button onClick={() => setEditingCustomer(null)} variant="ghost">Cancel</Button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Name">
                <input
                  className={inputClassName}
                  onChange={(event) => setEditingCustomer((current) => ({ ...current, name: event.target.value }))}
                  value={editingCustomer.name || ''}
                />
              </Field>
              <Field label="WhatsApp Number">
                <input
                  className={inputClassName}
                  inputMode="numeric"
                  onChange={(event) => setEditingCustomer((current) => ({ ...current, phone: formatPhone(event.target.value) }))}
                  value={formatPhone(editingCustomer.phone)}
                />
              </Field>
              <Field label="City">
                <select
                  className={inputClassName}
                  onChange={(event) => setEditingCustomer((current) => ({ ...current, city: event.target.value }))}
                  value={editingCustomer.city || 'Akola'}
                >
                  {cities.map((city) => <option key={city} value={city}>{city}</option>)}
                </select>
              </Field>
              <Field label="Gender">
                <select
                  className={inputClassName}
                  onChange={(event) => setEditingCustomer((current) => ({ ...current, gender: event.target.value }))}
                  value={editingCustomer.gender || ''}
                >
                  <option value="">Not selected</option>
                  {genderOptions.map((gender) => <option key={gender} value={gender}>{gender}</option>)}
                </select>
              </Field>
              <Field label="Purchase Date">
                <input
                  className={inputClassName}
                  onChange={(event) => setEditingCustomer((current) => ({ ...current, purchaseDate: event.target.value }))}
                  type="date"
                  value={toComparableDate(editingCustomer.purchaseDate || editingCustomer.createdAt)}
                />
              </Field>
              <Field label="Address" className="md:col-span-2">
                <textarea
                  className={cn(inputClassName, 'min-h-24 resize-none py-3')}
                  onChange={(event) => setEditingCustomer((current) => ({ ...current, address: event.target.value }))}
                  value={editingCustomer.address || ''}
                />
              </Field>
            </div>
            <Button className="w-fit" disabled={saving} type="submit">
              <SaveIcon />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <div className="hidden grid-cols-[.25fr_1.2fr_1fr_.65fr_.75fr_.75fr_.7fr] gap-4 border-b border-[#E4E4E7] bg-zinc-50 px-5 py-3 text-xs font-black uppercase tracking-wide text-[#71717A] md:grid">
          <input checked={allFilteredSelected} className="accent-[#E11D2E]" onChange={toggleFiltered} type="checkbox" />
          <span>Name</span>
          <span>Mobile</span>
          <span>Gender</span>
          <span>City</span>
          <span>Messages</span>
          <span>Status</span>
          <span />
        </div>

        <div className="divide-y divide-[#E4E4E7]">
          {filteredCustomers.map((customer) => {
            const status = customer.lastMessageStatus || customer.status || 'Not Sent'
            const selected = selectedIds.includes(customer.id)
            return (
              <div
                className={cn(
                  'grid gap-3 px-5 py-4 transition hover:bg-zinc-50 md:grid-cols-[.25fr_1.2fr_1fr_.65fr_.75fr_.75fr_.7fr] md:items-center md:gap-4',
                  selected && 'bg-red-50/40',
                )}
                key={customer.id}
              >
                <input checked={selected} className="h-4 w-4 accent-[#E11D2E]" onChange={() => toggleCustomer(customer.id)} type="checkbox" />
                <button className="text-left font-black text-[#18181B]" onClick={() => onOpenCustomer(customer.id)} type="button">
                  {customer.name}
                </button>
                <span className="text-sm font-semibold text-[#71717A]">{withCountryCode(customer.phone)}</span>
                <span className="text-sm font-semibold text-[#18181B]">{customer.gender || '-'}</span>
                <span className="text-sm font-semibold text-[#18181B]">{customer.city}</span>
                <span className="text-sm font-semibold text-[#18181B]">{customer.totalMessages || 0} times</span>
                <span><StatusBadge compact status={status} /></span>
                <span className="flex items-center gap-1 md:justify-end">
                  <button className="grid h-9 w-9 place-items-center rounded-lg text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]" onClick={() => onOpenCustomer(customer.id)} title="View" type="button">
                    <Eye className="h-4 w-4" />
                  </button>
                  <button className="grid h-9 w-9 place-items-center rounded-lg text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]" onClick={() => setEditingCustomer(customer)} title="Edit" type="button">
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button className="grid h-9 w-9 place-items-center rounded-lg text-[#DC2626] hover:bg-red-50" onClick={() => onDeleteCustomer(customer.id)} title="Delete" type="button">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </span>
              </div>
            )
          })}
          {!filteredCustomers.length ? (
            <p className="px-5 py-8 text-sm font-semibold text-[#71717A]">
              No customers found. Add your first customer from the New Customer screen.
            </p>
          ) : null}
        </div>
      </Card>
    </div>
  )
}

function SaveIcon() {
  return <Edit3 className="h-4 w-4" />
}
