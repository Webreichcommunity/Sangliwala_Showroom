export const cities = []

export const pageAccessOptions = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'customers', label: 'Customers' },
  { id: 'new-customer', label: 'New Customer' },
  { id: 'messages', label: 'Messages' },
  { id: 'templates', label: 'Templates' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'settings', label: 'Settings' },
  { id: 'about', label: 'About WebReich' },
]

export const superAdminPageAccess = [...pageAccessOptions.map((page) => page.id), 'admin-users']

export const emptyAnalytics = {
  ageGroups: [
    { label: 'Below 18', value: 0 },
    { label: '18-25', value: 0 },
    { label: '26-35', value: 0 },
    { label: '36-45', value: 0 },
    { label: '46-60', value: 0 },
    { label: '60+', value: 0 },
  ],
  cityStats: [],
  growthPoints: Array.from({ length: 12 }, () => 0),
}

export const messageStatusOptions = [
  'All',
  'Sent',
  'Failed',
  'Opened WhatsApp',
  'Saved Only',
  'Not Sent',
]

export const successfulMessageStatuses = ['Sent', 'Opened WhatsApp']

export const ageFilterOptions = [
  'All Ages',
  'Below 18',
  '18-25',
  '26-35',
  '36-45',
  '46-60',
  '60+',
]
