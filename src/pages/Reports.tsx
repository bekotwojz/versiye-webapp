import { useCallback, useEffect, useState } from 'react'
import { CalendarClock, Download, Eye, FileText, Loader2 } from 'lucide-react'
import { useCustomers } from '../lib/store'
import { friendlyError, getFirstTxDate } from '../lib/data'
import { buildMonthReport, isComplete, monthEnd, monthLabel, monthsSince, type MonthKey } from '../lib/report'
import { formatDate } from '../lib/format'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { ErrorBox } from './Dashboard'

interface Pdf {
  url: string
  fileName: string
}

export function Reports() {
  const { customers, loading } = useCustomers()
  const toast = useToast()
  const [months, setMonths] = useState<MonthKey[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null) // "2026-07:view" gibi
  const [preview, setPreview] = useState<(Pdf & { month: MonthKey }) | null>(null)

  useEffect(() => {
    getFirstTxDate()
      .then((first) => setMonths(first ? monthsSince(first) : []))
      .catch((e) => setError(friendlyError(e)))
  }, [])

  const makePdf = useCallback(
    async (m: MonthKey): Promise<Pdf> => {
      const [{ createReportPdf, reportFileName }, report] = await Promise.all([
        import('../lib/pdf'),
        buildMonthReport(m, customers),
      ])
      const blob = await createReportPdf(report)
      return { url: URL.createObjectURL(blob), fileName: reportFileName(report) }
    },
    [customers],
  )

  async function view(m: MonthKey) {
    setBusy(`${key(m)}:view`)
    try {
      setPreview({ ...(await makePdf(m)), month: m })
    } catch (e) {
      toast(friendlyError(e), 'error')
    } finally {
      setBusy(null)
    }
  }

  async function download(m: MonthKey) {
    setBusy(`${key(m)}:dl`)
    try {
      const pdf = await makePdf(m)
      save(pdf)
      setTimeout(() => URL.revokeObjectURL(pdf.url), 10_000)
    } catch (e) {
      toast(friendlyError(e), 'error')
    } finally {
      setBusy(null)
    }
  }

  function closePreview() {
    if (preview) URL.revokeObjectURL(preview.url)
    setPreview(null)
  }

  const ready = months !== null && !loading

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Raporlar</h1>
        <p className="text-sm text-slate-500">Aylık işlem raporları. Her ay bittiğinde o ayın raporu otomatik olarak hazırlanır.</p>
      </div>

      {error && <ErrorBox>{error}</ErrorBox>}

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold">Aylık Raporlar</h2>
        </div>
        {!ready ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">Yükleniyor…</p>
        ) : months.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">Henüz işlem olmadığı için rapor yok.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {months.map((m) => {
              const done = isComplete(m)
              const k = key(m)
              return (
                <li key={k} className="flex flex-wrap items-center gap-3 px-5 py-4">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                      done ? 'bg-brand-50 text-brand-700' : 'bg-amber-50 text-amber-600'
                    }`}
                  >
                    {done ? <FileText size={20} /> : <CalendarClock size={20} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium capitalize text-slate-900">{monthLabel(m)}</div>
                    <div className="text-xs text-slate-500">
                      {done ? (
                        'Ay tamamlandı · rapor hazır'
                      ) : (
                        <span className="text-amber-700">
                          Ay devam ediyor · kesin rapor {formatDate(monthEnd(m))} tarihinde hazır olur
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn-ghost py-1.5" disabled={!!busy} onClick={() => view(m)}>
                      {busy === `${k}:view` ? <Loader2 size={16} className="animate-spin" /> : <Eye size={16} />}
                      {done ? 'Görüntüle' : 'Ön İzle'}
                    </button>
                    <button className="btn-primary py-1.5" disabled={!!busy || !done} onClick={() => download(m)} title={done ? undefined : 'Ay bitince indirilebilir'}>
                      {busy === `${k}:dl` ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                      İndir
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {preview && (
        <Modal
          wide
          title={<span className="capitalize">{monthLabel(preview.month)} Raporu</span>}
          onClose={closePreview}
          footer={
            <>
              <button className="btn-ghost" onClick={closePreview}>
                Kapat
              </button>
              <button className="btn-primary" onClick={() => save(preview)}>
                <Download size={16} /> İndir
              </button>
            </>
          }
        >
          {navigator.pdfViewerEnabled === false ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Bu cihaz PDF'i sayfa içinde gösteremiyor.{' '}
              <a href={preview.url} target="_blank" rel="noreferrer" className="font-medium text-brand-700 underline">
                Yeni sekmede aç
              </a>{' '}
              veya İndir düğmesini kullanın.
            </div>
          ) : (
            <iframe title="Rapor önizleme" src={preview.url} className="h-[70vh] w-full rounded-lg border border-slate-200" />
          )}
        </Modal>
      )}
    </div>
  )
}

const key = (m: MonthKey) => `${m.year}-${m.month}`

function save(pdf: Pdf) {
  const a = document.createElement('a')
  a.href = pdf.url
  a.download = pdf.fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
}
