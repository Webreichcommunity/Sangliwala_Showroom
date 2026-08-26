import {
  BarChart3,
  BadgeInfo,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  MessageSquareText,
  Plus,
  Settings,
  Table2,
  UsersRound,
} from 'lucide-react'
import { cn } from '../../utils/classNames'

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'customers', label: 'Customers', icon: UsersRound },
  { id: 'new-customer', label: 'New Customer', icon: Plus },
  { id: 'messages', label: 'Messages', icon: MessageSquareText },
  { id: 'templates', label: 'Templates', icon: Table2 },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'about', label: 'About WebReich', icon: BadgeInfo },
  { id: 'admin-users', label: 'Admin Panel', icon: ShieldCheck, adminOnly: true },
]

export function Sidebar({ activePage, onLogout, onNavigate, userProfile }) {
  const permissions = userProfile?.permissions || []
  const isSuperAdmin = userProfile?.role === 'superadmin'
  const visibleItems = navItems.filter((item) =>
    isSuperAdmin || item.id === 'about' || (!item.adminOnly && permissions.includes(item.id)),
  )

  async function logout() {
    await onLogout()
  }

  return (
    <aside className="fixed inset-y-4 left-4 z-20 hidden w-64 rounded-[20px] border border-white/65 bg-white/80 p-4 shadow-[0_8px_30px_rgba(0,0,0,.05)] backdrop-blur-xl lg:flex lg:flex-col">
      <button
        className="mb-7 flex items-center rounded-2xl px-2 py-1.5 text-left"
        onClick={() => onNavigate('dashboard')}
        type="button"
      >
        <img alt="Sangliwala Showroom" className="h-20 w-auto max-w-[200px] rounded-none object-contain" src="/logo.PNG" />
      </button>

      <nav className="grid gap-1">
        {visibleItems.map((item) => {
          const Icon = item.icon
          const active = activePage === item.id
          return (
            <button
              className={cn(
                'flex h-11 items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition',
                active
                  ? 'bg-[#E11D2E] text-white shadow-sm shadow-red-900/10'
                  : 'text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]',
              )}
              key={item.id}
              onClick={() => onNavigate(item.id)}
              type="button"
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="mt-auto border-t border-[#E4E4E7] pt-4">
        {isSuperAdmin || permissions.includes('settings') ? (
          <button
            className={cn(
              'flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition',
              activePage === 'settings'
                ? 'bg-[#E11D2E] text-white'
                : 'text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]',
            )}
            onClick={() => onNavigate('settings')}
            type="button"
          >
            <Settings className="h-4 w-4" />
            Settings
          </button>
        ) : null}
        <button
          className="mt-1 flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#71717A] transition hover:bg-zinc-100 hover:text-[#18181B]"
          onClick={logout}
          type="button"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </aside>
  )
}
