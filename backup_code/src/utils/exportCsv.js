import { formatDisplayDate, withCountryCode } from './format'

function escapeCsv(value) {
  const text = String(value ?? '')
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`
  return text
}

export function downloadCustomersCsv(customers, fileName = 'customers.csv') {
  const headers = [
    'Name',
    'WhatsApp Number',
    'Gender',
    'City',
    'Address',
    'Purchase Date',
    'Messages',
    'Message Status',
  ]

  const rows = customers.map((customer) => [
    customer.name,
    withCountryCode(customer.phone),
    customer.gender || '',
    customer.city,
    customer.address,
    formatDisplayDate(customer.purchaseDate || customer.createdAt),
    customer.totalMessages || 0,
    customer.lastMessageStatus || 'Not Sent',
  ])

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCsv).join(','))
    .join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
