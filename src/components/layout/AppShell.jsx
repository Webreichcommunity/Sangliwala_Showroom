import { Bell, Search } from 'lucide-react'
import { MobileNav } from './MobileNav'
import { Sidebar } from './Sidebar'

export function AppShell({ activePage, children, onNavigate }) {
  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#18181B]">
      <Sidebar activePage={activePage} onNavigate={onNavigate} />
      <main className="mx-auto min-h-screen max-w-[1520px] px-4 pb-24 pt-4 lg:pl-72 lg:pr-6">
        <header className="mb-5 flex min-h-20 items-center justify-between gap-3 rounded-[20px] border border-white/65 bg-white/80 px-4 py-3 shadow-[0_8px_30px_rgba(0,0,0,.05)] backdrop-blur-xl lg:px-5">
          <button className="flex items-center text-left lg:hidden" onClick={() => onNavigate('dashboard')} type="button">
            <img alt="Sangliwala Showroom" className="h-16 w-auto max-w-[180px] rounded-none object-contain" src="/logo.PNG" />
          </button>

          <div className="hidden min-w-0 flex-1 items-center gap-3 rounded-2xl bg-zinc-100 px-3 py-2 lg:flex">
            <Search className="h-4 w-4 text-[#71717A]" />
            <input
              className="w-full bg-transparent text-sm font-medium outline-none placeholder:text-[#71717A]"
              placeholder="Search customers, messages, templates..."
              type="search"
            />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button className="grid h-10 w-10 place-items-center rounded-xl border border-[#E4E4E7] bg-white text-[#71717A]" title="Notifications" type="button">
              <Bell className="h-4 w-4" />
            </button>
            <div className="hidden items-center gap-3 rounded-2xl border border-[#E4E4E7] bg-white px-3 py-2 sm:flex">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-zinc-900 text-xs font-black text-white">SS</span>
              <span className="grid text-left">
                <span className="text-sm font-bold">Showroom Staff</span>
                <span className="text-xs font-semibold text-[#71717A]">Akola Branch</span>
              </span>
            </div>
          </div>
        </header>

        {children}
      </main>
      <MobileNav activePage={activePage} onNavigate={onNavigate} />
    </div>
  )
}
