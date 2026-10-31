import { Building2, KeyRound, MessageCircle, ShieldCheck } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { inputClassName } from '../components/ui/Field'
import { firebaseConfigStatus, isFirebaseConfigured } from '../services/firebase'
import { appSettings } from '../services/firebaseConfig'
import {
  isWhatsAppApiConfigured,
  usesWhatsAppServerProxy,
  whatsappApiConfig,
} from '../services/whatsapp'

const settings = [
  {
    icon: Building2,
    title: 'Business Profile',
    description: 'Sangliwala Showroom customer records, messages, and reporting are grouped under one business workspace.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Data Sync',
    description: 'Customer entries and message activity are synced live for the showroom team.',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp Follow-Up',
    description: 'Staff can send the configured WhatsApp API message directly from customer entry and message screens.',
  },
  {
    icon: KeyRound,
    title: 'Admin Controls',
    description: 'Use Superadmin to move quickly between customers, messages, reports, and brand information.',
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
            <input autoComplete="off" className={inputClassName} defaultValue={appSettings.businessId} id="settings-business-id" name="businessId" readOnly />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Live Sync Status
            <input
              className={inputClassName}
              autoComplete="off"
              id="settings-live-sync-status"
              name="liveSyncStatus"
              readOnly
              value={isFirebaseConfigured ? 'Ready' : 'Needs setup'}
            />
          </label>
          <label className="grid gap-2 text-sm font-bold lg:col-span-2">
            Setup Status
            <input
              className={inputClassName}
              autoComplete="off"
              id="settings-setup-status"
              name="setupStatus"
              readOnly
              value={firebaseConfigStatus.missingKeys.length ? 'Live sync setup is incomplete' : 'Everything is ready'}
            />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            WhatsApp API Status
            <input
              className={inputClassName}
              autoComplete="off"
              id="settings-whatsapp-api-status"
              name="whatsappApiStatus"
              readOnly
              value={isWhatsAppApiConfigured ? 'Ready' : 'Needs setup'}
            />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            WhatsApp API Message
            <input autoComplete="off" className={inputClassName} id="settings-whatsapp-message" name="whatsappApiMessage" readOnly value={whatsappApiConfig.templateName} />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            WhatsApp Template ID
            <input autoComplete="off" className={inputClassName} id="settings-whatsapp-template-id" name="whatsappTemplateId" readOnly value={whatsappApiConfig.templateId} />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Template Status
            <input autoComplete="off" className={inputClassName} id="settings-template-status" name="whatsappTemplateStatus" readOnly value={`${whatsappApiConfig.templateStatus} | ${whatsappApiConfig.templateCategory}`} />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Registered Sender
            <input autoComplete="tel" className={inputClassName} id="settings-registered-sender" name="registeredSender" readOnly value={whatsappApiConfig.registeredNumber} />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            WhatsApp API Key
            <input
              className={inputClassName}
              autoComplete="off"
              id="settings-whatsapp-api-key"
              name="whatsappApiKey"
              readOnly
              value={usesWhatsAppServerProxy ? 'Server-side' : 'Missing'}
            />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Template Parameters
            <input autoComplete="off" className={inputClassName} id="settings-template-parameters" name="templateParameters" readOnly value="None" />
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
