import { formatTL } from './format'
import type { Transaction } from './types'

type Sortable = Pick<Transaction, 'date' | 'createdAt' | 'id'>

/** İşlemleri zaman sırasına (eskiden yeniye) dizer. */
export function sortChronological<T extends Sortable>(list: T[]): T[] {
  return [...list].sort(
    (a, b) =>
      a.date.getTime() - b.date.getTime() ||
      a.createdAt.getTime() - b.createdAt.getTime() ||
      a.id.localeCompare(b.id),
  )
}

export class LedgerError extends Error {}

/**
 * İşlemleri baştan sona dolaşıp her birinin sonraki bakiyesini hesaplar.
 * Bir ödeme o anki borcu aşıyorsa LedgerError fırlatır.
 */
export function recompute<T extends Sortable & Pick<Transaction, 'type' | 'amount'>>(
  list: T[],
): { rows: (T & { balanceAfter: number })[]; balance: number } {
  let balance = 0
  const rows = sortChronological(list).map((t) => {
    if (t.type === 'borc') {
      balance += t.amount
    } else {
      if (t.amount > balance) {
        throw new LedgerError(
          `Ödeme tutarı, o tarihteki borçtan fazla olamaz. O tarihteki borç: ${formatTL(balance)}`,
        )
      }
      balance -= t.amount
    }
    return { ...t, balanceAfter: balance }
  })
  return { rows, balance }
}
