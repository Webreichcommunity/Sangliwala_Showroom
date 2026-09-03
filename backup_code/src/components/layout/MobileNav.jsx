import { BarChart3, BadgeInfo, Home, MessageSquareText, Plus, Settings, ShieldCheck, Table2, UsersRound, X } from 'lucide-react'
import { cn } from '../../utils/classNames'

const items = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'customers', label: 'Customers', icon: UsersRound },
  { id: 'new-customer', label: 'New', icon: Plus },
  { id: 'messages', label: 'Messages', icon: MessageSquareText },
  { id: 'templates', label: 'Templates', icon: Table2 },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'about', label: 'About', icon: BadgeInfo },
  { id: 'admin-users', label: 'Admin', icon: ShieldCheck, adminOnly: true },
]

export function MobileNav({ activePage, onClose, onNavigate, open, userProfile }) {
  const permissions = userProfile?.permissions || []
  const isSuperAdmin = userProfile?.role === 'superadmin'
  const visibleItems = items.filter((item) =>
    isSuperAdmin || item.id === 'about' || (!item.adminOnly && permissions.includes(item.id)),
  )

  function navigate(page) {
    onNavigate(page)
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-40 bg-white/45 p-3 backdrop-blur-md lg:hidden">
      <aside className="flex h-full max-w-sm flex-col overflow-hidden rounded-[26px] border border-white/80 bg-white/90 shadow-[0_24px_90px_rgba(24,24,27,.18)] backdrop-blur-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/70 px-4 py-4">
          <button className="flex min-w-0 items-center gap-3 text-left" onClick={() => navigate('dashboard')} type="button">
            <img alt="Sangliwala Showroom" className="h-14 w-auto max-w-[180px] object-contain" src="/logo.PNG" />
          </button>
          <button
            className="grid h-11 w-11 place-items-center rounded-2xl border border-[#E4E4E7] bg-white text-[#71717A] shadow-sm"
            onClick={onClose}
            title="Close menu"
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="grid gap-2 overflow-y-auto p-4">
          {visibleItems.map((item) => {
            const Icon = item.icon
            const active = activePage === item.id
            return (
              <button
                aria-label={item.label}
                className={cn(
                  'flex min-h-12 items-center gap-3 rounded-2xl px-3 text-left text-sm font-medium transition',
                  active
                    ? 'bg-gradient-to-br from-[#E11D2E] via-[#C026D3] to-[#F97316] text-white shadow-lg shadow-red-900/15'
                    : 'bg-white/80 text-[#52525B] hover:bg-zinc-100 hover:text-[#18181B]',
                )}
                key={item.id}
                onClick={() => navigate(item.id)}
                title={item.label}
                type="button"
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="mt-auto border-t border-white/70 px-4 py-4 text-xs font-medium leading-5 text-[#71717A]">
          Developed by WebReich for Sangliwala Showroom.
        </div>
      </aside>
    </div>
  )
}
