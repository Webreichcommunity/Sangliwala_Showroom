import { useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Search, Send } from 'lucide-react'
import { MessageHistory } from '../components/messages/MessageHistory'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field, inputClassName } from '../components/ui/Field'
import { createMessageLog } from '../services/firestoreService'
import { openWhatsAppMessage } from '../services/whatsapp'
import { cn } from '../utils/classNames'
import { formatDisplayDate, getCustomerAge, withCountryCode } from '../utils/format'
import { renderMessageTemplate } from '../utils/templateVariables'

const pageSize = 100

export function Messages({ customers, messages, templates = [] }) {
  const [customerId, setCustomerId] = useState(customers[0]?.id || '')
  const [expandedId, setExpandedId] = useState('')
  const [templateId, setTemplateId] = useState('')
  const [customMessage, setCustomMessage] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return customers.filter((customer) => {
      const searchable = `${customer.name} ${customer.phone} ${customer.city}`.toLowerCase()
      return !query || searchable.includes(query)
    })
  }, [customers, search])

  const pageCount = Math.max(1, Math.ceil(filteredCustomers.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const pageCustomers = filteredCustomers.slice((safePage - 1) * pageSize, safePage * pageSize)
  const selectedCustomer = customers.find((customer) => customer.id === customerId) || customers[0] || null
  const selectedTemplate = templates.find((template) => template.id === templateId)
  const messageText = useMemo(
    () => selectedCustomer ? renderMessageTemplate(selectedTemplate?.content || customMessage, selectedCustomer).trim() : '',
    [customMessage, selectedCustomer, selectedTemplate],
  )

  async function sendMessage(event) {
    event.preventDefault()
    setError('')

    if (!selectedCustomer) {
      setError('Select a customer first.')
      return
    }

    if (!messageText) {
      setError('Enter a message or choose a saved template.')
      return
    }

    setSending(true)
    try {
      openWhatsAppMessage(selectedCustomer.phone, messageText)
      await createMessageLog({
        customer: selectedCustomer,
        message: messageText,
        templateId: selectedTemplate?.id || '',
        status: 'Opened WhatsApp',
      })

      setCustomMessage('')
      setTemplateId('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open WhatsApp.')
    } finally {
      setSending(false)
    }
  }

  function chooseCustomer(customerIdValue) {
    setCustomerId(customerIdValue)
    setExpandedId((current) => (current === customerIdValue ? '' : customerIdValue))
  }

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal text-[#18181B]">Messages</h1>
        <p className="mt-1 text-sm font-medium text-[#71717A]">Select a customer row, review details, then open WhatsApp.</p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,.95fr)_minmax(360px,.8fr)]">
        <Card className="overflow-hidden" glass>
          <div className="grid gap-3 border-b border-white/70 p-4">
            <div className="flex items-center gap-3 rounded-xl border border-white/70 bg-white px-3 py-2">
              <Search className="h-4 w-4 text-[#71717A]" />
              <input
                className="h-10 w-full bg-transparent text-base font-medium outline-none placeholder:text-[#71717A] sm:text-sm"
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
                placeholder="Search customers by name, phone, or city..."
                type="search"
                value={search}
              />
            </div>
            <p className="text-xs font-medium text-[#71717A]">
              Showing {pageCustomers.length} of {filteredCustomers.length} customers
            </p>
          </div>

          <div className="divide-y divide-[#E4E4E7]">
            {pageCustomers.map((customer) => {
              const selected = selectedCustomer?.id === customer.id
              const expanded = expandedId === customer.id
              return (
                <div className={cn('bg-white/80', selected && 'bg-red-50/50')} key={customer.id}>
                  <button
                    className="grid w-full grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 text-left"
                    onClick={() => chooseCustomer(customer.id)}
                    type="button"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-[#18181B]">{customer.name}</span>
                      <span className="mt-0.5 block text-sm text-[#71717A]">{withCountryCode(customer.phone)}</span>
                    </span>
                    <ChevronDown className={cn('h-4 w-4 text-[#71717A] transition', expanded && 'rotate-180')} />
                  </button>

                  {expanded ? (
                    <div className="mx-3 mb-3 grid gap-3 rounded-xl border border-[#E4E4E7] bg-white p-3 text-sm">
                      <div className="grid grid-cols-2 gap-2">
                        <span className="text-[#71717A]">City</span>
                        <span className="text-right font-medium text-[#18181B]">{customer.city || '-'}</span>
                        <span className="text-[#71717A]">DOB</span>
                        <span className="text-right font-medium text-[#18181B]">{formatDisplayDate(customer.dob)}</span>
                        <span className="text-[#71717A]">Age</span>
                        <span className="text-right font-medium text-[#18181B]">{getCustomerAge(customer) ?? '-'}</span>
                        <span className="text-[#71717A]">Messages</span>
                        <span className="text-right font-medium text-[#18181B]">{customer.totalMessages || 0} times</span>
                      </div>
                      {customer.address ? <p className="rounded-lg bg-zinc-50 p-3 text-[#71717A]">{customer.address}</p> : null}
                    </div>
                  ) : null}
                </div>
              )
            })}

            {!filteredCustomers.length ? (
              <p className="px-4 py-8 text-sm font-medium text-[#71717A]">No customers found.</p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/70 p-3 text-sm font-medium text-[#71717A]">
            <span>Page {safePage} of {pageCount}</span>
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
        </Card>

        <Card className="p-4 sm:p-5" glass>
          <form className="grid gap-4" onSubmit={sendMessage}>
            <div className="rounded-xl border border-[#E4E4E7] bg-white/90 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-[#71717A]">Selected Customer</p>
              <p className="mt-2 text-lg font-semibold text-[#18181B]">{selectedCustomer?.name || 'No customer selected'}</p>
              <p className="text-sm text-[#71717A]">{selectedCustomer ? withCountryCode(selectedCustomer.phone) : 'Choose a customer from the list'}</p>
            </div>

            <Field label="Template">
              <select
                className={inputClassName}
                onChange={(event) => setTemplateId(event.target.value)}
                value={templateId}
              >
                <option value="">Custom message</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
            </Field>

            {!selectedTemplate ? (
              <Field label="WhatsApp Message">
                <textarea
                  className={`${inputClassName} min-h-28 resize-none py-3 leading-6`}
                  onChange={(event) => setCustomMessage(event.target.value)}
                  placeholder="Hello {{firstName}}, thank you for shopping with {{businessName}}."
                  value={customMessage}
                />
              </Field>
            ) : null}

            {error ? <p className="text-sm font-medium text-[#DC2626]">{error}</p> : null}
            <Button className="w-full" disabled={sending} type="submit">
              <Send className="h-4 w-4" />
              {sending ? 'Opening...' : 'Open WhatsApp'}
            </Button>
          </form>
        </Card>
      </div>

      <MessageHistory customers={customers} messages={messages} />
    </div>
  )
}
