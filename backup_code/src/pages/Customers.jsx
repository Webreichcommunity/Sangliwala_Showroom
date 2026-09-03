import { CustomerProfile } from '../components/customers/CustomerProfile'
import { CustomerTable } from '../components/customers/CustomerTable'

export function Customers({
  canManageData = false,
  cityOptions,
  customers,
  messages,
  onBulkDelete,
  onDeleteCustomer,
  onOpenCustomer,
  onSaveCity,
  onSendMessage,
  onUpdateCustomer,
  selectedCustomerId,
  setSelectedCustomerId,
}) {
  const selectedCustomer = customers.find((customer) => customer.id === selectedCustomerId)

  if (selectedCustomer) {
    return (
      <CustomerProfile
        customer={selectedCustomer}
        messages={messages}
        onBack={() => setSelectedCustomerId(null)}
        onSendMessage={onSendMessage}
      />
    )
  }

  return (
    <CustomerTable
      canManageData={canManageData}
      cityOptions={cityOptions}
      customers={customers}
      onBulkDelete={onBulkDelete}
      onDeleteCustomer={onDeleteCustomer}
      onOpenCustomer={onOpenCustomer}
      onSaveCity={onSaveCity}
      onUpdateCustomer={onUpdateCustomer}
    />
  )
}
