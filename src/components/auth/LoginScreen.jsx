import { LockKeyhole, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../ui/Button'

export function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    if (username.trim() && password === 'admin123') {
      localStorage.setItem('sangliwalaLoggedIn', 'true')
      onLogin()
      return
    }
    setError('Enter correct username and password.')
  }

  return (
    <main className="grid min-h-screen place-items-center bg-zinc-950 px-4 py-8 text-white">
      <form className="w-full max-w-md overflow-hidden rounded-[24px] bg-white text-[#18181B] shadow-[0_24px_90px_rgba(0,0,0,.32)]" onSubmit={submit}>
        <div className="bg-gradient-to-br from-[#E11D2E] via-[#C026D3] to-[#F97316] p-6 text-white">
          {/* <img alt="Sangliwala Showroom" className="h-16 w-auto object-contain" src="/logo.PNG" /> */}
          <h1 className="mt-6 text-2xl font-black tracking-normal">Sangliwala Showroom</h1>
          <h1 className="mt-1 text-3xl font-black tracking-normal">Welcome Back</h1>
          <p className="mt-2 text-sm font-semibold text-white/80">Login to manage customers, templates, and showroom follow-ups.</p>
        </div>

        <div className="grid gap-4 p-5 sm:p-6">
          <label className="grid gap-2 text-sm font-bold">
            Username
            <span className="flex items-center gap-3 rounded-xl border border-[#E4E4E7] bg-zinc-50 px-3">
              <UserRound className="h-4 w-4 text-[#71717A]" />
              <input
                className="h-12 w-full bg-transparent text-base font-semibold outline-none"
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Enter username"
                value={username}
              />
            </span>
          </label>

          <label className="grid gap-2 text-sm font-bold">
            Password
            <span className="flex items-center gap-3 rounded-xl border border-[#E4E4E7] bg-zinc-50 px-3">
              <LockKeyhole className="h-4 w-4 text-[#71717A]" />
              <input
                className="h-12 w-full bg-transparent text-base font-semibold outline-none"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter password"
                type="password"
                value={password}
              />
            </span>
          </label>

          {error ? <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-[#B91C1C]">{error}</p> : null}

          <Button className="w-full" type="submit">Open App</Button>
        </div>
      </form>
    </main>
  )
}
