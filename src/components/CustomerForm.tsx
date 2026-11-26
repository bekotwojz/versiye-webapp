import { useState, type FormEvent } from 'react'
import { Modal } from './Modal'
import { friendlyError, type CustomerInput } from '../lib/data'
import { maskPhone, phoneDigits } from '../lib/format'

export function CustomerForm({
  title,
  initial,
  submitLabel,
  onSubmit,
  onClose,
}: {
  title: string
  initial?: CustomerInput
  submitLabel: string
  onSubmit: (v: CustomerInput) => Promise<void>
  onClose: () => void
}) {
  const [v, setV] = useState<CustomerInput>(
    initial ? { ...initial, phone: maskPhone(initial.phone) } : { fullName: '', phone: '', note: '' },
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!v.fullName.trim()) return setError('Ad soyad zorunludur.')
    if (v.phone && phoneDigits(v.phone).length !== 10) {
      return setError('Telefon numarası 10 haneli olmalı. Örnek: 555 555 55 55')
    }
    setBusy(true)
    setError(null)
    try {
      await onSubmit(v)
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
          <button type="submit" form="customer-form" className="btn-primary" disabled={busy}>
            {busy ? 'Kaydediliyor…' : submitLabel}
          </button>
        </>
      }
    >
      <form id="customer-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="fullName">
            Ad Soyad
          </label>
          <input
            id="fullName"
            className="input"
            autoFocus
            maxLength={120}
            value={v.fullName}
            onChange={(e) => setV({ ...v, fullName: e.target.value })}
          />
        </div>
        <div>
          <label className="label" htmlFor="phone">
            Telefon
          </label>
          <div className="relative">
            <span className="tabular pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
              +90
            </span>
            <input
              id="phone"
              className="input tabular pl-12 tracking-wide"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="555 555 55 55"
              value={v.phone}
              onChange={(e) => setV({ ...v, phone: maskPhone(e.target.value) })}
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="note">
            Açıklama
          </label>
          <textarea
            id="note"
            className="input min-h-20"
            maxLength={1000}
            value={v.note}
            onChange={(e) => setV({ ...v, note: e.target.value })}
          />
        </div>
        {error && <p className="text-sm text-rose-600">{error}</p>}
      </form>
    </Modal>
  )
}
