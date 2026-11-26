import { getTxBetween } from './data'
import { sortChronological } from './ledger'
import type { Customer, Transaction } from './types'

export interface MonthKey {
  year: number
  /** 0-11 */
  month: number
}

export const monthStart = (m: MonthKey) => new Date(m.year, m.month, 1)
export const monthEnd = (m: MonthKey) => new Date(m.year, m.month + 1, 1)
export const monthLabel = (m: MonthKey) =>
  new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' }).format(monthStart(m))
export const monthSlug = (m: MonthKey) => `${m.year}-${String(m.month + 1).padStart(2, '0')}`

/** İlk işlemin ayından bugüne kadar olan aylar, yeniden eskiye. */
export function monthsSince(first: Date, now = new Date()): MonthKey[] {
  const out: MonthKey[] = []
  let y = now.getFullYear()
  let m = now.getMonth()
  while (y > first.getFullYear() || (y === first.getFullYear() && m >= first.getMonth())) {
    out.push({ year: y, month: m })
    if (--m < 0) {
      m = 11
      y--
    }
  }
  return out
}

/** Ay tamamen bitti mi? (raporu kesinleşmiş ay) */
export const isComplete = (m: MonthKey, now = new Date()) => monthEnd(m).getTime() <= now.getTime()

export interface CustomerRow {
  customerId: string
  name: string
  debt: number
  pay: number
  endBalance: number
}

export interface MonthReport {
  month: MonthKey
  generatedAt: Date
  txs: Transaction[]
  names: Map<string, string>
  totalDebt: number
  totalPay: number
  openingReceivable: number
  closingReceivable: number
  customers: CustomerRow[]
}

/**
 * Bir ayın raporunu hazırlar.
 * Ay sonu toplam alacak = bugünkü toplam alacak − (ay bittikten sonraki işlemlerin net etkisi).
 * Böylece ay öncesindeki tüm geçmişi okumaya gerek kalmaz.
 */
export async function buildMonthReport(month: MonthKey, customers: Customer[]): Promise<MonthReport> {
  const start = monthStart(month)
  const end = monthEnd(month)
  const all = await getTxBetween(start, null)
  const inMonth = sortChronological(all.filter((t) => t.date < end))
  const after = all.filter((t) => t.date >= end)

  const net = (list: Transaction[]) => list.reduce((s, t) => s + (t.type === 'borc' ? t.amount : -t.amount), 0)
  const nowReceivable = customers.reduce((s, c) => s + c.balance, 0)
  const closingReceivable = nowReceivable - net(after)
  const openingReceivable = closingReceivable - net(inMonth)

  const names = new Map(customers.map((c) => [c.id, c.fullName]))
  const byCustomer = new Map<string, CustomerRow>()
  for (const t of inMonth) {
    const row =
      byCustomer.get(t.customerId) ??
      ({ customerId: t.customerId, name: names.get(t.customerId) ?? 'Silinmiş müşteri', debt: 0, pay: 0, endBalance: 0 } as CustomerRow)
    if (t.type === 'borc') row.debt += t.amount
    else row.pay += t.amount
    row.endBalance = t.balanceAfter // kronolojik sırada son işlemin bakiyesi
    byCustomer.set(t.customerId, row)
  }

  return {
    month,
    generatedAt: new Date(),
    txs: inMonth,
    names,
    totalDebt: inMonth.filter((t) => t.type === 'borc').reduce((s, t) => s + t.amount, 0),
    totalPay: inMonth.filter((t) => t.type === 'odeme').reduce((s, t) => s + t.amount, 0),
    openingReceivable,
    closingReceivable,
    customers: [...byCustomer.values()].sort((a, b) => a.name.localeCompare(b.name, 'tr')),
  }
}
