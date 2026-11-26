import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, Users, Wallet } from 'lucide-react'
import { useCustomers } from '../lib/store'
import { friendlyError, watchTxSince } from '../lib/data'
import { formatTL, startOfToday } from '../lib/format'
import { TX_LABEL, type Transaction } from '../lib/types'

export function Dashboard() {
  const { customers, loading } = useCustomers()
  const [today, setToday] = useState<Transaction[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Gün değişince "bugün" sorgusunu yenilemek için
  const [dayStart, setDayStart] = useState(() => startOfToday().getTime())
  useEffect(() => {
    const t = setInterval(() => {
      const s = startOfToday().getTime()
      setDayStart((p) => (p === s ? p : s))
    }, 60_000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => watchTxSince(new Date(dayStart), setToday, (e) => setError(friendlyError(e))), [dayStart])

  const totalDebt = useMemo(() => customers.reduce((s, c) => s + c.balance, 0), [customers])
  const debtorCount = useMemo(() => customers.filter((c) => c.balance > 0).length, [customers])
  const todayDebt = today?.filter((t) => t.type === 'borc').reduce((s, t) => s + t.amount, 0) ?? 0
  const todayPay = today?.filter((t) => t.type === 'odeme').reduce((s, t) => s + t.amount, 0) ?? 0
  const names = useMemo(() => new Map(customers.map((c) => [c.id, c.fullName])), [customers])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">
          {new Intl.DateTimeFormat('tr-TR', { dateStyle: 'full' }).format(new Date(dayStart))}
        </p>
      </div>

      {error && <ErrorBox>{error}</ErrorBox>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Toplam Alacak"
          value={loading ? null : formatTL(totalDebt)}
          icon={<Wallet size={20} />}
          tone="brand"
        />
        <Stat
          label="Müşteri Sayısı"
          value={loading ? null : customers.length.toLocaleString('tr-TR')}
          hint={loading ? undefined : `${debtorCount} müşterinin borcu var`}
          icon={<Users size={20} />}
          tone="sky"
        />
        <Stat
          label="Bugün Verilen Borç"
          value={today ? formatTL(todayDebt) : null}
          hint={today ? `${today.filter((t) => t.type === 'borc').length} işlem` : undefined}
          icon={<ArrowUpRight size={20} />}
          tone="rose"
        />
        <Stat
          label="Bugün Alınan Ödeme"
          value={today ? formatTL(todayPay) : null}
          hint={today ? `${today.filter((t) => t.type === 'odeme').length} işlem` : undefined}
          icon={<ArrowDownLeft size={20} />}
          tone="emerald"
        />
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold">Bugünün İşlemleri</h2>
          <Link to="/islemler?aralik=bugun" className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-100">
            Tüm işlemler →
          </Link>
        </div>
        {today === null ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">Yükleniyor…</p>
        ) : today.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">Bugün henüz işlem yapılmadı.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {today.map((t) => (
              <li key={t.id}>
                <Link
                  to={`/musteriler/${t.customerId}`}
                  className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      t.type === 'borc' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
                    }`}
                  >
                    {t.type === 'borc' ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{names.get(t.customerId) ?? '—'}</div>
                    <div className="truncate text-xs text-slate-500">
                      {t.date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} · {TX_LABEL[t.type]}
                      {t.note && ` · ${t.note}`}
                    </div>
                  </div>
                  <span
                    className={`tabular text-sm font-semibold ${t.type === 'borc' ? 'text-rose-600' : 'text-emerald-600'}`}
                  >
                    {t.type === 'borc' ? '+' : '−'}
                    {formatTL(t.amount)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/** Kart arka planı, ikonun rengiyle eşleşen yumuşak ton */
const TONES = {
  brand: { card: 'bg-brand-50 border-brand-100', icon: 'bg-brand-100 text-brand-700', label: 'text-brand-800/70' },
  sky: { card: 'bg-sky-50 border-sky-100', icon: 'bg-sky-100 text-sky-700', label: 'text-sky-800/70' },
  rose: { card: 'bg-rose-50 border-rose-100', icon: 'bg-rose-100 text-rose-700', label: 'text-rose-800/70' },
  emerald: { card: 'bg-emerald-50 border-emerald-100', icon: 'bg-emerald-100 text-emerald-700', label: 'text-emerald-800/70' },
} as const

function Stat({
  label,
  value,
  hint,
  icon,
  tone,
}: {
  label: string
  value: string | null
  hint?: string
  icon: ReactNode
  tone: keyof typeof TONES
}) {
  const t = TONES[tone]
  return (
    <div className={`rounded-xl border p-5 shadow-sm ${t.card}`}>
      <div className="flex items-center justify-between">
        <span className={`text-sm font-medium ${t.label}`}>{label}</span>
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${t.icon}`}>{icon}</span>
      </div>
      <div className="tabular mt-3 text-2xl font-semibold text-slate-900">
        {value ?? <span className="inline-block h-7 w-28 animate-pulse rounded bg-white/70" />}
      </div>
      <div className={`mt-1 h-4 text-xs ${t.label}`}>{hint}</div>
    </div>
  )
}

export function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm break-words text-rose-700 [overflow-wrap:anywhere]">
      {children}
    </div>
  )
}
