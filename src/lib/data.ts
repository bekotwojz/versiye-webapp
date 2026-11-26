// Veri katmanı: sayfaların kullandığı okuma / yazma fonksiyonları.
// Arka planda tarayıcı içi depo (db.ts) kullanılır; dışarıya verilen arayüz
// bir sunucu veritabanına geçilse de değişmeyecek şekilde asenkron ve "canlı dinleme" tarzındadır.
import { commit, getState, newId, replaceState, subscribe, emptyState, type StoredCustomer, type StoredTx } from './db'
import { createDemoState } from './demo'
import { normalizeText, phoneDigits } from './format'
import { LedgerError, recompute } from './ledger'
import type { Customer, Transaction, TxType } from './types'

export { LedgerError }

function toCustomer(c: StoredCustomer): Customer {
  return {
    id: c.id,
    no: c.no,
    fullName: c.fullName,
    phone: c.phone ?? '',
    note: c.note ?? '',
    balance: c.balance ?? 0,
    createdAt: new Date(c.createdAt),
  }
}

function toTx(t: StoredTx): Transaction {
  return {
    id: t.id,
    customerId: t.customerId,
    type: t.type,
    amount: t.amount,
    note: t.note ?? '',
    date: new Date(t.date),
    balanceAfter: t.balanceAfter ?? 0,
    createdAt: new Date(t.createdAt),
  }
}

const allTx = () => Object.values(getState().transactions)
const newestFirst = (a: StoredTx, b: StoredTx) => b.date - a.date || b.createdAt - a.createdAt
const oldestFirst = (a: StoredTx, b: StoredTx) => a.date - b.date || a.createdAt - b.createdAt

type OnError = (e: Error) => void

/** Veriyi hesaplayıp geri çağırır; depo her değiştiğinde tekrarlar. Aboneliği bitiren fonksiyon döner. */
function watch<T>(compute: () => T, cb: (v: T) => void, onError: OnError): () => void {
  const run = () => {
    try {
      cb(compute())
    } catch (e) {
      onError(e instanceof Error ? e : new Error(String(e)))
    }
  }
  run()
  return subscribe(run)
}

/** Hataları kullanıcıya anlaşılır Türkçe mesaja çevirir. */
export function friendlyError(e: unknown): string {
  if ((e as DOMException)?.name === 'QuotaExceededError') return 'Tarayıcı depolama alanı doldu. Eski kayıtları silin.'
  return e instanceof Error ? e.message : 'Bilinmeyen bir hata oluştu.'
}

// ---------- Okuma ----------

export function watchCustomers(cb: (list: Customer[]) => void, onError: OnError) {
  return watch(
    () =>
      Object.values(getState().customers)
        .sort((a, b) => a.no - b.no)
        .map(toCustomer),
    cb,
    onError,
  )
}

/** Müşterinin işlemleri, yeniden eskiye. max null ise tümü. */
export function watchCustomerTx(
  customerId: string,
  max: number | null,
  cb: (list: Transaction[]) => void,
  onError: OnError,
) {
  return watch(
    () => {
      const list = allTx()
        .filter((t) => t.customerId === customerId)
        .sort(newestFirst)
      return (max ? list.slice(0, max) : list).map(toTx)
    },
    cb,
    onError,
  )
}

/** Belirli bir andan itibaren tüm işlemler (dashboard'daki "bugün" hesapları). */
export function watchTxSince(since: Date, cb: (list: Transaction[]) => void, onError: OnError) {
  const from = since.getTime()
  return watch(
    () =>
      allTx()
        .filter((t) => t.date >= from)
        .sort(newestFirst)
        .map(toTx),
    cb,
    onError,
  )
}

/** Tarih aralığındaki işlemler, yeniden eskiye. start/end null ise o taraf açık. */
export function watchTxRange(
  start: Date | null,
  end: Date | null,
  max: number,
  cb: (list: Transaction[]) => void,
  onError: OnError,
) {
  const from = start?.getTime() ?? -Infinity
  const to = end?.getTime() ?? Infinity
  return watch(
    () =>
      allTx()
        .filter((t) => t.date >= from && t.date < to)
        .sort(newestFirst)
        .slice(0, max)
        .map(toTx),
    cb,
    onError,
  )
}

/** İlk işlemin tarihi (raporlanacak ilk ay için). Hiç işlem yoksa null. */
export async function getFirstTxDate(): Promise<Date | null> {
  const list = allTx()
  if (!list.length) return null
  return new Date(Math.min(...list.map((t) => t.date)))
}

/** [start, end) aralığındaki işlemler, eskiden yeniye. end null ise bugüne kadar. */
export async function getTxBetween(start: Date, end: Date | null): Promise<Transaction[]> {
  const from = start.getTime()
  const to = end?.getTime() ?? Infinity
  return allTx()
    .filter((t) => t.date >= from && t.date < to)
    .sort(oldestFirst)
    .map(toTx)
}

export function watchRecentTx(max: number, cb: (list: Transaction[]) => void, onError: OnError) {
  return watch(() => allTx().sort(newestFirst).slice(0, max).map(toTx), cb, onError)
}

// ---------- Müşteri yazma ----------

export interface CustomerInput {
  fullName: string
  phone: string
  note: string
}

function customerFields(input: CustomerInput) {
  const fullName = input.fullName.trim().replace(/\s+/g, ' ')
  if (!fullName) throw new LedgerError('Müşteri adı boş olamaz.')
  return {
    fullName,
    fullNameLower: normalizeText(fullName),
    phone: input.phone.trim(),
    phoneDigits: phoneDigits(input.phone),
    note: input.note.trim(),
  }
}

export async function createCustomer(input: CustomerInput): Promise<string> {
  const id = newId()
  const fields = customerFields(input)
  commit((s) => {
    const now = Date.now()
    const no = s.lastNo + 1
    return {
      ...s,
      lastNo: no,
      customers: { ...s.customers, [id]: { id, no, ...fields, balance: 0, createdAt: now, updatedAt: now } },
    }
  })
  return id
}

export async function updateCustomer(customerId: string, input: CustomerInput) {
  const fields = customerFields(input)
  commit((s) => {
    const c = s.customers[customerId]
    if (!c) throw new LedgerError('Müşteri bulunamadı.')
    return { ...s, customers: { ...s.customers, [customerId]: { ...c, ...fields, updatedAt: Date.now() } } }
  })
}

/** Müşteriyi ve tüm işlemlerini siler. Sadece borcu 0 olan müşteri silinebilir. */
export async function deleteCustomer(customer: Customer) {
  if (customer.balance !== 0) throw new LedgerError('Borcu olan müşteri silinemez.')
  commit((s) => {
    const customers = { ...s.customers }
    delete customers[customer.id]
    const transactions = Object.fromEntries(
      Object.entries(s.transactions).filter(([, t]) => t.customerId !== customer.id),
    )
    return { ...s, customers, transactions }
  })
}

// ---------- İşlem yazma ----------

export interface TxInput {
  type: TxType
  amount: number
  note: string
  date: Date
}

type Draft = Omit<Transaction, 'balanceAfter'> & { balanceAfter?: number }

/**
 * Bir müşterinin işlem listesine ekleme / düzenleme / silme uygular ve tüm bakiyeleri baştan hesaplar.
 * Geçmiş tarihli bir değişiklik sonraki tüm işlemlerin bakiyesini günceller.
 * Borçtan fazla ödeme oluşursa hiçbir şey yazılmaz (LedgerError).
 */
async function mutateLedger(customerId: string, change: (list: Draft[]) => Draft[]) {
  commit((s) => {
    const customer = s.customers[customerId]
    if (!customer) throw new LedgerError('Müşteri bulunamadı.')

    const current = Object.values(s.transactions)
      .filter((t) => t.customerId === customerId)
      .map(toTx)
    const { rows, balance } = recompute(change(current)) // fazla ödeme varsa burada hata fırlar

    const now = Date.now()
    const transactions = Object.fromEntries(
      Object.entries(s.transactions).filter(([, t]) => t.customerId !== customerId),
    )
    for (const r of rows) {
      const old = s.transactions[r.id]
      transactions[r.id] = {
        id: r.id,
        customerId,
        type: r.type,
        amount: r.amount,
        note: r.note,
        date: r.date.getTime(),
        balanceAfter: r.balanceAfter,
        createdAt: r.createdAt.getTime(),
        updatedAt: old && old.amount === r.amount && old.type === r.type && old.note === r.note && old.date === r.date.getTime()
          ? old.updatedAt
          : now,
      }
    }
    return {
      ...s,
      transactions,
      customers: { ...s.customers, [customerId]: { ...customer, balance, updatedAt: now } },
    }
  })
}

export async function addTransaction(customerId: string, input: TxInput) {
  const id = newId()
  await mutateLedger(customerId, (list) => [...list, { id, customerId, ...input, createdAt: new Date() }])
}

export async function updateTransaction(customerId: string, txId: string, input: TxInput) {
  await mutateLedger(customerId, (list) => list.map((t) => (t.id === txId ? { ...t, ...input } : t)))
}

/**
 * Silmeden önce sonucu hesaplar (veriyi değiştirmez).
 * ok: false ise silinirse sonraki bir ödeme borçtan fazla kalacağı için silinemez.
 */
export async function previewDeleteTransaction(
  customerId: string,
  txId: string,
): Promise<{ ok: true; newBalance: number } | { ok: false; reason: string }> {
  const list = allTx()
    .filter((t) => t.customerId === customerId && t.id !== txId)
    .map(toTx)
  try {
    const { balance } = recompute(list)
    return { ok: true, newBalance: balance }
  } catch (e) {
    if (e instanceof LedgerError) {
      return {
        ok: false,
        reason:
          'Bu borç silinirse, ondan sonra alınan bir ödeme kalan borçtan fazla olur. Önce o ödemeyi silin veya tutarını düzenleyin, sonra bu borcu silin.',
      }
    }
    throw e
  }
}

export async function deleteTransaction(customerId: string, txId: string) {
  try {
    await mutateLedger(customerId, (list) => list.filter((t) => t.id !== txId))
  } catch (e) {
    if (e instanceof LedgerError) {
      throw new LedgerError('Bu işlem silinemez: silinirse sonraki bir ödeme borçtan fazla kalır. Önce o ödemeyi düzenleyin veya silin.')
    }
    throw e
  }
}

// ---------- Toplu işlemler (Ayarlar) ----------

/** Tüm veriyi silip demo verisini yeniden yükler. */
export function resetToDemo() {
  replaceState(createDemoState())
}

/** Tüm müşteri ve işlemleri siler; boş bir defterle başlar. */
export function clearAllData() {
  replaceState(emptyState())
}

/** Yedek: tüm veri JSON olarak. */
export function exportData(): string {
  return JSON.stringify(getState(), null, 2)
}
