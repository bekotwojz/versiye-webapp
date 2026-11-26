import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { FileBarChart, LayoutDashboard, Lock as LockIcon, Menu, ReceiptText, Settings, Store, Users, X } from 'lucide-react'
import { useLock } from './Lock'
import { Logo } from './Logo'
import { useSettings } from '../lib/settings'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/musteriler', label: 'Müşteriler', icon: Users, end: false },
  { to: '/islemler', label: 'Tüm İşlemler', icon: ReceiptText, end: false },
  { to: '/raporlar', label: 'Raporlar', icon: FileBarChart, end: false },
  { to: '/ayarlar', label: 'Ayarlar', icon: Settings, end: false },
]

export function Layout() {
  const [open, setOpen] = useState(false)
  const lock = useLock()
  const { shopName } = useSettings()
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])

  return (
    <div className="flex min-h-full">
      {open && <div className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-brand-900 text-brand-50 transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Brand dark />
          <button className="rounded-lg p-1.5 hover:bg-white/10 lg:hidden" onClick={() => setOpen(false)} aria-label="Menüyü kapat">
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-2">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? 'bg-white/15 text-white' : 'text-brand-100/80 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3">
          <button
            onClick={lock}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-brand-100/80 transition hover:bg-white/10 hover:text-white"
          >
            <LockIcon size={18} />
            Kilitle
          </button>
          <div className="mt-2 mb-4 border-t border-white/10 pt-3 text-center font-sharp text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-100/60">
            Developed by Berkay
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Üst bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button className="rounded-lg p-1.5 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Menüyü aç">
            <Menu size={22} />
          </button>
          <div className="lg:hidden">
            <Brand compact />
          </div>
          <Link
            to="/ayarlar"
            title="İşletme adını değiştir"
            className="ml-auto flex min-w-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <Store size={16} className="shrink-0 text-brand-700" />
            <span className="truncate">{shopName}</span>
          </Link>
        </header>

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

function Brand({ dark, compact }: { dark?: boolean; compact?: boolean }) {
  return (
    <Link to="/" title="Dashboard'a git" className="flex items-center gap-2.5 rounded-lg transition hover:opacity-90">
      <Logo />
      <div className={`leading-tight ${compact ? 'hidden min-[420px]:block' : ''}`}>
        <div className={`text-sm font-semibold ${dark ? 'text-white' : 'text-slate-900'}`}>Veresiye Defteri</div>
        <div className={`text-xs ${dark ? 'text-brand-100/70' : 'text-slate-500'}`}>Borç & ödeme takibi</div>
      </div>
    </Link>
  )
}
