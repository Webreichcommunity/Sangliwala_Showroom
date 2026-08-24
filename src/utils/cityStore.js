const cityStorageKey = 'sangliwalaCities'

function normalizeCity(value) {
  return String(value || '').trim().replace(/\s+/g, ' ')
}

export function uniqueCities(values = []) {
  const map = new Map()

  values.forEach((value) => {
    const city = normalizeCity(value)
    if (!city) return
    map.set(city.toLowerCase(), city)
  })

  return Array.from(map.values()).sort((a, b) => a.localeCompare(b))
}

export function readSavedCities() {
  try {
    const raw = localStorage.getItem(cityStorageKey)
    return uniqueCities(raw ? JSON.parse(raw) : [])
  } catch {
    return []
  }
}

export function persistCities(cities) {
  const nextCities = uniqueCities(cities)
  localStorage.setItem(cityStorageKey, JSON.stringify(nextCities))
  return nextCities
}

export function saveCityOption(city, existingCities = readSavedCities()) {
  return persistCities([...existingCities, city])
}
