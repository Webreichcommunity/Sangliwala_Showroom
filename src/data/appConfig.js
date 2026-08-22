export const cities = [
  'Akola',
  'Washim',
  'Amravati',
  'Pune',
  'Nagpur',
  'Sangli',
  'Mumbai',
]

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
  'Opened WhatsApp',
  'Saved Only',
  'Not Sent',
]

export const ageFilterOptions = [
  'All Ages',
  'Below 18',
  '18-25',
  '26-35',
  '36-45',
  '46-60',
  '60+',
]
