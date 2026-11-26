import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, FilterX, Search } from 'lucide-react'
import { useCustomers } from '../lib/store'
import { friendlyError, watchTxRange } from '../lib/data'
import { formatDateTime, formatTL, parseTL, phoneDigits, searchKey } from '../lib/format'
import { TX_LABEL, type Transaction, type TxType } from '../lib/types'
import { ErrorBox } from './Dashboard'

const PAGE = 300

const RANGES = {
  bugun: 'Bugün',
  dun: 'Dün',
  son7: 'Son 7 gün',
  ozel: 'Özel aralık',
} as const
type RangeKey = keyof typeof RANGES

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const toDateInput = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const fromDateInput = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return y && m && d ? new Date(y, m - 1, d) : null
}

/** Seçilen aralığın [başlangıç, bitiş) sınırları */
function rangeBounds(key: RangeKey, from: string, to: string): [Date | null, Date | null] {
  const today = dayStart(new Date())
  switch (key) {
    case 'bugun':
      return [today, addDays(today, 1)]
    case 'dun':
      return [addDays(today, -1), today]
    case 'son7':
      return [addDays(today, -6), null]
    case 'ozel': {
      const f = fromDateInput(from)
      const t = fromDateInput(to)
      return [f, t ? addDays(t, 1) : null]
    }
  }
}

export function Transactions() {
  const { customers } = useCustomers()
  const [params, setParams] = useSearchParams()
  const range = (params.get('aralik') as RangeKey) in RANGES ? (params.get('aralik') as RangeKey) : 'son7'
  const setRange = (r: RangeKey) =>
    setParams(
      (p) => {
        p.set('aralik', r)
        return p
      },
      { replace: true },
    )

  const [from, setFrom] = useState(() => toDateInput(addDays(new Date(), -30)))
  const [to, setTo] = useState(() => toDateInput(new Date()))
  const [type, setType] = useState<'all' | TxType>('all')
  const [customerQ, setCustomerQ] = useState('')
  const [noteQ, setNoteQ] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')
  const [asc, setAsc] = useState(false)

  const [max, setMax] = useState(PAGE)
  const [txs, setTxs] = useState<Transaction[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [start, end] = useMemo(() => rangeBounds(range, from, to), [range, from, to])
  const startMs = start?.getTime() ?? null
  const endMs = end?.getTime() ?? null

  useEffect(() => setMax(PAGE), [startMs, endMs])
  useEffect(() => {
    setTxs(null)
    setError(null)
    return watchTxRange(
      startMs === null ? null : new Date(startMs),
      endMs === null ? null : new Date(endMs),
      max,
      setTxs,
      (e) => setError(friendlyError(e)),
    )
  }, [startMs, endMs, max])

  const byId = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers])

  const filtered = useMemo(() => {
    if (!txs) return []
    const cq = searchKey(customerQ)
    const cDigits = /\d/.test(customerQ) ? phoneDigits(customerQ) : ''
    const nq = searchKey(noteQ)
    const minK = parseTL(minAmount)
    const maxK = parseTL(maxAmount)
    const res = txs.filter((t) => {
      if (type !== 'all' && t.type !== type) return false
      if (minK !== null && t.amount < minK) return false
      if (maxK !== null && t.amount > maxK) return false
      if (nq && !searchKey(t.note).includes(nq)) return false
      if (cq) {
        const c = byId.get(t.customerId)
        if (!c) return false
        const nameHit = searchKey(c.fullName).includes(cq)
        const phoneHit = cDigits.length > 0 && phoneDigits(c.phone).includes(cDigits)
        if (!nameHit && !phoneHit) return false
      }
      return true
    })
    return asc ? [...res].reverse() : res
  }, [txs, type, customerQ, noteQ, minAmount, maxAmount, asc, byId])

  const totals = useMemo(() => {
    let debt = 0
    let pay = 0
    for (const t of filtered) t.type === 'borc' ? (debt += t.amount) : (pay += t.amount)
    return { debt, pay }
  }, [filtered])

  const hasExtraFilters = type !== 'all' || customerQ || noteQ || minAmount || maxAmount
  const clearFilters = () => {
    setType('all')
    setCustomerQ('')
    setNoteQ('')
    setMinAmount('')
    setMaxAmount('')
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Tüm İşlemler</h1>
        <p className="text-sm text-slate-500">
          {RANGES[range]}
          {txs ? ` · ${filtered.length} işlem` : ''}
        </p>
      </div>

      {/* Filtreler */}
      <section className="card space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(RANGES) as RangeKey[]).map((k) => (
            <button
              key={k}
              onClick={() => setRange(k)}
              className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
                range === k
                  ? 'border-brand-700 bg-brand-700 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-brand-600 hover:text-brand-700'
              }`}
            >
              {RANGES[k]}
            </button>
          ))}
        </div>

        {range === 'ozel' && (
          <div className="grid gap-3 sm:max-w-md sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="from">
                Başlangıç
              </label>
              <input id="from" type="date" className="input" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="to">
                Bitiş
              </label>
              <input id="to" type="date" className="input" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <span className="label">İşlem Türü</span>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  ['all', 'Tümü'],
                  ['borc', 'Borç'],
                  ['odeme', 'Ödeme'],
                ] as const
              ).map(([v, l]) => (
                <button
                  key={v}
                  onClick={() => setType(v)}
                  className={`rounded-md py-1 text-sm font-medium transition ${
                    type === v ? 'bg-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="cq">
              Müşteri
            </label>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="cq"
                className="input pl-9"
                placeholder="İsim veya telefon"
                value={customerQ}
                onChange={(e) => setCustomerQ(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="nq">
              Açıklama
            </label>
            <input
              id="nq"
              className="input"
              placeholder="Açıklamada ara"
              value={noteQ}
              onChange={(e) => setNoteQ(e.target.value)}
            />
          </div>
          <div>
            <span className="label">Tutar (₺)</span>
            <div className="flex items-center gap-2">
              <input
                className="input"
                inputMode="decimal"
                placeholder="En az"
                aria-label="En az tutar"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
              />
              <span className="text-slate-400">–</span>
              <input
                className="input"
                inputMode="decimal"
                placeholder="En çok"
                aria-label="En çok tutar"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
              />
            </div>
          </div>
        </div>

        {hasExtraFilters && (
          <button className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-rose-600" onClick={clearFilters}>
            <FilterX size={16} /> Filtreleri temizle
          </button>
        )}
      </section>

      {/* Özet */}
      <div className="grid grid-cols-3 gap-3">
        <Summary label="Verilen Borç" value={formatTL(totals.debt)} className="border-rose-100 bg-rose-50 text-rose-700" />
        <Summary label="Alınan Ödeme" value={formatTL(totals.pay)} className="border-emerald-100 bg-emerald-50 text-emerald-700" />
        <Summary label="İşlem Sayısı" value={filtered.length.toLocaleString('tr-TR')} className="border-sky-100 bg-sky-50 text-sky-700" />
      </div>

      {error && <ErrorBox>{error}</ErrorBox>}

      {/* Tablo */}
      <section className="card overflow-hidden">
        {txs === null ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">Yükleniyor…</p>
        ) : filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">Bu kriterlere uygun işlem bulunamadı.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">
                    <button
                      className="inline-flex items-center gap-1 uppercase tracking-wide hover:text-slate-800"
                      onClick={() => setAsc((v) => !v)}
                      title={asc ? 'Eskiden yeniye (değiştirmek için tıklayın)' : 'Yeniden eskiye (değiştirmek için tıklayın)'}
                    >
                      Tarih {asc ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                    </button>
                  </th>
                  <th className="px-5 py-3 font-medium">Müşteri</th>
                  <th className="px-5 py-3 font-medium">İşlem Türü</th>
                  <th className="px-5 py-3 font-medium">Açıklama</th>
                  <th className="px-5 py-3 text-right font-medium">Miktar</th>
                  <th className="px-5 py-3 text-right font-medium">Sonraki Bakiye</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="tabular whitespace-nowrap px-5 py-3 text-slate-600">{formatDateTime(t.date)}</td>
                    <td className="px-5 py-3">
                      <Link to={`/musteriler/${t.customerId}`} className="font-medium text-slate-900 hover:text-brand-700 hover:underline">
                        {byId.get(t.customerId)?.fullName ?? 'Silinmiş müşteri'}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          t.type === 'borc' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {TX_LABEL[t.type]}
                      </span>
                    </td>
                    <td className="max-w-64 truncate px-5 py-3 text-slate-600">{t.note || '—'}</td>
                    <td
                      className={`tabular whitespace-nowrap px-5 py-3 text-right font-semibold ${
                        t.type === 'borc' ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {t.type === 'borc' ? '+' : '−'}
                      {formatTL(t.amount)}
                    </td>
                    <td className="tabular whitespace-nowrap px-5 py-3 text-right text-slate-500">
                      {t.balanceAfter === 0 ? <span className="text-emerald-600">Borcu yok</span> : formatTL(t.balanceAfter)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {txs && txs.length >= max && (
          <div className="border-t border-slate-100 p-3 text-center">
            <button className="btn-ghost" onClick={() => setMax((m) => m + PAGE)}>
              Daha fazla yükle
            </button>
            <p className="mt-1 text-xs text-slate-400">Filtreler şu an yüklenen {txs.length} işlem üzerinde uygulanıyor.</p>
          </div>
        )}
      </section>
    </div>
  )
}

function Summary({ label, value, className }: { label: string; value: string; className: string }) {
  return (
    <div className={`rounded-xl border px-3 py-3 sm:px-4 ${className}`}>
      <div className="text-xs font-medium opacity-80">{label}</div>
      <div className="tabular mt-0.5 truncate text-base font-semibold sm:text-lg">{value}</div>
    </div>
  )
}
