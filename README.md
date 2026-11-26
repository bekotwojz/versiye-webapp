<div align="center">

<img src="public/favicon.svg" width="72" alt="Veresiye Defteri logo" />

# Veresiye Defteri

**Küçük esnaf için veresiye (borç / ödeme) takip uygulaması**
<br />
*A store-credit ledger web app for small shops*

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-ready-5A0FC8?logo=pwa&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

### [▶ Canlı demo / Live demo](https://bekotwojz.github.io/versiye-webapp/) &nbsp;·&nbsp; PIN: `1234`

**🇹🇷 [Türkçe](#-türkçe)** · **🇬🇧 [English](#-english)**

<img src="docs/screenshots/dashboard.png" alt="Dashboard" width="900" />

</div>

---

## 🇹🇷 Türkçe

Bakkal, market, kırtasiye, tamirci gibi küçük işletmelerin tuttuğu kâğıt **"kara defter"in dijital hâli.**
Müşteri bazında borç ve ödemeleri kaydeder, bakiyeleri otomatik hesaplar, hatalı kayıtları engeller ve aylık PDF
raporu üretir.

Bu proje, gerçek bir işletmede günlük olarak kullanılmak üzere geliştirdiğim uygulamanın **portföy sürümüdür**:
işletmeye ait marka, veri ve sunucu bağlantısı tamamen kaldırılmıştır. Sunucu yoktur; tüm veriler tarayıcıda
(localStorage) saklanır, kurulum gerektirmeden çalışır.

> 🔐 **Demo PIN: `1234`**
> İlk açılışta kurgusal bir bakkalın ("Yıldız Bakkal") son 4 aylık örnek verisi otomatik yüklenir.
> Ayarlar → *Demo verisini sıfırla* ile istediğiniz an baştan başlayabilirsiniz.

### Ekran görüntüleri

| Kilit ekranı | Müşteri listesi |
|---|---|
| <img src="docs/screenshots/lock.png" alt="PIN kilit ekranı" /> | <img src="docs/screenshots/customers.png" alt="Müşteri listesi" /> |
| **Müşteri detayı** | **Borç ekleme** |
| <img src="docs/screenshots/customer-detail.png" alt="Müşteri detayı ve işlem geçmişi" /> | <img src="docs/screenshots/add-debt.png" alt="Borç ekleme formu" /> |
| **Tüm işlemler (filtreler)** | **Aylık raporlar** |
| <img src="docs/screenshots/transactions.png" alt="Tüm işlemler ve filtreler" /> | <img src="docs/screenshots/reports.png" alt="Aylık raporlar" /> |

<table>
  <tr>
    <th>Mobil: Dashboard</th>
    <th>Mobil: Müşteri</th>
    <th>Mobil: Menü</th>
    <th>PDF rapor (<a href="docs/sample-report.pdf">örnek PDF</a>)</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/mobile-dashboard.png" width="200" alt="Mobil dashboard" /></td>
    <td><img src="docs/screenshots/mobile-customer.png" width="200" alt="Mobil müşteri detayı" /></td>
    <td><img src="docs/screenshots/mobile-menu.png" width="200" alt="Mobil menü" /></td>
    <td><img src="docs/screenshots/pdf-report.png" width="300" alt="Aylık PDF raporu" /></td>
  </tr>
</table>

### Özellikler

- **Dashboard:** toplam alacak, borçlu müşteri sayısı, bugün verilen borç / alınan ödeme ve bugünün işlemleri
- **Müşteriler:** ekleme, düzenleme, silme; ad veya telefonla Türkçe karakter duyarsız arama
  (`ı/i`, `ş/s`… fark etmez); ada, borca veya tarihe göre sıralama; "borcu olanlar" filtresi
- **Borç & ödeme kaydı:** her işlem kendisinden sonraki bakiyeyi saklar; geçmiş tarihli ekleme, düzenleme veya silmede
  müşterinin tüm bakiye geçmişi baştan hesaplanır
- **Tutarlılık kuralları:**
  - borçtan fazla ödeme alınamaz (geçmiş tarihli kayıtlarda da o tarihteki borca göre kontrol edilir)
  - silinmesi sonraki bir ödemeyi geçersiz kılacak borç silinemez; silmeden önce yeni bakiye önizlenir
  - borcu olan müşteri silinemez
- **Tüm işlemler:** bugün / dün / son 7 gün / özel tarih aralığı; işlem türü, müşteri, açıklama ve tutar aralığı
  filtreleri; dönem özeti; "daha fazla yükle"
- **Aylık PDF raporu:** ay başı ve ay sonu alacak, verilen borç, alınan ödeme, işlem listesi ve müşteri özeti.
  Türkçe karakterler ve ₺ için DejaVu fontu gömülür; PDF kütüphanesi yalnızca gerektiğinde yüklenir (lazy load)
- **PIN kilidi:** açılışta ve 30 dakika hareketsizlikten sonra; PIN Ayarlar'dan değiştirilebilir
- **Ayarlar:** işletme adı, PIN değiştirme, JSON yedeği indirme, demo verisini sıfırlama, tüm verileri silme
- **Mobil uyumlu & PWA:** telefonda ana ekrana eklenip uygulama gibi açılır; açık sekmeler arasında anlık senkronizasyon

### Teknolojiler

| Alan | Kullanılan |
|---|---|
| Arayüz | React 19, React Router 7, Tailwind CSS 4, lucide-react ikonları |
| Dil & derleme | TypeScript (strict), Vite 8 |
| PDF | jsPDF + jspdf-autotable, gömülü DejaVu Sans fontu |
| Veri | Tarayıcı localStorage (sunucusuz), sekmeler arası `storage` olayıyla senkronizasyon |
| Araçlar | sharp (PWA ikonlarının üretimi) |

### Kurulum ve çalıştırma

Gereksinim: Node.js 22.12+ (npm 11 önerilir)

```bash
git clone https://github.com/bekotwojz/versiye-webapp.git
cd versiye-webapp
npm install
npm run dev        # http://localhost:5173  (PIN: 1234)
```

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusunu başlatır |
| `npm run build` | Tip kontrolü + üretim derlemesi (`dist/`) |
| `npm run preview` | Derlenmiş sürümü yerelde sunar |
| `npm run icons` | `scripts/icons.mjs` ile PWA ikonlarını yeniden üretir |

**Yayın:** `main` dalına her gönderimde `.github/workflows/deploy.yml` uygulamayı derleyip GitHub Pages'e yayınlar
(`BASE_PATH=/versiye-webapp/`). Doğrudan açılan alt sayfalar için `404.html` olarak `index.html`'in kopyası kullanılır.

İsteğe bağlı: `.env.example` dosyasını `.env` olarak kopyalayıp varsayılan PIN'i (`VITE_DEFAULT_PIN`) ve işletme
adını (`VITE_DEFAULT_SHOP_NAME`) değiştirebilirsiniz.

### Mimari

```
src/
├── components/   Layout, Lock (PIN), Logo, Modal, Toast, CustomerForm, TxForm
├── pages/        Dashboard, Customers, CustomerDetail, Transactions, Reports, Settings
└── lib/
    ├── ledger.ts    saf iş kuralları: kronolojik sıralama + bakiye hesaplama (recompute)
    ├── data.ts      sayfaların kullandığı veri katmanı (async + canlı dinleme API'si)
    ├── db.ts        localStorage deposu, abonelikler, sekmeler arası senkronizasyon
    ├── demo.ts      tohumlu rastgele üreteçle tutarlı demo verisi
    ├── report.ts    aylık rapor hesapları
    ├── pdf.ts       PDF çıktısı (lazy load)
    ├── settings.ts  işletme adı ve PIN
    └── format.ts    ₺ biçimleme, tutar ayrıştırma, Türkçe arama anahtarı
```

- **Para kuruş cinsinden tam sayı olarak tutulur** (₺12,50 → `1250`), kayan nokta hatası oluşmaz.
- **İş kuralları arayüzden bağımsızdır:** `ledger.ts` içindeki `recompute`, işlemleri sıralayıp her birinin sonraki
  bakiyesini hesaplar ve kural ihlalinde `LedgerError` fırlatır. Hata varsa hiçbir şey kaydedilmez.
- **Depolama katmanı değiştirilebilir:** `data.ts` asenkron ve `watch…` (abonelik) tarzında bir arayüz sunar. Uygulama
  ilk olarak bir bulut veritabanıyla çalışıyordu; portföy sürümünde aynı arayüz localStorage üzerine yeniden yazıldı ve
  sayfalarda değişiklik gerekmedi.
- **Demo verisi her zaman güncel görünür:** tarihler bugüne göre üretilir, sabit tohum sayesinde her sıfırlamada aynı
  veri oluşur.

### Notlar

- Veriler yalnızca kullanılan tarayıcıda durur; tarayıcı verileri temizlenirse silinir. Ayarlar'dan JSON yedeği
  alınabilir.
- PIN kilidi bir gizlilik perdesidir, sunucu tarafı bir güvenlik önlemi değildir.

---

## 🇬🇧 English

A digital version of the paper **"veresiye" notebook** that Turkish shopkeepers (grocery stores, stationers,
repair shops…) use to track customers who buy now and pay later. It records debts and payments per customer, keeps
balances up to date, blocks inconsistent entries and generates monthly PDF reports.

This is the **portfolio edition** of an app I built for daily use in a real business. All of that business's
branding, data and backend have been removed. There is no server: all data lives in the browser (localStorage), and
it runs with no setup. The UI is in Turkish.

> 🔐 **Demo PIN: `1234`**
> On first launch, four months of fictional data for a sample grocery store ("Yıldız Bakkal") is loaded.
> Use Settings → *Demo verisini sıfırla* (reset demo data) to start over at any time.

Screenshots are in the [Turkish section above](#ekran-görüntüleri) and in [`docs/screenshots`](docs/screenshots).
A sample generated report is in [`docs/sample-report.pdf`](docs/sample-report.pdf).

### Features

- **Dashboard:** total receivables, customers in debt, today's debts and payments, today's transactions
- **Customers:** create, edit, delete; Turkish-aware search by name or phone (`ı/i`, `ş/s`… are treated alike);
  sort by name, balance or date; "in debt only" filter
- **Debts & payments:** every transaction stores the balance after it; adding, editing or deleting a back-dated entry
  recomputes the customer's whole balance history
- **Integrity rules:**
  - a payment can't exceed the debt at that date (checked for back-dated entries too)
  - a debt whose removal would invalidate a later payment can't be deleted; the new balance is previewed before deleting
  - customers with a balance can't be deleted
- **All transactions:** today / yesterday / last 7 days / custom range; filters for type, customer, description and
  amount range; period totals; "load more"
- **Monthly PDF report:** opening and closing receivables, debts given, payments received, transaction list and
  per-customer summary. Embeds DejaVu Sans for Turkish characters and the ₺ sign; the PDF library is lazy-loaded
- **PIN lock:** on launch and after 30 minutes of inactivity; the PIN can be changed in Settings
- **Settings:** shop name, PIN change, JSON backup download, reset demo data, wipe all data
- **Responsive & installable (PWA)**, with live sync between open tabs

### Tech stack

React 19 · React Router 7 · TypeScript (strict) · Vite 8 · Tailwind CSS 4 · jsPDF + jspdf-autotable · lucide-react ·
sharp (icon generation)

### Getting started

Requires Node.js 22.12+ (npm 11 recommended).

```bash
git clone https://github.com/bekotwojz/versiye-webapp.git
cd versiye-webapp
npm install
npm run dev        # http://localhost:5173  (PIN: 1234)
```

`npm run build` type-checks and builds into `dist/`; `npm run preview` serves the build; `npm run icons` regenerates
the PWA icons. Every push to `main` is built and deployed to GitHub Pages by `.github/workflows/deploy.yml`
(`BASE_PATH=/versiye-webapp/`, with `index.html` copied to `404.html` so deep links work). Optionally copy `.env.example` to `.env` to change the default PIN (`VITE_DEFAULT_PIN`) and shop name
(`VITE_DEFAULT_SHOP_NAME`).

### Architecture

- **Money is stored as integer kuruş** (₺12.50 → `1250`) to avoid floating-point errors.
- **Business rules are UI-independent:** `recompute` in `src/lib/ledger.ts` sorts transactions chronologically,
  computes running balances and throws `LedgerError` on any violation; nothing is written if it throws.
- **Swappable storage:** `src/lib/data.ts` exposes an async, subscription-based (`watch…`) API. The app originally ran
  on a cloud database; for this edition the same API was reimplemented on top of localStorage (`src/lib/db.ts`) without
  changing any page.
- **Demo data always looks fresh:** `src/lib/demo.ts` generates dates relative to today with a seeded PRNG, so every
  reset produces the same dataset.

### Notes

- Data stays in the browser you use and is lost if site data is cleared; use the JSON backup in Settings.
- The PIN lock is a privacy screen, not server-side security.

---

<div align="center">

[MIT](LICENSE) · **Developed by Berkay**

</div>
