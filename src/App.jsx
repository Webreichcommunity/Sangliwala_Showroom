import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { LoginScreen } from './components/auth/LoginScreen'
import { AppShell } from './components/layout/AppShell'
import { AdminUsers } from './pages/AdminUsers'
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
  addActiveSeconds,
  ensureUserProfile,
  isSuperAdminEmail,
  markUserOffline,
  markUserOnline,
  signInUser,
  signOutUser,
  subscribeUsers,
  watchAuthState,
} from './services/authService'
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
import { sendWhatsAppTemplate } from './services/whatsapp'
import { readSavedCities, saveCityOption, uniqueCities } from './utils/cityStore'
import { toComparableDate } from './utils/format'
import { readLocalCustomers, readLocalMessages, readLocalTemplates, readLocalUsers } from './utils/localDataStore'

function App() {
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured)
  const [currentUser, setCurrentUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [activePage, setActivePage] = useState('dashboard')
  const [customers, setCustomers] = useState(readLocalCustomers)
  const [messages, setMessages] = useState(readLocalMessages)
  const [templates, setTemplates] = useState(readLocalTemplates)
  const [users, setUsers] = useState(readLocalUsers)
  const [selectedCustomerId, setSelectedCustomerId] = useState(null)
  const [recentCity, setRecentCity] = useState(() => localStorage.getItem('recentCity') || '')
  const [savedCities, setSavedCities] = useState(readSavedCities)
  const [loadError, setLoadError] = useState('')

  const isSuperAdmin = Boolean(userProfile && isSuperAdminEmail(userProfile.email))

  const canAccess = useCallback((page) => {
    if (page === 'about') return true
    if (!userProfile) return false
    if (isSuperAdminEmail(userProfile.email) || userProfile.role === 'superadmin') return true
    return Array.isArray(userProfile.permissions) && userProfile.permissions.includes(page)
  }, [userProfile])

  async function login(email, password) {
    setLoadError('')
    const profile = await signInUser(email, password)
    setUserProfile(profile)
    if (profile.profileSyncError) {
      setLoadError(`Admin profile sync needs attention: ${profile.profileSyncError}`)
    }
  }

  useEffect(() => {
    if (!isFirebaseConfigured) {
      return undefined
    }

    return watchAuthState(async (user) => {
      setAuthLoading(true)
      setLoadError('')

      if (!user) {
        setCurrentUser(null)
        setUserProfile(null)
        setUsers([])
        setAuthLoading(false)
        return
      }

      try {
        const profile = await ensureUserProfile(user)
        setCurrentUser(user)
        setUserProfile(profile)
        if (profile.profileSyncError) {
          setLoadError(`Admin profile sync needs attention: ${profile.profileSyncError}`)
        }
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : 'Unable to load your user profile.')
        await signOutUser()
      } finally {
        setAuthLoading(false)
      }
    })
  }, [])

  useEffect(() => {
    if (!currentUser?.uid) return undefined

    markUserOnline(currentUser.uid).catch(() => {})

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        addActiveSeconds(currentUser.uid, 15).catch(() => {})
      }
    }, 15000)

    function handleVisibility() {
      if (document.visibilityState === 'visible') {
        markUserOnline(currentUser.uid).catch(() => {})
      } else {
        markUserOffline(currentUser.uid).catch(() => {})
      }
    }

    window.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('beforeunload', handleVisibility)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('beforeunload', handleVisibility)
      markUserOffline(currentUser.uid).catch(() => {})
    }
  }, [currentUser?.uid])

  useEffect(() => {
    if (!userProfile) return undefined

    let unsubscribeCustomers = () => {}
    let unsubscribeMessages = () => {}
    let unsubscribeTemplates = () => {}
    let unsubscribeUsers = () => {}
    let cancelled = false

    ensureFirebaseSession()
      .then(() => {
        if (cancelled) return
        unsubscribeCustomers = subscribeCustomers(setCustomers, setLoadError)
        unsubscribeMessages = subscribeMessages(setMessages, setLoadError)
        unsubscribeTemplates = subscribeTemplates(setTemplates, setLoadError)
        if (isSuperAdmin) {
          unsubscribeUsers = subscribeUsers(setUsers, setLoadError)
        }
      })
      .catch((error) => {
        setLoadError(error instanceof Error ? error.message : 'Unable to connect to live sync.')
      })

    return () => {
      cancelled = true
      unsubscribeCustomers()
      unsubscribeMessages()
      unsubscribeTemplates()
      unsubscribeUsers()
    }
  }, [isSuperAdmin, userProfile])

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
    if (!canAccess(page)) return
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
      const {
        customerId,
        sendMessage,
        whatsappTemplateName,
        ...customerPayload
      } = payload
      const existingCustomer = customerId
        ? customers.find((customer) => customer.id === customerId)
        : null
      const customer = customerId
        ? {
            ...(existingCustomer || {}),
            ...customerPayload,
            id: customerId,
            totalMessages: existingCustomer?.totalMessages || 0,
            lastMessageStatus: existingCustomer?.lastMessageStatus || 'Not Sent',
          }
        : await createCustomer(customerPayload)

      if (customerId) {
        await updateCustomer(customerId, customerPayload)
      }

      let message = null

      if (sendMessage) {
        try {
          const delivery = await sendWhatsAppTemplate({
            phone: customer.phone,
            templateName: whatsappTemplateName,
          })
          message = await createMessageLog({
            customer,
            message: delivery.message,
            templateId: '',
            status: delivery.status,
            apiResponse: delivery.data,
            apiMessageId: delivery.messageId,
            apiRecipient: delivery.mobileNumber,
            whatsappTemplateId: delivery.templateId,
            whatsappTemplateName: delivery.templateName,
            whatsappTemplateStatus: delivery.templateStatus,
            whatsappTemplateCategory: delivery.templateCategory,
          })
        } catch (error) {
          message = await createMessageLog({
            customer,
            message: 'WhatsApp API template failed.',
            templateId: '',
            status: 'Failed',
            apiError: error instanceof Error ? error.message : 'WhatsApp API send failed.',
            apiResponse: error?.details?.data || null,
            apiRecipient: error?.details?.mobileNumber || '',
            whatsappTemplateName: error?.details?.templateName || '',
          })
          throw error
        }
      }

      return { customer, message }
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
        canManageData={isSuperAdmin}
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
      />
    ),
    messages: <Messages customers={customers} messages={sortedMessages} />,
    templates: <Templates isSuperAdmin={isSuperAdmin} templates={templates} />,
    analytics: <Analytics customers={customers} messages={sortedMessages} />,
    'admin-users': (
      <AdminUsers
        customers={customers}
        messages={sortedMessages}
        users={users}
      />
    ),
    settings: <Settings />,
    about: <About />,
  }
  const visiblePage = canAccess(activePage)
    ? activePage
    : userProfile?.role === 'superadmin'
      ? 'dashboard'
      : userProfile?.permissions?.find((page) => canAccess(page)) || 'about'

  if (authLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F5F5F7] px-4 text-center">
        <div className="rounded-lg border border-[#E4E4E7] bg-white px-6 py-5 shadow-[0_18px_60px_rgba(24,24,27,.08)]">
          <p className="text-sm font-black uppercase tracking-wide text-[#71717A]">Sangliwala Showroom</p>
          <p className="mt-2 text-lg font-black text-[#18181B]">Preparing secure access...</p>
        </div>
      </main>
    )
  }

  if (!userProfile) {
    return <LoginScreen errorMessage={loadError} onLogin={login} />
  }

  return (
    <AppShell
      activePage={visiblePage}
      onLogout={async () => {
        await signOutUser()
        setCurrentUser(null)
        setUserProfile(null)
      }}
      onNavigate={navigate}
      userProfile={userProfile}
    >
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
      {canAccess(visiblePage) ? pages[visiblePage] || pages.dashboard : (
        <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
          This page is not available for your account.
        </div>
      )}
      <footer className="mt-8 flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/70 bg-white/80 px-4 py-4 text-center text-xs font-bold text-[#71717A] shadow-[0_8px_30px_rgba(0,0,0,.04)] sm:flex-row">
        <img alt="WebReich" className="h-7 w-auto object-contain" src="/brand.png" />
        <span>Developed by WebReich for Sangliwala Showroom.</span>
      </footer>
    </AppShell>
  )
}

export default App
