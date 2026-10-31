import { useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Search, Send } from 'lucide-react'
import { MessageHistory } from '../components/messages/MessageHistory'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { inputClassName } from '../components/ui/Field'
import { createMessageLog } from '../services/firestoreService'
import {
  approvedWhatsappTemplates,
  getApprovedWhatsappTemplate,
  sendWhatsAppMessage,
  whatsappApiConfig,
} from '../services/whatsapp'
import { cn } from '../utils/classNames'
import { compactPhone, formatDisplayDate, getCustomerAge, withCountryCode } from '../utils/format'

const pageSize = 100

export function Messages({ customers, messages }) {
  const [customerId, setCustomerId] = useState(customers[0]?.id || '')
  const [expandedId, setExpandedId] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [templateName, setTemplateName] = useState(whatsappApiConfig.templateName)

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase()
    const queryDigits = compactPhone(search)
    return customers.filter((customer) => {
      const phone = compactPhone(customer.phone)
      const searchable = `${customer.name} ${customer.phone} ${withCountryCode(customer.phone)} ${customer.city}`.toLowerCase()
      const numberMatches = queryDigits && (`91${phone}`.includes(queryDigits) || phone.includes(queryDigits))
      return !query || searchable.includes(query) || numberMatches
    })
  }, [customers, search])

  const pageCount = Math.max(1, Math.ceil(filteredCustomers.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const pageCustomers = filteredCustomers.slice((safePage - 1) * pageSize, safePage * pageSize)
  const selectedCustomer = customers.find((customer) => customer.id === customerId) || customers[0] || null
  const selectedTemplate = getApprovedWhatsappTemplate(templateName)

  async function sendMessage(event) {
    event.preventDefault()
    setError('')

    if (!selectedCustomer) {
      setError('Select a customer first.')
      return
    }

    setSending(true)
    try {
      const delivery = await sendWhatsAppMessage({
        phone: selectedCustomer.phone,
        templateName: selectedTemplate.name,
      })
      await createMessageLog({
        customer: selectedCustomer,
        message: delivery.message,
        templateId: '',
        status: delivery.status,
        apiResponse: delivery.data,
        apiMessageId: delivery.messageId,
        apiRecipient: delivery.mobileNumber,
        whatsappTemplateId: delivery.templateId,
        whatsappTemplateName: delivery.templateName,
        whatsappTemplateStatus: delivery.templateStatus,
        whatsappTemplateCategory: delivery.templateCategory,
      })
    } catch (err) {
      await createMessageLog({
        customer: selectedCustomer,
        message: 'WhatsApp API message failed.',
        templateId: '',
        status: 'Failed',
        apiError: err instanceof Error ? err.message : 'WhatsApp API send failed.',
        apiResponse: err?.details?.data || null,
        apiRecipient: err?.details?.mobileNumber || '',
        whatsappTemplateName: err?.details?.templateName || '',
      }).catch(() => {})
      setError(err instanceof Error ? err.message : 'Unable to send WhatsApp message.')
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
        <p className="mt-1 text-sm font-medium text-[#71717A]">Select a customer and an approved template, then send the WhatsApp message.</p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,.95fr)_minmax(360px,.8fr)]">
        <Card className="overflow-hidden" glass>
          <div className="grid gap-3 border-b border-white/70 p-4">
            <div className="flex items-center gap-3 rounded-xl border border-white/70 bg-white px-3 py-2">
              <Search className="h-4 w-4 text-[#71717A]" />
              <input
                className="h-10 w-full bg-transparent text-base font-medium outline-none placeholder:text-[#71717A] sm:text-sm"
                autoComplete="off"
                id="message-customer-search"
                name="customerSearch"
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
                placeholder="Search customers by name, WhatsApp number, or city..."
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

            <label className="grid gap-2 text-sm font-medium text-[#18181B]" htmlFor="message-template">
              Approved WhatsApp Template
              <select
                className={inputClassName}
                id="message-template"
                onChange={(event) => setTemplateName(event.target.value)}
                value={selectedTemplate.name}
              >
                {approvedWhatsappTemplates.map((template) => (
                  <option key={template.id} value={template.name}>{template.name}</option>
                ))}
              </select>
            </label>

            <div className="rounded-xl border border-[#E4E4E7] bg-white/90 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-[#71717A]">Selected Template</p>
              <p className="mt-2 break-words text-lg font-semibold text-[#18181B]">{selectedTemplate.name}</p>
              <p className="text-sm text-[#71717A]">
                ID: {selectedTemplate.id} | Language: {selectedTemplate.language}
              </p>
              <p className="text-sm text-[#71717A]">
                Status: {selectedTemplate.status} | Category: {selectedTemplate.category}
              </p>
              <p className="mt-2 break-all text-xs font-medium text-[#71717A]">
                Sender: {whatsappApiConfig.registeredNumber} | Parameters: {selectedTemplate.parameters.length}
              </p>
            </div>

            <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl border border-[#E4E4E7] bg-white/90 p-3 font-sans text-sm font-medium leading-6 text-[#18181B]">
              {selectedTemplate.content}
            </pre>

            {selectedTemplate.parameters.length ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-sm font-medium leading-6 text-amber-900">
                <span className="font-semibold">{'{{1}}'}:</span> {selectedTemplate.parameters[0]}
              </div>
            ) : null}

            {error ? <p className="text-sm font-medium text-[#DC2626]">{error}</p> : null}
            <Button className="w-full" disabled={sending} type="submit">
              <Send className="h-4 w-4" />
              {sending ? 'Sending...' : 'Send WhatsApp'}
            </Button>
          </form>
        </Card>
      </div>

      <MessageHistory customers={customers} messages={messages} />
    </div>
  )
}
