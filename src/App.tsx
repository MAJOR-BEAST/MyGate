import { useEffect, useState } from 'react'
import { LayoutDashboard, Smartphone, Columns2 } from 'lucide-react'
import { AdminApp } from './admin'
import { Login, ResidentApp, Logo, type Me } from './resident'
import { cx } from './ui'

// Routes: (none) side-by-side demo on desktop · #resident · #admin
function useHash() {
  const [h, setH] = useState(location.hash.replace(/^#\/?/, '') || 'demo')
  useEffect(() => { const f = () => setH(location.hash.replace(/^#\/?/, '') || 'demo'); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return h
}
function useMe(): [Me, (m: Me) => void] {
  const read = (): Me => { try { return JSON.parse(localStorage.getItem('dwaar.me') ?? 'null') } catch { return null } }
  const [me, setMeState] = useState<Me>(read)
  const setMe = (m: Me) => { setMeState(m); try { localStorage.setItem('dwaar.me', JSON.stringify(m)) } catch { /* in-memory */ } }
  return [me, setMe]
}
function useWide() {
  const [w, setW] = useState(innerWidth >= 1000)
  useEffect(() => { const f = () => setW(innerWidth >= 1000); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  return w
}

function Resident() {
  const [me, setMe] = useMe()
  return me ? <ResidentApp me={me} setMe={setMe} /> : <Login onDone={setMe} />
}

const Phone = ({ children }: { children: React.ReactNode }) => (
  <div className="relative h-[min(844px,calc(100vh-96px))] w-[390px] shrink-0 overflow-hidden rounded-[44px] border-[10px] border-[#16151f] bg-white shadow-2xl">
    <div className="absolute left-1/2 top-2 z-[60] h-6 w-28 -translate-x-1/2 rounded-full bg-[#16151f]" />
    <div className="h-full pt-6">{children}</div>
  </div>
)

export default function App() {
  const route = useHash()
  const wide = useWide()
  if (route === 'admin' && !wide) return <AdminApp />
  if (!wide) return <div className="h-full"><Resident /></div>
  const Tab = ({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) =>
    <a href={to === 'demo' ? '#' : '#' + to} className={cx('flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm', route === to ? 'bg-white font-semibold text-ink' : 'text-white/80 hover:text-white')}>{icon}{label}</a>
  return (
    <div className="flex h-full flex-col bg-[#24215f]">
      <div className="flex items-center gap-4 px-6 py-3">
        <Logo light />
        <span className="text-sm text-white/60">Demo · resident app + society admin, live-synced</span>
        <div className="ml-auto flex gap-1 rounded-full bg-white/10 p-1">
          <Tab to="demo" icon={<Columns2 size={15} />} label="Side by side" />
          <Tab to="resident" icon={<Smartphone size={15} />} label="Resident" />
          <Tab to="admin" icon={<LayoutDashboard size={15} />} label="Admin" />
        </div>
      </div>
      {route === 'admin'
        ? <div className="min-h-0 flex-1 overflow-hidden px-6 pb-6"><div className="h-full overflow-hidden rounded-3xl bg-white shadow-2xl"><AdminApp /></div></div>
        : route === 'resident'
        ? <div className="flex flex-1 items-center justify-center pb-6"><Phone><Resident /></Phone></div>
        : <div className="flex min-h-0 flex-1 gap-6 px-6 pb-6">
          <div className="flex items-center"><Phone><Resident /></Phone></div>
          <div className="min-w-0 flex-1 overflow-hidden rounded-3xl bg-white shadow-2xl"><AdminApp compact /></div>
        </div>}
    </div>
  )
}
