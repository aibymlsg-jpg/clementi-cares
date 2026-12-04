// Generates PNG app icons for the PWA from the brand artwork below.
// Run: npm run icons   (re-run whenever the artwork changes)
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const OUT = new URL("../public/icons/", import.meta.url);

const GRADIENT = `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#facc15"/>
      <stop offset="100%" stop-color="#eab308"/>
    </linearGradient>
  </defs>`;

// Clock + HP badge artwork on a 512x512 canvas (matches icon-512.svg).
const ARTWORK = `
  <circle cx="256" cy="256" r="148" fill="#ffffff" fill-opacity="0.35"/>
  <path d="M256 116c-77.3 0-140 62.7-140 140s62.7 140 140 140 140-62.7 140-140-62.7-140-140-140zm0 248c-59.6 0-108-48.4-108-108s48.4-108 108-108 108 48.4 108 108-48.4 108-108 108z" fill="#1e293b"/>
  <path d="M256 180v82l54 32" stroke="#1e293b" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <circle cx="384" cy="136" r="52" fill="#4f46e5" stroke="#ffffff" stroke-width="10"/>
  <text x="384" y="151" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="38" font-weight="800" fill="#ffffff">HP</text>`;

/** Rounded-corner icon for browsers/desktop ("any" purpose). */
const roundedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${GRADIENT}
  <rect width="512" height="512" rx="116" fill="url(#bg)"/>${ARTWORK}</svg>`;

/**
 * Full-bleed square icon with the artwork scaled into the centre.
 * Used for Android "maskable" icons (launcher crops to circle/squircle; safe zone
 * is the inner 80%) and the iOS apple-touch-icon (iOS rounds corners itself).
 */
const fullBleedSvg = (scale) => {
  const offset = (512 * (1 - scale)) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${GRADIENT}
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="translate(${offset} ${offset}) scale(${scale})">${ARTWORK}</g></svg>`;
};

const targets = [
  { file: "icon-192.png", svg: roundedSvg, size: 192 },
  { file: "icon-512.png", svg: roundedSvg, size: 512 },
  { file: "icon-maskable-192.png", svg: fullBleedSvg(0.8), size: 192, opaque: true },
  { file: "icon-maskable-512.png", svg: fullBleedSvg(0.8), size: 512, opaque: true },
  { file: "apple-touch-icon.png", svg: fullBleedSvg(0.88), size: 180, opaque: true },
];

await mkdir(OUT, { recursive: true });
for (const { file, svg, size, opaque } of targets) {
  let img = sharp(Buffer.from(svg), { density: 300 }).resize(size, size);
  // iOS renders transparent pixels as black, so full-bleed icons must be opaque.
  if (opaque) img = img.flatten({ background: "#facc15" });
  await img.png().toFile(new URL(file, OUT).pathname);
  console.log(`✓ public/icons/${file} (${size}x${size})`);
}
