// Ana ekran (PWA) ikonlarını üretir: lacivert zemin üzerinde beyaz defter simgesi.
// Maskable ikonlarda güvenli alan merkezdeki %80 olduğu için simge ortada ve küçük tutulur.
// Kullanım: node scripts/icons.mjs
import fs from 'node:fs'
import sharp from 'sharp'

const BRAND = '#4338ca'
const LIGHT = '#c7d2fe'

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${BRAND}"/>
  <g transform="translate(256 256) scale(9.2) translate(-16.5 -16)">
    <rect x="9" y="6.5" width="15" height="19" rx="2" fill="#fff"/>
    <rect x="9" y="6.5" width="3.4" height="19" rx="1.2" fill="${LIGHT}"/>
    <path d="M15 11.5h6M15 15h6M15 18.5h3.5" stroke="${BRAND}" stroke-width="1.7" stroke-linecap="round"/>
  </g>
</svg>`

fs.mkdirSync('public/icons', { recursive: true })
fs.writeFileSync('public/icons/icon.svg', svg)
const outputs = [
  ['public/icons/icon-512.png', 512],
  ['public/icons/icon-192.png', 192],
  ['public/icons/apple-touch-icon.png', 180],
]
for (const [file, size] of outputs) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(file)
  console.log(file, size)
}
