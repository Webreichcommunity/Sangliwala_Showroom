import { KeyRound, MessageCircle, ShieldCheck, Store } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { inputClassName } from '../components/ui/Field'
import { firebaseConfigStatus, isFirebaseConfigured } from '../services/firebase'
import { appSettings } from '../services/firebaseConfig'

const settings = [
  {
    icon: Store,
    title: 'Business Profile',
    description: 'Edit src/services/firebaseConfig.js to set businessId and businessName.',
  },
  {
    icon: ShieldCheck,
    title: 'Firebase Client SDK',
    description: 'React signs in anonymously and connects directly to Firestore.',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp Click-to-Chat',
    description: 'The app opens api.whatsapp.com/send with a prefilled message.',
  },
  {
    icon: KeyRound,
    title: 'Firestore Rules',
    description: 'Enable Anonymous Auth and publish the included firestore.rules file.',
  },
]

export function Settings() {
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-black tracking-normal text-[#18181B]">Settings</h1>
        <p className="mt-1 text-sm font-semibold text-[#71717A]">Frontend-only setup for Vercel, Firebase, and WhatsApp click-to-chat.</p>
      </div>

      <Card className="p-5" glass>
        <div className="grid gap-4 lg:grid-cols-2">
          <label className="grid gap-2 text-sm font-bold">
            Business ID
            <input className={inputClassName} defaultValue={appSettings.businessId} readOnly />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Firebase Status
            <input
              className={inputClassName}
              readOnly
              value={isFirebaseConfigured ? 'Configured' : 'Missing config file values'}
            />
          </label>
          <label className="grid gap-2 text-sm font-bold lg:col-span-2">
            Missing Firebase Keys
            <input
              className={inputClassName}
              readOnly
              value={firebaseConfigStatus.missingKeys.length ? firebaseConfigStatus.missingKeys.join(', ') : 'None'}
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
