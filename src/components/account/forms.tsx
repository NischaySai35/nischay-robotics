// REUSE-CHECKED: address form|profile form -> WaitlistModal has the only other form, for enquiries; these two are used by the My account page and by the order window.

import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/primitives'
import { LIMITS, STATES, addressProblem, cleanPhone, showPhone } from '@/lib/account/types'
import type { Address, Customer } from '@/lib/account/types'
import type { SignedIn } from '@/lib/account/store'
import { accountStore, field, message, quiet } from '@/lib/account/ui'

export function Labelled({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline gap-2">
        <span className="text-chalk/75 shrink-0 text-[13px] font-medium whitespace-nowrap">{label}</span>
        {hint && <span className="text-chalk/40 min-w-0 truncate text-[11px]">{hint}</span>}
      </span>
      {children}
    </label>
  )
}

export const Problem = ({ children }: { children: ReactNode }) =>
  children ? (
    <p role="alert" className="text-ember mt-3 text-[13px]">
      {children}
    </p>
  ) : null

/* -- Address ------------------------------------------------------------------ */

export function AddressForm({ value, onSave, onCancel }: { value: Address; onSave: (a: Address) => Promise<void>; onCancel?: () => void }) {
  const [a, setA] = useState(value)
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof Address) => (e: { target: { value: string } }) => setA({ ...a, [k]: e.target.value })

  const save = async () => {
    const wrong = addressProblem(a)
    setProblem(wrong)
    if (wrong) return
    setBusy(true)
    try {
      await onSave(a)
    } catch (e) {
      setProblem(message(e))
    }
    setBusy(false)
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Labelled label="Name on the parcel">
        <input className={field} value={a.name} onChange={set('name')} maxLength={LIMITS.name} autoComplete="name" />
      </Labelled>
      <Labelled label="Name for this address" hint="Home, lab … optional">
        <input className={field} value={a.label} onChange={set('label')} maxLength={LIMITS.label} />
      </Labelled>
      <div className="sm:col-span-2">
        <Labelled label="House or building, street">
          <input className={field} value={a.line1} onChange={set('line1')} maxLength={LIMITS.line} autoComplete="address-line1" />
        </Labelled>
      </div>
      <div className="sm:col-span-2">
        <Labelled label="Area, landmark" hint="optional">
          <input className={field} value={a.line2} onChange={set('line2')} maxLength={LIMITS.line} autoComplete="address-line2" />
        </Labelled>
      </div>
      <Labelled label="City or town">
        <input className={field} value={a.city} onChange={set('city')} maxLength={LIMITS.city} autoComplete="address-level2" />
      </Labelled>
      <Labelled label="Pin code">
        <input className={field} value={a.pin} onChange={set('pin')} inputMode="numeric" maxLength={6} autoComplete="postal-code" />
      </Labelled>
      <Labelled label="State">
        <select className={field} value={a.state} onChange={set('state')} autoComplete="address-level1">
          <option value="">Choose</option>
          {STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Labelled>
      <Labelled label="Other phone for delivery" hint="optional">
        <input className={field} value={a.phone} onChange={set('phone')} inputMode="tel" maxLength={16} />
      </Labelled>
      <div className="sm:col-span-2">
        <Problem>{problem}</Problem>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <Button onClick={busy ? undefined : save} disabled={busy}>
            {busy ? 'Saving…' : 'Save address'}
          </Button>
          {onCancel && (
            <button type="button" className={quiet} onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/* -- Profile ------------------------------------------------------------------ */

export function ProfileForm({
  user, customer, onSaved, onCancel,
}: { user: SignedIn; customer: Customer | null; onSaved: (c: Customer) => void; onCancel?: () => void }) {
  const [name, setName] = useState(customer?.name ?? user.name)
  const [phone, setPhone] = useState(customer ? showPhone(customer.phone).replace('+91 ', '') : '')
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const save = async () => {
    const clean = cleanPhone(phone)
    if (!name.trim()) return setProblem('Write your name.')
    if (!clean) return setProblem('Write your 10-digit mobile number.')
    setProblem(null)
    setBusy(true)
    const next: Customer = { name: name.trim(), email: user.email, phone: clean, addresses: customer?.addresses ?? [] }
    try {
      await (await accountStore()).saveCustomer(user, next, customer)
      onSaved(next)
    } catch (e) {
      setProblem(message(e))
    }
    setBusy(false)
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Labelled label="Your name">
        <input className={field} value={name} onChange={(e) => setName(e.target.value)} maxLength={LIMITS.name} autoComplete="name" />
      </Labelled>
      <Labelled label="Mobile number" hint="on WhatsApp">
        <div className="flex items-center gap-2">
          <span className="text-chalk/55 text-sm">+91</span>
          <input className={field} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" maxLength={14} autoComplete="tel-national" />
        </div>
      </Labelled>
      <div className="sm:col-span-2">
        <p className="text-chalk/45 text-[12px]">One mobile number can have one account. We use it only for your orders.</p>
        <Problem>{problem}</Problem>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <Button onClick={busy ? undefined : save} disabled={busy}>
            {busy ? 'Saving…' : customer ? 'Save' : 'Create my account'}
          </Button>
          {onCancel && (
            <button type="button" className={quiet} onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
