// PDF üretimi: yalnızca Raporlar sayfasında, ihtiyaç olunca yüklenir (dinamik import).
import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import regularUrl from 'dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url'
import boldUrl from 'dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url'
import { formatDateTime, formatTL } from './format'
import { monthLabel, monthSlug, type MonthReport } from './report'
import { getSettings } from './settings'
import { TX_LABEL } from './types'

const BRAND: [number, number, number] = [67, 56, 202]
const BRAND_LIGHT: [number, number, number] = [199, 210, 254]
const RED: [number, number, number] = [220, 38, 38]
const GREEN: [number, number, number] = [5, 150, 105]
const MUTED: [number, number, number] = [100, 116, 139]

let fontCache: Promise<[string, string]> | null = null
async function toBase64(url: string) {
  const buf = new Uint8Array(await (await fetch(url)).arrayBuffer())
  let s = ''
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return btoa(s)
}
/** jsPDF'in varsayılan fontları Türkçe karakter (ş, ğ, ı, İ) ve ₺ içermediği için DejaVu Sans gömülür. */
function loadFonts() {
  fontCache ??= Promise.all([toBase64(regularUrl), toBase64(boldUrl)])
  return fontCache
}

export function reportFileName(r: MonthReport) {
  return `Veresiye-Defteri-${monthSlug(r.month)}.pdf`
}

export async function createReportPdf(r: MonthReport): Promise<Blob> {
  const [regular, bold] = await loadFonts()
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  doc.addFileToVFS('DejaVuSans.ttf', regular)
  doc.addFont('DejaVuSans.ttf', 'DejaVu', 'normal')
  doc.addFileToVFS('DejaVuSans-Bold.ttf', bold)
  doc.addFont('DejaVuSans-Bold.ttf', 'DejaVu', 'bold')
  doc.setFont('DejaVu', 'normal')

  const W = doc.internal.pageSize.getWidth()
  const M = 14
  const title = monthLabel(r.month)
  const { shopName } = getSettings()
  doc.setProperties({ title: `${shopName} Veresiye Defteri - ${title}`, author: shopName, creator: 'Developed by Berkay' })

  // ---- Başlık ----
  doc.setFillColor(...BRAND)
  doc.rect(0, 0, W, 30, 'F')
  // Defter logosu
  doc.setFillColor(255, 255, 255)
  doc.roundedRect(M + 2.5, 7, 11, 16, 1.4, 1.4, 'F')
  doc.setFillColor(...BRAND_LIGHT)
  doc.roundedRect(M + 2.5, 7, 2.6, 16, 0.9, 0.9, 'F')
  doc.setDrawColor(...BRAND)
  doc.setLineWidth(1)
  doc.line(M + 7, 11.5, M + 11.5, 11.5)
  doc.line(M + 7, 15, M + 11.5, 15)
  doc.line(M + 7, 18.5, M + 9.8, 18.5)
  doc.setLineWidth(0.2)

  doc.setTextColor(255, 255, 255)
  doc.setFont('DejaVu', 'bold')
  doc.setFontSize(16)
  doc.text(`${shopName} · Veresiye Defteri`, M + 21, 14)
  doc.setFont('DejaVu', 'normal')
  doc.setFontSize(10.5)
  doc.text(`Aylık Rapor — ${title}`, M + 21, 21)
  doc.setFontSize(8)
  doc.text(`Oluşturulma: ${formatDateTime(r.generatedAt)}`, W - M, 21, { align: 'right' })

  // ---- Özet kutuları ----
  const boxes: [string, string, [number, number, number]][] = [
    ['Ay Başı Alacak', formatTL(r.openingReceivable), MUTED],
    ['Verilen Borç', formatTL(r.totalDebt), RED],
    ['Alınan Ödeme', formatTL(r.totalPay), GREEN],
    ['Ay Sonu Alacak', formatTL(r.closingReceivable), BRAND],
  ]
  const gap = 4
  const bw = (W - 2 * M - gap * 3) / 4
  let y = 38
  boxes.forEach(([label, value, color], i) => {
    const x = M + i * (bw + gap)
    doc.setDrawColor(226, 232, 240)
    doc.setFillColor(248, 250, 252)
    doc.roundedRect(x, y, bw, 18, 2, 2, 'FD')
    doc.setFontSize(7.5)
    doc.setTextColor(...MUTED)
    doc.text(label, x + 3, y + 6)
    doc.setFont('DejaVu', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...color)
    doc.text(value, x + 3, y + 13.5)
    doc.setFont('DejaVu', 'normal')
  })
  y += 24
  doc.setFontSize(8.5)
  doc.setTextColor(...MUTED)
  doc.text(`${r.txs.length} işlem · ${r.customers.length} müşteri`, M, y)

  const tableBase = {
    margin: { left: M, right: M, bottom: 18 },
    styles: { font: 'DejaVu', fontSize: 8, cellPadding: 1.8, textColor: [30, 41, 59] as [number, number, number] },
    headStyles: { font: 'DejaVu', fontStyle: 'bold' as const, fillColor: BRAND, textColor: 255 },
    alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
  }

  // ---- İşlemler (tarihe göre sıralı) ----
  doc.setFont('DejaVu', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(15, 23, 42)
  doc.text('İşlemler', M, y + 8)
  doc.setFont('DejaVu', 'normal')

  autoTable(doc, {
    ...tableBase,
    startY: y + 11,
    head: [['Tarih', 'Müşteri', 'Tür', 'Açıklama', 'Tutar', 'Sonraki Bakiye']],
    body: r.txs.length
      ? r.txs.map((t) => [
          formatDateTime(t.date),
          r.names.get(t.customerId) ?? 'Silinmiş müşteri',
          TX_LABEL[t.type],
          t.note || '—',
          (t.type === 'borc' ? '+' : '−') + formatTL(t.amount),
          t.balanceAfter === 0 ? 'Borcu yok' : formatTL(t.balanceAfter),
        ])
      : [[{ content: 'Bu ay işlem yapılmadı.', colSpan: 6, styles: { halign: 'center', textColor: MUTED } }]],
    columnStyles: {
      0: { cellWidth: 31 },
      2: { cellWidth: 15 },
      4: { halign: 'right', cellWidth: 25 },
      5: { halign: 'right', cellWidth: 27 },
    },
    didParseCell: (d) => {
      if (d.section === 'body' && d.column.index === 4 && r.txs[d.row.index]) {
        d.cell.styles.textColor = r.txs[d.row.index].type === 'borc' ? RED : GREEN
      }
      if (d.section === 'head' && (d.column.index === 4 || d.column.index === 5)) d.cell.styles.halign = 'right'
    },
  })

  // ---- Müşteri özeti ----
  if (r.customers.length) {
    let cy = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY ?? y) + 10
    if (cy > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage()
      cy = 20
    }
    doc.setFont('DejaVu', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(15, 23, 42)
    doc.text('Müşteri Özeti', M, cy)
    doc.setFont('DejaVu', 'normal')
    autoTable(doc, {
      ...tableBase,
      startY: cy + 3,
      head: [['Müşteri', 'Verilen Borç', 'Alınan Ödeme', 'Ay Sonu Bakiye']],
      body: r.customers.map((c) => [
        c.name,
        formatTL(c.debt),
        formatTL(c.pay),
        c.endBalance === 0 ? 'Borcu yok' : formatTL(c.endBalance),
      ]),
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
      didParseCell: (d) => {
        if (d.section === 'head' && d.column.index > 0) d.cell.styles.halign = 'right'
      },
    })
  }

  // ---- Her sayfanın altı: imza + sayfa numarası ----
  const pages = doc.getNumberOfPages()
  const H = doc.internal.pageSize.getHeight()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setDrawColor(226, 232, 240)
    doc.line(M, H - 12, W - M, H - 12)
    doc.setFont('DejaVu', 'bold')
    doc.setFontSize(7.5)
    doc.setTextColor(...BRAND)
    doc.text('DEVELOPED BY BERKAY', M, H - 7, { charSpace: 0.6 })
    doc.setFont('DejaVu', 'normal')
    doc.setTextColor(...MUTED)
    doc.text(`${shopName} · ${title}`, W / 2, H - 7, { align: 'center' })
    doc.text(`Sayfa ${i} / ${pages}`, W - M, H - 7, { align: 'right' })
  }

  return doc.output('blob')
}
