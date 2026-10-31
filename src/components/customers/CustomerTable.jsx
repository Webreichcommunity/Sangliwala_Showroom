import { ChevronDown, ChevronLeft, ChevronRight, Download, Edit3, Eye, Plus, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { messageStatusOptions } from '../../data/appConfig'
import { cn } from '../../utils/classNames'
import { downloadCustomersCsv } from '../../utils/exportCsv'
import { calculateAge, compactPhone, formatDisplayDate, formatPhone, getCustomerAge, getTodayInputValue, toComparableDate, withCountryCode } from '../../utils/format'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Field, inputClassName } from '../ui/Field'
import { StatusBadge } from '../ui/StatusBadge'

const dateFilterOptions = ['All Dates', 'Today', 'Yesterday', 'Last 7 Days', 'Last 30 Days', 'This Month']
const genderFilterOptions = ['Gender', 'Male', 'Female', 'Other']
const sortFilterOptions = ['Newest First', 'Name A-Z', 'City', 'Message Status']
const pageSize = 100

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

export function CustomerTable({ canManageData = false, cityOptions = [], customers, onBulkDelete, onDeleteCustomer, onOpenCustomer, onSaveCity, onUpdateCustomer }) {
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState([])
  const [expandedCustomerId, setExpandedCustomerId] = useState('')
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [editNewCity, setEditNewCity] = useState('')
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
  const pageCount = Math.max(1, Math.ceil(filteredCustomers.length / pageSize))
  const [page, setPage] = useState(1)
  const safePage = Math.min(page, pageCount)
  const pageCustomers = filteredCustomers.slice((safePage - 1) * pageSize, safePage * pageSize)
  const filterOptions = {
    date: dateFilterOptions,
    city: ['City', ...cityOptions],
    gender: genderFilterOptions,
    status: messageStatusOptions,
    sort: sortFilterOptions,
  }

  function setFilter(field, value) {
    setPage(1)
    setFilters((current) => ({ ...current, [field]: value }))
  }

  function resetFilters() {
    setSearch('')
    setPage(1)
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

  function exportCustomers(items, fileName) {
    downloadCustomersCsv(items, fileName)
  }

  async function deleteOne(customerId) {
    await onDeleteCustomer(customerId)
  }

  async function saveEdit(event) {
    event.preventDefault()
    if (!editingCustomer) return
    setSaving(true)
    await onUpdateCustomer(editingCustomer.id, {
      ...editingCustomer,
      phone: compactPhone(editingCustomer.phone),
      age: calculateAge(editingCustomer.dob),
    })
    setSaving(false)
    setEditingCustomer(null)
    setEditNewCity('')
  }

  function createEditCity() {
    const city = editNewCity.trim()
    if (!city) return
    const savedCity = onSaveCity ? onSaveCity(city) : city
    setEditingCustomer((current) => ({ ...current, city: savedCity || city }))
    setEditNewCity('')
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
          {canManageData ? (
            <>
              <Button onClick={() => exportCustomers(customers, 'all-customers.csv')} variant="secondary">
                <Download className="h-4 w-4" />
                Export Excel
              </Button>
              <Button onClick={() => exportCustomers(filteredCustomers, 'filtered-customers.csv')} variant="secondary">
                <Download className="h-4 w-4" />
                Export Filtered
              </Button>
            </>
          ) : null}
          <Button onClick={resetFilters} variant="ghost">Reset</Button>
        </div>
      </div>

      <Card className="p-4" glass>
        <div className="grid gap-3">
          <div className="flex items-center gap-3 rounded-xl border border-white/70 bg-white px-3 py-2">
            <Search className="h-4 w-4 text-[#71717A]" />
            <input
              className="h-10 w-full bg-transparent text-base font-semibold outline-none placeholder:text-[#71717A] sm:text-sm"
              autoComplete="off"
              id="customers-search"
              name="customersSearch"
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder="Search by customer name or phone number..."
              type="search"
              value={search}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(filterOptions).map(([field, options]) => (
              <select
                className="h-9 rounded-full border border-[#E4E4E7] bg-white px-3 text-xs font-bold text-[#18181B] outline-none focus:border-[#E11D2E] focus:ring-4 focus:ring-red-100"
                autoComplete="off"
                key={field}
                name={`customerFilter-${field}`}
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

          {canManageData ? (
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
          ) : null}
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
                  autoComplete="name"
                  id="edit-customer-name"
                  name="editCustomerName"
                  onChange={(event) => setEditingCustomer((current) => ({ ...current, name: event.target.value }))}
                  value={editingCustomer.name || ''}
                />
              </Field>
              <Field label="WhatsApp Number">
                <input
                  className={inputClassName}
                  autoComplete="tel-national"
                  id="edit-customer-phone"
                  inputMode="numeric"
                  name="editCustomerPhone"
                  onChange={(event) => setEditingCustomer((current) => ({ ...current, phone: formatPhone(event.target.value) }))}
                  value={formatPhone(editingCustomer.phone)}
                />
              </Field>
              <Field label="City">
                <div className="grid gap-2">
                  <select
                    className={inputClassName}
                    autoComplete="address-level2"
                    id="edit-customer-city"
                    name="editCustomerCity"
                    onChange={(event) => setEditingCustomer((current) => ({ ...current, city: event.target.value }))}
                    value={editingCustomer.city || ''}
                  >
                    <option value="">Select city</option>
                    {cityOptions.map((city) => <option key={city} value={city}>{city}</option>)}
                  </select>
                  <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                    <input
                      className={inputClassName}
                      autoComplete="address-level2"
                      id="edit-new-city"
                      name="editNewCity"
                      onChange={(event) => setEditNewCity(event.target.value)}
                      placeholder="Create city"
                      value={editNewCity}
                    />
                    <Button onClick={createEditCity} variant="secondary">
                      <Plus className="h-4 w-4" />
                      Add
                    </Button>
                  </div>
                </div>
              </Field>
              <Field label="Gender">
                <select
                  className={inputClassName}
                  autoComplete="sex"
                  id="edit-customer-gender"
                  name="editCustomerGender"
                  onChange={(event) => setEditingCustomer((current) => ({ ...current, gender: event.target.value }))}
                  value={editingCustomer.gender || ''}
                >
                  <option value="">Not selected</option>
                  {genderOptions.map((gender) => <option key={gender} value={gender}>{gender}</option>)}
                </select>
              </Field>
              <Field label="DOB">
                <input
                  className={inputClassName}
                  autoComplete="bday"
                  id="edit-customer-dob"
                  name="editCustomerDob"
                  onChange={(event) => setEditingCustomer((current) => ({ ...current, dob: event.target.value }))}
                  type="date"
                  value={toComparableDate(editingCustomer.dob)}
                />
              </Field>
              <Field label="Purchase Date">
                <input
                  className={inputClassName}
                  autoComplete="off"
                  id="edit-customer-purchase-date"
                  name="editCustomerPurchaseDate"
                  onChange={(event) => setEditingCustomer((current) => ({ ...current, purchaseDate: event.target.value }))}
                  type="date"
                  value={toComparableDate(editingCustomer.purchaseDate || editingCustomer.createdAt)}
                />
              </Field>
              <Field label="Address" className="md:col-span-2">
                <textarea
                  className={cn(inputClassName, 'min-h-24 resize-none py-3')}
                  autoComplete="street-address"
                  id="edit-customer-address"
                  name="editCustomerAddress"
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
        <div className="hidden grid-cols-[.25fr_1.2fr_1fr_.65fr_.75fr_.75fr_.7fr_.75fr] gap-4 border-b border-[#E4E4E7] bg-zinc-50 px-5 py-3 text-xs font-black uppercase tracking-wide text-[#71717A] md:grid">
          {canManageData ? (
            <input checked={allFilteredSelected} className="accent-[#E11D2E]" name="selectAllCustomers" onChange={toggleFiltered} type="checkbox" />
          ) : <span />}
          <span>Name</span>
          <span>Mobile</span>
          <span>Gender</span>
          <span>City</span>
          <span>Messages</span>
          <span>Status</span>
          <span />
        </div>

        <div className="divide-y divide-[#E4E4E7]">
          {pageCustomers.map((customer) => {
            const status = customer.lastMessageStatus || customer.status || 'Not Sent'
            const selected = selectedIds.includes(customer.id)
            const expanded = expandedCustomerId === customer.id
            return (
              <div
                className={cn(
                  'grid transition hover:bg-zinc-50 md:grid-cols-[.25fr_1.2fr_1fr_.65fr_.75fr_.75fr_.7fr_.75fr] md:items-center md:gap-4 md:px-5 md:py-4',
                  selected && 'bg-red-50/40',
                )}
                key={customer.id}
              >
                {canManageData ? (
                  <input checked={selected} className="hidden h-4 w-4 accent-[#E11D2E] md:block" name={`selectCustomer-${customer.id}`} onChange={() => toggleCustomer(customer.id)} title="Select customer" type="checkbox" />
                ) : <span className="hidden md:block" />}
                <button className="hidden min-w-0 text-left font-black text-[#18181B] md:block" onClick={() => onOpenCustomer(customer.id)} type="button">
                  {customer.name}
                </button>
                <span className="hidden text-sm font-semibold text-[#71717A] md:block">
                  <span className="font-black text-[#18181B] md:hidden">Mobile: </span>
                  {withCountryCode(customer.phone)}
                </span>
                <span className="hidden text-sm font-semibold text-[#18181B] md:block">
                  <span className="font-black md:hidden">Gender: </span>
                  {customer.gender || '-'}
                </span>
                <span className="hidden text-sm font-semibold text-[#18181B] md:block">
                  <span className="font-black md:hidden">City: </span>
                  {customer.city || '-'}
                </span>
                <span className="hidden text-sm font-semibold text-[#18181B] md:block">
                  <span className="font-black md:hidden">Messages: </span>
                  {customer.totalMessages || 0} times
                </span>
                <span className="hidden md:block"><StatusBadge compact status={status} /></span>
                <span className="hidden items-center gap-1 md:flex md:justify-end">
                  <button className="grid h-9 w-9 place-items-center rounded-lg text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]" onClick={() => onOpenCustomer(customer.id)} title="View" type="button">
                    <Eye className="h-4 w-4" />
                  </button>
                  <button className="grid h-9 w-9 place-items-center rounded-lg text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]" onClick={() => setEditingCustomer(customer)} title="Edit" type="button">
                    <Edit3 className="h-4 w-4" />
                  </button>
                  {canManageData ? (
                    <button className="grid h-9 w-9 place-items-center rounded-lg text-[#DC2626] hover:bg-red-50" onClick={() => deleteOne(customer.id)} title="Delete" type="button">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </span>

                <div className={cn('md:hidden', selected && 'bg-red-50/40')}>
                  <div className="flex items-center gap-3 px-4 py-3">
                    {canManageData ? (
                      <input checked={selected} className="h-4 w-4 accent-[#E11D2E]" name={`selectCustomerMobile-${customer.id}`} onChange={() => toggleCustomer(customer.id)} title="Select customer" type="checkbox" />
                    ) : null}
                    <button className="min-w-0 flex-1 text-left" onClick={() => setExpandedCustomerId(expanded ? '' : customer.id)} type="button">
                      <p className="truncate font-black text-[#18181B]">{customer.name}</p>
                      <p className="text-sm font-semibold text-[#71717A]">{withCountryCode(customer.phone)}</p>
                    </button>
                    <button className="grid h-9 w-9 place-items-center rounded-lg bg-zinc-100 text-[#71717A]" onClick={() => setExpandedCustomerId(expanded ? '' : customer.id)} type="button">
                      <ChevronDown className={cn('h-4 w-4 transition', expanded && 'rotate-180')} />
                    </button>
                  </div>
                  {expanded ? (
                    <div className="mx-3 mb-3 grid gap-3 rounded-xl border border-[#E4E4E7] bg-zinc-50 p-3 text-sm font-semibold">
                      <div className="grid grid-cols-2 gap-2">
                        <span className="text-[#71717A]">City</span>
                        <span className="text-right text-[#18181B]">{customer.city || '-'}</span>
                        <span className="text-[#71717A]">Gender</span>
                        <span className="text-right text-[#18181B]">{customer.gender || '-'}</span>
                        <span className="text-[#71717A]">Age</span>
                        <span className="text-right text-[#18181B]">{getCustomerAge(customer) ?? '-'}</span>
                        <span className="text-[#71717A]">DOB</span>
                        <span className="text-right text-[#18181B]">{formatDisplayDate(customer.dob)}</span>
                        <span className="text-[#71717A]">Messages</span>
                        <span className="text-right text-[#18181B]">{customer.totalMessages || 0} times</span>
                        <span className="text-[#71717A]">Date</span>
                        <span className="text-right text-[#18181B]">{formatDisplayDate(customer.purchaseDate || customer.createdAt)}</span>
                      </div>
                      {customer.address ? <p className="rounded-lg bg-white p-3 text-[#71717A]">{customer.address}</p> : null}
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge compact status={status} />
                        <div className="flex items-center gap-1">
                          <button className="grid h-9 w-9 place-items-center rounded-lg bg-white text-[#71717A]" onClick={() => onOpenCustomer(customer.id)} title="View" type="button">
                            <Eye className="h-4 w-4" />
                          </button>
                          <button className="grid h-9 w-9 place-items-center rounded-lg bg-white text-[#71717A]" onClick={() => setEditingCustomer(customer)} title="Edit" type="button">
                            <Edit3 className="h-4 w-4" />
                          </button>
                          {canManageData ? (
                            <button className="grid h-9 w-9 place-items-center rounded-lg bg-white text-[#DC2626]" onClick={() => deleteOne(customer.id)} title="Delete" type="button">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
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

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E4E7] bg-white px-4 py-3 text-sm font-bold text-[#71717A]">
        <span>
          Page {safePage} of {pageCount} - Showing {pageCustomers.length} of {filteredCustomers.length}
        </span>
        <div className="flex items-center gap-2">
          <Button disabled={safePage <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} variant="secondary">
            <ChevronLeft className="h-4 w-4" />
            Prev
          </Button>
          <Button disabled={safePage >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} variant="secondary">
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

function SaveIcon() {
  return <Edit3 className="h-4 w-4" />
}
