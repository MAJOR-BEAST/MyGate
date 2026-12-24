import { useState } from 'react'
import { Check, ClipboardList, Minus, Plus, Search, ShieldAlert, ShoppingCart, X } from 'lucide-react'
import { APP_NAME, actions, daysLeft, expiryOf, fmtDay, fmtExpiry, fmtTime, rupee, type DB, type Order, type Resident } from './store'
import { Btn, Card, Sheet, cx, inputCls } from './ui'

const CATS = ['All', 'Fruits & Veg', 'Dairy & Eggs', 'Staples', 'Snacks', 'Beverages', 'Household']
const SLOTS = ['Express · 30 min', 'Today 6–8 pm', 'Tomorrow 7–9 am']
const STEPS: [Order['status'], string][] = [['placed', 'Order placed'], ['packed', 'Packed'], ['out_for_delivery', 'Out for delivery'], ['delivered', 'Delivered']]

export function Shop({ db, me, toast }: { db: DB; me: Resident; toast: (s: string) => void }) {
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const [searching, setSearching] = useState(false)
  const [cart, setCart] = useState<Record<string, number>>({})
  const [cartOpen, setCartOpen] = useState(false)
  const [ordersOpen, setOrdersOpen] = useState(false)
  const [slot, setSlot] = useState(SLOTS[0])
  const list = db.products.filter(p => (cat === 'All' || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase()))
  const count = Object.values(cart).reduce((a, b) => a + b, 0)
  const subtotal = Object.entries(cart).reduce((s, [id, n]) => s + n * (db.products.find(p => p.id === id)?.price ?? 0), 0)
  const fee = subtotal >= 199 || subtotal === 0 ? 0 : 25
  const set = (id: string, d: number) => setCart(c => { const n = Math.max(0, (c[id] ?? 0) + d); const x = { ...c, [id]: n }; if (!n) delete x[id]; return x })
  const myOrders = db.orders.filter(o => o.flatId === me.flatId)

  return (
    <div className="min-h-full bg-white pb-24">
      <div className="sticky top-0 z-10 bg-white px-4 pb-2 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="text-[26px] font-bold">Shop</h2>
          <div className="flex items-center gap-4">
            <button onClick={() => setSearching(!searching)}><Search size={24} /></button>
            <button onClick={() => count && setCartOpen(true)} className="relative"><ShoppingCart size={24} />{count > 0 && <span className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-brand text-[10px] font-bold text-white">{count}</span>}</button>
            <button onClick={() => setOrdersOpen(true)}><ClipboardList size={24} /></button>
          </div>
        </div>
        {searching && <div className="relative mt-3"><input autoFocus className={inputCls} placeholder="Search milk, atta, chips…" value={q} onChange={e => setQ(e.target.value)} />{q && <button onClick={() => setQ('')} className="absolute right-3 top-3"><X size={18} /></button>}</div>}
        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">{CATS.map(c =>
          <button key={c} onClick={() => setCat(c)} className={cx('shrink-0 rounded-full border px-3.5 py-1.5 text-sm', cat === c ? 'border-brand bg-brand text-white' : 'border-line bg-white')}>{c}</button>)}</div>
      </div>
      <div className="mx-4 mt-2 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 p-3.5">
        <span className="text-2xl">⚡</span><div className="text-sm"><b>Delivered in 30 min</b> · free above ₹199<br /><span className="text-xs text-muted">Rider is auto-approved at your gate — no calls</span></div>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4">{list.map(p => {
        const n = cart[p.id] ?? 0
        return <div key={p.id} className={cx('rounded-2xl border border-line p-3', !p.inStock && 'opacity-50')}>
          <div className="grid h-24 place-items-center rounded-xl bg-page text-5xl">{p.emoji}</div>
          <p className="mt-2 line-clamp-1 text-sm font-semibold">{p.name}</p>
          <p className="text-xs text-muted">{p.unit}</p>
          {(() => { const e = expiryOf(p), d = daysLeft(e); return <p className={cx('mt-0.5 text-[11px] font-medium', d <= 3 ? 'text-amber-700' : 'text-emerald-700')}>Exp: {fmtExpiry(e)}{d <= 3 ? ` · ${d}d left` : ''}</p> })()}
          <div className="mt-2 flex items-center justify-between">
            <span className="font-bold">{rupee(p.price)}</span>
            {!p.inStock ? <span className="text-[11px] font-semibold text-muted">Out of stock</span>
              : n === 0 ? <button onClick={() => set(p.id, 1)} className="rounded-lg border border-brand px-3.5 py-1 text-xs font-bold text-brand">ADD</button>
                : <span className="flex items-center gap-2 rounded-lg bg-brand px-1.5 py-1 text-white"><button onClick={() => set(p.id, -1)}><Minus size={14} /></button><span className="w-4 text-center text-xs font-bold">{n}</span><button onClick={() => set(p.id, 1)}><Plus size={14} /></button></span>}
          </div>
        </div>
      })}</div>

      {count > 0 && <button onClick={() => setCartOpen(true)} className="sticky bottom-3 mx-4 flex w-[calc(100%-2rem)] items-center justify-between rounded-2xl bg-brand px-5 py-3.5 text-white shadow-lg">
        <span className="text-left text-sm"><b>{count} item{count > 1 && 's'}</b> · {rupee(subtotal)}</span><span className="font-semibold">View cart →</span></button>}

      <Sheet open={cartOpen} onClose={() => setCartOpen(false)} title="Your cart">
        <div className="divide-y divide-line">{Object.entries(cart).map(([id, n]) => { const p = db.products.find(x => x.id === id)!; return (
          <div key={id} className="flex items-center gap-3 py-3"><span className="text-3xl">{p.emoji}</span><div className="flex-1"><p className="text-sm font-semibold">{p.name}</p><p className="text-xs text-muted">{p.unit} · Exp {fmtExpiry(expiryOf(p))}</p></div>
            <span className="flex items-center gap-2 rounded-lg border border-brand px-1.5 py-1 text-brand"><button onClick={() => set(id, -1)}><Minus size={14} /></button><span className="w-4 text-center text-xs font-bold">{n}</span><button onClick={() => set(id, 1)}><Plus size={14} /></button></span>
            <span className="w-14 text-right text-sm font-semibold">{rupee(n * p.price)}</span></div>) })}</div>
        <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-muted">Delivery slot</p>
        <div className="flex flex-wrap gap-2">{SLOTS.map(s => <button key={s} onClick={() => setSlot(s)} className={cx('rounded-full border px-3.5 py-1.5 text-sm', slot === s ? 'border-brand bg-brand-soft text-brand' : 'border-line')}>{s}</button>)}</div>
        <div className="mt-5 space-y-1.5 rounded-xl bg-page p-4 text-sm">
          <div className="flex justify-between"><span>Item total</span><span>{rupee(subtotal)}</span></div>
          <div className="flex justify-between"><span>Delivery fee</span><span>{fee ? rupee(fee) : 'FREE'}</span></div>
          <div className="flex justify-between border-t border-line pt-1.5 font-bold"><span>To pay</span><span>{rupee(subtotal + fee)}</span></div>
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-muted"><ShieldAlert size={14} className="text-brand" /> Pay by cash or UPI on delivery. Rider gets a gate pass automatically.</p>
        <Btn className="mt-4 w-full" onClick={() => { const id = actions.placeOrder(me.flatId, cart, slot); setCart({}); setCartOpen(false); setOrdersOpen(true); toast(`Order ${id} placed`) }}>Place order · {rupee(subtotal + fee)}</Btn>
      </Sheet>

      <Sheet open={ordersOpen} onClose={() => setOrdersOpen(false)} title="My orders">
        {myOrders.length === 0 && <p className="py-6 text-center text-sm text-muted">No orders yet.</p>}
        <div className="space-y-3">{myOrders.map(o => <OrderCard key={o.id} o={o} db={db} />)}</div>
      </Sheet>
    </div>
  )
}

function OrderCard({ o, db }: { o: Order; db: DB }) {
  const idx = STEPS.findIndex(s => s[0] === o.status)
  const pass = db.entries.find(e => e.orderId === o.id)
  return (
    <Card className="border border-line p-4 shadow-none">
      <div className="flex justify-between text-sm"><b>{o.id}</b><span className="text-muted">{fmtDay(o.createdAt)}, {fmtTime(o.createdAt)}</span></div>
      <p className="mt-1 text-xs text-muted">{o.items.reduce((a, i) => a + i.qty, 0)} items · {rupee(o.total)} · {o.slot}</p>
      {o.status === 'cancelled' ? <p className="mt-3 text-sm font-semibold text-red-600">Cancelled</p> :
        <div className="mt-4 space-y-3">{STEPS.map(([s, l], i) =>
          <div key={s} className="flex items-start gap-3">
            <span className={cx('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full', i <= idx ? 'bg-brand text-white' : 'border-2 border-line')}>{i <= idx && <Check size={12} strokeWidth={3} />}</span>
            <div className="text-sm"><p className={cx(i <= idx ? 'font-semibold' : 'text-muted')}>{l}</p>
              {s === 'out_for_delivery' && i <= idx && pass && <p className="text-xs text-emerald-700">🛡️ {APP_NAME} rider pre-approved at gate · code {pass.passcode}</p>}</div>
          </div>)}</div>}
    </Card>
  )
}
