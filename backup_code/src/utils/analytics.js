import { emptyAnalytics } from '../data/appConfig'
import { getAgeGroup, getCustomerAge, getTodayInputValue, toComparableDate } from './format'

export function buildAnalytics(customers = []) {
  const ageGroups = emptyAnalytics.ageGroups.map((group) => ({
    ...group,
    value: customers.filter((customer) => getAgeGroup(getCustomerAge(customer)) === group.label).length,
  }))

  const cityMap = customers.reduce((acc, customer) => {
    if (!customer.city) return acc
    acc[customer.city] = (acc[customer.city] || 0) + 1
    return acc
  }, {})

  const cityStats = Object.entries(cityMap)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)

  const growthPoints = Array.from({ length: 12 }, (_, index) => {
    const month = String(index + 1).padStart(2, '0')
    return customers.filter((customer) => {
      const date = toComparableDate(customer.purchaseDate || customer.createdAt)
      return date.slice(5, 7) === month
    }).length
  })

  return {
    ageGroups,
    cityStats,
    growthPoints,
    todayCustomers: customers.filter((customer) => {
      const date = toComparableDate(customer.purchaseDate || customer.createdAt)
      return date === getTodayInputValue()
    }).length,
  }
}
