// Génère les icônes PWA (logo provisoire) dans public/. Usage : node scripts/generate-icons.mjs
import sharp from "sharp"
import { writeFileSync } from "node:fs"

const BG = "#4f46e5"

// Logo : un nid (arc + œufs) en blanc, centré dans un canevas 512x512.
// `scale` réduit le dessin pour l'icône « maskable » (zone de sécurité de 80 %).
const svg = (scale, rounded) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" ${rounded ? 'rx="112"' : ""} fill="${BG}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <ellipse cx="256" cy="236" rx="66" ry="88" fill="#fff"/>
    <path d="M84 282Q256 334 428 282Q424 428 256 428Q88 428 84 282Z" fill="#c7d2fe" stroke="${BG}" stroke-width="22" stroke-linejoin="round"/>
    <path d="M150 340Q256 372 362 340" fill="none" stroke="${BG}" stroke-width="14" stroke-linecap="round" opacity=".35"/>
  </g>
</svg>`

const out = [
  ["public/icon-192.png", 192, svg(1, true)],
  ["public/icon-512.png", 512, svg(1, true)],
  ["public/icon-maskable-512.png", 512, svg(0.8, false)],
  ["public/apple-touch-icon.png", 180, svg(0.9, false)], // iOS arrondit lui-même les angles
]
for (const [file, size, s] of out) {
  await sharp(Buffer.from(s)).resize(size, size).png().toFile(file)
}
writeFileSync("public/icon.svg", svg(1, true))
console.log("icônes générées")
