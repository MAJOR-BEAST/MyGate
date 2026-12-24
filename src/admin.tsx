import { useState, type ReactNode } from 'react'
import {
  Bell, Building2, Check, ClipboardList, DoorOpen, Download, KeyRound, Megaphone, Package, Pin, RefreshCw,
  ShoppingBag, Siren, Store, Trash2, UserCheck, Users, Wrench, X,
} from 'lucide-react'
import { APP_NAME, SOCIETY, actions, dayKey, daysLeft, expiryOf, flatLabel, fmtDay, fmtExpiry, fmtTime, resetDemo, rupee, useDB, type DB, type Entry, type EntryType, type OrderStatus } from './store'
import { Btn, Card, Field, StatusPill, cx, inputCls, typeIcon, typeLabel } from './ui'
import { Logo } from './resident'

type Sec = 'gate' | 'approvals' | 'log' | 'residents' | 'help' | 'helpdesk' | 'notices' | 'products' | 'orders' | 'alerts'

export function AdminApp({ compact = false }: { compact?: boolean }) {
  const db = useDB()
  const [sec, setSec] = useState<Sec>('gate')
  const pendingRes = db.residents.filter(r => r.status === 'pending').length
  const activeAlerts = db.alerts.filter(a => !a.resolved)
  const openOrders = db.orders.filter(o => ['placed', 'packed'].includes(o.status)).length
  const nav: [Sec, string, ReactNode, number?][] = [
    ['gate', 'Gate desk', <DoorOpen size={18} />], ['approvals', 'Resident approvals', <UserCheck size={18} />, pendingRes], ['log', 'Entry log', <ClipboardList size={18} />],
    ['residents', 'Flats & residents', <Building2 size={18} />], ['help', 'Daily help', <Users size={18} />], ['helpdesk', 'Helpdesk', <Wrench size={18} />, db.complaints.filter(c => c.status === 'open').length],
    ['notices', 'Notices', <Megaphone size={18} />], ['products', 'Shop · Products', <Store size={18} />], ['orders', 'Shop · Orders', <ShoppingBag size={18} />, openOrders], ['alerts', 'Alerts', <Siren size={18} />, activeAlerts.length],
  ]
  return (
    <div className="flex h-full bg-page text-ink">
      <aside className={cx('flex shrink-0 flex-col border-r border-line bg-white', compact ? 'w-52' : 'w-60')}>
        <div className="px-5 py-5"><Logo /><p className="mt-1 text-xs text-muted">Admin · {SOCIETY}</p></div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 no-scrollbar">{nav.map(([k, l, i, n]) =>
          <button key={k} onClick={() => setSec(k)} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm', sec === k ? 'bg-brand-soft font-semibold text-brand' : 'text-ink/80 hover:bg-page')}>
            {i}<span className="flex-1 text-left">{l}</span>{!!n && <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-bold text-white', k === 'alerts' ? 'bg-red-600' : 'bg-brand')}>{n}</span>}
          </button>)}</nav>
        <button onClick={resetDemo} className="m-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-muted hover:bg-page"><RefreshCw size={14} /> Reset demo data</button>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        {activeAlerts.length > 0 && <button onClick={() => setSec('alerts')} className="flex items-center gap-3 bg-red-600 px-6 py-3 text-left text-sm font-semibold text-white">
          <Siren size={18} className="animate-pulse" /> {activeAlerts.length} active alert{activeAlerts.length > 1 && 's'} · {activeAlerts[0].kind} at {flatLabel(db, activeAlerts[0].flatId)} · {fmtTime(activeAlerts[0].createdAt)}<span className="ml-auto underline">View</span></button>}
        <main className="flex-1 overflow-y-auto p-6 no-scrollbar">
          {sec === 'gate' && <GateDesk db={db} />}
          {sec === 'approvals' && <Approvals db={db} />}
          {sec === 'log' && <EntryLog db={db} />}
          {sec === 'residents' && <Residents db={db} />}
          {sec === 'help' && <HelpAdmin db={db} />}
          {sec === 'helpdesk' && <Helpdesk db={db} />}
          {sec === 'notices' && <Notices db={db} />}
          {sec === 'products' && <Products db={db} />}
          {sec === 'orders' && <Orders db={db} />}
          {sec === 'alerts' && <Alerts db={db} />}
        </main>
      </div>
    </div>
  )
}

const H1 = ({ children, sub }: { children: ReactNode; sub?: string }) => <div className="mb-5"><h1 className="text-2xl font-bold">{children}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>
const Th = ({ children }: { children?: ReactNode }) => <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted">{children}</th>
const Td = ({ children, className }: { children?: ReactNode; className?: string }) => <td className={cx('px-4 py-3 align-middle', className)}>{children}</td>
const Table = ({ head, children }: { head: string[]; children: ReactNode }) =>
  <Card className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b border-line"><tr>{head.map(h => <Th key={h}>{h}</Th>)}</tr></thead><tbody className="divide-y divide-line">{children}</tbody></table></Card>
const selCls = 'rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand'

// ---------------- Gate desk ----------------
function GateDesk({ db }: { db: DB }) {
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [type, setType] = useState<EntryType>('delivery')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [flat, setFlat] = useState('A302')
  const recent = (e: Entry) => Date.now() - e.createdAt < 30 * 60_000
  const waiting = db.entries.filter(e => e.status === 'pending' || e.status === 'approved' || (['denied', 'left_at_gate'].includes(e.status) && recent(e) && e.source === 'gate'))
  const expected = db.entries.filter(e => e.status === 'expected' && (!e.validTo || e.validTo > Date.now()))
  const inside = db.entries.filter(e => e.status === 'inside')
  const validate = () => {
    const e = actions.validatePasscode(code)
    setMsg(e ? { ok: true, t: `✓ ${e.name} → ${flatLabel(db, e.flatId)}. Let in.` } : { ok: false, t: 'Invalid or already-used passcode' }); setCode('')
  }
  const walkIn = () => { actions.logWalkIn(flat, type, name.trim(), { phone: phone || undefined, company: type === 'delivery' || type === 'cab' ? name.trim() : undefined }); setName(''); setPhone('') }
  return (
    <>
      <H1 sub="Validate passcodes, log walk-ins and track who is inside. Residents approve on their phone in real time.">Gate desk</H1>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <Card className="p-5">
            <p className="mb-3 flex items-center gap-2 font-semibold"><KeyRound size={18} className="text-brand" /> Enter passcode</p>
            <div className="flex gap-2"><input className={cx(inputCls, 'font-mono text-lg tracking-[0.3em]')} maxLength={6} inputMode="numeric" value={code} onChange={e => { setCode(e.target.value.replace(/\D/g, '')); setMsg(null) }} onKeyDown={e => e.key === 'Enter' && code.length === 6 && validate()} placeholder="6-digit code" />
              <Btn disabled={code.length !== 6} onClick={validate}>Let in</Btn></div>
            {msg && <p className={cx('mt-3 rounded-lg px-3 py-2 text-sm font-medium', msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700')}>{msg.t}</p>}
          </Card>
          <Card className="space-y-4 p-5">
            <p className="flex items-center gap-2 font-semibold"><Bell size={18} className="text-brand" /> Log a walk-in → ask resident</p>
            <div className="flex flex-wrap gap-2">{(['guest', 'delivery', 'cab', 'help', 'other'] as EntryType[]).map(t =>
              <button key={t} onClick={() => setType(t)} className={cx('flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm', type === t ? 'border-brand bg-brand text-white' : 'border-line')}>{typeIcon(t, 15)}{typeLabel[t]}</button>)}</div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={type === 'delivery' || type === 'cab' ? 'Company' : 'Visitor name'}><input className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder={type === 'delivery' ? 'e.g. Swiggy' : 'Name'} /></Field>
              <Field label="Phone"><input className={inputCls} value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ''))} maxLength={10} placeholder="Optional" /></Field>
            </div>
            <Field label="Visiting flat"><select className={cx(selCls, 'w-full')} value={flat} onChange={e => setFlat(e.target.value)}>{db.flats.map(f => <option key={f.id} value={f.id}>{flatLabel(db, f.id)} — {db.residents.filter(r => r.flatId === f.id && r.status === 'approved').map(r => r.name).join(', ') || 'vacant'}</option>)}</select></Field>
            <Btn className="w-full" disabled={name.trim().length < 2} onClick={walkIn}>Notify resident</Btn>
          </Card>
        </div>
        <div className="space-y-5">
          <Panel title="Awaiting resident" count={waiting.length}>{waiting.map(e => <GateRow key={e.id} db={db} e={e}
            action={e.status === 'approved' ? <Btn className="px-3 py-1.5 text-xs" onClick={() => actions.letIn(e.id)}>Let in</Btn> : e.status === 'pending' ? <span className="text-xs font-semibold text-amber-700">Ringing resident…</span> : <StatusPill s={e.status} />} />)}</Panel>
          <Panel title="Expected (pre-approved)" count={expected.length}>{expected.map(e => <GateRow key={e.id} db={db} e={e} highlight={e.source === 'order'}
            action={<Btn variant="outline" className="px-3 py-1.5 text-xs" onClick={() => actions.letIn(e.id)}>Let in</Btn>} />)}</Panel>
          <Panel title="Visitors inside" count={inside.length}>{inside.map(e => <GateRow key={e.id} db={db} e={e}
            action={<Btn variant="outline" className="px-3 py-1.5 text-xs" onClick={() => actions.markExit(e.id)}>Mark exit</Btn>} />)}</Panel>
        </div>
      </div>
    </>
  )
}
const Panel = ({ title, count, children }: { title: string; count: number; children: ReactNode }) =>
  <Card className="p-5"><p className="mb-2 font-semibold">{title} <span className="ml-1 rounded-full bg-page px-2 py-0.5 text-xs text-muted">{count}</span></p>
    <div className="divide-y divide-line">{count === 0 ? <p className="py-3 text-sm text-muted">None right now.</p> : children}</div></Card>
function GateRow({ db, e, action, highlight }: { db: DB; e: Entry; action: ReactNode; highlight?: boolean }) {
  return <div className={cx('flex items-center gap-3 py-3', highlight && '-mx-2 rounded-xl bg-brand-soft px-2')}>
    <span className="grid h-9 w-9 place-items-center rounded-full bg-page">{typeIcon(e.type, 16)}</span>
    <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{e.name}{highlight && <span className="ml-2 rounded bg-brand px-1.5 py-0.5 text-[10px] font-bold text-white">{APP_NAME.toUpperCase()} ORDER</span>}</p>
      <p className="text-xs text-muted">{flatLabel(db, e.flatId)} · {typeLabel[e.type]}{e.passcode ? ` · ${e.passcode}` : ''} · {fmtTime(e.enteredAt ?? e.createdAt)}</p></div>{action}</div>
}

// ---------------- Approvals ----------------
function Approvals({ db }: { db: DB }) {
  const list = db.residents.filter(r => r.status === 'pending')
  return <>
    <H1 sub="New sign-ups stay locked until verified here. Approving unlocks their app instantly.">Resident approvals</H1>
    {list.length === 0 ? <Card className="p-8 text-center text-sm text-muted">No pending requests 🎉</Card> :
      <Table head={['Name', 'Mobile', 'Flat', 'As', 'Requested', '']}>{list.map(r => <tr key={r.id}>
        <Td className="font-semibold">{r.name}</Td><Td>+91 {r.phone}</Td><Td>{flatLabel(db, r.flatId)}</Td><Td>{r.isOwner ? 'Owner' : 'Tenant'}</Td><Td>{fmtDay(r.createdAt)}, {fmtTime(r.createdAt)}</Td>
        <Td><div className="flex justify-end gap-2"><Btn variant="outline" className="px-3 py-1.5 text-xs" onClick={() => actions.setResidentStatus(r.id, 'rejected')}><X size={14} /> Reject</Btn><Btn className="px-3 py-1.5 text-xs" onClick={() => actions.setResidentStatus(r.id, 'approved')}><Check size={14} /> Approve</Btn></div></Td>
      </tr>)}</Table>}
  </>
}

// ---------------- Entry log ----------------
function EntryLog({ db }: { db: DB }) {
  const [t, setT] = useState('all'); const [q, setQ] = useState('')
  const list = db.entries.filter(e => (t === 'all' || e.type === t) && (e.name + flatLabel(db, e.flatId)).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.createdAt - a.createdAt)
  const csv = () => {
    const rows = [['Date', 'Visitor', 'Type', 'Flat', 'Status', 'In', 'Out'], ...list.map(e => [dayKey(e.createdAt), e.name, typeLabel[e.type], flatLabel(db, e.flatId), e.status, fmtTime(e.enteredAt), fmtTime(e.exitedAt)])]
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n')], { type: 'text/csv' })); a.download = 'entry-log.csv'; a.click()
  }
  return <>
    <div className="flex items-start justify-between"><H1 sub={`${list.length} entries`}>Entry log</H1><Btn variant="outline" onClick={csv}><Download size={16} /> Export CSV</Btn></div>
    <div className="mb-4 flex gap-3"><input className={cx(inputCls, 'max-w-xs')} placeholder="Search visitor or flat" value={q} onChange={e => setQ(e.target.value)} />
      <select className={selCls} value={t} onChange={e => setT(e.target.value)}><option value="all">All types</option>{Object.entries(typeLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
    <Table head={['When', 'Visitor', 'Type', 'Flat', 'Status', 'In', 'Out']}>{list.map(e => <tr key={e.id}>
      <Td className="whitespace-nowrap text-muted">{fmtDay(e.createdAt)}, {fmtTime(e.createdAt)}</Td><Td className="font-medium">{e.name}</Td><Td>{typeLabel[e.type]}</Td><Td>{flatLabel(db, e.flatId)}</Td><Td><StatusPill s={e.status} /></Td><Td>{fmtTime(e.enteredAt)}</Td><Td>{fmtTime(e.exitedAt)}</Td>
    </tr>)}</Table>
  </>
}

// ---------------- Residents ----------------
function Residents({ db }: { db: DB }) {
  const occupied = new Set(db.residents.filter(r => r.status === 'approved').map(r => r.flatId)).size
  return <>
    <H1 sub={`${db.flats.length} flats · ${occupied} occupied · ${db.residents.filter(r => r.status === 'approved').length} approved residents`}>Flats & residents</H1>
    <Table head={['Flat', 'Resident', 'Mobile', 'As', 'Status']}>{[...db.residents].sort((a, b) => a.flatId.localeCompare(b.flatId)).map(r => <tr key={r.id}>
      <Td className="font-semibold">{flatLabel(db, r.flatId)}</Td><Td>{r.name}</Td><Td>+91 {r.phone}</Td><Td>{r.isOwner ? 'Owner' : 'Tenant'}</Td>
      <Td><span className={cx('rounded-full px-2.5 py-1 text-[11px] font-semibold', { approved: 'bg-emerald-100 text-emerald-800', pending: 'bg-amber-100 text-amber-800', rejected: 'bg-red-100 text-red-700' }[r.status])}>{r.status}</span></Td>
    </tr>)}</Table>
  </>
}

// ---------------- Daily help ----------------
function HelpAdmin({ db }: { db: DB }) {
  const today = dayKey(Date.now())
  return <>
    <H1 sub="Mark staff in and out at the gate. Residents see attendance on their phone.">Daily help</H1>
    <Table head={['Staff', 'Role', 'Works at', 'Today in', 'Today out', '']}>{db.helps.map(h => {
      const a = db.attendance.find(x => x.helpId === h.id && x.date === today)
      return <tr key={h.id}>
        <Td className="font-semibold">{h.emoji} {h.name}</Td><Td>{h.role}</Td><Td>{db.flatHelp.filter(x => x.helpId === h.id).map(x => flatLabel(db, x.flatId)).join(', ') || '—'}</Td>
        <Td>{fmtTime(a?.inAt)}</Td><Td>{fmtTime(a?.outAt)}</Td>
        <Td className="text-right">{a?.outAt ? <span className="text-xs text-muted">Done</span> : <Btn variant={a ? 'outline' : 'primary'} className="px-3 py-1.5 text-xs" onClick={() => actions.markHelp(h.id)}>{a ? 'Mark out' : 'Mark in'}</Btn>}</Td>
      </tr>
    })}</Table>
  </>
}

// ---------------- Helpdesk ----------------
function Helpdesk({ db }: { db: DB }) {
  return <>
    <H1 sub="Complaints raised by residents from the app.">Helpdesk</H1>
    <Table head={['Raised', 'Flat', 'Category', 'Issue', 'Status']}>{db.complaints.map(c => <tr key={c.id}>
      <Td className="whitespace-nowrap text-muted">{fmtDay(c.createdAt)}</Td><Td className="font-semibold">{flatLabel(db, c.flatId)}</Td><Td>{c.category}</Td><Td>{c.text}</Td>
      <Td><select className={selCls} value={c.status} onChange={e => actions.setComplaint(c.id, e.target.value as 'open')}><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option></select></Td>
    </tr>)}</Table>
  </>
}

// ---------------- Notices ----------------
function Notices({ db }: { db: DB }) {
  const [title, setTitle] = useState(''); const [body, setBody] = useState('')
  return <>
    <H1 sub="Posted notices appear instantly on every resident’s Community tab.">Notices</H1>
    <div className="grid gap-5 xl:grid-cols-[360px_1fr]">
      <Card className="h-fit space-y-3 p-5">
        <p className="font-semibold">New notice</p>
        <input className={inputCls} placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} />
        <textarea className={cx(inputCls, 'h-28 resize-none')} placeholder="Message" value={body} onChange={e => setBody(e.target.value)} />
        <Btn className="w-full" disabled={!title.trim()} onClick={() => { actions.addNotice(title.trim(), body.trim()); setTitle(''); setBody('') }}>Post notice</Btn>
      </Card>
      <div className="space-y-3">{db.notices.map(n => <Card key={n.id} className="flex items-start gap-4 p-4">
        <div className="flex-1"><p className="font-semibold">{n.pinned && '📌 '}{n.title}</p><p className="mt-1 text-sm text-muted">{n.body}</p><p className="mt-2 text-xs text-muted">{fmtDay(n.createdAt)}, {fmtTime(n.createdAt)}</p></div>
        <button title="Pin" onClick={() => actions.togglePin(n.id)} className={cx('rounded-lg p-2 hover:bg-page', n.pinned ? 'text-brand' : 'text-muted')}><Pin size={16} /></button>
        <button title="Delete" onClick={() => actions.deleteNotice(n.id)} className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
      </Card>)}</div>
    </div>
  </>
}

// ---------------- Products ----------------
const CATS = ['Fruits & Veg', 'Dairy & Eggs', 'Staples', 'Snacks', 'Beverages', 'Household']
function Products({ db }: { db: DB }) {
  const [f, setF] = useState({ name: '', category: CATS[0], unit: '', price: '', emoji: '🛒' })
  return <>
    <H1 sub={`${db.products.length} products · ${db.products.filter(p => !p.inStock).length} out of stock`}>Shop · Products</H1>
    <Card className="mb-5 flex flex-wrap items-end gap-3 p-4">
      <Field label="Emoji"><input className={cx(inputCls, 'w-16 text-center')} value={f.emoji} onChange={e => setF({ ...f, emoji: e.target.value })} /></Field>
      <div className="min-w-[180px] flex-1"><Field label="Name"><input className={inputCls} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field></div>
      <Field label="Category"><select className={selCls} value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{CATS.map(c => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Unit"><input className={cx(inputCls, 'w-24')} value={f.unit} onChange={e => setF({ ...f, unit: e.target.value })} placeholder="1 kg" /></Field>
      <Field label="Price ₹"><input className={cx(inputCls, 'w-24')} inputMode="numeric" value={f.price} onChange={e => setF({ ...f, price: e.target.value.replace(/\D/g, '') })} /></Field>
      <Btn disabled={!f.name || !f.price} onClick={() => { actions.addProduct({ ...f, price: Number(f.price) }); setF({ ...f, name: '', unit: '', price: '' }) }}><Package size={16} /> Add</Btn>
    </Card>
    <Table head={['Product', 'Category', 'Unit', 'Price', 'Expiry', 'In stock']}>{db.products.map(p => <tr key={p.id}>
      <Td className="font-medium">{p.emoji} {p.name}</Td><Td>{p.category}</Td><Td>{p.unit}</Td><Td>{rupee(p.price)}</Td><Td className={cx('whitespace-nowrap', daysLeft(expiryOf(p)) <= 3 && 'font-semibold text-amber-700')}>{fmtExpiry(expiryOf(p))} <span className="text-xs text-muted">({daysLeft(expiryOf(p))}d)</span></Td>
      <Td><button onClick={() => actions.toggleStock(p.id)} className={cx('relative h-6 w-11 rounded-full transition', p.inStock ? 'bg-brand' : 'bg-line')}><span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition', p.inStock ? 'left-[22px]' : 'left-0.5')} /></button></Td>
    </tr>)}</Table>
  </>
}

// ---------------- Orders ----------------
const COLS: [OrderStatus, string, OrderStatus | null, string][] = [
  ['placed', 'New', 'packed', 'Mark packed'], ['packed', 'Packed', 'out_for_delivery', 'Send rider'], ['out_for_delivery', 'Out for delivery', 'delivered', 'Mark delivered'], ['delivered', 'Delivered', null, ''],
]
function Orders({ db }: { db: DB }) {
  return <>
    <H1 sub="Sending a rider auto-creates a pre-approved gate pass for that flat — no call to the resident.">Shop · Orders</H1>
    <div className="grid gap-4 lg:grid-cols-4">{COLS.map(([s, l, next, btn]) => {
      const list = db.orders.filter(o => o.status === s)
      return <div key={s} className="rounded-2xl bg-white/60 p-3">
        <p className="mb-3 px-1 text-sm font-bold">{l} <span className="font-normal text-muted">{list.length}</span></p>
        <div className="space-y-3">{list.map(o => { const pass = db.entries.find(e => e.orderId === o.id); return (
          <Card key={o.id} className="p-4">
            <div className="flex justify-between text-sm"><b>{o.id}</b><span className="text-muted">{flatLabel(db, o.flatId)}</span></div>
            <p className="mt-1 text-xs text-muted">{o.items.map(i => db.products.find(p => p.id === i.productId)?.emoji).join(' ')} · {o.items.reduce((a, i) => a + i.qty, 0)} items</p>
            <p className="mt-1 text-xs text-muted">{rupee(o.total)} · {o.slot} · {fmtTime(o.createdAt)}</p>
            {pass && s === 'out_for_delivery' && <p className="mt-2 rounded-lg bg-emerald-50 px-2 py-1.5 text-[11px] font-medium text-emerald-800">Gate pass {pass.passcode} · {pass.status === 'inside' ? 'rider inside' : 'pre-approved'}</p>}
            {next && <Btn className="mt-3 w-full px-3 py-2 text-xs" variant={s === 'packed' ? 'primary' : 'outline'} onClick={() => actions.setOrderStatus(o.id, next)}>{btn}</Btn>}
          </Card>) })}</div>
      </div>
    })}</div>
  </>
}

// ---------------- Alerts ----------------
function Alerts({ db }: { db: DB }) {
  return <>
    <H1 sub="SOS alerts raised by residents. Guards and committee are notified instantly.">Alerts</H1>
    {db.alerts.length === 0 ? <Card className="p-8 text-center text-sm text-muted">No alerts. All calm 🌿</Card> :
      <div className="space-y-3">{db.alerts.map(a => <Card key={a.id} className={cx('flex items-center gap-4 p-4', !a.resolved && 'ring-2 ring-red-500')}>
        <span className={cx('grid h-11 w-11 place-items-center rounded-full', a.resolved ? 'bg-page text-muted' : 'bg-red-100 text-red-600')}><Siren size={20} /></span>
        <div className="flex-1"><p className="font-semibold">{a.kind} · {flatLabel(db, a.flatId)}</p><p className="text-xs text-muted">{fmtDay(a.createdAt)}, {fmtTime(a.createdAt)} · {db.residents.find(r => r.flatId === a.flatId)?.name}</p></div>
        {a.resolved ? <span className="text-sm font-semibold text-emerald-700">Resolved</span> : <Btn onClick={() => actions.resolveAlert(a.id)}><Check size={16} /> Resolve</Btn>}
      </Card>)}</div>}
  </>
}

