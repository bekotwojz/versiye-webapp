# Veresiye Defteri

**🇹🇷 Türkçe** · [🇬🇧 English](#english)

Küçük esnaf (bakkal, market, kırtasiye, tamirci…) için **veresiye / borç–ödeme takip** uygulaması.
Kâğıt "kara defter"in yerini alır: müşteri bazında borç ve ödemeleri kaydeder, bakiyeleri otomatik hesaplar
ve aylık PDF raporu üretir.

Gerçek bir işletmede kullanılmak üzere geliştirdiğim uygulamanın, markası ve sunucu bağlantısı kaldırılmış
**portföy sürümüdür**. Sunucu yoktur; tüm veriler tarayıcıda (localStorage) saklanır.

> **Demo PIN:** `1234` — ilk açılışta örnek bir bakkalın ("Yıldız Bakkal") son 4 aylık kurgusal verisi yüklenir.

## Özellikler

- **Müşteriler:** ekleme, düzenleme, ad / telefon ile Türkçe karakter duyarsız arama, borca göre sıralama
- **Borç & ödeme kaydı:** her işlem sonrası bakiye saklanır; geçmiş tarihli ekleme, düzenleme veya silmede
  müşterinin tüm bakiyeleri baştan hesaplanır
- **Tutarlılık kuralları:** borçtan fazla ödeme alınamaz; silinmesi sonraki bir ödemeyi geçersiz kılacak borç silinemez;
  borcu olan müşteri silinemez
- **Dashboard:** toplam alacak, borçlu müşteri sayısı, bugünün borç / ödeme özeti
- **Tüm işlemler:** tarih filtreleri (bugün, dün, son 7 gün, özel aralık) ve "daha fazla yükle"
- **Aylık PDF raporu:** ay başı / ay sonu alacak, işlem listesi ve müşteri özeti; Türkçe karakterler ve ₺ için DejaVu
  fontu gömülür, PDF kütüphanesi yalnızca ihtiyaç olunca yüklenir
- **PIN kilidi:** açılışta ve 30 dakika hareketsizlikten sonra; PIN Ayarlar sayfasından değiştirilebilir
- **Ayarlar:** işletme adı, PIN değiştirme, JSON yedeği indirme, demo verisini sıfırlama, tüm verileri silme
- **Mobil uyumlu & PWA:** telefonda ana ekrana eklenebilir, sekmeler arası anlık senkronizasyon

## Teknolojiler

React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router · jsPDF + jspdf-autotable · lucide-react

## Çalıştırma

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ klasörüne üretim derlemesi
npm run preview  # derlenmiş sürümü yerelde sunar
```

İsteğe bağlı: `.env.example` dosyasını `.env` olarak kopyalayıp varsayılan PIN'i ve işletme adını değiştirebilirsiniz.

## Mimari notlar

- **Tutarlar kuruş cinsinden tam sayı** olarak tutulur (₺12,50 → `1250`); kayan nokta hatası olmaz.
- **`src/lib/ledger.ts`:** işlemleri kronolojik sıralayıp her birinin sonraki bakiyesini hesaplayan saf fonksiyonlar
  (`recompute`). Tüm iş kuralları burada; arayüzden bağımsız.
- **`src/lib/data.ts`:** sayfaların kullandığı veri katmanı. Asenkron ve "canlı dinleme" (`watch…`) tarzında bir arayüz
  sunar; böylece depolama katmanı ileride bir sunucu veritabanıyla değiştirilse de sayfalar değişmez.
- **`src/lib/db.ts`:** localStorage tabanlı depo, abonelik sistemi ve sekmeler arası senkronizasyon.
- **`src/lib/demo.ts`:** sabit tohumlu rastgele üreteçle, bugüne göre tarihlenmiş tutarlı demo verisi.

## Proje yapısı

```
src/
  components/   Layout, Lock (PIN), Modal, Toast, formlar
  pages/        Dashboard, Customers, CustomerDetail, Transactions, Reports, Settings
  lib/          data, db, demo, ledger, report, pdf, settings, format, types
scripts/
  icons.mjs     PWA ikonlarını üretir (npm run icons)
```

---

<a id="english"></a>

# Veresiye Defteri (Credit Ledger)

[🇹🇷 Türkçe](#veresiye-defteri) · **🇬🇧 English**

A **store-credit (veresiye) ledger** for small shops: grocery stores, stationers, repair shops and the like.
It replaces the paper notebook that many Turkish shopkeepers keep for customers who "buy now, pay later":
it records debts and payments per customer, keeps balances up to date and generates monthly PDF reports.

This is the **portfolio edition** of an app I built for a real business, with all branding and the backend removed.
There is no server; all data lives in the browser (localStorage). The UI is in Turkish.

> **Demo PIN:** `1234`. On first launch, four months of fictional data for a sample grocery store ("Yıldız Bakkal") is loaded.

## Features

- **Customers:** create, edit, Turkish-aware search by name or phone, sort by balance
- **Debts & payments:** each transaction stores the balance after it; adding, editing or deleting a back-dated entry
  recomputes the customer's whole history
- **Integrity rules:** a payment can't exceed the outstanding debt; a debt whose removal would invalidate a later
  payment can't be deleted; customers with a balance can't be deleted
- **Dashboard:** total receivables, number of customers in debt, today's debts and payments
- **All transactions:** date filters (today, yesterday, last 7 days, custom range) with "load more"
- **Monthly PDF report:** opening / closing receivables, transaction list and per-customer summary; embeds the
  DejaVu font for Turkish characters and the ₺ sign; the PDF library is lazy-loaded
- **PIN lock:** on launch and after 30 minutes of inactivity; the PIN can be changed in Settings
- **Settings:** shop name, PIN change, JSON backup download, reset demo data, wipe all data
- **Responsive & installable (PWA)**, with live sync between browser tabs

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router · jsPDF + jspdf-autotable · lucide-react

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build into dist/
npm run preview  # serve the production build locally
```

Optional: copy `.env.example` to `.env` to change the default PIN and shop name.

## Architecture notes

- **Money is stored as integer kuruş** (₺12.50 → `1250`) to avoid floating-point errors.
- **`src/lib/ledger.ts`:** pure functions that sort transactions chronologically and compute running balances
  (`recompute`). All business rules live here, independent of the UI.
- **`src/lib/data.ts`:** the data layer used by the pages. It exposes an async, subscription-based (`watch…`) API, so the
  storage backend can be swapped for a server database without touching the pages.
- **`src/lib/db.ts`:** localStorage-backed store with subscriptions and cross-tab sync.
- **`src/lib/demo.ts`:** deterministic (seeded PRNG) demo data, dated relative to today.

## License

[MIT](LICENSE) · Developed by Berkay
