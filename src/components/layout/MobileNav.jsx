import { Home, MessageSquareText, Plus, Settings, UsersRound } from 'lucide-react'
import { cn } from '../../utils/classNames'

const items = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'customers', label: 'Customers', icon: UsersRound },
  { id: 'new-customer', label: 'New', icon: Plus, primary: true },
  { id: 'messages', label: 'Messages', icon: MessageSquareText },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export function MobileNav({ activePage, onNavigate }) {
  return (
    <nav className="fixed inset-x-3 bottom-3 z-30 flex h-16 items-center justify-around rounded-[20px] border border-white/65 bg-white/90 px-2 shadow-[0_8px_30px_rgba(0,0,0,.08)] backdrop-blur-xl lg:hidden">
      {items.map((item) => {
        const Icon = item.icon
        const active = activePage === item.id
        return (
          <button
            aria-label={item.label}
            className={cn(
              'grid min-w-12 place-items-center gap-1 rounded-2xl px-2 py-1 text-[11px] font-bold transition',
              item.primary
                ? 'h-12 w-12 rounded-full bg-[#E11D2E] text-white shadow-lg shadow-red-900/20'
                : active
                  ? 'text-[#E11D2E]'
                  : 'text-[#71717A]',
            )}
            key={item.id}
            onClick={() => onNavigate(item.id)}
            title={item.label}
            type="button"
          >
            <Icon className={item.primary ? 'h-6 w-6' : 'h-5 w-5'} />
            {item.primary ? null : <span>{item.label}</span>}
          </button>
        )
      })}
    </nav>
  )
}
