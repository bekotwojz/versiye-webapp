import { useState, type FormEvent } from 'react'
import { Modal } from './Modal'
import { friendlyError, type TxInput } from '../lib/data'
import { formatTL, kurusToInput, parseTL, toDateTimeLocal } from '../lib/format'
import type { Transaction, TxType } from '../lib/types'

export function TxForm({
  type: initialType,
  existing,
  currentBalance,
  onSubmit,
  onClose,
}: {
  type: TxType
  existing?: Transaction
  currentBalance: number
  onSubmit: (v: TxInput) => Promise<void>
  onClose: () => void
}) {
  const [type, setType] = useState<TxType>(existing?.type ?? initialType)
  const [amount, setAmount] = useState(existing ? kurusToInput(existing.amount) : '')
  const [date, setDate] = useState(toDateTimeLocal(existing?.date ?? new Date()))
  const [note, setNote] = useState(existing?.note ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isPay = type === 'odeme'
  const title = existing ? 'İşlemi Düzenle' : isPay ? 'Ödeme Al' : 'Borç Ekle'

  async function submit(e: FormEvent) {
    e.preventDefault()
    const kurus = parseTL(amount)
    if (!kurus || kurus <= 0) return setError('Geçerli bir tutar girin. Örnek: 125,50')
    const d = new Date(date)
    if (isNaN(d.getTime())) return setError('Geçerli bir tarih girin.')
    if (d.getTime() > Date.now() + 5 * 60_000) return setError('İleri tarihli işlem girilemez.')
    if (!existing && isPay && kurus > currentBalance) {
      return setError(`Ödeme, güncel borçtan (${formatTL(currentBalance)}) fazla olamaz.`)
    }
    setBusy(true)
    setError(null)
    try {
      await onSubmit({ type, amount: kurus, note: note.trim(), date: d })
    } catch (err) {
      setError(friendlyError(err))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} disabled={busy}>
            Vazgeç
          </button>
          <button type="submit" form="tx-form" className={isPay ? 'btn-pay' : 'btn-debt'} disabled={busy}>
            {busy ? 'Kaydediliyor…' : existing ? 'Kaydet' : isPay ? 'Ödemeyi Al' : 'Borcu Ekle'}
          </button>
        </>
      }
    >
      <form id="tx-form" onSubmit={submit} className="space-y-4">
        {existing && (
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            {(['borc', 'odeme'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`rounded-md py-1.5 text-sm font-medium transition ${
                  type === t ? 'bg-white shadow-sm' : 'text-slate-500'
                }`}
              >
                {t === 'borc' ? 'Borç' : 'Ödeme'}
              </button>
            ))}
          </div>
        )}

        <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          Güncel borç: <span className="tabular font-semibold text-slate-900">{formatTL(currentBalance)}</span>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="label mb-0" htmlFor="amount">
              Tutar (₺)
            </label>
            {isPay && !existing && currentBalance > 0 && (
              <button
                type="button"
                className="text-xs font-medium text-brand-700 hover:underline"
                onClick={() => setAmount(kurusToInput(currentBalance))}
              >
                Borcun tamamı
              </button>
            )}
          </div>
          <input
            id="amount"
            className="input tabular text-lg"
            inputMode="decimal"
            autoFocus
            placeholder="0,00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="date">
            İşlem Tarihi
          </label>
          <input
            id="date"
            type="datetime-local"
            className="input"
            value={date}
            max={toDateTimeLocal(new Date())}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="txnote">
            Açıklama
          </label>
          <input
            id="txnote"
            className="input"
            maxLength={1000}
            placeholder={isPay ? 'Örn. Nakit ödeme' : 'Örn. Ekmek, süt, deterjan'}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {error && <p className="text-sm text-rose-600">{error}</p>}
      </form>
    </Modal>
  )
}
