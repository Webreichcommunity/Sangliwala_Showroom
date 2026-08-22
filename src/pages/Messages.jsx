import { useMemo, useState } from 'react'
import { Send } from 'lucide-react'
import { MessageHistory } from '../components/messages/MessageHistory'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field, inputClassName } from '../components/ui/Field'
import { createMessageLog } from '../services/firestoreService'
import { buildWhatsAppUrl } from '../services/whatsapp'
import { renderMessageTemplate } from '../utils/templateVariables'

export function Messages({ customers, messages, templates = [] }) {
  const [customerId, setCustomerId] = useState(customers[0]?.id || '')
  const [templateId, setTemplateId] = useState('')
  const [customMessage, setCustomMessage] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const selectedCustomer = customers.find((customer) => customer.id === customerId) || customers[0]
  const selectedTemplate = templates.find((template) => template.id === templateId)
  const messageText = useMemo(
    () => renderMessageTemplate(selectedTemplate?.content || customMessage, selectedCustomer).trim(),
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

    const whatsappWindow = window.open('', '_blank', 'noopener,noreferrer')
    setSending(true)
    try {
      const whatsappUrl = buildWhatsAppUrl(selectedCustomer.phone, messageText)
      await createMessageLog({
        customer: selectedCustomer,
        message: messageText,
        templateId: selectedTemplate?.id || '',
        status: 'Opened WhatsApp',
      })

      if (whatsappWindow) {
        whatsappWindow.location.href = whatsappUrl
      } else {
        window.location.href = whatsappUrl
      }
      setCustomMessage('')
      setTemplateId('')
    } catch (err) {
      if (whatsappWindow) whatsappWindow.close()
      setError(err instanceof Error ? err.message : 'Unable to open WhatsApp.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-black tracking-normal text-[#18181B]">Messages</h1>
        <p className="mt-1 text-sm font-semibold text-[#71717A]">Open WhatsApp with a prefilled message and save the action in Firestore.</p>
      </div>

      <Card className="p-5" glass>
        <form className="grid gap-4" onSubmit={sendMessage}>
          <div className="grid gap-4 lg:grid-cols-2">
            <Field label="Customer">
              <select
                className={inputClassName}
                onChange={(event) => setCustomerId(event.target.value)}
                value={selectedCustomer?.id || ''}
              >
                <option value="">Select customer</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name} - {customer.phone}
                  </option>
                ))}
              </select>
            </Field>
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
          </div>

          {!selectedTemplate ? (
            <Field label="WhatsApp Message">
              <textarea
                className={`${inputClassName} min-h-28 resize-none py-3 leading-6`}
                onChange={(event) => setCustomMessage(event.target.value)}
                placeholder="Hello {{firstName}}, thank you for shopping with {{businessName}} on {{purchaseDate}}."
                value={customMessage}
              />
            </Field>
          ) : null}

          <div className="rounded-lg border border-[#E4E4E7] bg-white p-4">
            <p className="mb-2 text-xs font-black uppercase tracking-wide text-[#71717A]">Preview</p>
            <pre className="whitespace-pre-wrap font-sans text-sm font-semibold leading-6 text-[#18181B]">
              {messageText || 'Your WhatsApp message preview will appear here.'}
            </pre>
          </div>

          {error ? <p className="text-sm font-semibold text-[#DC2626]">{error}</p> : null}
          <Button className="w-fit" disabled={sending} type="submit" variant="secondary">
            <Send className="h-4 w-4" />
            {sending ? 'Opening...' : 'Open WhatsApp'}
          </Button>
        </form>
      </Card>

      <MessageHistory customers={customers} messages={messages} />
    </div>
  )
}
