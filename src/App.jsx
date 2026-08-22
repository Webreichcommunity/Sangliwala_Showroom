import { useEffect, useMemo, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { AppShell } from './components/layout/AppShell'
import { Analytics } from './pages/Analytics'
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
import { toComparableDate } from './utils/format'

function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [customers, setCustomers] = useState([])
  const [messages, setMessages] = useState([])
  const [templates, setTemplates] = useState([])
  const [selectedCustomerId, setSelectedCustomerId] = useState(null)
  const [recentCity, setRecentCity] = useState(() => localStorage.getItem('recentCity') || 'Akola')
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
        setLoadError(error instanceof Error ? error.message : 'Unable to connect to Firebase.')
      })

    return () => {
      cancelled = true
      unsubscribeCustomers()
      unsubscribeMessages()
      unsubscribeTemplates()
    }
  }, [])

  const sortedMessages = useMemo(
    () =>
      [...messages].sort((a, b) =>
        toComparableDate(b.createdAt || b.sentAt).localeCompare(toComparableDate(a.createdAt || a.sentAt)),
      ),
    [messages],
  )

  function navigate(page) {
    if (page !== 'customers') setSelectedCustomerId(null)
    setActivePage(page)
  }

  function rememberCity(city) {
    setRecentCity(city)
    localStorage.setItem('recentCity', city)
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
        customers={customers}
        messages={sortedMessages}
        onBulkDelete={deleteCustomerRecords}
        onDeleteCustomer={deleteCustomerRecord}
        onOpenCustomer={openCustomer}
        onSendMessage={sendMessageToCustomer}
        onUpdateCustomer={updateCustomerRecord}
        selectedCustomerId={selectedCustomerId}
        setSelectedCustomerId={setSelectedCustomerId}
      />
    ),
    'new-customer': (
      <NewCustomer
        customers={customers}
        onSaveCustomer={saveCustomerWorkflow}
        recentCity={recentCity}
        setRecentCity={rememberCity}
        templates={templates}
      />
    ),
    messages: <Messages customers={customers} messages={sortedMessages} templates={templates} />,
    templates: <Templates templates={templates} />,
    analytics: <Analytics customers={customers} />,
    settings: <Settings />,
  }

  return (
    <AppShell activePage={activePage} onNavigate={navigate}>
      {!isFirebaseConfigured ? (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Firebase is not configured yet. Add your Firebase web app values in `src/services/firebaseConfig.js` to load and save real customer data.
            Missing: {firebaseConfigStatus.missingKeys.join(', ')}.
          </span>
        </div>
      ) : null}
      {loadError ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
          {loadError}
        </div>
      ) : null}
      {pages[activePage] || pages.dashboard}
      <footer className="mt-8 text-center text-xs font-semibold text-[#71717A]">
        Frontend-only Vercel app. Firebase stores data, and WhatsApp opens with a prefilled api.whatsapp.com message.
      </footer>
    </AppShell>
  )
}

export default App
