import type { ReactNode } from 'react'
import { ChevronRight, X } from 'lucide-react'
import type { EntryStatus, EntryType } from './store'
import { Car, Package, UserRound, Wrench, Users } from 'lucide-react'

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ')

export function Btn({ children, onClick, variant = 'primary', className, disabled, type = 'button' }:
  { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'ghost' | 'cta' | 'danger' | 'outline'; className?: string; disabled?: boolean; type?: 'button' | 'submit' }) {
  const v = {
    primary: 'bg-brand text-white hover:opacity-95',
    cta: 'bg-cta text-ink hover:brightness-95',
    danger: 'bg-red-600 text-white',
    ghost: 'bg-transparent text-brand hover:bg-brand-soft',
    outline: 'border border-ink/20 text-ink bg-white hover:bg-page',
  }[variant]
  return <button type={type} disabled={disabled} onClick={onClick} className={cx('inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-3 text-sm font-semibold transition disabled:opacity-40', v, className)}>{children}</button>
}

export const Card = ({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) =>
  <div onClick={onClick} className={cx('rounded-2xl bg-white shadow-card', onClick && 'cursor-pointer', className)}>{children}</div>

export const Field = ({ label, children }: { label: string; children: ReactNode }) =>
  <label className="block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">{label}</span>{children}</label>

export const inputCls = 'w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15'

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  if (!open) return null
  return (
    <div className="absolute inset-0 z-40 flex items-end bg-black/40" onClick={onClose}>
      <div className="max-h-[88%] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 no-scrollbar" onClick={e => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
        {title && <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-bold">{title}</h3><button onClick={onClose} className="rounded-full p-1.5 hover:bg-page"><X size={18} /></button></div>}
        {children}
      </div>
    </div>
  )
}

export function Row({ icon, label, sub, right, onClick }: { icon: ReactNode; label: ReactNode; sub?: ReactNode; right?: ReactNode; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3.5 py-3 text-left">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-page text-ink">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{label}</span>{sub && <span className="block truncate text-xs text-muted">{sub}</span>}</span>
      {right ?? (onClick && <ChevronRight size={18} className="text-muted" />)}
    </button>
  )
}

export function Empty({ art, title, text, action }: { art: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-8 py-14 text-center">
      <div className="mb-6">{art}</div>
      <p className="font-semibold text-muted/70">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

// Simple inline illustrations (no stock art)
export const ArtBox = () => (
  <svg width="168" height="120" viewBox="0 0 168 120" fill="none">
    <ellipse cx="84" cy="110" rx="70" ry="6" fill="#F3E6DA" />
    <rect x="44" y="44" width="80" height="62" rx="6" fill="#fff" stroke="#A5A3B8" strokeWidth="2" />
    <path d="M44 44 L60 24 H140 L124 44" stroke="#A5A3B8" strokeWidth="2" fill="#FBF7F2" />
    <rect x="70" y="70" width="28" height="12" rx="3" stroke="#A5A3B8" strokeWidth="2" />
    <text x="78" y="20" fontSize="26" fill="#A5A3B8" fontWeight="700">?</text>
  </svg>
)
export const ArtCommunity = () => (
  <svg width="180" height="130" viewBox="0 0 180 130" fill="none">
    {[[30, 30, '🅿️'], [80, 10, '🏊'], [130, 40, '🧑‍🔧'], [20, 80, '₹'], [80, 70, '🧾']].map(([x, y, e], i) =>
      <g key={i}><rect x={x as number} y={y as number} width="44" height="44" rx="12" fill="#F4F4F7" stroke="#ECECF2" /><text x={(x as number) + 22} y={(y as number) + 29} fontSize="20" textAnchor="middle">{e}</text></g>)}
  </svg>
)
export const ArtOops = () => (
  <svg width="150" height="120" viewBox="0 0 150 120" fill="none">
    <path d="M20 70 C20 30 60 15 90 30 C125 45 130 90 95 100 C60 110 20 100 20 70Z" fill="#DCEFFB" stroke="#B9D6EA" />
    <circle cx="112" cy="34" r="20" fill="#F58A8A" /><rect x="110" y="22" width="4" height="15" rx="2" fill="#fff" /><circle cx="112" cy="43" r="2.5" fill="#fff" />
    <text x="62" y="82" fontSize="34" textAnchor="middle">🐈</text>
  </svg>
)

export const typeIcon = (t: EntryType, size = 18) =>
  ({ guest: <UserRound size={size} />, delivery: <Package size={size} />, cab: <Car size={size} />, help: <Users size={size} />, other: <Wrench size={size} /> })[t]
export const typeLabel: Record<EntryType, string> = { guest: 'Guest', delivery: 'Delivery', cab: 'Cab', help: 'Visiting help', other: 'Service' }

export function StatusPill({ s }: { s: EntryStatus }) {
  const m: Record<EntryStatus, [string, string]> = {
    expected: ['Pre-approved', 'bg-brand-soft text-brand'], pending: ['Waiting', 'bg-amber-100 text-amber-800'],
    approved: ['Approved', 'bg-emerald-100 text-emerald-800'], denied: ['Denied', 'bg-red-100 text-red-700'],
    left_at_gate: ['Left at gate', 'bg-sky-100 text-sky-800'], inside: ['Inside', 'bg-emerald-100 text-emerald-800'], exited: ['Exited', 'bg-page text-muted'],
  }
  return <span className={cx('rounded-full px-2.5 py-1 text-[11px] font-semibold', m[s][1])}>{m[s][0]}</span>
}

export const Avatar = ({ name, size = 40 }: { name: string; size?: number }) =>
  <span style={{ width: size, height: size, fontSize: size * 0.38 }} className="grid shrink-0 place-items-center rounded-full bg-brand font-semibold text-white">{name.split(' ').map(w => w[0]).slice(0, 2).join('')}</span>
