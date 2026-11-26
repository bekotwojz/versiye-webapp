import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Phone, Plus, Search, X } from 'lucide-react'
import { useCustomers } from '../lib/store'
import { createCustomer } from '../lib/data'
import { formatPhone, formatTL, phoneDigits, searchKey } from '../lib/format'
import { CustomerForm } from '../components/CustomerForm'
import { useToast } from '../components/Toast'
import { ErrorBox } from './Dashboard'
import type { Customer } from '../lib/types'

type Filter = 'all' | 'debt'
const SORTS = {
  'name-asc': 'İsim (A → Z)',
  'name-desc': 'İsim (Z → A)',
  'balance-desc': 'Borç (büyükten küçüğe)',
  'balance-asc': 'Borç (küçükten büyüğe)',
  'date-desc': 'Kayıt tarihi (yeniden eskiye)',
  'date-asc': 'Kayıt tarihi (eskiden yeniye)',
} as const
type Sort = keyof typeof SORTS

export function Customers() {
  const { customers, loading, error } = useCustomers()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('name-asc')
  const [adding, setAdding] = useState(false)
  const navigate = useNavigate()
  const toast = useToast()

  const list = useMemo(() => {
    const text = searchKey(q)
    const digits = /\d/.test(q) ? phoneDigits(q) : ''
    const nameOnly = /[^\d\s()+-]/.test(q)
    let res = customers.filter((c) => {
      if (filter === 'debt' && c.balance <= 0) return false
      if (!text) return true
      if (searchKey(c.fullName).includes(text)) return true
      return !nameOnly && digits.length > 0 && phoneDigits(c.phone).includes(digits)
    })
    const [field, dir] = sort.split('-') as ['name' | 'balance' | 'date', 'asc' | 'desc']
    const sign = dir === 'asc' ? 1 : -1
    res = [...res].sort((a, b) => {
      const cmp =
        field === 'balance'
          ? a.balance - b.balance
          : field === 'name'
            ? a.fullName.localeCompare(b.fullName, 'tr')
            : a.no - b.no // müşteri numarası kayıt sırasıdır
      // Eşitlikte isme göre sıralanır
      return sign * cmp || a.fullName.localeCompare(b.fullName, 'tr')
    })
    return res
  }, [customers, q, filter, sort])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Müşteriler</h1>
          <p className="text-sm text-slate-500">{loading ? 'Yükleniyor…' : `${customers.length} kayıtlı müşteri`}</p>
        </div>
        <button className="btn-primary" onClick={() => setAdding(true)}>
          <Plus size={18} /> Yeni Müşteri
        </button>
      </div>

      {error && <ErrorBox>{error}</ErrorBox>}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input py-2.5 pl-10 pr-9"
            placeholder="İsim veya telefon numarası ile ara"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoFocus
          />
          {q && (
            <button
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
              onClick={() => setQ('')}
              aria-label="Aramayı temizle"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <select className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
            <option value="all">Tümü</option>
            <option value="debt">Borcu olanlar</option>
          </select>
          <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            {(Object.keys(SORTS) as Sort[]).map((k) => (
              <option key={k} value={k}>
                {SORTS[k]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">Yükleniyor…</p>
        ) : list.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            {customers.length === 0 ? 'Henüz müşteri eklenmedi.' : 'Aramanıza uygun müşteri bulunamadı.'}
          </p>
        ) : (
          <>
            {/* Masaüstü tablo */}
            <table className="hidden w-full text-sm md:table">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-16 px-5 py-3 font-medium">No</th>
                  <th className="px-5 py-3 font-medium">Ad Soyad</th>
                  <th className="px-5 py-3 font-medium">Telefon</th>
                  <th className="px-5 py-3 font-medium">Açıklama</th>
                  <th className="px-5 py-3 text-right font-medium">Bakiye</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/musteriler/${c.id}`)}
                    className="cursor-pointer transition hover:bg-brand-50/50"
                  >
                    <td className="tabular px-5 py-3 text-slate-400">{c.no}</td>
                    <td className="px-5 py-3 font-medium text-slate-900">{c.fullName}</td>
                    <td className="tabular px-5 py-3 text-slate-600">{c.phone ? formatPhone(c.phone) : '—'}</td>
                    <td className="max-w-64 truncate px-5 py-3 text-slate-500">{c.note || '—'}</td>
                    <td className="px-5 py-3 text-right">
                      <Balance c={c} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobil liste */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {list.map((c) => (
                <li
                  key={c.id}
                  onClick={() => navigate(`/musteriler/${c.id}`)}
                  className="flex cursor-pointer items-center gap-3 px-4 py-3 active:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-slate-900">{c.fullName}</div>
                    <div className="flex items-center gap-1 truncate text-xs text-slate-500">
                      {c.phone && <Phone size={12} />} {c.phone ? formatPhone(c.phone) : c.note || '—'}
                    </div>
                  </div>
                  <Balance c={c} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {adding && (
        <CustomerForm
          title="Yeni Müşteri"
          submitLabel="Müşteriyi Ekle"
          onClose={() => setAdding(false)}
          onSubmit={async (v) => {
            const id = await createCustomer(v)
            toast('Müşteri eklendi')
            navigate(`/musteriler/${id}`)
          }}
        />
      )}
    </div>
  )
}

function Balance({ c }: { c: Customer }) {
  return c.balance > 0 ? (
    <span className="tabular font-semibold text-rose-600">{formatTL(c.balance)}</span>
  ) : (
    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">Borcu yok</span>
  )
}
