import { useState, type FormEvent, type ReactNode } from 'react'
import { Database, Download, KeyRound, RotateCcw, Store, Trash2 } from 'lucide-react'
import { clearAllData, exportData, resetToDemo } from '../lib/data'
import { DEFAULT_PIN, PIN_LENGTH, getSettings, isValidPin, saveSettings, useSettings } from '../lib/settings'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'

export function Settings() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Ayarlar</h1>
        <p className="text-sm text-slate-500">İşletme bilgileri, kilit PIN'i ve veriler. Her şey yalnızca bu tarayıcıda saklanır.</p>
      </div>
      <ShopSection />
      <PinSection />
      <DataSection />
    </div>
  )
}

function Section({ icon, title, desc, children }: { icon: ReactNode; title: string; desc: string; children: ReactNode }) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">{icon}</div>
        <div>
          <h2 className="font-semibold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500">{desc}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

function ShopSection() {
  const { shopName } = useSettings()
  const toast = useToast()
  const [name, setName] = useState(shopName)

  function submit(e: FormEvent) {
    e.preventDefault()
    saveSettings({ shopName: name })
    setName(getSettings().shopName)
    toast('İşletme adı kaydedildi')
  }

  return (
    <Section icon={<Store size={18} />} title="İşletme" desc="Kilit ekranında, üst barda ve PDF raporlarında görünen ad.">
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="label" htmlFor="shopName">
            İşletme adı
          </label>
          <input id="shopName" className="input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        </div>
        <button className="btn-primary" disabled={!name.trim() || name.trim() === shopName}>
          Kaydet
        </button>
      </form>
    </Section>
  )
}

function PinSection() {
  const toast = useToast()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { pin } = useSettings()

  function submit(e: FormEvent) {
    e.preventDefault()
    if (current !== getSettings().pin) return setError('Mevcut PIN hatalı.')
    if (!isValidPin(next)) return setError(`Yeni PIN ${PIN_LENGTH} haneli bir sayı olmalı.`)
    if (next !== repeat) return setError('Yeni PIN ile tekrarı aynı değil.')
    saveSettings({ pin: next })
    setCurrent('')
    setNext('')
    setRepeat('')
    setError(null)
    toast('PIN değiştirildi')
  }

  const digits = (set: (v: string) => void) => (e: { target: { value: string } }) =>
    set(e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH))
  const pinInput = { className: 'input tracking-[0.4em]', inputMode: 'numeric' as const, type: 'password', autoComplete: 'off' }

  return (
    <Section
      icon={<KeyRound size={18} />}
      title="Kilit PIN'i"
      desc={`Uygulama açılışta ve 30 dakika işlem yapılmazsa bu PIN'i sorar.${pin === DEFAULT_PIN ? ` Şu an demo PIN'i (${DEFAULT_PIN}) kullanılıyor.` : ''}`}
    >
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="pinCurrent">Mevcut PIN</label>
          <input id="pinCurrent" {...pinInput} value={current} onChange={digits(setCurrent)} />
        </div>
        <div>
          <label className="label" htmlFor="pinNext">Yeni PIN</label>
          <input id="pinNext" {...pinInput} value={next} onChange={digits(setNext)} />
        </div>
        <div>
          <label className="label" htmlFor="pinRepeat">Yeni PIN (tekrar)</label>
          <input id="pinRepeat" {...pinInput} value={repeat} onChange={digits(setRepeat)} />
        </div>
        <div className="flex items-center gap-3 sm:col-span-3">
          <button className="btn-primary" disabled={!current || !next || !repeat}>
            PIN'i değiştir
          </button>
          {error && <p className="text-sm text-rose-600">{error}</p>}
        </div>
      </form>
    </Section>
  )
}

function DataSection() {
  const toast = useToast()
  const [confirm, setConfirm] = useState<'demo' | 'clear' | null>(null)

  function backup() {
    const blob = new Blob([exportData()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `veresiye-defteri-yedek-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  function run() {
    if (confirm === 'demo') {
      resetToDemo()
      toast('Demo verisi yeniden yüklendi')
    } else if (confirm === 'clear') {
      clearAllData()
      toast('Tüm veriler silindi')
    }
    setConfirm(null)
  }

  return (
    <Section
      icon={<Database size={18} />}
      title="Veriler"
      desc="Müşteri ve işlemler bu tarayıcının yerel deposunda tutulur; sunucuya gönderilmez."
    >
      <div className="flex flex-wrap gap-2">
        <button className="btn-ghost" onClick={backup}>
          <Download size={16} /> JSON yedeği indir
        </button>
        <button className="btn-ghost" onClick={() => setConfirm('demo')}>
          <RotateCcw size={16} /> Demo verisini sıfırla
        </button>
        <button className="btn-danger-ghost" onClick={() => setConfirm('clear')}>
          <Trash2 size={16} /> Tüm verileri sil
        </button>
      </div>

      {confirm && (
        <Modal
          title={confirm === 'demo' ? 'Demo verisi yüklensin mi?' : 'Tüm veriler silinsin mi?'}
          onClose={() => setConfirm(null)}
          centered
          footer={
            <>
              <button className="btn-ghost" onClick={() => setConfirm(null)}>
                Vazgeç
              </button>
              <button className={confirm === 'demo' ? 'btn-primary' : 'btn-debt'} onClick={run}>
                {confirm === 'demo' ? 'Demo verisini yükle' : 'Hepsini sil'}
              </button>
            </>
          }
        >
          <p className="text-sm text-slate-600">
            {confirm === 'demo'
              ? 'Mevcut tüm müşteri ve işlemler silinip yerine örnek veriler yüklenecek.'
              : 'Tüm müşteri ve işlemler kalıcı olarak silinecek ve defter boş başlayacak. Bu işlem geri alınamaz.'}
          </p>
        </Modal>
      )}
    </Section>
  )
}
