import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, CheckCheck, ExternalLink, RotateCcw, Save, Send } from 'lucide-react'
import { cities } from '../../data/appConfig'
import { cn } from '../../utils/classNames'
import { compactPhone, formatPhone, getTodayInputValue, withCountryCode } from '../../utils/format'
import { renderMessageTemplate } from '../../utils/templateVariables'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Field, inputClassName } from '../ui/Field'
import { StatusBadge } from '../ui/StatusBadge'
import { buildWhatsAppUrl } from '../../services/whatsapp'

const emptyForm = {
  name: '',
  phone: '',
  city: 'Akola',
  age: '',
  address: '',
  purchaseDate: getTodayInputValue(),
  consent: false,
  templateId: '',
  message: '',
}

export function CustomerEntryForm({
  customers,
  onSaveCustomer,
  recentCity,
  setRecentCity,
  templates = [],
}) {
  const [form, setForm] = useState({ ...emptyForm, city: recentCity || emptyForm.city })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [success, setSuccess] = useState(null)
  const formRef = useRef(null)
  const nameRef = useRef(null)

  const duplicateCustomer = useMemo(() => {
    const phone = compactPhone(form.phone)
    if (phone.length !== 10) return null
    return customers.find((customer) => customer.phone === phone)
  }, [customers, form.phone])

  const selectedTemplate = templates.find((template) => template.id === form.templateId)
  const rawMessage = selectedTemplate?.content || form.message
  const previewMessage = renderMessageTemplate(rawMessage, {
    ...form,
    phone: compactPhone(form.phone),
  })

  useEffect(() => {
    nameRef.current?.focus()
  }, [])

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    if (field === 'city') setRecentCity(value)
  }

  function validate(sendMessage) {
    const nextErrors = {}
    const phone = compactPhone(form.phone)

    if (!form.name.trim()) nextErrors.name = 'Customer name is required.'
    if (phone.length !== 10) nextErrors.phone = 'Enter a valid 10 digit WhatsApp number.'
    if (duplicateCustomer) nextErrors.phone = `Already saved as ${duplicateCustomer.name}.`
    if (!form.city) nextErrors.city = 'Select a city.'
    if (!form.age || Number(form.age) < 1 || Number(form.age) > 110) nextErrors.age = 'Enter a valid age.'
    if (sendMessage && !form.consent) nextErrors.consent = 'Consent is required before sending WhatsApp messages.'
    if (sendMessage && !previewMessage.trim()) nextErrors.message = 'Enter a WhatsApp message or select a saved template.'

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function submit(sendMessage) {
    if (!validate(sendMessage)) return

    const whatsappWindow = sendMessage ? window.open('', '_blank', 'noopener,noreferrer') : null
    setIsSubmitting(true)
    try {
      const payload = {
        ...form,
        phone: compactPhone(form.phone),
        templateId: selectedTemplate?.id || '',
        message: previewMessage.trim(),
        sendMessage,
      }

      const immediateWhatsappUrl = sendMessage ? buildWhatsAppUrl(payload.phone, payload.message) : ''
      if (sendMessage && immediateWhatsappUrl) {
        if (whatsappWindow) {
          whatsappWindow.location.href = immediateWhatsappUrl
        } else {
          window.location.href = immediateWhatsappUrl
        }
      }

      const result = await onSaveCustomer(payload)

      if (!sendMessage && whatsappWindow) {
        whatsappWindow.close()
      }
      setSuccess({
        customer: result.customer,
        message: result.message,
        sent: sendMessage,
        whatsappUrl: result.whatsappUrl || immediateWhatsappUrl,
      })
    } catch {
      if (!sendMessage && whatsappWindow) whatsappWindow.close()
    } finally {
      setIsSubmitting(false)
    }
  }

  function resetForm() {
    setForm({
      ...emptyForm,
      city: recentCity || form.city || emptyForm.city,
      purchaseDate: getTodayInputValue(),
    })
    setErrors({})
    setSuccess(null)
    window.requestAnimationFrame(() => nameRef.current?.focus())
  }

  function handleEnterMove(event) {
    if (event.key !== 'Enter' || event.ctrlKey || event.metaKey) return
    const tag = event.target.tagName
    if (tag === 'TEXTAREA' || tag === 'BUTTON') return

    event.preventDefault()
    const fields = Array.from(
      formRef.current?.querySelectorAll('input, select, textarea, button[data-submit-action]') || [],
    ).filter((element) => !element.disabled && element.offsetParent !== null)
    const currentIndex = fields.indexOf(event.target)
    fields[currentIndex + 1]?.focus()
  }

  function handleShortcut(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      submit(true)
    }
  }

  if (success) {
    return (
      <Card className="mx-auto max-w-3xl p-6 sm:p-8" glass>
        <div className="grid place-items-center gap-5 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-green-50 text-[#16A34A]">
            <CheckCircle2 className="h-9 w-9" />
          </span>
          <div>
            <h2 className="text-2xl font-black text-[#18181B]">Customer Saved</h2>
            <p className="mt-2 text-sm font-semibold text-[#71717A]">
              {success.sent ? 'WhatsApp opened with the message ready to send.' : 'Customer details were saved successfully.'}
            </p>
          </div>

          <div className="w-full rounded-lg border border-[#E4E4E7] bg-white p-5 text-left">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-lg font-black">{success.customer.name}</p>
                <p className="mt-1 text-sm font-semibold text-[#71717A]">{withCountryCode(success.customer.phone)}</p>
              </div>
              {success.sent ? <StatusBadge status={success.message?.status || 'Opened WhatsApp'} /> : null}
            </div>
            {success.whatsappUrl ? (
              <a
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-xs font-bold text-[#18181B] hover:bg-zinc-100"
                href={success.whatsappUrl}
                rel="noreferrer"
                target="_blank"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open WhatsApp again
              </a>
            ) : null}
          </div>

          <Button className="w-full sm:w-auto" onClick={resetForm} variant="success">
            <RotateCcw className="h-4 w-4" />
            Add Another Customer
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <form
      className="grid gap-5"
      onKeyDown={(event) => {
        handleEnterMove(event)
        handleShortcut(event)
      }}
      ref={formRef}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-normal text-[#18181B]">Customer Entry</h1>
          <p className="mt-1 text-sm font-semibold text-[#71717A]">Fast post-purchase capture with Firebase and WhatsApp click-to-chat.</p>
        </div>
        <Button onClick={resetForm} variant="secondary">
          <RotateCcw className="h-4 w-4" />
          New Customer
        </Button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(360px,.75fr)]">
        <Card className="p-5 sm:p-6" glass>
          <h2 className="mb-5 text-sm font-black uppercase tracking-wide text-[#71717A]">Customer Information</h2>
          <div className="grid gap-4">
            <Field error={errors.name} label="Name">
              <input
                className={inputClassName}
                onChange={(event) => updateField('name', event.target.value)}
                placeholder="Enter customer name"
                ref={nameRef}
                type="text"
                value={form.name}
              />
            </Field>

            <Field error={errors.phone} label="WhatsApp Number">
              <div className="grid grid-cols-[72px_1fr] gap-2">
                <input className={cn(inputClassName, 'text-center font-bold')} disabled readOnly value="+91" />
                <input
                  className={inputClassName}
                  inputMode="numeric"
                  onChange={(event) => updateField('phone', formatPhone(event.target.value))}
                  placeholder="98765 43210"
                  type="tel"
                  value={formatPhone(form.phone)}
                />
              </div>
            </Field>

            {duplicateCustomer ? (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                This phone number is already linked to {duplicateCustomer.name}.
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field error={errors.city} label="City">
                <select
                  className={inputClassName}
                  onChange={(event) => updateField('city', event.target.value)}
                  value={form.city}
                >
                  {cities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </Field>
              <Field error={errors.age} label="Age">
                <input
                  className={inputClassName}
                  inputMode="numeric"
                  max="110"
                  min="1"
                  onChange={(event) => updateField('age', event.target.value.replace(/\D/g, '').slice(0, 3))}
                  placeholder="32"
                  type="number"
                  value={form.age}
                />
              </Field>
            </div>

            <Field label="Address">
              <textarea
                className={cn(inputClassName, 'min-h-24 resize-none py-3')}
                onChange={(event) => updateField('address', event.target.value)}
                placeholder="Enter address"
                value={form.address}
              />
            </Field>

            <Field label="Purchase Date">
              <input
                className={inputClassName}
                onChange={(event) => updateField('purchaseDate', event.target.value)}
                type="date"
                value={form.purchaseDate}
              />
            </Field>

            <label className="flex items-start gap-3 rounded-xl border border-[#E4E4E7] bg-white p-3 text-sm font-semibold text-[#18181B]">
              <input
                checked={form.consent}
                className="mt-1 h-4 w-4 accent-zinc-900"
                onChange={(event) => updateField('consent', event.target.checked)}
                type="checkbox"
              />
              <span>
                Customer agrees to WhatsApp communication
                {errors.consent ? <span className="mt-1 block text-xs text-[#DC2626]">{errors.consent}</span> : null}
              </span>
            </label>
          </div>
        </Card>

        <div className="grid gap-5">
          <Card className="p-5 sm:p-6" glass>
            <h2 className="mb-4 text-sm font-black uppercase tracking-wide text-[#71717A]">Select Message</h2>
            <div className="grid gap-2">
              {templates.length ? (
                templates.map((template) => (
                  <label
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm font-bold transition',
                      form.templateId === template.id
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-[#E4E4E7] bg-white text-[#18181B] hover:border-zinc-300',
                    )}
                    key={template.id}
                  >
                    <input
                      checked={form.templateId === template.id}
                      className="accent-zinc-900"
                      onChange={() => updateField('templateId', template.id)}
                      type="radio"
                    />
                    {template.name}
                  </label>
                ))
              ) : (
                <div className="rounded-xl border border-[#E4E4E7] bg-white p-4 text-sm font-semibold text-[#71717A]">
                  No saved templates yet. Type a message below or add templates in Firestore.
                </div>
              )}
              <button
                className={cn(
                  'rounded-xl border p-3 text-left text-sm font-bold transition',
                  form.templateId === ''
                    ? 'border-zinc-900 bg-zinc-900 text-white'
                    : 'border-[#E4E4E7] bg-white text-[#18181B] hover:border-zinc-300',
                )}
                onClick={() => updateField('templateId', '')}
                type="button"
              >
                Custom Message
              </button>
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-sm font-black uppercase tracking-wide text-[#71717A]">Message Preview</h2>
              <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-bold text-[#71717A]">
                {selectedTemplate?.name || 'Custom'}
              </span>
            </div>
            {!selectedTemplate ? (
              <Field error={errors.message} label="WhatsApp Message">
                <textarea
                  className={cn(inputClassName, 'min-h-36 resize-none py-3 leading-6')}
                  onChange={(event) => updateField('message', event.target.value)}
                  placeholder="Hello {{firstName}}, thank you for shopping with {{businessName}} on {{purchaseDate}}."
                  value={form.message}
                />
              </Field>
            ) : null}
            <pre className="mt-4 whitespace-pre-wrap rounded-lg border border-[#E4E4E7] bg-zinc-50 p-4 font-sans text-sm font-semibold leading-6 text-[#18181B]">
              {previewMessage || 'Your WhatsApp message preview will appear here.'}
            </pre>
            <p className="mt-3 text-xs font-semibold text-[#71717A]">
              WhatsApp opens with this text prefilled. The user must tap Send inside WhatsApp.
            </p>
          </Card>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button data-submit-action onClick={() => submit(false)} variant="secondary" disabled={isSubmitting}>
          <Save className="h-4 w-4" />
          Save Customer
        </Button>
        <Button data-submit-action onClick={() => submit(true)} disabled={isSubmitting}>
          <Send className="h-4 w-4" />
          {isSubmitting ? 'Saving...' : 'Save & Send WhatsApp'}
        </Button>
      </div>

      <div className="flex items-center justify-end gap-2 text-xs font-bold text-[#71717A]">
        <CheckCheck className="h-4 w-4 text-[#16A34A]" />
        Press Ctrl + Enter to save and send
      </div>
    </form>
  )
}
