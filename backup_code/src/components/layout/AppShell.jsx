import { Bell, Download, Menu } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MobileNav } from './MobileNav'
import { Sidebar } from './Sidebar'

export function AppShell({ activePage, children, onLogout, onNavigate, userProfile }) {
  const [installPrompt, setInstallPrompt] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    function handleBeforeInstallPrompt(event) {
      event.preventDefault()
      setInstallPrompt(event)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  }, [activePage])

  async function installApp() {
    if (!installPrompt) return
    installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#18181B]">
      <Sidebar activePage={activePage} onLogout={onLogout} onNavigate={onNavigate} userProfile={userProfile} />
      <MobileNav activePage={activePage} onClose={() => setMobileMenuOpen(false)} onNavigate={onNavigate} open={mobileMenuOpen} userProfile={userProfile} />
      <main className="mx-auto min-h-screen max-w-[1520px] px-3 pb-8 pt-3 sm:px-4 lg:pl-72 lg:pr-6">
        <header className="mb-5 flex min-h-20 items-center justify-between gap-3 rounded-[22px] border border-white/70 bg-white/78 px-3 py-3 text-[#18181B] shadow-[0_14px_44px_rgba(24,24,27,.08)] backdrop-blur-2xl lg:px-5">
          <button
            className="grid h-11 w-11 place-items-center rounded-2xl border border-[#E4E4E7] bg-white/80 text-[#18181B] shadow-sm lg:hidden"
            onClick={() => setMobileMenuOpen(true)}
            title="Open menu"
            type="button"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button className="flex min-w-0 items-center text-left lg:hidden" onClick={() => onNavigate('dashboard')} type="button">
            <img alt="Sangliwala Showroom" className="h-14 w-auto max-w-[170px] object-contain" src="/logo.PNG" />
          </button>

          <div className="hidden lg:block">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#71717A]">Sangliwala Showroom</p>
            <p className="text-lg font-semibold">Customer Management</p>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {installPrompt ? (
              <button
                className="flex h-10 items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white/80 px-3 text-sm font-medium text-[#18181B]"
                onClick={installApp}
                type="button"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            ) : null}
            <button className="grid h-10 w-10 place-items-center rounded-xl border border-[#E4E4E7] bg-white/80 text-[#71717A]" title="Notifications" type="button">
              <Bell className="h-4 w-4" />
            </button>
            <div className="hidden items-center gap-3 rounded-2xl border border-[#E4E4E7] bg-white/80 px-3 py-2 text-[#18181B] sm:flex">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-[#E11D2E] via-[#C026D3] to-[#F97316] text-xs font-semibold text-white">SS</span>
              <span className="grid text-left">
                <span className="text-sm font-medium">{userProfile?.name || 'Showroom User'}</span>
                <span className="text-xs font-medium capitalize text-[#71717A]">{userProfile?.role || 'staff'}</span>
              </span>
            </div>
          </div>
        </header>

        {children}
      </main>
    </div>
  )
}
