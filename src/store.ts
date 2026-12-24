// Data layer. Today: in-browser mock (localStorage + BroadcastChannel so two tabs stay in sync).
// Later: swap the body of `update`/`load` for Supabase calls + Realtime — screens don't change.
import { useSyncExternalStore } from 'react'

export const APP_NAME = 'Dwaar'
export const SOCIETY = 'Green Valley Residency'

export type EntryType = 'guest' | 'delivery' | 'cab' | 'help' | 'other'
export type EntryStatus = 'expected' | 'pending' | 'approved' | 'denied' | 'left_at_gate' | 'inside' | 'exited'
export type OrderStatus = 'placed' | 'packed' | 'out_for_delivery' | 'delivered' | 'cancelled'

export interface Flat { id: string; tower: string; number: string }
export interface Resident { id: string; flatId: string; name: string; phone: string; isOwner: boolean; status: 'pending' | 'approved' | 'rejected'; createdAt: number }
export interface Entry {
  id: string; flatId: string; type: EntryType; name: string; phone?: string; company?: string; vehicle?: string
  status: EntryStatus; passcode?: string; validTo?: number; source: 'preapproval' | 'gate' | 'order'; orderId?: string
  createdAt: number; enteredAt?: number; exitedAt?: number
}
export interface Help { id: string; name: string; role: string; phone: string; rating: number; emoji: string }
export interface Attendance { helpId: string; date: string; inAt?: number; outAt?: number }
export interface Complaint { id: string; flatId: string; category: string; text: string; status: 'open' | 'in_progress' | 'resolved'; createdAt: number }
export interface Notice { id: string; title: string; body: string; pinned: boolean; createdAt: number }
export interface Alert { id: string; flatId: string; kind: string; message: string; resolved: boolean; createdAt: number }
export interface Product { id: string; name: string; category: string; unit: string; price: number; emoji: string; inStock: boolean; expiry?: number }
export interface Order { id: string; flatId: string; status: OrderStatus; items: { productId: string; qty: number; price: number }[]; total: number; slot: string; createdAt: number }

export interface DB {
  flats: Flat[]; residents: Resident[]; entries: Entry[]; helps: Help[]; flatHelp: { flatId: string; helpId: string }[]
  attendance: Attendance[]; complaints: Complaint[]; notices: Notice[]; alerts: Alert[]; products: Product[]; orders: Order[]
}

// ---------- helpers ----------
export const uid = () => Math.random().toString(36).slice(2, 10)
export const passcode = () => String(Math.floor(100000 + Math.random() * 900000))
const H = 3600_000, D = 24 * H
export const dayKey = (t: number) => new Date(t).toISOString().slice(0, 10)
export const fmtTime = (t?: number) => (t ? new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '—')
export const fmtDay = (t: number) => {
  const d = dayKey(t), now = Date.now()
  if (d === dayKey(now)) return 'Today'
  if (d === dayKey(now - D)) return 'Yesterday'
  return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}
export const flatLabel = (db: DB, flatId: string) => { const f = db.flats.find(x => x.id === flatId); return f ? `${f.tower}-${f.number}` : '' }
export const rupee = (n: number) => '₹' + n.toLocaleString('en-IN')
// Expiry: stored value if set, else a stable default by category (shelf life in days)
const SHELF: Record<string, number> = { 'Fruits & Veg': 4, 'Dairy & Eggs': 6, Staples: 180, Snacks: 90, Beverages: 120, Household: 365 }
export function expiryOf(p: { id: string; category: string; expiry?: number }): number {
  if (p.expiry) return p.expiry
  const base = SHELF[p.category] ?? 30, jitter = [...p.id].reduce((a, c) => a + c.charCodeAt(0), 0) % Math.max(2, Math.round(base / 3))
  const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() + (base + jitter) * D
}
export const daysLeft = (t: number) => Math.ceil((t - Date.now()) / D)
export const fmtExpiry = (t: number) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: daysLeft(t) > 300 ? 'numeric' : undefined })

// ---------- seed ----------
function seed(): DB {
  const now = Date.now()
  const flats: Flat[] = []
  for (const t of ['A', 'B']) for (let fl = 1; fl <= 5; fl++) for (const n of [1, 2]) flats.push({ id: `${t}${fl}0${n}`, tower: `Tower ${t}`, number: `${fl}0${n}` })
  const people: [string, string, string][] = [
    ['A302', 'Rohan Mehta', '9876543210'], ['B101', 'Rohan Mehta', '9876543210'], ['A101', 'Priya Sharma', '9811111111'],
    ['A102', 'Arjun Nair', '9822222222'], ['A201', 'Kavya Iyer', '9833333333'], ['A202', 'Vikram Singh', '9844444444'],
    ['A301', 'Neha Gupta', '9855555555'], ['A401', 'Sameer Khan', '9866666666'], ['A402', 'Ananya Rao', '9877777777'],
    ['A501', 'Rahul Verma', '9888888888'], ['A502', 'Meera Joshi', '9899999999'], ['B102', 'Karan Malhotra', '9712345678'],
    ['B201', 'Isha Kapoor', '9723456789'], ['B202', 'Aditya Desai', '9734567890'], ['B301', 'Pooja Reddy', '9745678901'],
    ['B302', 'Nikhil Bansal', '9756789012'], ['B401', 'Sneha Pillai', '9767890123'], ['B402', 'Manish Agarwal', '9778901234'],
    ['B501', 'Tanvi Shah', '9789012345'], ['B502', 'Harsh Choudhary', '9790123456'],
  ]
  const residents: Resident[] = people.map(([f, name, phone], i) => ({ id: 'r' + i, flatId: f, name, phone, isOwner: i % 3 !== 2, status: 'approved', createdAt: now - 90 * D }))
  residents.push({ id: 'rp1', flatId: 'B302', name: 'Aman Tiwari', phone: '9700000001', isOwner: false, status: 'pending', createdAt: now - 3 * H })

  const helps: Help[] = [
    { id: 'h1', name: 'Sunita', role: 'Maid', phone: '9000000001', rating: 4.8, emoji: '🧹' },
    { id: 'h2', name: 'Lakshmi', role: 'Cook', phone: '9000000002', rating: 4.6, emoji: '🍳' },
    { id: 'h3', name: 'Ramesh', role: 'Driver', phone: '9000000003', rating: 4.5, emoji: '🚗' },
    { id: 'h4', name: 'Ajay', role: 'Car cleaner', phone: '9000000004', rating: 4.2, emoji: '🧽' },
    { id: 'h5', name: 'Meena', role: 'Maid', phone: '9000000005', rating: 4.7, emoji: '🧹' },
    { id: 'h6', name: 'Sanjay', role: 'Laundry', phone: '9000000006', rating: 4.4, emoji: '👕' },
  ]
  const attendance: Attendance[] = []
  for (let d = 6; d >= 0; d--) for (const h of helps) {
    if ((d + h.id.charCodeAt(1)) % 6 === 0) continue // some absences
    const base = new Date(now - d * D); base.setHours(7 + Number(h.id[1]) % 4, (Number(h.id[1]) * 7) % 60, 0, 0)
    if (d === 0 && base.getTime() > now) continue
    attendance.push({ helpId: h.id, date: dayKey(base.getTime()), inAt: base.getTime(), outAt: d === 0 ? undefined : base.getTime() + 2 * H })
  }

  const e = (o: Partial<Entry> & Pick<Entry, 'flatId' | 'type' | 'name' | 'status'>, ago: number): Entry =>
    ({ id: uid(), source: 'gate', createdAt: now - ago, enteredAt: ['inside', 'exited'].includes(o.status) ? now - ago : undefined, exitedAt: o.status === 'exited' ? now - ago + 40 * 60_000 : undefined, ...o })
  const entries: Entry[] = [
    e({ flatId: 'A302', type: 'delivery', name: 'Swiggy', company: 'Swiggy', status: 'exited' }, 3 * H),
    e({ flatId: 'A302', type: 'guest', name: 'Ankit Mehta', phone: '9123456780', status: 'exited', source: 'preapproval', passcode: '482913' }, 26 * H),
    e({ flatId: 'A302', type: 'cab', name: 'Uber', company: 'Uber', vehicle: 'MH02 AB 4411', status: 'exited' }, 30 * H),
    e({ flatId: 'A302', type: 'delivery', name: 'Amazon', company: 'Amazon', status: 'left_at_gate' }, 50 * H),
    e({ flatId: 'A302', type: 'other', name: 'Plumber - Suresh', status: 'exited' }, 75 * H),
    e({ flatId: 'A302', type: 'guest', name: 'Riya', status: 'denied' }, 98 * H),
    e({ flatId: 'A101', type: 'delivery', name: 'Zepto', company: 'Zepto', status: 'inside' }, 0.2 * H),
    e({ flatId: 'B201', type: 'guest', name: 'Rajeev Kapoor', status: 'inside', source: 'preapproval', passcode: '771204' }, 1.1 * H),
    e({ flatId: 'A402', type: 'cab', name: 'Ola', company: 'Ola', vehicle: 'MH01 CD 9921', status: 'exited' }, 5 * H),
    e({ flatId: 'B402', type: 'delivery', name: 'Flipkart', company: 'Flipkart', status: 'exited' }, 7 * H),
    e({ flatId: 'A201', type: 'guest', name: 'Deepa', status: 'exited' }, 20 * H),
    e({ flatId: 'B102', type: 'delivery', name: 'Blinkit', company: 'Blinkit', status: 'exited' }, 22 * H),
    { id: uid(), flatId: 'A302', type: 'guest', name: 'Nisha (sister)', phone: '9988776655', status: 'expected', source: 'preapproval', passcode: '305118', validTo: now + 8 * H, createdAt: now - H },
    { id: uid(), flatId: 'B301', type: 'cab', name: 'Uber', company: 'Uber', status: 'expected', source: 'preapproval', passcode: '640022', validTo: now + 2 * H, createdAt: now - 0.5 * H },
  ]

  const P = (category: string, list: [string, string, number, string][]) => list.map(([name, unit, price, emoji]) => ({ id: uid(), name, category, unit, price, emoji, inStock: true }))
  const products: Product[] = [
    ...P('Fruits & Veg', [['Bananas', '6 pcs', 48, '🍌'], ['Apples (Shimla)', '1 kg', 180, '🍎'], ['Tomatoes', '1 kg', 40, '🍅'], ['Onions', '1 kg', 35, '🧅'], ['Potatoes', '1 kg', 30, '🥔'], ['Spinach', '250 g', 25, '🥬'], ['Coriander', '100 g', 15, '🌿'], ['Lemons', '4 pcs', 20, '🍋']]),
    ...P('Dairy & Eggs', [['Toned Milk', '500 ml', 28, '🥛'], ['Curd', '400 g', 45, '🥣'], ['Paneer', '200 g', 90, '🧀'], ['Butter', '100 g', 58, '🧈'], ['Eggs', '6 pcs', 48, '🥚'], ['Bread', '400 g', 45, '🍞']]),
    ...P('Staples', [['Basmati Rice', '1 kg', 140, '🍚'], ['Atta', '5 kg', 260, '🌾'], ['Toor Dal', '1 kg', 160, '🫘'], ['Sunflower Oil', '1 L', 155, '🫗'], ['Sugar', '1 kg', 48, '🧂'], ['Salt', '1 kg', 25, '🧂']]),
    ...P('Snacks', [['Potato Chips', '90 g', 30, '🥔'], ['Biscuits', '200 g', 35, '🍪'], ['Namkeen', '200 g', 55, '🥜'], ['Dark Chocolate', '80 g', 99, '🍫'], ['Instant Noodles', '4 pack', 56, '🍜']]),
    ...P('Beverages', [['Tea', '250 g', 140, '🍵'], ['Coffee', '100 g', 210, '☕'], ['Orange Juice', '1 L', 120, '🧃'], ['Soda', '750 ml', 40, '🥤'], ['Coconut Water', '200 ml', 45, '🥥']]),
    ...P('Household', [['Dishwash Liquid', '500 ml', 105, '🧴'], ['Detergent', '1 kg', 130, '🧺'], ['Floor Cleaner', '1 L', 160, '🧽'], ['Tissue Roll', '4 pack', 120, '🧻'], ['Garbage Bags', '30 pcs', 90, '🗑️']]),
  ]
  products[7].inStock = false

  return {
    flats, residents, entries, helps,
    flatHelp: [{ flatId: 'A302', helpId: 'h1' }, { flatId: 'A302', helpId: 'h2' }, { flatId: 'A302', helpId: 'h3' }, { flatId: 'B101', helpId: 'h5' }],
    attendance,
    complaints: [
      { id: uid(), flatId: 'A302', category: 'Plumbing', text: 'Water leakage in kitchen sink pipe', status: 'in_progress', createdAt: now - 2 * D },
      { id: uid(), flatId: 'A101', category: 'Lift', text: 'Tower A lift making noise', status: 'open', createdAt: now - 5 * H },
      { id: uid(), flatId: 'B202', category: 'Parking', text: 'Unknown car in my slot B-14', status: 'resolved', createdAt: now - 4 * D },
    ],
    notices: [
      { id: uid(), title: 'Water supply cut — Wed 10am–2pm', body: 'Tank cleaning in both towers. Please store water in advance.', pinned: true, createdAt: now - 6 * H },
      { id: uid(), title: 'Christmas get-together 🎄', body: 'Clubhouse, 24 Dec, 7pm onwards. Kids’ games + potluck.', pinned: false, createdAt: now - D },
      { id: uid(), title: 'Fresh groceries now inside the app', body: `${APP_NAME} Shop delivers fruits, veg, dairy & staples to your door in 30 mins. Delivery riders are auto-approved at the gate.`, pinned: false, createdAt: now - 2 * D },
      { id: uid(), title: 'Maintenance dues reminder', body: 'Q4 dues are payable by 31 Dec at the society office.', pinned: false, createdAt: now - 5 * D },
    ],
    alerts: [], products,
    orders: [
      { id: 'ORD1041', flatId: 'A302', status: 'delivered', items: [{ productId: products[8].id, qty: 2, price: 28 }, { productId: products[12].id, qty: 1, price: 48 }], total: 104, slot: 'Express · 30 min', createdAt: now - 2 * D },
      { id: 'ORD1042', flatId: 'B202', status: 'placed', items: [{ productId: products[0].id, qty: 1, price: 48 }, { productId: products[2].id, qty: 2, price: 40 }], total: 128, slot: 'Express · 30 min', createdAt: now - 0.3 * H },
      { id: 'ORD1043', flatId: 'A201', status: 'packed', items: [{ productId: products[15].id, qty: 1, price: 260 }], total: 260, slot: 'Today 6–8 pm', createdAt: now - H },
    ],
  }
}

// ---------- store ----------
const KEY = 'dwaar.db.v1'
const store = (() => { try { return window.localStorage } catch { return null } })()
function load(): DB {
  try { const raw = store?.getItem(KEY); if (raw) return JSON.parse(raw) } catch { /* fall through */ }
  return seed()
}
let db: DB = load()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(l => l())
let bc: BroadcastChannel | null = null
try { bc = new BroadcastChannel('dwaar'); bc.onmessage = () => { db = load(); emit() } } catch { /* single-tab only */ }

function persist() { try { store?.setItem(KEY, JSON.stringify(db)) } catch { /* in-memory only */ } bc?.postMessage('sync'); emit() }
export function update(fn: (d: DB) => void) { const next = structuredClone(db); fn(next); db = next; persist() }
export function resetDemo() { db = seed(); persist() }
export function useDB() { return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb) }, () => db) }

// ---------- actions (the core logic) ----------
export const actions = {
  preapprove(flatId: string, type: EntryType, name: string, extra: Partial<Entry>, hours: number): Entry {
    const en: Entry = { id: uid(), flatId, type, name, status: 'expected', source: 'preapproval', passcode: passcode(), validTo: Date.now() + hours * H, createdAt: Date.now(), ...extra }
    update(d => { d.entries.unshift(en) })
    return en
  },
  /** Gate desk: validate a passcode → visitor goes inside */
  validatePasscode(code: string): Entry | null {
    const en = db.entries.find(x => x.passcode === code && x.status === 'expected')
    if (!en) return null
    update(d => { const x = d.entries.find(y => y.id === en.id)!; x.status = 'inside'; x.enteredAt = Date.now() })
    return en
  },
  /** Gate desk: walk-in → resident gets a live approval request */
  logWalkIn(flatId: string, type: EntryType, name: string, extra: Partial<Entry>) {
    update(d => { d.entries.unshift({ id: uid(), flatId, type, name, status: 'pending', source: 'gate', createdAt: Date.now(), ...extra }) })
  },
  respond(entryId: string, status: 'approved' | 'denied' | 'left_at_gate') {
    update(d => { const x = d.entries.find(y => y.id === entryId); if (x) x.status = status })
  },
  letIn(entryId: string) { update(d => { const x = d.entries.find(y => y.id === entryId); if (x) { x.status = 'inside'; x.enteredAt = Date.now() } }) },
  markExit(entryId: string) { update(d => { const x = d.entries.find(y => y.id === entryId); if (x) { x.status = 'exited'; x.exitedAt = Date.now() } }) },
  cancelEntry(entryId: string) { update(d => { d.entries = d.entries.filter(y => y.id !== entryId) }) },

  signUp(phone: string, name: string, flatId: string, isOwner: boolean) {
    update(d => { d.residents.push({ id: uid(), flatId, name, phone, isOwner, status: 'pending', createdAt: Date.now() }) })
  },
  setResidentStatus(id: string, status: 'approved' | 'rejected') { update(d => { const r = d.residents.find(x => x.id === id); if (r) r.status = status }) },

  raiseAlert(flatId: string, kind: string, message: string) { update(d => { d.alerts.unshift({ id: uid(), flatId, kind, message, resolved: false, createdAt: Date.now() }) }) },
  resolveAlert(id: string) { update(d => { const a = d.alerts.find(x => x.id === id); if (a) a.resolved = true }) },

  raiseComplaint(flatId: string, category: string, text: string) { update(d => { d.complaints.unshift({ id: uid(), flatId, category, text, status: 'open', createdAt: Date.now() }) }) },
  setComplaint(id: string, status: Complaint['status']) { update(d => { const c = d.complaints.find(x => x.id === id); if (c) c.status = status }) },

  addNotice(title: string, body: string) { update(d => { d.notices.unshift({ id: uid(), title, body, pinned: false, createdAt: Date.now() }) }) },
  togglePin(id: string) { update(d => { const n = d.notices.find(x => x.id === id); if (n) n.pinned = !n.pinned }) },
  deleteNotice(id: string) { update(d => { d.notices = d.notices.filter(x => x.id !== id) }) },

  addHelp(flatId: string, helpId: string) { update(d => { if (!d.flatHelp.some(x => x.flatId === flatId && x.helpId === helpId)) d.flatHelp.push({ flatId, helpId }) }) },
  removeHelp(flatId: string, helpId: string) { update(d => { d.flatHelp = d.flatHelp.filter(x => !(x.flatId === flatId && x.helpId === helpId)) }) },
  markHelp(helpId: string) {
    update(d => {
      const today = dayKey(Date.now()); const a = d.attendance.find(x => x.helpId === helpId && x.date === today)
      if (!a) d.attendance.push({ helpId, date: today, inAt: Date.now() })
      else if (!a.outAt) a.outAt = Date.now()
    })
  },

  placeOrder(flatId: string, cart: Record<string, number>, slot: string): string {
    const id = 'ORD' + (1044 + db.orders.length)
    update(d => {
      const items = Object.entries(cart).filter(([, q]) => q > 0).map(([productId, qty]) => ({ productId, qty, price: d.products.find(p => p.id === productId)!.price }))
      d.orders.unshift({ id, flatId, status: 'placed', items, total: items.reduce((s, i) => s + i.qty * i.price, 0), slot, createdAt: Date.now() })
    })
    return id
  },
  /** Moving an order to out_for_delivery auto-creates a pre-approved gate entry for the rider */
  setOrderStatus(id: string, status: OrderStatus) {
    update(d => {
      const o = d.orders.find(x => x.id === id); if (!o) return
      o.status = status
      if (status === 'out_for_delivery' && !d.entries.some(en => en.orderId === id))
        d.entries.unshift({ id: uid(), flatId: o.flatId, type: 'delivery', name: `${APP_NAME} rider · ${id}`, company: APP_NAME, status: 'expected', source: 'order', orderId: id, passcode: passcode(), validTo: Date.now() + 2 * H, createdAt: Date.now() })
      if (status === 'delivered') {
        const en = d.entries.find(x => x.orderId === id)
        if (en && en.status !== 'exited') { en.status = 'exited'; en.enteredAt ??= Date.now() - 10 * 60_000; en.exitedAt = Date.now() }
      }
    })
  },
  toggleStock(id: string) { update(d => { const p = d.products.find(x => x.id === id); if (p) p.inStock = !p.inStock }) },
  addProduct(p: Omit<Product, 'id' | 'inStock'>) { update(d => { d.products.unshift({ ...p, id: uid(), inStock: true }) }) },
}
