import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Delete, LockKeyhole } from 'lucide-react'
import { DEFAULT_PIN, PIN_LENGTH, getSettings, useSettings } from '../lib/settings'
import { Logo } from './Logo'

const IDLE_MS = 30 * 60 * 1000 // 30 dk işlem yapılmazsa tekrar kilitlenir
const KEY = 'veresiye-defteri:last-active'

function readLastActive(): number {
  try {
    return Number(localStorage.getItem(KEY)) || 0
  } catch {
    return 0
  }
}
function writeLastActive(v: number | null) {
  try {
    if (v === null) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, String(v))
  } catch {
    /* depolama kapalıysa her açılışta PIN sorulur */
  }
}

const LockCtx = createContext<() => void>(() => {})
export const useLock = () => useContext(LockCtx)

export function Lock({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(() => Date.now() - readLastActive() < IDLE_MS)
  const lastWrite = useRef(0)

  const lock = useCallback(() => {
    writeLastActive(null)
    setUnlocked(false)
  }, [])

  useEffect(() => {
    if (!unlocked) return
    const touch = () => {
      const now = Date.now()
      if (now - lastWrite.current > 15_000) {
        lastWrite.current = now
        writeLastActive(now)
      }
    }
    touch()
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }))
    const timer = setInterval(() => {
      if (Date.now() - readLastActive() >= IDLE_MS) setUnlocked(false)
    }, 20_000)
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch))
      clearInterval(timer)
    }
  }, [unlocked])

  if (!unlocked) return <PinScreen onUnlock={() => setUnlocked(true)} />
  return <LockCtx.Provider value={lock}>{children}</LockCtx.Provider>
}

function PinScreen({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const { shopName, pin: currentPin } = useSettings()

  const press = useCallback((d: string) => {
    setError(false)
    setPin((p) => (p.length >= PIN_LENGTH ? p : p + d))
  }, [])

  useEffect(() => {
    if (pin.length < PIN_LENGTH) return
    if (pin === getSettings().pin) {
      writeLastActive(Date.now())
      const t = setTimeout(onUnlock, 120)
      return () => clearTimeout(t)
    }
    setError(true)
    const t = setTimeout(() => setPin(''), 350)
    return () => clearTimeout(t)
  }, [pin, onUnlock])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') setPin((p) => p.slice(0, -1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press])

  return (
    <div className="flex min-h-full items-center justify-center bg-gradient-to-br from-brand-800 to-brand-900 p-4">
      <div className="w-full max-w-xs rounded-2xl bg-white p-6 text-center shadow-2xl">
        <Logo className="mx-auto mb-3 h-12 w-12" />
        <h1 className="text-lg font-semibold">{shopName}</h1>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Veresiye Defteri</p>
        <p className="mb-5 mt-3 flex items-center justify-center gap-1.5 text-sm text-slate-500">
          <LockKeyhole size={14} /> Devam etmek için PIN girin
        </p>

        <div className={`mb-2 flex justify-center gap-3 ${error ? 'animate-[shake_0.3s]' : ''}`}>
          {Array.from({ length: PIN_LENGTH }).map((_, i) => (
            <span
              key={i}
              className={`h-3.5 w-3.5 rounded-full border-2 transition ${
                error
                  ? 'border-rose-500 bg-rose-500'
                  : i < pin.length
                    ? 'border-brand-700 bg-brand-700'
                    : 'border-slate-300'
              }`}
            />
          ))}
        </div>
        <p className="mb-4 h-5 text-sm text-rose-600">{error ? 'PIN hatalı' : ''}</p>

        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <PadKey key={d} onClick={() => press(d)}>
              {d}
            </PadKey>
          ))}
          <span />
          <PadKey onClick={() => press('0')}>0</PadKey>
          <PadKey onClick={() => setPin((p) => p.slice(0, -1))} label="Sil">
            <Delete size={20} />
          </PadKey>
        </div>
        {currentPin === DEFAULT_PIN && (
          <p className="mt-4 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-800">
            Demo PIN: <span className="font-semibold tracking-widest">{DEFAULT_PIN}</span>
          </p>
        )}
      </div>
      <style>{`@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}`}</style>
    </div>
  )
}

function PadKey({ children, onClick, label }: { children: ReactNode; onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex h-14 items-center justify-center rounded-xl bg-slate-100 text-xl font-semibold text-slate-800 transition hover:bg-slate-200 active:scale-95"
    >
      {children}
    </button>
  )
}
