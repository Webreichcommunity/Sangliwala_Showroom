import { AlertTriangle, ArrowRight, LockKeyhole, Mail, ShieldCheck, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../ui/Button'
import { SUPERADMIN_EMAIL } from '../../services/authService'

const loginLogoUrl = '/sangliwala.JPEG'

export function LoginScreen({ errorMessage = '', onLogin }) {
  const [email, setEmail] = useState(SUPERADMIN_EMAIL)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const visibleError = error || errorMessage
  const needsFirebaseSetup = visibleError.includes('Enable Email/Password sign-in')
  const needsAdminAccount = visibleError.includes('Admin account is not ready')

  async function submit(event) {
    event.preventDefault()

    if (!email.trim() || !password) {
      setError('Email and password are required.')
      return
    }

    setError('')
    setLoading(true)
    try {
      await onLogin(email, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to login.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#F5F5F7] px-4 py-6 text-[#18181B]">
      
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-6xl overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_24px_90px_rgba(24,24,27,.14)] lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative flex min-h-[420px] flex-col justify-end overflow-hidden bg-[#111111] p-6 text-white sm:p-8 lg:min-h-full lg:p-10">
          <img
            alt="Sangliwala Showroom"
            className="absolute inset-0 h-full w-full object-cover"
            src={loginLogoUrl}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/64 to-black/26" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(225,29,46,.32),transparent_32%),radial-gradient(circle_at_70%_72%,rgba(249,115,22,.24),transparent_30%)]" />
          <div className="relative max-w-lg pb-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-black uppercase tracking-wide text-white/82">
              <ShieldCheck className="h-4 w-4" />
              Secure Showroom Access
            </span>
            <h1 className="mt-5 text-4xl font-black tracking-normal sm:text-5xl">Sangliwala Showroom</h1>
            <p className="mt-4 max-w-md text-base font-semibold leading-7 text-white/76">
              Customer entries, WhatsApp follow-ups, staff access, and live analytics in one polished workspace.
            </p>
          </div>
        </section>

        <section className="flex min-h-[560px] flex-col justify-between p-5 sm:p-8 lg:min-h-full lg:p-10">
          <div />
          <div className="mx-auto w-full max-w-md">
            <div className="mb-8">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-[#E11D2E]">
                <Sparkles className="h-5 w-5" />
              </span>
              <h2 className="mt-5 text-3xl font-black tracking-normal">Welcome back</h2>
              <p className="mt-2 text-sm font-semibold text-[#71717A]">Login with your assigned Firebase account.</p>
            </div>

            <form className="grid gap-4" onSubmit={submit}>
              <label className="grid gap-2 text-sm font-bold">
                Email
                <span className="flex items-center gap-3 rounded-xl border border-[#E4E4E7] bg-zinc-50 px-3 transition focus-within:border-[#E11D2E] focus-within:ring-4 focus-within:ring-red-100">
                  <Mail className="h-4 w-4 text-[#71717A]" />
                  <input
                    autoComplete="email"
                    className="h-12 w-full bg-transparent text-base font-semibold outline-none"
                    id="login-email"
                    name="email"
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="name@example.com"
                    type="email"
                    value={email}
                  />
                </span>
              </label>

              <label className="grid gap-2 text-sm font-bold">
                Password
                <span className="flex items-center gap-3 rounded-xl border border-[#E4E4E7] bg-zinc-50 px-3 transition focus-within:border-[#E11D2E] focus-within:ring-4 focus-within:ring-red-100">
                  <LockKeyhole className="h-4 w-4 text-[#71717A]" />
                  <input
                    autoComplete="current-password"
                    className="h-12 w-full bg-transparent text-base font-semibold outline-none"
                    id="login-password"
                    name="password"
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter password"
                    type="password"
                    value={password}
                  />
                </span>
              </label>

              <ErrorBox needsAdminAccount={needsAdminAccount} needsFirebaseSetup={needsFirebaseSetup} visibleError={visibleError} />

              <Button className="min-h-12 w-full" disabled={loading} type="submit">
                {loading ? 'Checking...' : 'Open Dashboard'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </div>

          <div className="mx-auto mt-8 w-full max-w-md border-t border-[#E4E4E7] pt-5">
            <div className="flex flex-col gap-3 rounded-2xl bg-zinc-50 px-4 py-4 sm:flex-row sm:items-center">
              <img alt="WebReich" className="h-9 w-auto object-contain" src="/brand.png" />
              <div className="min-w-0">
                <p className="text-sm font-black text-[#18181B]">Developed by WebReich</p>
                <p className="mt-1 text-xs font-semibold leading-5 text-[#71717A]">
                  Custom software, secure dashboards, and business automation for Sangliwala Showroom.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

function ErrorBox({ needsAdminAccount, needsFirebaseSetup, visibleError }) {
  if (!visibleError) return null

  return (
    <div className="rounded-xl border border-red-100 bg-red-50 px-3 py-3 text-sm font-bold text-[#B91C1C]">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{visibleError}</span>
      </div>
      {needsFirebaseSetup ? (
        <ol className="mt-3 grid list-decimal gap-1 pl-5 text-xs font-semibold leading-5 text-[#7F1D1D]">
          <li>Open Firebase Console for this project.</li>
          <li>Go to Authentication, then Sign-in method.</li>
          <li>Enable Email/Password provider and save.</li>
          <li>Come back here and login again.</li>
        </ol>
      ) : null}
      {needsAdminAccount ? (
        <ol className="mt-3 grid list-decimal gap-1 pl-5 text-xs font-semibold leading-5 text-[#7F1D1D]">
          <li>Open Firebase Console, then Authentication.</li>
          <li>Create or update user sangliwala@gmail.com.</li>
          <li>Set the admin password to admin123.</li>
          <li>Refresh this app and login again.</li>
        </ol>
      ) : null}
    </div>
  )
}
