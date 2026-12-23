import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft, BellRing, Building2, Check, ChevronDown, ChevronRight, CircleHelp, CircleUser, ClipboardList,
  House, LogOut, Megaphone, Phone, Pin, Plus, RefreshCw, Share2, ShieldAlert, Siren, Store, UserPlus, Users, Ticket,
} from 'lucide-react'
import { APP_NAME, SOCIETY, actions, dayKey, flatLabel, fmtDay, fmtTime, resetDemo, useDB, type DB, type Entry, type EntryType, type Resident } from './store'
import { ArtBox, ArtCommunity, Avatar, Btn, Card, Empty, Field, Row, Sheet, StatusPill, cx, inputCls, typeIcon, typeLabel } from './ui'
import { Shop } from './shop'

export type Me = { phone: string; activeId?: string } | null

export function Logo({ light = false, size = 22 }: { light?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <rect x="2" y="2" width="20" height="20" rx="6" fill={light ? '#fff' : 'var(--brand)'} />
        <path d="M8 18V8.5a4 4 0 0 1 8 0V18" stroke={light ? 'var(--brand)' : '#fff'} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="14" cy="13" r="1.2" fill={light ? 'var(--brand)' : '#fff'} />
      </svg>
      <span className={cx('font-extrabold tracking-tight', light ? 'text-white' : 'text-brand-ink')} style={{ fontSize: size * 0.95 }}>{APP_NAME.toLowerCase()}</span>
    </span>
  )
}

// ---------------- Login + onboarding ----------------
export function Login({ onDone }: { onDone: (m: Me) => void }) {
  const db = useDB()
  const [step, setStep] = useState<'phone' | 'otp' | 'flat'>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const verify = () => {
    if (db.residents.some(r => r.phone === phone)) onDone({ phone })
    else setStep('flat')
  }
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="bg-brand px-6 pb-10 pt-14 text-white">
        <Logo light size={28} />
        <h1 className="mt-8 text-[26px] font-bold leading-tight">Your society,<br />your gate, your groceries.</h1>
        <p className="mt-2 text-sm text-white/75">Approve visitors, track daily help and order essentials — in one app.</p>
      </div>
      <div className="flex-1 overflow-y-auto p-6 no-scrollbar">
        {step === 'phone' && <>
          <Field label="Mobile number">
            <div className="flex gap-2"><span className="shrink-0 rounded-xl border border-line bg-white px-3.5 py-3 text-sm">+91</span>
              <input className={inputCls} inputMode="numeric" maxLength={10} placeholder="10-digit number" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ''))} /></div>
          </Field>
          <Btn className="mt-5 w-full" disabled={phone.length !== 10} onClick={() => setStep('otp')}>Get OTP</Btn>
          <div className="mt-6 rounded-xl bg-brand-soft p-3.5 text-xs leading-relaxed text-brand-ink">
            <b>Demo logins</b><br />
            <button className="underline" onClick={() => setPhone('9876543210')}>9876543210</button> — approved resident (2 flats)<br />
            Any other number — new resident → approval pending
          </div>
        </>}
        {step === 'otp' && <>
          <p className="text-sm text-muted">Enter the 4-digit code sent to +91 {phone}</p>
          <input autoFocus className={cx(inputCls, 'mt-4 text-center text-2xl tracking-[0.6em]')} inputMode="numeric" maxLength={4} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="••••" />
          <p className="mt-2 text-xs text-muted">Demo: any 4 digits work.</p>
          <Btn className="mt-5 w-full" disabled={otp.length !== 4} onClick={verify}>Verify & continue</Btn>
          <Btn variant="ghost" className="mt-2 w-full" onClick={() => setStep('phone')}>Change number</Btn>
        </>}
        {step === 'flat' && <AddFlat phone={phone} onDone={() => onDone({ phone })} />}
      </div>
    </div>
  )
}

export function AddFlat({ phone, onDone, askName = true }: { phone: string; onDone: () => void; askName?: boolean }) {
  const db = useDB()
  const [name, setName] = useState('')
  const [q, setQ] = useState('')
  const [society, setSociety] = useState(false)
  const [tower, setTower] = useState('Tower A')
  const [flat, setFlat] = useState('')
  const [owner, setOwner] = useState(true)
  const taken = new Set(db.residents.filter(r => r.phone === phone).map(r => r.flatId))
  const existingName = db.residents.find(r => r.phone === phone)?.name
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold">Add your flat</h2>
      {askName && !existingName && <Field label="Your name"><input className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder="Full name" /></Field>}
      <Field label="Society">
        {society ? <button onClick={() => setSociety(false)} className={cx(inputCls, 'flex items-center gap-2 text-left')}><Building2 size={16} className="text-brand" />{SOCIETY}<span className="ml-auto text-xs text-brand">Change</span></button>
          : <>
            <input className={inputCls} value={q} onChange={e => setQ(e.target.value)} placeholder="Search society or city" />
            {q.length > 0 && <button onClick={() => setSociety(true)} className="mt-2 flex w-full items-center gap-3 rounded-xl border border-line p-3 text-left text-sm hover:bg-page"><Building2 size={18} className="text-brand" /><span><b>{SOCIETY}</b><br /><span className="text-xs text-muted">Powai, Mumbai</span></span></button>}
          </>}
      </Field>
      {society && <>
        <Field label="Tower">
          <div className="flex gap-2">{['Tower A', 'Tower B'].map(t => <button key={t} onClick={() => { setTower(t); setFlat('') }} className={cx('rounded-full border px-4 py-2 text-sm font-medium', tower === t ? 'border-brand bg-brand text-white' : 'border-line bg-white')}>{t}</button>)}</div>
        </Field>
        <Field label="Flat">
          <div className="grid grid-cols-5 gap-2">{db.flats.filter(f => f.tower === tower).map(f =>
            <button key={f.id} disabled={taken.has(f.id)} onClick={() => setFlat(f.id)} className={cx('rounded-lg border py-2 text-sm font-medium disabled:opacity-30', flat === f.id ? 'border-brand bg-brand text-white' : 'border-line bg-white')}>{f.number}</button>)}</div>
        </Field>
        <Field label="You are">
          <div className="flex gap-2">{[['Owner', true], ['Tenant', false]].map(([l, v]) => <button key={String(l)} onClick={() => setOwner(v as boolean)} className={cx('flex-1 rounded-xl border py-2.5 text-sm font-medium', owner === v ? 'border-brand bg-brand-soft text-brand' : 'border-line')}>{l as string}</button>)}</div>
        </Field>
      </>}
      <Btn className="w-full" disabled={!society || !flat || (askName && !existingName && !name.trim())} onClick={() => { actions.signUp(phone, existingName ?? name.trim(), flat, owner); onDone() }}>Request access</Btn>
    </div>
  )
}

// ---------------- Shell ----------------
type Tab = 'home' | 'activity' | 'community' | 'shop'
type Screen = null | 'settings' | 'preapprove' | 'invite' | 'dailyhelp'

export function ResidentApp({ me, setMe }: { me: NonNullable<Me>; setMe: (m: Me) => void }) {
  const db = useDB()
  const mine = db.residents.filter(r => r.phone === me.phone && r.status !== 'rejected')
  const active = mine.find(r => r.id === me.activeId) ?? mine.find(r => r.status === 'approved') ?? mine[0]
  const [tab, setTab] = useState<Tab>('home')
  const [screen, setScreen] = useState<Screen>(null)
  const [switcher, setSwitcher] = useState(false)
  const [addFlat, setAddFlat] = useState(false)
  const [sos, setSos] = useState(false)
  const [toast, setToast] = useState('')
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t) } }, [toast])

  // Notify on new gate requests (browser notification if allowed)
  const pending = active ? db.entries.filter(e => e.flatId === active.flatId && e.status === 'pending') : []
  const seen = useRef(new Set<string>())
  useEffect(() => {
    for (const p of pending) if (!seen.current.has(p.id)) {
      seen.current.add(p.id)
      try { if (Notification.permission === 'granted') new Notification(`${p.name} is at the gate`, { body: `${typeLabel[p.type]} for ${flatLabel(db, p.flatId)}` }) } catch { /* unsupported */ }
    }
  }, [pending, db])

  useEffect(() => { if (!active) setMe(null) }, [active, setMe])
  if (!active) return null
  const approved = active.status === 'approved'
  const go = (s: Screen) => setScreen(s)

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-page">
      {/* Header */}
      <header className={cx('flex items-center justify-between px-5 pb-3 pt-4', tab === 'shop' ? 'bg-white' : 'bg-band')}>
        <button onClick={() => setSwitcher(true)} className="flex items-center gap-1.5 text-[19px] font-semibold">{flatLabel(db, active.flatId).replace('-', ' ')} <ChevronDown size={18} /></button>
        <button onClick={() => go('settings')}><Avatar name={active.name} size={38} /></button>
      </header>
      {!approved && tab !== 'home' && <div className="bg-warn px-5 py-2.5 text-center text-[13px] text-white">Your account is pending approval. You’ll get full access once your society admin approves.</div>}

      <main className="flex-1 overflow-y-auto no-scrollbar">
        {tab === 'home' && (approved ? <Home db={db} me={active} go={go} setTab={setTab} sos={() => setSos(true)} /> : <PendingHome db={db} me={active} />)}
        {tab === 'activity' && (approved ? <Activity db={db} flatId={active.flatId} /> : <Locked what="Activity" onAdd={() => setAddFlat(true)} />)}
        {tab === 'community' && (approved ? <Community db={db} me={active} toast={setToast} /> : <Empty art={<ArtCommunity />} title="All your community essentials, in one place" text="Notices, helpdesk and emergency contacts unlock once you’re approved." />)}
        {tab === 'shop' && (approved ? <Shop db={db} me={active} toast={setToast} /> : <Locked what="Shop" onAdd={() => setAddFlat(true)} />)}
      </main>

      {/* Bottom nav */}
      <nav className="grid grid-cols-4 border-t border-line bg-white pb-2 pt-2">
        {([['home', 'Home', House], ['activity', 'Activity', ClipboardList], ['community', 'Community', Users], ['shop', 'Shop', Store]] as const).map(([k, l, I]) =>
          <button key={k} onClick={() => setTab(k)} className={cx('relative flex flex-col items-center gap-1 py-1 text-[12px]', tab === k ? 'font-bold text-ink' : 'text-muted')}>
            <I size={24} strokeWidth={tab === k ? 2.4 : 1.7} />{l}
            {k === 'shop' && <span className="absolute right-[18%] top-0 rounded-md bg-red-500 px-1.5 text-[9px] font-bold text-white">NEW</span>}
          </button>)}
      </nav>

      {/* Overlays */}
      {screen === 'preapprove' && <PreApprove flatId={active.flatId} onClose={() => go(null)} />}
      {screen === 'invite' && <PreApprove flatId={active.flatId} initial="guest" onClose={() => go(null)} />}
      {screen === 'dailyhelp' && <DailyHelp db={db} flatId={active.flatId} onClose={() => go(null)} />}
      {screen === 'settings' && <Settings db={db} me={active} mine={mine} onClose={() => go(null)} addFlat={() => setAddFlat(true)} logout={() => setMe(null)} toast={setToast} />}

      <Sheet open={switcher} onClose={() => setSwitcher(false)} title="Your flats">
        {mine.map(r => <Row key={r.id} icon={<House size={18} />} label={`${flatLabel(db, r.flatId)}, ${SOCIETY}`} sub={r.isOwner ? 'Owner' : 'Tenant'}
          right={r.id === active.id ? <Check size={18} className="text-brand" /> : r.status === 'pending' ? <span className="text-xs font-semibold text-red-500">Pending</span> : undefined}
          onClick={() => { setMe({ ...me, activeId: r.id }); setSwitcher(false) }} />)}
        <Row icon={<Plus size={18} />} label="Add flat / villa" onClick={() => { setSwitcher(false); setAddFlat(true) }} />
      </Sheet>
      <Sheet open={addFlat} onClose={() => setAddFlat(false)}><AddFlat phone={me.phone} askName={false} onDone={() => { setAddFlat(false); setToast('Request sent to society office') }} /></Sheet>
      <SosSheet open={sos} onClose={() => setSos(false)} flatId={active.flatId} done={() => { setSos(false); setToast('Alert sent to security & committee') }} />
      {approved && pending[0] && <ApprovalSheet db={db} e={pending[0]} />}
      {toast && <div className="absolute bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-4 py-2.5 text-sm text-white shadow-lg">{toast}</div>}
    </div>
  )
}

function Locked({ what, onAdd }: { what: string; onAdd: () => void }) {
  return <Empty art={<ArtBox />} title={`Sorry, ${what} is disabled for you`} text={`${what} is only available for approved ${APP_NAME} residents. If you live in a ${APP_NAME} society, please add your flat.`}
    action={<Btn variant="cta" onClick={onAdd}><Plus size={18} /> Add Flat/Villa</Btn>} />
}

// ---------------- Home ----------------
function PendingHome({ db, me }: { db: DB; me: Resident }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="p-4">
      <Card className="overflow-hidden">
        <div className="bg-warn px-6 py-6 text-center text-white">
          <h2 className="text-xl font-bold">Approval Pending</h2>
          <p className="mt-2 text-[15px] leading-snug text-white/95">Your account needs approval from your society office or management committee, so that only verified residents get access to {APP_NAME}.</p>
        </div>
        <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-center gap-2 py-4 font-semibold">View details <ChevronDown size={18} className={cx('transition', open && 'rotate-180')} /></button>
        {open && <div className="space-y-2 border-t border-line px-6 py-4 text-sm">
          <p><span className="text-muted">Flat:</span> {flatLabel(db, me.flatId)}, {SOCIETY}</p>
          <p><span className="text-muted">Requested as:</span> {me.isOwner ? 'Owner' : 'Tenant'} · {fmtDay(me.createdAt)}, {fmtTime(me.createdAt)}</p>
          <p className="text-muted">Usually approved within 24 hrs. Contact the society office if it takes longer.</p>
        </div>}
      </Card>
    </div>
  )
}

function greet() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

function Home({ db, me, go, setTab, sos }: { db: DB; me: Resident; go: (s: Screen) => void; setTab: (t: Tab) => void; sos: () => void }) {
  const expected = db.entries.filter(e => e.flatId === me.flatId && e.status === 'expected' && (!e.validTo || e.validTo > Date.now()))
  const inside = db.entries.filter(e => e.flatId === me.flatId && ['inside', 'approved'].includes(e.status))
  const order = db.orders.find(o => o.flatId === me.flatId && !['delivered', 'cancelled'].includes(o.status))
  const notice = [...db.notices].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt)[0]
  const [pass, setPass] = useState<Entry | null>(null)
  const actionsList = [
    { l: 'Pre-approve', i: <Ticket size={22} />, f: () => go('preapprove') },
    { l: 'Invite guest', i: <UserPlus size={22} />, f: () => go('invite') },
    { l: 'Daily help', i: <Users size={22} />, f: () => go('dailyhelp') },
    { l: 'Security alert', i: <Siren size={22} />, f: sos, red: true },
  ]
  return (
    <div className="space-y-5 p-4 pb-8">
      <div className="px-1"><p className="text-sm text-muted">{greet()},</p><h2 className="text-xl font-bold">{me.name.split(' ')[0]} 👋</h2></div>
      <div className="grid grid-cols-4 gap-2">{actionsList.map(a =>
        <button key={a.l} onClick={a.f} className="flex flex-col items-center gap-2">
          <span className={cx('grid h-14 w-14 place-items-center rounded-2xl shadow-card', a.red ? 'bg-red-50 text-red-600' : 'bg-white text-brand')}>{a.i}</span>
          <span className="text-center text-[11.5px] font-medium leading-tight">{a.l}</span>
        </button>)}</div>

      {order ? <Card className="p-4" onClick={() => setTab('shop')}>
        <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Your order · {order.id}</p><ChevronRight size={16} className="text-muted" /></div>
        <p className="mt-1 font-semibold">{{ placed: 'Order placed — packing soon', packed: 'Packed — rider assigned shortly', out_for_delivery: 'On the way 🛵 Rider pre-approved at gate', delivered: '', cancelled: '' }[order.status]}</p>
        <div className="mt-3 flex gap-1.5">{['placed', 'packed', 'out_for_delivery', 'delivered'].map((s, i) =>
          <span key={s} className={cx('h-1.5 flex-1 rounded-full', i <= ['placed', 'packed', 'out_for_delivery', 'delivered'].indexOf(order.status) ? 'bg-brand' : 'bg-line')} />)}</div>
      </Card> : <button onClick={() => setTab('shop')} className="relative w-full overflow-hidden rounded-2xl bg-brand p-5 text-left text-white">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/70">{APP_NAME} Shop</p>
        <p className="mt-1 text-lg font-bold leading-snug">Groceries at your door<br />in 30 minutes</p>
        <p className="mt-1 text-xs text-white/80">Riders are auto-approved at your gate</p>
        <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-cta px-3 py-1.5 text-xs font-bold text-ink">Shop now <ChevronRight size={14} /></span>
        <span className="absolute -right-2 bottom-1 text-[64px]">🛒</span>
      </button>}

      <section>
        <h3 className="mb-2 px-1 text-sm font-bold">Expected today</h3>
        {expected.length === 0 ? <Card className="p-4 text-sm text-muted">No pre-approved visitors. Tap <b>Pre-approve</b> to add one.</Card> :
          <Card className="divide-y divide-line px-4">{expected.map(e =>
            <Row key={e.id} icon={typeIcon(e.type)} label={e.name} sub={`${typeLabel[e.type]} · code ${e.passcode} · till ${fmtTime(e.validTo)}`} onClick={() => setPass(e)} />)}</Card>}
      </section>
      {inside.length > 0 && <section>
        <h3 className="mb-2 px-1 text-sm font-bold">Inside the society now</h3>
        <Card className="divide-y divide-line px-4">{inside.map(e => <Row key={e.id} icon={typeIcon(e.type)} label={e.name} sub={`In at ${fmtTime(e.enteredAt ?? e.createdAt)}`} right={<StatusPill s={e.status} />} />)}</Card>
      </section>}
      {notice && <section>
        <h3 className="mb-2 px-1 text-sm font-bold">Notice board</h3>
        <Card className="p-4" onClick={() => setTab('community')}>
          <p className="flex items-center gap-2 font-semibold">{notice.pinned && <Pin size={14} className="text-brand" />}{notice.title}</p>
          <p className="mt-1 line-clamp-2 text-sm text-muted">{notice.body}</p>
        </Card>
      </section>}
      <Sheet open={!!pass} onClose={() => setPass(null)}>{pass && <PassCard e={pass} db={db} onDone={() => setPass(null)} />}</Sheet>
    </div>
  )
}

// ---------------- Pre-approve ----------------
const companies: Partial<Record<EntryType, string[]>> = { delivery: ['Swiggy', 'Zomato', 'Amazon', 'Flipkart', 'Blinkit', 'Other'], cab: ['Uber', 'Ola', 'Rapido', 'Other'] }

function PreApprove({ flatId, onClose, initial = 'guest' }: { flatId: string; onClose: () => void; initial?: EntryType }) {
  const db = useDB()
  const [type, setType] = useState<EntryType>(initial)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [company, setCompany] = useState('')
  const [vehicle, setVehicle] = useState('')
  const [hours, setHours] = useState(2)
  const [made, setMade] = useState<Entry | null>(null)
  const endOfDay = (() => { const d = new Date(); d.setHours(23, 59, 0, 0); return (d.getTime() - Date.now()) / 3600_000 })()
  const ok = type === 'guest' || type === 'help' ? name.trim().length > 1 : !!company
  const submit = () => setMade(actions.preapprove(flatId, type, type === 'guest' || type === 'help' ? name.trim() : company, { phone: phone || undefined, company: company || undefined, vehicle: vehicle || undefined }, hours))
  return (
    <Overlay title={initial === 'guest' && type === 'guest' ? 'Invite / pre-approve' : 'Pre-approve entry'} onClose={onClose}>
      {made ? <PassCard e={made} db={db} onDone={onClose} /> : <div className="space-y-5 p-5">
        <div className="grid grid-cols-4 gap-2">{(['guest', 'delivery', 'cab', 'help'] as EntryType[]).map(t =>
          <button key={t} onClick={() => { setType(t); setCompany('') }} className={cx('flex flex-col items-center gap-1.5 rounded-2xl border py-3 text-xs font-medium', type === t ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-white')}>{typeIcon(t, 20)}{typeLabel[t]}</button>)}</div>
        {(type === 'guest' || type === 'help') && <>
          <Field label={type === 'guest' ? 'Guest name' : 'Name'}><input className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder={type === 'guest' ? 'e.g. Nisha' : 'e.g. Electrician – Ravi'} /></Field>
          <Field label="Mobile (optional)"><input className={inputCls} inputMode="numeric" maxLength={10} value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ''))} placeholder="Passcode is shared on SMS" /></Field>
        </>}
        {companies[type] && <Field label={type === 'cab' ? 'Cab company' : 'Delivery from'}>
          <div className="flex flex-wrap gap-2">{companies[type]!.map(c => <button key={c} onClick={() => setCompany(c)} className={cx('rounded-full border px-4 py-2 text-sm', company === c ? 'border-brand bg-brand text-white' : 'border-line bg-white')}>{c}</button>)}</div>
        </Field>}
        {type === 'cab' && <Field label="Last 4 digits of vehicle (optional)"><input className={inputCls} maxLength={4} value={vehicle} onChange={e => setVehicle(e.target.value)} placeholder="e.g. 4411" /></Field>}
        <Field label="Valid for">
          <div className="flex gap-2">{[['Next 2 hrs', 2], ['Rest of today', endOfDay], ['Next 24 hrs', 24]].map(([l, h]) =>
            <button key={l as string} onClick={() => setHours(h as number)} className={cx('flex-1 rounded-xl border py-2.5 text-xs font-semibold', hours === h ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-white')}>{l as string}</button>)}</div>
        </Field>
        <Btn className="w-full" disabled={!ok} onClick={submit}>Pre-approve</Btn>
      </div>}
    </Overlay>
  )
}

function PassCard({ e, db, onDone }: { e: Entry; db: DB; onDone: () => void }) {
  const msg = `You're invited to ${flatLabel(db, e.flatId)}, ${SOCIETY}. Show passcode ${e.passcode} at the gate. Valid till ${fmtTime(e.validTo)}.`
  const share = async () => { try { if (navigator.share) await navigator.share({ text: msg }); else await navigator.clipboard.writeText(msg) } catch { /* cancelled */ } }
  return (
    <div className="p-5">
      <div className="overflow-hidden rounded-3xl bg-brand text-white shadow-card">
        <div className="p-6 text-center">
          <p className="text-xs uppercase tracking-widest text-white/70">Gate pass · {typeLabel[e.type]}</p>
          <p className="mt-1 text-lg font-bold">{e.name}</p>
          <p className="mt-5 font-mono text-[42px] font-bold tracking-[0.25em]">{e.passcode}</p>
          <p className="mt-2 text-sm text-white/80">Valid till {fmtTime(e.validTo)} · {fmtDay(e.validTo ?? Date.now())}</p>
        </div>
        <div className="flex items-center justify-between border-t border-dashed border-white/30 bg-brand-ink px-6 py-3 text-sm"><span>{flatLabel(db, e.flatId)}</span><span className="text-white/70">{SOCIETY}</span></div>
      </div>
      <p className="mt-4 text-center text-sm text-muted">The guard enters this code at the gate — no calls, no waiting.</p>
      <div className="mt-5 flex gap-3"><Btn variant="outline" className="flex-1" onClick={share}><Share2 size={16} /> Share</Btn><Btn className="flex-1" onClick={onDone}>Done</Btn></div>
      {e.status === 'expected' && <Btn variant="ghost" className="mt-2 w-full text-red-600" onClick={() => { actions.cancelEntry(e.id); onDone() }}>Cancel this pass</Btn>}
    </div>
  )
}

// ---------------- Live approval ----------------
function ApprovalSheet({ db, e }: { db: DB; e: Entry }) {
  return (
    <div className="absolute inset-0 z-50 flex items-end bg-black/50">
      <div className="w-full rounded-t-3xl bg-white p-6 pb-8">
        <div className="flex items-center gap-2 text-sm font-semibold text-warn"><BellRing size={16} className="animate-pulse" /> At the gate now</div>
        <div className="mt-4 flex items-center gap-4">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-soft text-brand">{typeIcon(e.type, 30)}</span>
          <div><p className="text-xl font-bold">{e.name}</p><p className="text-sm text-muted">{typeLabel[e.type]}{e.company ? ` · ${e.company}` : ''}{e.phone ? ` · ${e.phone}` : ''}</p><p className="text-xs text-muted">For {flatLabel(db, e.flatId)} · {fmtTime(e.createdAt)}</p></div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Btn variant="outline" className="border-red-200 text-red-600" onClick={() => actions.respond(e.id, 'denied')}>Deny</Btn>
          <Btn onClick={() => actions.respond(e.id, 'approved')}><Check size={18} /> Approve</Btn>
        </div>
        {e.type === 'delivery' && <Btn variant="ghost" className="mt-2 w-full" onClick={() => actions.respond(e.id, 'left_at_gate')}>Leave at gate</Btn>}
      </div>
    </div>
  )
}

// ---------------- Activity ----------------
function Activity({ db, flatId }: { db: DB; flatId: string }) {
  const [f, setF] = useState<'all' | EntryType>('all')
  const list = db.entries.filter(e => e.flatId === flatId && (f === 'all' || e.type === f)).sort((a, b) => b.createdAt - a.createdAt)
  const groups = useMemo(() => { const m = new Map<string, Entry[]>(); for (const e of list) { const k = fmtDay(e.createdAt); m.set(k, [...(m.get(k) ?? []), e]) } return [...m] }, [list])
  return (
    <div className="p-4">
      <div className="mb-4 flex gap-2 overflow-x-auto no-scrollbar">{(['all', 'guest', 'delivery', 'cab', 'help', 'other'] as const).map(k =>
        <button key={k} onClick={() => setF(k)} className={cx('shrink-0 rounded-full border px-4 py-1.5 text-sm', f === k ? 'border-ink bg-ink text-white' : 'border-line bg-white')}>{k === 'all' ? 'All' : typeLabel[k]}</button>)}</div>
      {groups.length === 0 && <p className="py-10 text-center text-sm text-muted">Nothing here yet.</p>}
      {groups.map(([day, items]) => <div key={day} className="mb-5">
        <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-muted">{day}</p>
        <Card className="divide-y divide-line px-4">{items.map(e =>
          <div key={e.id} className="flex items-center gap-3 py-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-page">{typeIcon(e.type)}</span>
            <div className="min-w-0 flex-1"><p className="truncate font-medium">{e.name}</p><p className="text-xs text-muted">{typeLabel[e.type]}{e.vehicle ? ` · ${e.vehicle}` : ''} · {e.enteredAt ? `In ${fmtTime(e.enteredAt)}` : fmtTime(e.createdAt)}{e.exitedAt ? ` · Out ${fmtTime(e.exitedAt)}` : ''}</p></div>
            <StatusPill s={e.status} />
          </div>)}</Card>
      </div>)}
    </div>
  )
}

// ---------------- Daily help ----------------
function DailyHelp({ db, flatId, onClose }: { db: DB; flatId: string; onClose: () => void }) {
  const [dir, setDir] = useState(false)
  const mine = db.flatHelp.filter(x => x.flatId === flatId).map(x => db.helps.find(h => h.id === x.helpId)!).filter(Boolean)
  const days = Array.from({ length: 7 }, (_, i) => dayKey(Date.now() - (6 - i) * 86400_000))
  return (
    <Overlay title="Daily help" onClose={onClose}>
      <div className="space-y-3 p-4">
        {mine.length === 0 && <p className="py-8 text-center text-sm text-muted">No daily help added yet.</p>}
        {mine.map(h => {
          const today = db.attendance.find(a => a.helpId === h.id && a.date === days[6])
          return <Card key={h.id} className="p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-page text-2xl">{h.emoji}</span>
              <div className="flex-1"><p className="font-semibold">{h.name}</p><p className="text-xs text-muted">{h.role} · ★ {h.rating}</p></div>
              <span className={cx('rounded-full px-2.5 py-1 text-[11px] font-semibold', today?.inAt && !today.outAt ? 'bg-emerald-100 text-emerald-800' : today?.outAt ? 'bg-page text-muted' : 'bg-amber-100 text-amber-800')}>
                {today?.inAt && !today.outAt ? `Inside · ${fmtTime(today.inAt)}` : today?.outAt ? `Left ${fmtTime(today.outAt)}` : 'Not in yet'}
              </span>
            </div>
            <div className="mt-4 flex justify-between">{days.map(d => {
              const p = db.attendance.some(a => a.helpId === h.id && a.date === d)
              return <div key={d} className="flex flex-col items-center gap-1"><span className="text-[10px] text-muted">{new Date(d).toLocaleDateString('en-IN', { weekday: 'narrow' })}</span><span className={cx('grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold', p ? 'bg-emerald-500 text-white' : 'bg-red-100 text-red-500')}>{p ? 'P' : 'A'}</span></div>
            })}</div>
            <div className="mt-3 flex gap-2 text-xs"><a href={`tel:${h.phone}`} className="flex items-center gap-1 font-semibold text-brand"><Phone size={13} /> Call</a><span className="text-line">|</span><button onClick={() => actions.removeHelp(flatId, h.id)} className="text-muted">Remove</button></div>
          </Card>
        })}
        <Btn variant="cta" className="w-full" onClick={() => setDir(true)}><Plus size={18} /> Add from directory</Btn>
      </div>
      <Sheet open={dir} onClose={() => setDir(false)} title="Help directory">
        <p className="mb-2 text-xs text-muted">Staff already working in {SOCIETY}, with ratings from residents.</p>
        {db.helps.map(h => <Row key={h.id} icon={<span className="text-xl">{h.emoji}</span>} label={h.name} sub={`${h.role} · ★ ${h.rating}`}
          right={mine.some(m => m.id === h.id) ? <span className="text-xs font-semibold text-brand">Added</span> : <Btn variant="outline" className="px-3 py-1.5 text-xs" onClick={() => actions.addHelp(flatId, h.id)}>Add</Btn>} />)}
      </Sheet>
    </Overlay>
  )
}

// ---------------- Community ----------------
function Community({ db, me, toast }: { db: DB; me: Resident; toast: (s: string) => void }) {
  const [seg, setSeg] = useState<'notices' | 'helpdesk' | 'contacts'>('notices')
  const [raise, setRaise] = useState(false)
  const [cat, setCat] = useState('Plumbing')
  const [text, setText] = useState('')
  const notices = [...db.notices].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt)
  const complaints = db.complaints.filter(c => c.flatId === me.flatId)
  return (
    <div className="p-4">
      <div className="mb-4 grid grid-cols-3 rounded-xl bg-white p-1 shadow-card">{(['notices', 'helpdesk', 'contacts'] as const).map(s =>
        <button key={s} onClick={() => setSeg(s)} className={cx('rounded-lg py-2 text-sm font-semibold capitalize', seg === s ? 'bg-brand text-white' : 'text-muted')}>{s}</button>)}</div>
      {seg === 'notices' && <div className="space-y-3">{notices.map(n =>
        <Card key={n.id} className="p-4">
          <div className="flex items-start gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand"><Megaphone size={16} /></span>
            <div className="flex-1"><p className="font-semibold">{n.title}</p><p className="mt-1 text-sm text-muted">{n.body}</p><p className="mt-2 text-[11px] text-muted">{n.pinned && '📌 Pinned · '}Society office · {fmtDay(n.createdAt)}</p></div></div>
        </Card>)}</div>}
      {seg === 'helpdesk' && <div className="space-y-3">
        <Btn className="w-full" onClick={() => setRaise(true)}><Plus size={18} /> Raise a complaint</Btn>
        {complaints.map(c => <Card key={c.id} className="p-4">
          <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-wide text-muted">{c.category}</p>
            <span className={cx('rounded-full px-2.5 py-1 text-[11px] font-semibold', { open: 'bg-amber-100 text-amber-800', in_progress: 'bg-sky-100 text-sky-800', resolved: 'bg-emerald-100 text-emerald-800' }[c.status])}>{c.status.replace('_', ' ')}</span></div>
          <p className="mt-1.5 text-sm">{c.text}</p><p className="mt-2 text-[11px] text-muted">Raised {fmtDay(c.createdAt)}, {fmtTime(c.createdAt)}</p>
        </Card>)}
        {complaints.length === 0 && <p className="py-6 text-center text-sm text-muted">No complaints raised.</p>}
      </div>}
      {seg === 'contacts' && <Card className="divide-y divide-line px-4">{[
        ['Main gate security', '022 4000 1001', '🛡️'], ['Society office', '022 4000 1002', '🏢'], ['Facility manager', '98200 11223', '🧰'],
        ['Ambulance', '108', '🚑'], ['Fire', '101', '🚒'], ['Police', '100', '🚓']].map(([l, n, e]) =>
          <Row key={l} icon={<span className="text-lg">{e}</span>} label={l} sub={n} right={<a href={`tel:${n.replace(/\s/g, '')}`} className="grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-700"><Phone size={16} /></a>} />)}</Card>}
      <Sheet open={raise} onClose={() => setRaise(false)} title="Raise a complaint">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">{['Plumbing', 'Electrical', 'Lift', 'Parking', 'Housekeeping', 'Security', 'Other'].map(c =>
            <button key={c} onClick={() => setCat(c)} className={cx('rounded-full border px-3.5 py-1.5 text-sm', cat === c ? 'border-brand bg-brand text-white' : 'border-line')}>{c}</button>)}</div>
          <textarea className={cx(inputCls, 'h-28 resize-none')} value={text} onChange={e => setText(e.target.value)} placeholder="Describe the issue" />
          <Btn className="w-full" disabled={text.trim().length < 4} onClick={() => { actions.raiseComplaint(me.flatId, cat, text.trim()); setText(''); setRaise(false); toast('Complaint sent to society office') }}>Submit</Btn>
        </div>
      </Sheet>
    </div>
  )
}

// ---------------- SOS ----------------
function SosSheet({ open, onClose, flatId, done }: { open: boolean; onClose: () => void; flatId: string; done: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Raise a security alert">
      <p className="mb-4 text-sm text-muted">Guards and the management committee are alerted instantly.</p>
      <div className="grid grid-cols-2 gap-3">{[['Security threat', '🚨'], ['Medical emergency', '🩺'], ['Fire', '🔥'], ['Stuck in lift', '🛗']].map(([k, e]) =>
        <button key={k} onClick={() => { actions.raiseAlert(flatId, k, `${k} reported`); done() }} className="flex flex-col items-center gap-2 rounded-2xl border border-red-100 bg-red-50 py-5 text-sm font-semibold text-red-700"><span className="text-3xl">{e}</span>{k}</button>)}</div>
    </Sheet>
  )
}

// ---------------- Settings ----------------
function Settings({ db, me, mine, onClose, addFlat, logout, toast }: { db: DB; me: Resident; mine: Resident[]; onClose: () => void; addFlat: () => void; logout: () => void; toast: (s: string) => void }) {
  const [alerts, setAlerts] = useState(false)
  const [acct, setAcct] = useState(false)
  const testNotif = async () => {
    try {
      const p = await Notification.requestPermission()
      if (p === 'granted') { new Notification(`${APP_NAME} test`, { body: 'Notifications are working 🎉' }); toast('Test notification sent') } else toast('Notifications are blocked in browser settings')
    } catch { toast('This browser does not support notifications') }
  }
  const share = async () => { const t = `I use ${APP_NAME} for gate approvals and groceries in our society.`; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Invite text copied') } } catch { /* cancelled */ } }
  const myAlerts = db.alerts.filter(a => a.flatId === me.flatId)
  return (
    <Overlay title="Settings" onClose={onClose}>
      <div className="bg-page">
        <div className="flex items-center gap-5 bg-white px-5 py-5"><Avatar name={me.name} size={72} /><p className="text-xl font-semibold">{me.name}</p></div>
        <Section title="Security & Notifications">
          <button onClick={testNotif} className="my-2 flex w-full items-center justify-between rounded-xl bg-band px-4 py-3.5 text-[15px]">Not getting notifications? <span className="flex items-center gap-1 font-semibold text-brand">Test now <ChevronRight size={16} /></span></button>
          <Row icon={<ShieldAlert size={20} />} label="Security alert list" onClick={() => setAlerts(true)} />
        </Section>
        <Section title="Manage flats">
          {mine.map(r => <Row key={r.id} icon={<House size={20} />} label={<span className={cx(r.status === 'pending' && 'text-muted')}>{flatLabel(db, r.flatId)}, {SOCIETY}</span>}
            right={<span className={cx('shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold', r.status === 'pending' ? 'border-red-200 bg-red-50 text-red-600' : 'border-emerald-200 bg-emerald-50 text-emerald-700')}>{r.status === 'pending' ? 'Pending approval' : 'Approved'}</span>} />)}
          <Row icon={<span className="grid h-11 w-11 place-items-center rounded-full border-2 border-brand-ink bg-white"><Plus size={20} /></span>} label={<b className="text-brand-ink">Add Flat/Villa/Office</b>} onClick={() => { onClose(); addFlat() }} right={<span />} />
        </Section>
        <Section title="General settings">
          <Row icon={<CircleHelp size={20} />} label="Support & feedback" onClick={() => toast('Open Community → Helpdesk to reach the society office')} />
          <Row icon={<Share2 size={20} />} label={`Tell a friend about ${APP_NAME}`} onClick={share} />
          <Row icon={<CircleUser size={20} />} label="Account information" onClick={() => setAcct(true)} />
          <Row icon={<RefreshCw size={20} />} label="Reset demo data" onClick={() => { resetDemo(); toast('Demo data reset') }} />
          <Row icon={<LogOut size={20} />} label="Logout" onClick={logout} />
        </Section>
        <div className="flex flex-col items-center gap-3 py-8"><Logo size={30} /><p className="text-sm"><span className="underline">Terms & Conditions</span> | <span className="underline">Privacy Policy</span></p><p className="text-sm text-muted">Version 0.1.0 (demo)</p></div>
      </div>
      <Sheet open={alerts} onClose={() => setAlerts(false)} title="Security alerts">
        {myAlerts.length === 0 ? <p className="py-6 text-center text-sm text-muted">No alerts raised from this flat.</p> :
          myAlerts.map(a => <Row key={a.id} icon={<Siren size={18} className="text-red-600" />} label={a.kind} sub={`${fmtDay(a.createdAt)}, ${fmtTime(a.createdAt)}`} right={<span className={cx('text-xs font-semibold', a.resolved ? 'text-emerald-700' : 'text-red-600')}>{a.resolved ? 'Resolved' : 'Active'}</span>} />)}
      </Sheet>
      <Sheet open={acct} onClose={() => setAcct(false)} title="Account information">
        <div className="space-y-3 text-sm"><p><span className="text-muted">Name</span><br />{me.name}</p><p><span className="text-muted">Mobile</span><br />+91 {me.phone}</p><p><span className="text-muted">Flats</span><br />{mine.map(r => flatLabel(db, r.flatId)).join(', ')}</p></div>
      </Sheet>
    </Overlay>
  )
}

const Section = ({ title, children }: { title: string; children: ReactNode }) =>
  <div className="mt-2 bg-white px-5 pb-2 pt-4"><p className="mb-1 text-[17px] text-muted">{title}</p>{children}</div>

export function Overlay({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-page">
      <div className="flex items-center gap-4 border-b border-line bg-white px-4 py-4"><button onClick={onClose}><ArrowLeft size={24} /></button><h2 className="text-xl font-medium">{title}</h2></div>
      <div className="flex-1 overflow-y-auto no-scrollbar">{children}</div>
    </div>
  )
}

