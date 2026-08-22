import { CustomerEntryForm } from '../components/customers/CustomerEntryForm'

export function NewCustomer({ customers, onSaveCustomer, recentCity, setRecentCity, templates }) {
  return (
    <CustomerEntryForm
      customers={customers}
      onSaveCustomer={onSaveCustomer}
      recentCity={recentCity}
      setRecentCity={setRecentCity}
      templates={templates}
    />
  )
}
