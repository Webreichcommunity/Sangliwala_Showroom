import { useMemo, useState } from 'react'
import { Activity, Clock3, Edit3, KeyRound, Mail, Plus, Save, ShieldCheck, Trash2, UserRoundCheck, UsersRound } from 'lucide-react'
import { KpiCard } from '../components/dashboard/KpiCard'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field, inputClassName } from '../components/ui/Field'
import { pageAccessOptions } from '../data/appConfig'
import {
  STAFF_USER_LIMIT,
  createManagedUser,
  deleteManagedUser,
  sendManagedUserPasswordReset,
  updateManagedUser,
} from '../services/authService'
import { cn } from '../utils/classNames'
import { formatDisplayDate } from '../utils/format'

const emptyUserForm = {
  name: '',
  email: '',
  password: '',
  permissions: ['dashboard', 'new-customer', 'customers', 'about'],
}

function toDate(value) {
  if (!value) return null
  const rawValue = typeof value?.toDate === 'function' ? value.toDate() : value
  const date = rawValue instanceof Date ? rawValue : new Date(rawValue)
  return Number.isNaN(date.getTime()) ? null : date
}

function isSameDay(date, today) {
  return date
    && date.getFullYear() === today.getFullYear()
    && date.getMonth() === today.getMonth()
    && date.getDate() === today.getDate()
}

function withinDays(date, days) {
  if (!date) return false
  const today = new Date()
  const start = new Date(today)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - (days - 1))
  return date >= start && date <= today
}

function formatDuration(seconds = 0) {
  const totalMinutes = Math.floor(Number(seconds || 0) / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours <= 0) return `${minutes}m`
  return `${hours}h ${minutes}m`
}

function isOnlineNow(user) {
  const lastActive = toDate(user.lastActiveAt)
  if (!user.isOnline || !lastActive) return false
  return Date.now() - lastActive.getTime() <= 125000
}

function buildUserStats(user, customers, messages) {
  const today = new Date()
  const userCustomers = customers.filter((customer) => customer.createdBy === user.uid)
  const userMessages = messages.filter((message) => message.createdBy === user.uid)

  return {
    totalCustomers: userCustomers.length,
    todayCustomers: userCustomers.filter((customer) => isSameDay(toDate(customer.createdAt || customer.purchaseDate), today)).length,
    weekCustomers: userCustomers.filter((customer) => withinDays(toDate(customer.createdAt || customer.purchaseDate), 7)).length,
    monthCustomers: userCustomers.filter((customer) => withinDays(toDate(customer.createdAt || customer.purchaseDate), 30)).length,
    totalMessages: userMessages.length,
  }
}

export function AdminUsers({ customers = [], messages = [], users = [] }) {
  const [form, setForm] = useState(emptyUserForm)
  const [editingUser, setEditingUser] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)

  const staffUsers = users.filter((user) => user.role !== 'superadmin')
  const activeStaffUsers = staffUsers.filter((user) => user.active)
  const activeUsers = users.filter((user) => user.active && isOnlineNow(user))
  const totalFilledToday = users.reduce((total, user) => total + buildUserStats(user, customers, messages).todayCustomers, 0)

  const userRows = useMemo(
    () => users.map((user) => ({ ...user, stats: buildUserStats(user, customers, messages), onlineNow: isOnlineNow(user) })),
    [customers, messages, users],
  )

  function togglePermission(pageId, target = 'create') {
    const setter = target === 'edit' ? setEditingUser : setForm
    setter((current) => {
      const permissions = current.permissions || []
      return {
        ...current,
        permissions: permissions.includes(pageId)
          ? permissions.filter((item) => item !== pageId)
          : [...permissions, pageId],
      }
    })
  }

  async function createUser(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (activeStaffUsers.length >= STAFF_USER_LIMIT) {
      setError(`Only ${STAFF_USER_LIMIT} active staff users can be created.`)
      return
    }

    setSaving(true)
    try {
      await createManagedUser(form)
      setForm(emptyUserForm)
      setNotice('User created successfully.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create user.')
    } finally {
      setSaving(false)
    }
  }

  async function saveEdit(event) {
    event.preventDefault()
    if (!editingUser) return
    setError('')
    setNotice('')

    const savedUser = users.find((user) => user.uid === editingUser.uid)
    if (!savedUser?.active && editingUser.active && activeStaffUsers.length >= STAFF_USER_LIMIT) {
      setError(`Only ${STAFF_USER_LIMIT} active staff users can be created.`)
      return
    }

    setSaving(true)
    try {
      await updateManagedUser(editingUser.uid, editingUser)
      setEditingUser(null)
      setNotice('User access updated.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user.')
    } finally {
      setSaving(false)
    }
  }

  async function removeUser(user) {
    if (!window.confirm(`Delete ${user.name || user.email}? This will block app access for this user.`)) return
    setError('')
    setNotice('')
    try {
      await deleteManagedUser(user.uid)
      setNotice('User deleted and access blocked.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete user.')
    }
  }

  async function resetPassword(email) {
    setError('')
    setNotice('')
    try {
      await sendManagedUserPasswordReset(email)
      setNotice(`Password reset email sent to ${email}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send password reset.')
    }
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-normal text-[#18181B]">Admin Panel</h1>
          <p className="mt-1 text-sm font-semibold text-[#71717A]">Create staff users, assign page access, and review activity.</p>
        </div>
        <span className="rounded-full border border-[#E4E4E7] bg-white px-4 py-2 text-sm font-black text-[#18181B]">
          {activeStaffUsers.length}/{STAFF_USER_LIMIT} active staff users
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard accent="zinc" icon={UsersRound} note="active staff accounts" title="Staff Users" value={activeStaffUsers.length} />
        <KpiCard accent="green" icon={Activity} note="online in last 2 minutes" title="Active Now" value={activeUsers.length} />
        <KpiCard icon={UserRoundCheck} note="numbers filled today" title="Today" value={totalFilledToday} />
        <KpiCard accent="amber" icon={Clock3} note="all tracked sessions" title="Time Spent" value={formatDuration(users.reduce((total, user) => total + Number(user.totalSeconds || 0), 0))} />
      </div>

      {error ? <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-[#B91C1C]">{error}</p> : null}
      {notice ? <p className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm font-bold text-[#15803D]">{notice}</p> : null}

      <Card className="p-4 sm:p-5" glass>
        <form className="grid gap-4" onSubmit={createUser}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-[#18181B]">Create User</h2>
              <p className="mt-1 text-sm font-semibold text-[#71717A]">Staff users can access only the selected pages.</p>
            </div>
            <Button disabled={saving || activeStaffUsers.length >= STAFF_USER_LIMIT} type="submit">
              <Plus className="h-4 w-4" />
              {saving ? 'Creating...' : 'Create User'}
            </Button>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Name">
              <input autoComplete="name" className={inputClassName} id="admin-user-name" name="adminUserName" onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Staff name" value={form.name} />
            </Field>
            <Field label="Email">
              <input autoComplete="email" className={inputClassName} id="admin-user-email" name="adminUserEmail" onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} placeholder="staff@example.com" type="email" value={form.email} />
            </Field>
            <Field label="Password">
              <input autoComplete="new-password" className={inputClassName} id="admin-user-password" name="adminUserPassword" onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} placeholder="Minimum 6 characters" type="password" value={form.password} />
            </Field>
          </div>

          <div className="grid gap-2">
            <p className="text-sm font-black text-[#18181B]">Page Access</p>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {pageAccessOptions.map((page) => (
                <label className="flex min-h-11 items-center gap-3 rounded-xl border border-[#E4E4E7] bg-white px-3 text-sm font-bold text-[#18181B]" key={page.id}>
                  <input
                    checked={page.id === 'about' || form.permissions.includes(page.id)}
                    className="h-4 w-4 accent-[#E11D2E]"
                    disabled={page.id === 'about'}
                    name={`adminUserPermission-${page.id}`}
                    onChange={() => togglePermission(page.id)}
                    type="checkbox"
                  />
                  {page.label}
                </label>
              ))}
            </div>
          </div>
        </form>
      </Card>

      {editingUser ? (
        <Card className="p-4 sm:p-5" glass>
          <form className="grid gap-4" onSubmit={saveEdit}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-black text-[#18181B]">Edit User Access</h2>
              <Button onClick={() => setEditingUser(null)} variant="ghost">Cancel</Button>
            </div>
            <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
              <Field label="Name">
                <input autoComplete="name" className={inputClassName} id="edit-user-name" name="editUserName" onChange={(event) => setEditingUser((current) => ({ ...current, name: event.target.value }))} value={editingUser.name || ''} />
              </Field>
              <label className="flex h-11 items-center gap-3 rounded-xl border border-[#E4E4E7] bg-white px-3 text-sm font-bold">
                <input checked={Boolean(editingUser.active)} className="h-4 w-4 accent-[#E11D2E]" name="editUserActive" onChange={(event) => setEditingUser((current) => ({ ...current, active: event.target.checked }))} type="checkbox" />
                Active
              </label>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {pageAccessOptions.map((page) => (
                <label className="flex min-h-11 items-center gap-3 rounded-xl border border-[#E4E4E7] bg-white px-3 text-sm font-bold text-[#18181B]" key={page.id}>
                  <input
                    checked={page.id === 'about' || (editingUser.permissions || []).includes(page.id)}
                    className="h-4 w-4 accent-[#E11D2E]"
                    disabled={page.id === 'about'}
                    name={`editUserPermission-${page.id}`}
                    onChange={() => togglePermission(page.id, 'edit')}
                    type="checkbox"
                  />
                  {page.label}
                </label>
              ))}
            </div>
            <Button className="w-fit" disabled={saving} type="submit">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <div className="hidden grid-cols-[1.2fr_1fr_.75fr_.75fr_.75fr_.75fr_.8fr] gap-3 border-b border-[#E4E4E7] bg-zinc-50 px-4 py-3 text-xs font-black uppercase tracking-wide text-[#71717A] lg:grid">
          <span>User</span>
          <span>Status</span>
          <span>Today</span>
          <span>Week</span>
          <span>Month</span>
          <span>Time</span>
          <span />
        </div>
        <div className="divide-y divide-[#E4E4E7]">
          {userRows.map((user) => (
            <div className="grid gap-3 bg-white px-4 py-4 lg:grid-cols-[1.2fr_1fr_.75fr_.75fr_.75fr_.75fr_.8fr] lg:items-center" key={user.uid}>
              <div className="min-w-0">
                <p className="truncate font-black text-[#18181B]">{user.name || user.email}</p>
                <p className="mt-1 flex items-center gap-2 truncate text-sm font-semibold text-[#71717A]">
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  {user.email}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn('rounded-full px-3 py-1 text-xs font-black', user.onlineNow ? 'bg-green-50 text-[#15803D]' : 'bg-zinc-100 text-[#71717A]')}>
                  {user.onlineNow ? 'Active Now' : 'Offline'}
                </span>
                <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-black capitalize text-[#B91C1C]">
                  {user.role}
                </span>
              </div>
              <span className="text-sm font-black text-[#18181B]">{user.stats.todayCustomers}</span>
              <span className="text-sm font-black text-[#18181B]">{user.stats.weekCustomers}</span>
              <span className="text-sm font-black text-[#18181B]">{user.stats.monthCustomers}</span>
              <span className="text-sm font-black text-[#18181B]">{formatDuration(user.totalSeconds)}</span>
              <div className="flex flex-wrap justify-start gap-1 lg:justify-end">
                {user.role === 'superadmin' ? (
                  <span className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-zinc-100 px-3 text-xs font-black text-[#71717A]">
                    <ShieldCheck className="h-4 w-4" />
                    Full Access
                  </span>
                ) : (
                  <>
                    <button className="grid h-9 w-9 place-items-center rounded-lg text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]" onClick={() => setEditingUser(user)} title="Edit user" type="button">
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button className="grid h-9 w-9 place-items-center rounded-lg text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]" onClick={() => resetPassword(user.email)} title="Send password reset" type="button">
                      <KeyRound className="h-4 w-4" />
                    </button>
                    <button className="grid h-9 w-9 place-items-center rounded-lg text-[#DC2626] hover:bg-red-50" onClick={() => removeUser(user)} title="Delete user" type="button">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
              <div className="text-xs font-semibold text-[#71717A] lg:col-span-7">
                Last active: {formatDisplayDate(user.lastActiveAt)} | Total filled: {user.stats.totalCustomers} | WhatsApp actions: {user.stats.totalMessages}
              </div>
            </div>
          ))}
          {!userRows.length ? (
            <p className="px-5 py-8 text-sm font-semibold text-[#71717A]">User activity appears after accounts are created.</p>
          ) : null}
        </div>
      </Card>
    </div>
  )
}
