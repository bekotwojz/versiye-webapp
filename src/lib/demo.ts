// Demo verisi: tamamen kurgusal bir mahalle bakkalının son 4 aylık veresiye defteri.
// Tarihler bugüne göre üretilir; böylece dashboard ve raporlar her zaman dolu görünür.
// Sabit tohumlu rastgele sayı üreteci sayesinde her sıfırlamada aynı veri oluşur.
import type { DbState, StoredCustomer, StoredTx } from './db'
import { normalizeText, phoneDigits } from './format'

const CUSTOMERS: [name: string, phone: string, note: string][] = [
  ['Ayşe Kaya', '0532 111 22 33', 'Ay sonunda öder'],
  ['Mehmet Demir', '0533 222 33 44', ''],
  ['Fatma Şahin', '0542 333 44 55', 'Apartman yöneticisi'],
  ['Ali Yılmaz', '0505 444 55 66', ''],
  ['Zeynep Çelik', '0544 555 66 77', 'Sadece hafta sonu gelir'],
  ['Hasan Öztürk', '0535 666 77 88', ''],
  ['Elif Arslan', '0536 777 88 99', 'Emekli, maaş gününde öder'],
  ['Mustafa Aydın', '0532 888 99 00', ''],
  ['Emine Koç', '0543 999 00 11', ''],
  ['İbrahim Kurt', '0507 121 34 56', 'Oto tamircisi, karşı dükkan'],
  ['Hatice Polat', '0538 232 45 67', ''],
  ['Osman Erdoğan', '0546 343 56 78', ''],
]

const ITEMS = [
  'Ekmek, süt',
  'Çay 1 kg',
  'Deterjan, yumuşatıcı',
  'Peynir, zeytin',
  'Yumurta 30\'lu',
  'Sigara',
  'Ayçiçek yağı 5 L',
  'Makarna, pirinç',
  'Su damacanası',
  'Meyve, sebze',
  'Şeker 5 kg',
  'Kahvaltılık',
  'Temizlik malzemesi',
  'Bebek bezi',
  'Gazete, ekmek',
  '',
]

/** mulberry32: küçük, tohumlu PRNG */
function rng(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createDemoState(now = new Date()): DbState {
  const rand = rng(20240901)
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)]
  const days = 120
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days)

  const customers: Record<string, StoredCustomer> = {}
  const transactions: Record<string, StoredTx> = {}
  let txSeq = 0

  CUSTOMERS.forEach(([fullName, phone, note], i) => {
    const id = `demo-c${String(i + 1).padStart(2, '0')}`
    const joinOffset = Math.floor(rand() * 20)
    const createdAt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + joinOffset, 9).getTime()

    // Müşteri başına 6–18 işlem, katılış tarihinden bugüne yayılmış
    const count = 6 + Math.floor(rand() * 13)
    const span = days - joinOffset
    const moments = Array.from({ length: count }, () => {
      const day = joinOffset + Math.floor(rand() * span)
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + day)
      d.setHours(8 + Math.floor(rand() * 13), Math.floor(rand() * 60))
      return Math.min(d.getTime(), now.getTime() - 60_000)
    })
    // İlk dört müşterinin bugün de işlemi olsun (dashboard'daki "bugün" kartları dolu görünsün)
    if (i < 4) moments.push(Math.max(now.getTime() - (i + 1) * 47 * 60_000, new Date(now).setHours(0, 5 + i, 0, 0)))
    moments.sort((a, b) => a - b)

    // Son iki müşteri tüm borcunu kapatmış olsun (borcu 0 olan müşteri örneği)
    const settles = i >= CUSTOMERS.length - 2
    let balance = 0
    moments.forEach((date, k) => {
      const isLast = k === moments.length - 1
      let type: StoredTx['type']
      let amount: number
      if (settles && isLast && balance > 0) {
        type = 'odeme'
        amount = balance
      } else if (balance > 0 && rand() < 0.3) {
        type = 'odeme'
        // Tam ödeme ya da yuvarlak bir kısmi ödeme
        amount = rand() < 0.35 ? balance : Math.min(balance, Math.ceil((balance * (0.3 + rand() * 0.5)) / 5000) * 5000)
      } else {
        type = 'borc'
        amount = (15 + Math.floor(rand() * 60)) * 500 + (rand() < 0.4 ? 250 : 0) // ₺75 – ₺375
      }
      balance += type === 'borc' ? amount : -amount
      const txId = `demo-t${String(++txSeq).padStart(4, '0')}`
      transactions[txId] = {
        id: txId,
        customerId: id,
        type,
        amount,
        note: type === 'borc' ? pick(ITEMS) : pick(['Nakit', 'Havale', 'Kart', '']),
        date,
        balanceAfter: balance,
        createdAt: date,
        updatedAt: date,
      }
    })

    customers[id] = {
      id,
      no: i + 1,
      fullName,
      fullNameLower: normalizeText(fullName),
      phone,
      phoneDigits: phoneDigits(phone),
      note,
      balance,
      createdAt,
      updatedAt: now.getTime(),
    }
  })

  return { version: 1, lastNo: CUSTOMERS.length, customers, transactions }
}
