import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, CheckCircle2, Minus, Pencil, Phone, Plus, Trash2 } from 'lucide-react'
import { useCustomers } from '../lib/store'
import {
  addTransaction,
  deleteCustomer,
  deleteTransaction,
  previewDeleteTransaction,
  updateCustomer,
  updateTransaction,
  watchCustomerTx,
  friendlyError,
} from '../lib/data'
import { formatDateTime, formatPhone, formatTL, telHref } from '../lib/format'
import { sortChronological } from '../lib/ledger'
import { TX_LABEL, type Transaction, type TxType } from '../lib/types'
import { CustomerForm } from '../components/CustomerForm'
import { TxForm } from '../components/TxForm'
import { ConfirmModal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { ErrorBox } from './Dashboard'

const LAST_N = 15

type Row = { kind: 'tx'; tx: Transaction } | { kind: 'clear'; afterId: string }

type Dialog =
  | { kind: 'add'; type: TxType }
  | { kind: 'editTx'; tx: Transaction }
  | { kind: 'deleteTx'; tx: Transaction }
  | { kind: 'editCustomer' }
  | { kind: 'deleteCustomer' }
  | null

export function CustomerDetail() {
  const { id = '' } = useParams()
  const { customers, loading } = useCustomers()
  const customer = customers.find((c) => c.id === id)
  const navigate = useNavigate()
  const toast = useToast()

  const [showAll, setShowAll] = useState(false)
  const [asc, setAsc] = useState(true) // varsayılan: eskiden yeniye
  const [txs, setTxs] = useState<Transaction[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setTxs(null)
    return watchCustomerTx(id, showAll ? null : LAST_N, setTxs, (e) => setError(friendlyError(e)))
  }, [id, showAll])

  const rows = useMemo<Row[]>(() => {
    if (!txs) return []
    const out: Row[] = []
    for (const tx of sortChronological(txs)) {
      out.push({ kind: 'tx', tx })
      // Borcu sıfırlayan işlemden hemen sonra "Borcu yoktur" satırı
      if (tx.balanceAfter === 0 && tx.type === 'odeme') out.push({ kind: 'clear', afterId: tx.id })
    }
    return asc ? out : out.reverse()
  }, [txs, asc])

  if (loading) return <p className="py-10 text-center text-sm text-slate-400">Yükleniyor…</p>
  if (!customer)
    return (
      <div className="py-16 text-center">
        <p className="mb-4 text-slate-500">Müşteri bulunamadı.</p>
        <Link to="/musteriler" className="btn-ghost">
          Müşterilere dön
        </Link>
      </div>
    )

  const close = () => setDialog(null)

  return (
    <div className="space-y-5">
      <Link to="/musteriler" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} /> Müşteriler
      </Link>

      {error && <ErrorBox>{error}</ErrorBox>}

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Kişi kartı */}
        <section className="card p-5 lg:col-span-2">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-800">
              {initials(customer.fullName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h1 className="text-xl font-semibold text-slate-900">{customer.fullName}</h1>
                  <p className="text-xs text-slate-400">Müşteri No: {customer.no}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <IconBtn label="Müşteriyi düzenle" onClick={() => setDialog({ kind: 'editCustomer' })}>
                    <Pencil size={16} />
                  </IconBtn>
                  <IconBtn
                    label={customer.balance > 0 ? 'Borcu olan müşteri silinemez' : 'Müşteriyi sil'}
                    disabled={customer.balance > 0}
                    danger
                    onClick={() => setDialog({ kind: 'deleteCustomer' })}
                  >
                    <Trash2 size={16} />
                  </IconBtn>
                </div>
              </div>
              {customer.note && <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{customer.note}</p>}
              {customer.phone ? (
                <a
                  href={telHref(customer.phone)}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-100"
                >
                  <Phone size={15} /> {formatPhone(customer.phone)}
                </a>
              ) : (
                <p className="mt-3 text-sm text-slate-400">Telefon kayıtlı değil</p>
              )}
            </div>
          </div>
        </section>

        {/* Bakiye */}
        <section className="card flex flex-col justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-medium text-slate-500">Güncel Borç</p>
            <p
              className={`tabular mt-1 text-3xl font-semibold ${
                customer.balance > 0 ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {formatTL(customer.balance)}
            </p>
            {customer.balance === 0 && <p className="mt-1 text-sm text-emerald-600">Borcu yoktur</p>}
          </div>
          <div className="grid grid-cols-2 gap-2 [&>button]:px-2 [&>button]:whitespace-nowrap">
            <button className="btn-debt" onClick={() => setDialog({ kind: 'add', type: 'borc' })}>
              <Plus size={18} /> Borç Ekle
            </button>
            <button
              className="btn-pay"
              disabled={customer.balance <= 0}
              title={customer.balance <= 0 ? 'Müşterinin borcu yok' : undefined}
              onClick={() => setDialog({ kind: 'add', type: 'odeme' })}
            >
              <Minus size={18} /> Ödeme Al
            </button>
          </div>
        </section>
      </div>

      {/* İşlemler */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold">{showAll ? 'Tüm İşlemler' : `Son ${LAST_N} İşlem`}</h2>
          <button className="btn-ghost py-1.5" onClick={() => setShowAll((v) => !v)}>
            {showAll ? `Son ${LAST_N} işlemi göster` : 'Tüm işlemleri göster'}
          </button>
        </div>

        {txs === null ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">Yükleniyor…</p>
        ) : txs.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">Henüz işlem yok.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">
                    <button
                      className="inline-flex items-center gap-1 uppercase tracking-wide hover:text-slate-800"
                      onClick={() => setAsc((v) => !v)}
                      title={asc ? 'Eskiden yeniye (değiştirmek için tıklayın)' : 'Yeniden eskiye (değiştirmek için tıklayın)'}
                    >
                      Tarih {asc ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                    </button>
                  </th>
                  <th className="px-5 py-3 font-medium">İşlem Türü</th>
                  <th className="px-5 py-3 font-medium">Açıklama</th>
                  <th className="px-5 py-3 text-right font-medium">Miktar</th>
                  <th className="w-20 px-3 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) =>
                  r.kind === 'clear' ? (
                    <tr key={`clear-${r.afterId}`} className="bg-emerald-50/60">
                      <td colSpan={5} className="px-5 py-2 text-center text-sm font-medium text-emerald-700">
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 size={15} /> Borcu yoktur
                        </span>
                      </td>
                    </tr>
                  ) : (
                    <tr key={r.tx.id} className="group hover:bg-slate-50">
                      <td className="tabular whitespace-nowrap px-5 py-3 text-slate-600">{formatDateTime(r.tx.date)}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            r.tx.type === 'borc' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {TX_LABEL[r.tx.type]}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{r.tx.note || '—'}</td>
                      <td
                        className={`tabular whitespace-nowrap px-5 py-3 text-right font-semibold ${
                          r.tx.type === 'borc' ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {r.tx.type === 'borc' ? '+' : '−'}
                        {formatTL(r.tx.amount)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-1 opacity-60 transition group-hover:opacity-100">
                          <IconBtn label="İşlemi düzenle" onClick={() => setDialog({ kind: 'editTx', tx: r.tx })}>
                            <Pencil size={15} />
                          </IconBtn>
                          <IconBtn label="İşlemi sil" danger onClick={() => setDialog({ kind: 'deleteTx', tx: r.tx })}>
                            <Trash2 size={15} />
                          </IconBtn>
                        </div>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Diyaloglar */}
      {dialog?.kind === 'add' && (
        <TxForm
          type={dialog.type}
          currentBalance={customer.balance}
          onClose={close}
          onSubmit={async (v) => {
            await addTransaction(customer.id, v)
            toast(v.type === 'borc' ? 'Borç eklendi' : 'Ödeme alındı')
            close()
          }}
        />
      )}
      {dialog?.kind === 'editTx' && (
        <TxForm
          type={dialog.tx.type}
          existing={dialog.tx}
          currentBalance={customer.balance}
          onClose={close}
          onSubmit={async (v) => {
            await updateTransaction(customer.id, dialog.tx.id, v)
            toast('İşlem güncellendi')
            close()
          }}
        />
      )}
      {dialog?.kind === 'deleteTx' && (
        <DeleteTxDialog
          customerId={customer.id}
          currentBalance={customer.balance}
          tx={dialog.tx}
          onClose={close}
          onDeleted={(newBalance) => {
            toast(`İşlem silindi · yeni bakiye ${formatTL(newBalance)}`)
            close()
          }}
        />
      )}
      {dialog?.kind === 'editCustomer' && (
        <CustomerForm
          title="Müşteriyi Düzenle"
          submitLabel="Kaydet"
          initial={{ fullName: customer.fullName, phone: customer.phone, note: customer.note }}
          onClose={close}
          onSubmit={async (v) => {
            await updateCustomer(customer.id, v)
            toast('Müşteri güncellendi')
            close()
          }}
        />
      )}
      {dialog?.kind === 'deleteCustomer' && (
        <ConfirmModal
          title="Müşteriyi sil"
          busy={busy}
          message={
            <>
              <b>{customer.fullName}</b> ve tüm işlem geçmişi kalıcı olarak silinecek. Bu işlem geri alınamaz.
            </>
          }
          onClose={close}
          onConfirm={async () => {
            setBusy(true)
            try {
              await deleteCustomer(customer)
              toast('Müşteri silindi')
              navigate('/musteriler', { replace: true })
            } catch (e) {
              toast(friendlyError(e), 'error')
              setBusy(false)
            }
          }}
        />
      )}
    </div>
  )
}

/** Silme onayı: silmeden önce yeni bakiyeyi hesaplayıp gösterir; silinemeyecekse nedenini söyler. */
function DeleteTxDialog({
  customerId,
  currentBalance,
  tx,
  onClose,
  onDeleted,
}: {
  customerId: string
  currentBalance: number
  tx: Transaction
  onClose: () => void
  onDeleted: (newBalance: number) => void
}) {
  type Preview = Awaited<ReturnType<typeof previewDeleteTransaction>>
  const [preview, setPreview] = useState<Preview | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    previewDeleteTransaction(customerId, tx.id)
      .then(setPreview)
      .catch((e) => setError(friendlyError(e)))
  }, [customerId, tx.id])

  const blocked = preview?.ok === false

  return (
    <ConfirmModal
      title="İşlemi sil"
      busy={busy}
      confirmDisabled={!preview || blocked}
      message={
        <div className="space-y-3">
          <p>
            <b>{formatDateTime(tx.date)}</b> tarihli <b>{formatTL(tx.amount)}</b> tutarındaki{' '}
            {TX_LABEL[tx.type].toLocaleLowerCase('tr-TR')} kaydı silinecek. Bu işlem geri alınamaz.
          </p>
          {!preview && !error && <p className="text-slate-400">Yeni bakiye hesaplanıyor…</p>}
          {preview?.ok && (
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
              <span>Bakiye</span>
              <span className="tabular font-semibold text-slate-900">
                {formatTL(currentBalance)} → {formatTL(preview.newBalance)}
              </span>
            </div>
          )}
          {blocked && <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-800">{preview.reason}</p>}
          {error && <p className="text-rose-600">{error}</p>}
        </div>
      }
      onClose={onClose}
      onConfirm={async () => {
        setBusy(true)
        try {
          await deleteTransaction(customerId, tx.id)
          onDeleted(preview?.ok ? preview.newBalance : 0)
        } catch (e) {
          setError(friendlyError(e))
          setBusy(false)
        }
      }}
    />
  )
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toLocaleUpperCase('tr-TR'))
    .join('')
}

function IconBtn({
  children,
  label,
  onClick,
  danger,
  disabled,
}: {
  children: ReactNode
  label: string
  onClick: () => void
  danger?: boolean
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-lg p-1.5 transition disabled:cursor-not-allowed disabled:opacity-30 ${
        danger ? 'text-slate-400 hover:bg-rose-50 hover:text-rose-600' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
      }`}
    >
      {children}
    </button>
  )
}
