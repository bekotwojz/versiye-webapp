const tl = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' })

/** Kuruş → "₺1.250,50" */
export function formatTL(kurus: number): string {
  return tl.format(kurus / 100)
}

/** Kullanıcının yazdığı tutarı kuruşa çevirir. "1.250,50", "1250,5", "1250.50", "1250" kabul edilir. */
export function parseTL(input: string): number | null {
  let s = input.trim().replace(/[₺\s]/g, '')
  if (!s) return null
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else {
    const parts = s.split('.')
    // "1.250" binlik ayraç, "12.5" / "12.50" ondalık kabul edilir
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) s = parts.join('')
  }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null
  return Math.round(parseFloat(s) * 100)
}

/** Kuruş → input içinde düzenlenebilir metin: "1250,50" */
export function kurusToInput(kurus: number): string {
  const v = (kurus / 100).toFixed(2).replace('.', ',')
  return v.endsWith(',00') ? v.slice(0, -3) : v
}

const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })
const timeFmt = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' })

export function formatDate(d: Date): string {
  return dateFmt.format(d)
}
export function formatDateTime(d: Date): string {
  return `${dateFmt.format(d)} ${timeFmt.format(d)}`
}

/** Date → <input type="datetime-local"> değeri (yerel saat) */
export function toDateTimeLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export function startOfToday(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

/** Aramada kullanılan Türkçe küçük harf */
export function normalizeText(s: string): string {
  return s.toLocaleLowerCase('tr-TR').trim().replace(/\s+/g, ' ')
}

/** Arama anahtarı: Türkçe karakterler sadeleştirilir, böylece "isik", "IŞIK", "Işık" hepsi "İşık" ile eşleşir. */
export function searchKey(s: string): string {
  const map: Record<string, string> = { ı: 'i', ş: 's', ç: 'c', ğ: 'g', ö: 'o', ü: 'u', â: 'a', î: 'i', û: 'u' }
  return normalizeText(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ışçğöüâîû]/g, (c) => map[c])
}

/** Telefonu yalnızca rakamlara indirger, baştaki 90 / 0 atılır: "0 (532) 123 45 67" → "5321234567" */
export function phoneDigits(s: string): string {
  let d = s.replace(/\D/g, '')
  if (d.startsWith('90') && d.length > 10) d = d.slice(2)
  if (d.startsWith('0')) d = d.slice(1)
  return d
}

/** Yazılırken maske: en fazla 10 rakam, "555 555 55 55" biçiminde. Baştaki 0 / +90 otomatik atılır. */
export function maskPhone(input: string): string {
  const d = phoneDigits(input).slice(0, 10)
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean).join(' ')
}

/** Kayıtlı telefonu ekranda gösterir; 10 haneliyse "555 555 55 55" biçimine çevirir. */
export function formatPhone(phone: string): string {
  return phoneDigits(phone).length === 10 ? maskPhone(phone) : phone
}

/** tel: bağlantısı için numara */
export function telHref(phone: string): string {
  const d = phoneDigits(phone)
  return d.length === 10 ? `tel:+90${d}` : `tel:${phone.replace(/[^\d+]/g, '')}`
}
