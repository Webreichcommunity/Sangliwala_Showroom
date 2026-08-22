import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, CheckCheck, RotateCcw, Save, Send, UserCheck } from 'lucide-react'
import { cities } from '../../data/appConfig'
import { openWhatsAppMessage } from '../../services/whatsapp'
import { cn } from '../../utils/classNames'
import { compactPhone, formatPhone, getTodayInputValue, withCountryCode } from '../../utils/format'
import { renderMessageTemplate } from '../../utils/templateVariables'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Field, inputClassName } from '../ui/Field'
import { StatusBadge } from '../ui/StatusBadge'

const emptyForm = {
  customerId: '',
  phone: '',
  name: '',
  gender: '',
  address: '',
  city: 'Akola',
  citySearch: '',
  purchaseDate: getTodayInputValue(),
  templateId: '',
  message: '',
}

const genderOptions = ['Male', 'Female', 'Other']

function buildDefaultMessage(form) {
  return renderMessageTemplate(
    'Hello {{firstName}},\n\nThank you for visiting {{businessName}}.\n\nCustomer Details:\nName: {{name}}\nWhatsApp: {{phone}}\nGender: {{gender}}\nCity: {{city}}\nAddress: {{address}}\n\n- {{businessName}}',
    {
      ...form,
      phone: compactPhone(form.phone),
    },
  )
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
  const phoneRef = useRef(null)

  const matchingCustomer = useMemo(() => {
    const phone = compactPhone(form.phone)
    if (phone.length !== 10) return null
    return customers.find((customer) => customer.phone === phone) || null
  }, [customers, form.phone])

  const selectedTemplate = templates.find((template) => template.id === form.templateId)
  const messageText = renderMessageTemplate(selectedTemplate?.content || form.message, {
    ...form,
    phone: compactPhone(form.phone),
  }).trim() || buildDefaultMessage(form)

  const filteredCities = cities.filter((city) =>
    city.toLowerCase().includes(form.citySearch.trim().toLowerCase()),
  )

  useEffect(() => {
    phoneRef.current?.focus()
  }, [])

  function updateField(field, value) {
    if (field === 'phone') {
      const phone = compactPhone(value)
      const existingCustomer = phone.length === 10
        ? customers.find((customer) => customer.phone === phone)
        : null

      setForm((current) => {
        if (existingCustomer) {
          return {
            ...current,
            phone: value,
            customerId: existingCustomer.id,
            name: existingCustomer.name || current.name,
            gender: existingCustomer.gender || '',
            address: existingCustomer.address || '',
            city: existingCustomer.city || current.city,
            purchaseDate: existingCustomer.purchaseDate || getTodayInputValue(),
          }
        }

        return {
          ...current,
          phone: value,
          customerId: '',
        }
      })
      setErrors((current) => ({ ...current, phone: undefined }))
      return
    }

    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    if (field === 'city') setRecentCity(value)
  }

  function validate() {
    const nextErrors = {}
    const phone = compactPhone(form.phone)

    if (phone.length !== 10) nextErrors.phone = 'Enter a valid 10 digit WhatsApp number.'
    if (!form.name.trim()) nextErrors.name = 'Customer name is required.'

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function submit(sendMessage) {
    if (!validate()) return

    const payload = {
      ...form,
      customerId: matchingCustomer?.id || form.customerId,
      phone: compactPhone(form.phone),
      templateId: selectedTemplate?.id || '',
      message: messageText,
      sendMessage,
    }

    if (sendMessage) {
      openWhatsAppMessage(payload.phone, payload.message)
    }

    setIsSubmitting(true)
    try {
      const result = await onSaveCustomer(payload)
      setSuccess({
        customer: result.customer,
        message: result.message,
        sent: sendMessage,
        repeated: Boolean(payload.customerId),
      })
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
    window.requestAnimationFrame(() => phoneRef.current?.focus())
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
              {success.sent ? 'WhatsApp app opened with customer details.' : 'Customer details were saved successfully.'}
            </p>
          </div>

          <div className="w-full rounded-lg border border-[#E4E4E7] bg-white p-5 text-left">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-lg font-black">{success.customer.name}</p>
                <p className="mt-1 text-sm font-semibold text-[#71717A]">{withCountryCode(success.customer.phone)}</p>
                {success.repeated ? (
                  <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-[#B91C1C]">
                    <UserCheck className="h-3.5 w-3.5" />
                    Existing customer updated
                  </p>
                ) : null}
              </div>
              {success.sent ? <StatusBadge status={success.message?.status || 'Opened WhatsApp'} /> : null}
            </div>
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
          <p className="mt-1 text-sm font-semibold text-[#71717A]">Phone-first entry for fast WhatsApp follow-up.</p>
        </div>
        <Button onClick={resetForm} variant="secondary">
          <RotateCcw className="h-4 w-4" />
          New Customer
        </Button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(340px,.72fr)]">
        <Card className="p-5 sm:p-6" glass>
          <h2 className="mb-5 text-sm font-black uppercase tracking-wide text-[#71717A]">Customer Information</h2>
          <div className="grid gap-4">
            <Field error={errors.phone} label="WhatsApp Number">
              <div className="grid grid-cols-[72px_1fr] gap-2">
                <input className={cn(inputClassName, 'text-center font-bold')} disabled readOnly value="+91" />
                <input
                  className={inputClassName}
                  inputMode="numeric"
                  onChange={(event) => updateField('phone', formatPhone(event.target.value))}
                  placeholder="98765 43210"
                  ref={phoneRef}
                  type="tel"
                  value={formatPhone(form.phone)}
                />
              </div>
            </Field>

            {matchingCustomer ? (
              <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm font-semibold text-[#B91C1C]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                Existing customer found. Details are filled automatically.
              </div>
            ) : null}

            <Field error={errors.name} label="Name">
              <input
                className={inputClassName}
                onChange={(event) => updateField('name', event.target.value)}
                placeholder="Enter customer name"
                type="text"
                value={form.name}
              />
            </Field>

            <Field label="Gender">
              <div className="grid grid-cols-3 gap-2">
                {genderOptions.map((gender) => (
                  <button
                    className={cn(
                      'h-11 rounded-xl border text-sm font-bold transition',
                      form.gender === gender
                        ? 'border-[#E11D2E] bg-red-50 text-[#B91C1C]'
                        : 'border-[#E4E4E7] bg-white text-[#71717A] hover:border-zinc-300',
                    )}
                    key={gender}
                    onClick={() => updateField('gender', form.gender === gender ? '' : gender)}
                    type="button"
                  >
                    {gender}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Address">
              <textarea
                className={cn(inputClassName, 'min-h-24 resize-none py-3')}
                onChange={(event) => updateField('address', event.target.value)}
                placeholder="Enter address"
                value={form.address}
              />
            </Field>

            <Field label="City">
              <div className="grid gap-2">
                <input
                  className={inputClassName}
                  onChange={(event) => updateField('citySearch', event.target.value)}
                  placeholder="Search city"
                  type="search"
                  value={form.citySearch}
                />
                <select
                  className={inputClassName}
                  onChange={(event) => updateField('city', event.target.value)}
                  value={form.city}
                >
                  {filteredCities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
            </Field>
          </div>
        </Card>

        <Card className="p-5 sm:p-6" glass>
          <h2 className="mb-4 text-sm font-black uppercase tracking-wide text-[#71717A]">WhatsApp Message</h2>
          <div className="grid gap-4">
            <Field label="Saved Template">
              <select
                className={inputClassName}
                onChange={(event) => updateField('templateId', event.target.value)}
                value={form.templateId}
              >
                <option value="">Default customer details message</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
            </Field>

            {!selectedTemplate ? (
              <Field label="Custom Message">
                <textarea
                  className={cn(inputClassName, 'min-h-32 resize-none py-3 leading-6')}
                  onChange={(event) => updateField('message', event.target.value)}
                  placeholder="Leave blank to send customer details automatically."
                  value={form.message}
                />
              </Field>
            ) : null}

            <div className="rounded-xl border border-red-100 bg-red-50/70 p-4 text-sm font-semibold leading-6 text-[#B91C1C]">
              The WhatsApp button opens the installed WhatsApp app with customer details filled.
            </div>
          </div>
        </Card>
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
