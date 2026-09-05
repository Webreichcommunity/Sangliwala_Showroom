import { Building2, KeyRound, MessageCircle, ShieldCheck } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { inputClassName } from '../components/ui/Field'
import { firebaseConfigStatus, isFirebaseConfigured } from '../services/firebase'
import { appSettings } from '../services/firebaseConfig'
import {
  approvedWhatsappTemplates,
  isWhatsAppApiConfigured,
  usesWhatsAppServerProxy,
  whatsappApiConfig,
} from '../services/whatsapp'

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
    description: 'Staff can send the approved WhatsApp template directly from customer entry and message screens.',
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
          <label className="grid gap-2 text-sm font-bold">
            WhatsApp API Status
            <input
              className={inputClassName}
              readOnly
              value={isWhatsAppApiConfigured ? 'Ready' : 'Needs setup'}
            />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Default WhatsApp Template
            <input className={inputClassName} readOnly value={whatsappApiConfig.templateName} />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            WhatsApp API Key
            <input
              className={inputClassName}
              readOnly
              value={usesWhatsAppServerProxy ? 'Server-side' : whatsappApiConfig.apiKey ? 'Configured' : 'Missing'}
            />
          </label>
          <div className="grid gap-3 lg:col-span-2">
            <p className="text-sm font-bold text-[#18181B]">Approved API Templates</p>
            <div className="grid gap-3 md:grid-cols-2">
              {approvedWhatsappTemplates.map((template) => (
                <div className="rounded-lg border border-[#E4E4E7] bg-white/90 p-4" key={template.id}>
                  <p className="text-base font-black text-[#18181B]">{template.name}</p>
                  <p className="mt-1 text-xs font-semibold text-[#71717A]">
                    ID: {template.id} | Language: {template.language}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#71717A]">
                    Status: {template.status} | Category: {template.category}
                  </p>
                  <p className="mt-3 text-sm font-medium leading-6 text-[#18181B]">{template.content}</p>
                </div>
              ))}
            </div>
          </div>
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
