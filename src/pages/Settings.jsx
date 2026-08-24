import { Building2, KeyRound, MessageCircle, ShieldCheck } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { inputClassName } from '../components/ui/Field'
import { firebaseConfigStatus, isFirebaseConfigured } from '../services/firebase'
import { appSettings } from '../services/firebaseConfig'

const settings = [
  {
    icon: Building2,
    title: 'Business Profile',
    description: 'Sangliwala Showroom customer records, messages, templates, and reporting are grouped under one business workspace.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Data Sync',
    description: 'Customer entries and template changes are synced live for the showroom team.',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp Follow-Up',
    description: 'Staff can open WhatsApp with customer details or saved templates already filled.',
  },
  {
    icon: KeyRound,
    title: 'Admin Controls',
    description: 'Use Superadmin to move quickly between customers, messages, templates, reports, and brand information.',
  },
]

export function Settings() {
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-black tracking-normal text-[#18181B]">Settings</h1>
        <p className="mt-1 text-sm font-semibold text-[#71717A]">Workspace status and business preferences for the showroom team.</p>
      </div>

      <Card className="p-5" glass>
        <div className="grid gap-4 lg:grid-cols-2">
          <label className="grid gap-2 text-sm font-bold">
            Business ID
            <input className={inputClassName} defaultValue={appSettings.businessId} readOnly />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Live Sync Status
            <input
              className={inputClassName}
              readOnly
              value={isFirebaseConfigured ? 'Ready' : 'Needs setup'}
            />
          </label>
          <label className="grid gap-2 text-sm font-bold lg:col-span-2">
            Setup Status
            <input
              className={inputClassName}
              readOnly
              value={firebaseConfigStatus.missingKeys.length ? 'Live sync setup is incomplete' : 'Everything is ready'}
            />
          </label>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {settings.map((item) => {
          const Icon = item.icon
          return (
            <Card className="p-5" key={item.title}>
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-zinc-100 text-zinc-700">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-black text-[#18181B]">{item.title}</h2>
                  <p className="mt-2 text-sm font-semibold leading-6 text-[#71717A]">{item.description}</p>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
