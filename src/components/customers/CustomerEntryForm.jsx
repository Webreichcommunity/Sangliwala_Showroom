import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, CheckCheck, MessageCircle, Plus, RotateCcw, Save, Send, UserCheck } from 'lucide-react'
import { approvedWhatsappTemplates, getApprovedWhatsappTemplate, whatsappApiConfig } from '../../services/whatsapp'
import { cn } from '../../utils/classNames'
import { calculateAge, compactPhone, formatPhone, getTodayInputValue, withCountryCode } from '../../utils/format'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Field, inputClassName } from '../ui/Field'
import { StatusBadge } from '../ui/StatusBadge'

const emptyForm = {
  customerId: '',
  phone: '',
  name: '',
  gender: '',
  dob: '',
  address: '',
  city: '',
  citySearch: '',
  purchaseDate: getTodayInputValue(),
  whatsappTemplateName: whatsappApiConfig.templateName,
}

const genderOptions = ['Male', 'Female', 'Other']

function isValidIndianMobile(phone) {
  return /^[6-9]\d{9}$/.test(phone)
}

export function CustomerEntryForm({
  cityOptions = [],
  customers,
  onSaveCity,
  onSaveCustomer,
  recentCity,
  setRecentCity,
}) {
  const [form, setForm] = useState({ ...emptyForm, city: recentCity || emptyForm.city })
  const [newCity, setNewCity] = useState('')
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [success, setSuccess] = useState(null)
  const formRef = useRef(null)
  const phoneRef = useRef(null)

  const matchingCustomer = useMemo(() => {
    const phone = compactPhone(form.phone)
    if (phone.length !== 10) return null
    return customers.find((customer) => compactPhone(customer.phone) === phone) || null
  }, [customers, form.phone])

  const selectedWhatsappTemplate = useMemo(
    () => getApprovedWhatsappTemplate(form.whatsappTemplateName),
    [form.whatsappTemplateName],
  )

  const filteredCities = cityOptions.filter((city) =>
    city.toLowerCase().includes(form.citySearch.trim().toLowerCase()),
  )

  useEffect(() => {
    phoneRef.current?.focus()
  }, [])

  function updateField(field, value) {
    if (field === 'phone') {
      const phone = compactPhone(value)
      const existingCustomer = phone.length === 10
        ? customers.find((customer) => compactPhone(customer.phone) === phone)
        : null

      setForm((current) => {
        if (existingCustomer) {
          return {
            ...current,
            phone: value,
            customerId: existingCustomer.id,
            name: existingCustomer.name || current.name,
            gender: existingCustomer.gender || '',
            dob: existingCustomer.dob || '',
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

    if (!isValidIndianMobile(phone)) nextErrors.phone = 'Enter a valid Indian WhatsApp mobile number.'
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
      age: calculateAge(form.dob),
      whatsappTemplateName: selectedWhatsappTemplate.name,
      sendMessage,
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
    } catch (error) {
      setErrors((current) => ({
        ...current,
        form: error instanceof Error ? error.message : 'Unable to save customer or send WhatsApp message.',
      }))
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
    setNewCity('')
    setErrors({})
    setSuccess(null)
    window.requestAnimationFrame(() => phoneRef.current?.focus())
  }

  function createCity() {
    const city = newCity.trim()
    if (!city) {
      setErrors((current) => ({ ...current, city: 'Enter a city name first.' }))
      return
    }

    const savedCity = onSaveCity ? onSaveCity(city) : city
    updateField('city', savedCity || city)
    setNewCity('')
    setForm((current) => ({ ...current, citySearch: '' }))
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
              {success.sent ? 'WhatsApp message was sent through the API.' : 'Customer details were saved successfully.'}
            </p>
          </div>

          <div className="w-full rounded-lg border border-[#E4E4E7] bg-white p-5 text-left">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-lg font-black">{success.customer.name}</p>
                <p className="mt-1 text-sm font-semibold text-[#71717A]">{withCountryCode(success.customer.phone)}</p>
                {success.sent && success.message?.whatsappTemplateName ? (
                  <p className="mt-1 text-sm font-semibold text-[#71717A]">
                    Template: {success.message.whatsappTemplateName}
                  </p>
                ) : null}
                {success.repeated ? (
                  <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-[#B91C1C]">
                    <UserCheck className="h-3.5 w-3.5" />
                    Existing customer updated
                  </p>
                ) : null}
              </div>
              {success.sent ? <StatusBadge status={success.message?.status || 'Sent'} /> : null}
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
      className="grid gap-4 pb-24 sm:pb-0"
      onKeyDown={(event) => {
        handleEnterMove(event)
        handleShortcut(event)
      }}
      ref={formRef}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal text-[#18181B]">Customer Entry</h1>
          <p className="mt-1 text-sm font-medium text-[#71717A]">Only name and WhatsApp number are required.</p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(340px,.72fr)]">
        <Card className="p-4 sm:p-5" glass>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-[#71717A]">Customer Information</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Field error={errors.phone} label="WhatsApp Number">
              <div className="grid grid-cols-[72px_1fr] gap-2">
                <input
                  className={cn(inputClassName, 'text-center font-medium')}
                  autoComplete="tel-country-code"
                  disabled
                  id="customer-country-code"
                  name="countryCode"
                  readOnly
                  value="+91"
                />
                <input
                  className={inputClassName}
                  autoComplete="tel-national"
                  id="customer-phone"
                  inputMode="numeric"
                  name="phone"
                  onChange={(event) => updateField('phone', formatPhone(event.target.value))}
                  placeholder="98765 43210"
                  ref={phoneRef}
                  type="tel"
                  value={formatPhone(form.phone)}
                />
              </div>
            </Field>

            {matchingCustomer ? (
              <div className="flex items-start gap-2 rounded-xl border border-green-100 bg-green-50 p-3 text-sm font-medium text-green-800 md:col-span-2">
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Existing customer found. Details are filled automatically and Save & Send will send the selected template to this customer.
                </span>
              </div>
            ) : null}

            <Field error={errors.name} label="Name">
              <input
                className={inputClassName}
                autoComplete="name"
                id="customer-name"
                name="name"
                onChange={(event) => updateField('name', event.target.value)}
                placeholder="Enter customer name"
                type="text"
                value={form.name}
              />
            </Field>

            <Field label="DOB">
              <div className="grid gap-1">
                <input
                  className={inputClassName}
                  autoComplete="bday"
                  id="customer-dob"
                  name="dob"
                  onChange={(event) => updateField('dob', event.target.value)}
                  type="date"
                  value={form.dob}
                />
                {form.dob ? (
                  <span className="text-xs font-medium text-[#71717A]">Age: {calculateAge(form.dob) ?? '-'}</span>
                ) : null}
              </div>
            </Field>

            <Field label="Gender">
              <div className="grid grid-cols-3 gap-2">
                {genderOptions.map((gender) => (
                  <button
                    className={cn(
                      'h-11 rounded-xl border text-sm font-medium transition',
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

            <Field className="md:col-span-2" label="Address">
              <textarea
                className={cn(inputClassName, 'min-h-24 resize-none py-3')}
                autoComplete="street-address"
                id="customer-address"
                name="address"
                onChange={(event) => updateField('address', event.target.value)}
                placeholder="Enter address"
                value={form.address}
              />
            </Field>

            <Field className="md:col-span-2" label="City">
              <div className="grid gap-2">
                <input
                  className={inputClassName}
                  autoComplete="off"
                  id="customer-city-search"
                  name="citySearch"
                  onChange={(event) => updateField('citySearch', event.target.value)}
                  placeholder="Search saved cities"
                  type="search"
                  value={form.citySearch}
                />
                <select
                  className={inputClassName}
                  autoComplete="address-level2"
                  id="customer-city"
                  name="city"
                  onChange={(event) => updateField('city', event.target.value)}
                  value={form.city}
                >
                  <option value="">Select saved city</option>
                  {filteredCities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                  <input
                    className={inputClassName}
                    autoComplete="address-level2"
                    id="new-city"
                    name="newCity"
                    onChange={(event) => {
                      setNewCity(event.target.value)
                      setErrors((current) => ({ ...current, city: undefined }))
                    }}
                    placeholder="Create city"
                    type="text"
                    value={newCity}
                  />
                  <Button className="w-full sm:w-auto" onClick={createCity} variant="secondary">
                    <Plus className="h-4 w-4" />
                    Save City
                  </Button>
                </div>
                {form.city ? (
                  <p className="text-xs font-medium text-[#71717A]">Selected: {form.city}</p>
                ) : null}
              </div>
            </Field>
          </div>
        </Card>

        <Card className="p-4 sm:p-5" glass>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-[#71717A]">Approved WhatsApp Template</h2>
          <div className="grid gap-4">
            <Field label="Select Template">
              <select
                className={inputClassName}
                id="whatsapp-template"
                name="whatsappTemplateName"
                onChange={(event) => updateField('whatsappTemplateName', event.target.value)}
                value={selectedWhatsappTemplate.name}
              >
                {approvedWhatsappTemplates.map((template) => (
                  <option key={template.id} value={template.name}>
                    {template.name}
                  </option>
                ))}
              </select>
            </Field>

            <div className="rounded-xl border border-[#E4E4E7] bg-white/90 p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-[#E11D2E]">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#71717A]">Selected Template</p>
                  <p className="mt-1 break-words text-lg font-semibold text-[#18181B]">{selectedWhatsappTemplate.name}</p>
                  <p className="mt-1 text-sm font-medium text-[#71717A]">
                    ID: {selectedWhatsappTemplate.id} | Language: {selectedWhatsappTemplate.language}
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#71717A]">
                    Status: {selectedWhatsappTemplate.status} | Category: {selectedWhatsappTemplate.category}
                  </p>
                  <p className="mt-2 break-all text-xs font-medium text-[#71717A]">
                    Sender: {whatsappApiConfig.registeredNumber} | Parameters: {selectedWhatsappTemplate.parameters.length}
                  </p>
                </div>
              </div>
            </div>

          </div>
        </Card>
      </div>

      {errors.form ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
          {errors.form}
        </div>
      ) : null}

      <div className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-2 gap-2 rounded-[22px] border border-white/70 bg-white/90 p-2 shadow-[0_18px_50px_rgba(24,24,27,.18)] backdrop-blur-2xl sm:static sm:flex sm:flex-row sm:justify-end sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-0">
        <Button className="min-h-12 px-3" data-submit-action onClick={() => submit(false)} variant="secondary" disabled={isSubmitting}>
          <Save className="h-4 w-4" />
          <span className="truncate">Save</span>
        </Button>
        <Button className="min-h-12 px-3" data-submit-action onClick={() => submit(true)} disabled={isSubmitting}>
          <Send className="h-4 w-4" />
          <span className="truncate">{isSubmitting ? 'Sending...' : 'Save & Send'}</span>
        </Button>
      </div>

      <div className="hidden items-center justify-end gap-2 text-xs font-medium text-[#71717A] sm:flex">
        <CheckCheck className="h-4 w-4 text-[#16A34A]" />
        Press Ctrl + Enter to save and send
      </div>
    </form>
  )
}
