// Kullanıcı ayarları: işletme adı ve kilit PIN'i. Tarayıcıda saklanır, Ayarlar sayfasından değiştirilir.
// Varsayılanlar .env dosyasındaki VITE_DEFAULT_PIN / VITE_DEFAULT_SHOP_NAME ile değiştirilebilir.
import { useSyncExternalStore } from 'react'

export const PIN_LENGTH = 4
export const isValidPin = (pin: string) => new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin)

const envPin = (import.meta.env.VITE_DEFAULT_PIN ?? '').trim()
const envShop = (import.meta.env.VITE_DEFAULT_SHOP_NAME ?? '').trim()

/** Demo PIN'i. Kilit ekranında ipucu olarak gösterilir (PIN değiştirilene kadar). */
export const DEFAULT_PIN = isValidPin(envPin) ? envPin : '1234'
export const DEFAULT_SHOP_NAME = envShop || 'Yıldız Bakkal'

export interface Settings {
  shopName: string
  pin: string
}

const KEY = 'veresiye-defteri:settings'
const listeners = new Set<() => void>()
let cache: Settings | null = null

function load(): Settings {
  const base: Settings = { shopName: DEFAULT_SHOP_NAME, pin: DEFAULT_PIN }
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Settings> | null
    if (!raw) return base
    return {
      shopName: typeof raw.shopName === 'string' && raw.shopName.trim() ? raw.shopName : base.shopName,
      pin: typeof raw.pin === 'string' && isValidPin(raw.pin) ? raw.pin : base.pin,
    }
  } catch {
    return base
  }
}

export function getSettings(): Settings {
  cache ??= load()
  return cache
}

export function saveSettings(patch: Partial<Settings>) {
  const next = { ...getSettings(), ...patch }
  if (!isValidPin(next.pin)) throw new Error(`PIN ${PIN_LENGTH} haneli bir sayı olmalı.`)
  next.shopName = next.shopName.trim() || DEFAULT_SHOP_NAME
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* depolama kapalıysa ayar yalnızca bu oturumda geçerli */
  }
  cache = next
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = load()
      l()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(l)
    window.removeEventListener('storage', onStorage)
  }
}

export const useSettings = () => useSyncExternalStore(subscribe, getSettings)
