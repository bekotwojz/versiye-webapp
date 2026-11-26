// Tarayıcı içi veritabanı: tüm veri localStorage'da tek bir JSON olarak tutulur.
// Sunucu yoktur; her tarayıcının kendi defteri olur. Diğer sekmelerdeki değişiklikler
// `storage` olayıyla anında yansır.
import { createDemoState } from './demo'
import type { TxType } from './types'

export interface StoredCustomer {
  id: string
  no: number
  fullName: string
  fullNameLower: string
  phone: string
  phoneDigits: string
  note: string
  /** Güncel borç, kuruş */
  balance: number
  createdAt: number
  updatedAt: number
}

export interface StoredTx {
  id: string
  customerId: string
  type: TxType
  amount: number
  note: string
  /** epoch ms */
  date: number
  balanceAfter: number
  createdAt: number
  updatedAt: number
}

export interface DbState {
  version: 1
  /** Son verilen müşteri numarası */
  lastNo: number
  customers: Record<string, StoredCustomer>
  transactions: Record<string, StoredTx>
}

const KEY = 'veresiye-defteri:db'

export const emptyState = (): DbState => ({ version: 1, lastNo: 0, customers: {}, transactions: {} })

let state: DbState | null = null
const listeners = new Set<() => void>()

function load(): DbState | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DbState
    return parsed?.version === 1 ? parsed : null
  } catch {
    return null
  }
}

function persist(next: DbState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch (e) {
    // Depolama kapalıysa (gizli pencere vb.) veri yalnızca bu oturumda yaşar.
    if ((e as DOMException)?.name === 'QuotaExceededError') throw e
  }
}

/** Güncel durum. İlk açılışta kayıt yoksa demo verisi yüklenir. */
export function getState(): DbState {
  if (!state) {
    state = load()
    if (!state) {
      state = createDemoState()
      persist(state)
    }
  }
  return state
}

/** Durumu değiştirir, kaydeder ve dinleyicileri haberdar eder. */
export function commit(fn: (s: DbState) => DbState) {
  const next = fn(getState())
  persist(next)
  state = next
  listeners.forEach((l) => l())
}

export function replaceState(next: DbState) {
  commit(() => next)
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    state = load() ?? emptyState()
    listeners.forEach((l) => l())
  })
}
