import { useEffect, useMemo, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { LoginScreen } from './components/auth/LoginScreen'
import { AppShell } from './components/layout/AppShell'
import { Analytics } from './pages/Analytics'
import { About } from './pages/About'
import { Customers } from './pages/Customers'
import { Dashboard } from './pages/Dashboard'
import { Messages } from './pages/Messages'
import { NewCustomer } from './pages/NewCustomer'
import { Settings } from './pages/Settings'
import { Templates } from './pages/Templates'
import { ensureFirebaseSession, firebaseConfigStatus, isFirebaseConfigured } from './services/firebase'
import {
  createCustomer,
  createMessageLog,
  deleteCustomer,
  deleteCustomers,
  subscribeCustomers,
  subscribeMessages,
  subscribeTemplates,
  updateCustomer,
} from './services/firestoreService'
import { buildWhatsAppUrl } from './services/whatsapp'
import { readSavedCities, saveCityOption, uniqueCities } from './utils/cityStore'
import { toComparableDate } from './utils/format'
import { readLocalCustomers, readLocalMessages, readLocalTemplates } from './utils/localDataStore'

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('sangliwalaLoggedIn') === 'true')
  const [activePage, setActivePage] = useState('dashboard')
  const [customers, setCustomers] = useState(readLocalCustomers)
  const [messages, setMessages] = useState(readLocalMessages)
  const [templates, setTemplates] = useState(readLocalTemplates)
  const [selectedCustomerId, setSelectedCustomerId] = useState(null)
  const [recentCity, setRecentCity] = useState(() => localStorage.getItem('recentCity') || '')
  const [savedCities, setSavedCities] = useState(readSavedCities)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined

    let unsubscribeCustomers = () => {}
    let unsubscribeMessages = () => {}
    let unsubscribeTemplates = () => {}
    let cancelled = false

    ensureFirebaseSession()
      .then(() => {
        if (cancelled) return
        unsubscribeCustomers = subscribeCustomers(setCustomers, setLoadError)
        unsubscribeMessages = subscribeMessages(setMessages, setLoadError)
        unsubscribeTemplates = subscribeTemplates(setTemplates, setLoadError)
      })
      .catch((error) => {
        setLoadError(error instanceof Error ? error.message : 'Unable to connect to live sync.')
      })

    return () => {
      cancelled = true
      unsubscribeCustomers()
      unsubscribeMessages()
      unsubscribeTemplates()
    }
  }, [])

  useEffect(() => {
    function refreshLocalData() {
      if (isFirebaseConfigured) return
      setCustomers(readLocalCustomers())
      setMessages(readLocalMessages())
      setTemplates(readLocalTemplates())
    }

    window.addEventListener('sangliwala-local-data', refreshLocalData)
    return () => window.removeEventListener('sangliwala-local-data', refreshLocalData)
  }, [])

  const sortedMessages = useMemo(
    () =>
      [...messages].sort((a, b) =>
        toComparableDate(b.createdAt || b.sentAt).localeCompare(toComparableDate(a.createdAt || a.sentAt)),
      ),
    [messages],
  )

  const cityOptions = useMemo(
    () => uniqueCities([...savedCities, ...customers.map((customer) => customer.city)]),
    [customers, savedCities],
  )

  function navigate(page) {
    if (page !== 'customers') setSelectedCustomerId(null)
    setActivePage(page)
  }

  function rememberCity(city) {
    if (!city) return
    setRecentCity(city)
    localStorage.setItem('recentCity', city)
  }

  function saveCity(city) {
    const nextCities = saveCityOption(city, cityOptions)
    setSavedCities(nextCities)
    const savedCity = nextCities.find((item) => item.toLowerCase() === String(city).trim().toLowerCase())
    if (savedCity) rememberCity(savedCity)
    return savedCity || ''
  }

  async function saveCustomerWorkflow(payload) {
    setLoadError('')

    try {
      const existingCustomer = payload.customerId
        ? customers.find((customer) => customer.id === payload.customerId)
        : null
      const customer = payload.customerId
        ? {
            ...(existingCustomer || {}),
            ...payload,
            id: payload.customerId,
            totalMessages: existingCustomer?.totalMessages || 0,
            lastMessageStatus: existingCustomer?.lastMessageStatus || 'Not Sent',
          }
        : await createCustomer(payload)

      if (payload.customerId) {
        await updateCustomer(payload.customerId, payload)
      }

      let message = null
      let whatsappUrl = ''

      if (payload.sendMessage) {
        whatsappUrl = buildWhatsAppUrl(customer.phone, payload.message)
        message = await createMessageLog({
          customer,
          message: payload.message,
          templateId: payload.templateId,
          status: 'Opened WhatsApp',
        })
      }

      return { customer, message, whatsappUrl }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save customer.'
      setLoadError(message)
      throw error
    }
  }

  function openCustomer(customerId) {
    setSelectedCustomerId(customerId)
    setActivePage('customers')
  }

  function sendMessageToCustomer(customer) {
    setSelectedCustomerId(customer.id)
    setActivePage('messages')
  }

  async function updateCustomerRecord(customerId, customer) {
    setLoadError('')
    try {
      await updateCustomer(customerId, customer)
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to update customer.')
    }
  }

  async function deleteCustomerRecord(customerId) {
    if (!window.confirm('Delete this customer?')) return
    setLoadError('')
    try {
      await deleteCustomer(customerId)
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to delete customer.')
    }
  }

  async function deleteCustomerRecords(customerIds) {
    setLoadError('')
    try {
      await deleteCustomers(customerIds)
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to delete customers.')
    }
  }

  const pages = {
    dashboard: <Dashboard customers={customers} messages={messages} />,
    customers: (
      <Customers
        cityOptions={cityOptions}
        customers={customers}
        messages={sortedMessages}
        onBulkDelete={deleteCustomerRecords}
        onDeleteCustomer={deleteCustomerRecord}
        onSaveCity={saveCity}
        onOpenCustomer={openCustomer}
        onSendMessage={sendMessageToCustomer}
        onUpdateCustomer={updateCustomerRecord}
        selectedCustomerId={selectedCustomerId}
        setSelectedCustomerId={setSelectedCustomerId}
      />
    ),
    'new-customer': (
      <NewCustomer
        cityOptions={cityOptions}
        customers={customers}
        onSaveCity={saveCity}
        onSaveCustomer={saveCustomerWorkflow}
        recentCity={recentCity}
        setRecentCity={rememberCity}
        templates={templates}
      />
    ),
    messages: <Messages customers={customers} messages={sortedMessages} templates={templates} />,
    templates: <Templates templates={templates} />,
    analytics: <Analytics customers={customers} messages={sortedMessages} />,
    settings: <Settings />,
    about: <About />,
  }

  if (!isLoggedIn) {
    return <LoginScreen onLogin={() => setIsLoggedIn(true)} />
  }

  return (
    <AppShell activePage={activePage} onLogout={() => setIsLoggedIn(false)} onNavigate={navigate}>
      {!isFirebaseConfigured ? (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Live data connection needs setup before customer records can sync.
            Missing keys: {firebaseConfigStatus.missingKeys.join(', ')}.
          </span>
        </div>
      ) : null}
      {loadError ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
          {loadError}
        </div>
      ) : null}
      {pages[activePage] || pages.dashboard}
      <footer className="mt-8 flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/70 bg-white/80 px-4 py-4 text-center text-xs font-bold text-[#71717A] shadow-[0_8px_30px_rgba(0,0,0,.04)] sm:flex-row">
        <img alt="WebReich" className="h-7 w-auto object-contain" src="/brand.png" />
        <span>Developed by WebReich for Sangliwala Showroom.</span>
      </footer>
    </AppShell>
  )
}

export default App
