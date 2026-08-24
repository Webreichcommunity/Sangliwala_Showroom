import { CustomerEntryForm } from '../components/customers/CustomerEntryForm'

export function NewCustomer({ cityOptions, customers, onSaveCity, onSaveCustomer, recentCity, setRecentCity, templates }) {
  return (
    <CustomerEntryForm
      cityOptions={cityOptions}
      customers={customers}
      onSaveCity={onSaveCity}
      onSaveCustomer={onSaveCustomer}
      recentCity={recentCity}
      setRecentCity={setRecentCity}
      templates={templates}
    />
  )
}
