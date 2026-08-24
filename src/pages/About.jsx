import { Code2, Globe2, Mail, MessageCircle, Palette, Phone, ShieldCheck, Sparkles } from 'lucide-react'
import { Card } from '../components/ui/Card'

const services = [
  { icon: Code2, title: 'Custom Software', text: 'Business tools, dashboards, admin panels, and automation systems built around daily workflows.' },
  { icon: Globe2, title: 'Websites & Apps', text: 'Fast, responsive websites and web apps with clean design and practical user journeys.' },
  { icon: Palette, title: 'Brand Experience', text: 'Visual systems, product screens, landing pages, and interface polish that make brands feel premium.' },
  { icon: ShieldCheck, title: 'Support & Growth', text: 'Deployment, maintenance, feature upgrades, and long-term technical support for growing businesses.' },
]

export function About() {
  return (
    <div className="grid gap-5">
      <section className="overflow-hidden rounded-[20px] bg-zinc-900 text-white">
        <div className="grid gap-5 bg-gradient-to-br from-[#E11D2E]/85 via-[#C026D3]/35 to-[#F97316]/45 p-5 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-black uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Developed by WebReich
            </div>
            <h1 className="text-2xl font-black tracking-normal sm:text-4xl">WebReich builds modern digital systems for ambitious businesses.</h1>
            <p className="mt-3 max-w-3xl text-sm font-semibold leading-6 text-white/78">
              We design and develop websites, business software, customer management tools, automation workflows, and branded digital experiences that feel simple for teams and sharp for customers.
            </p>
          </div>
          <div className="rounded-2xl bg-white p-4">
            <img alt="WebReich" className="h-16 w-auto object-contain sm:h-20" src="/brand.png" />
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {services.map((service) => {
          const Icon = service.icon
          return (
            <Card className="p-4" key={service.title}>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-red-50 text-[#E11D2E]">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-base font-black text-[#18181B]">{service.title}</h2>
              <p className="mt-2 text-sm font-semibold leading-6 text-[#71717A]">{service.text}</p>
            </Card>
          )
        })}
      </div>

      <Card className="p-5" glass>
        <div className="grid gap-4 lg:grid-cols-[1fr_.8fr] lg:items-center">
          <div>
            <h2 className="text-xl font-black text-[#18181B]">Contact WebReich</h2>
            <p className="mt-2 text-sm font-semibold leading-6 text-[#71717A]">
              For website, app, software, dashboard, automation, and branding work, connect with the WebReich team.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <a className="flex items-center gap-3 rounded-xl border border-[#E4E4E7] bg-white px-4 py-3 text-sm font-black text-[#18181B]" href="tel:+918668722207">
              <Phone className="h-4 w-4 text-[#E11D2E]" />
              +91 86687 22207
            </a>
            <a className="flex items-center gap-3 rounded-xl border border-[#E4E4E7] bg-white px-4 py-3 text-sm font-black text-[#18181B]" href="tel:+919834153020">
              <Phone className="h-4 w-4 text-[#E11D2E]" />
              +91 98341 53020
            </a>
            <a className="flex items-center gap-3 rounded-xl border border-[#E4E4E7] bg-white px-4 py-3 text-sm font-black text-[#18181B]" href="mailto:webreichcommunity@gmail.com">
              <Mail className="h-4 w-4 text-[#E11D2E]" />
              webreichcommunity@gmail.com
            </a>
            <a className="flex items-center gap-3 rounded-xl border border-[#E4E4E7] bg-white px-4 py-3 text-sm font-black text-[#18181B]" href="https://wa.me/918668722207" rel="noreferrer" target="_blank">
              <MessageCircle className="h-4 w-4 text-[#16A34A]" />
              WhatsApp WebReich
            </a>
          </div>
        </div>
      </Card>
    </div>
  )
}
