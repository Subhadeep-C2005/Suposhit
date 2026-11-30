const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Ensure output directories exist
const iconsDir = path.resolve('public', 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// 1. Generate crisp high-resolution SVG icon
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#167D52" />
      <stop offset="100%" stop-color="#0E5336" />
    </linearGradient>
    <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="100%" stop-color="#EAF6F0" />
    </linearGradient>
    <filter id="dropShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="12" stdDeviation="16" flood-color="#072A1B" flood-opacity="0.35" />
    </filter>
  </defs>

  <!-- Background rounded squircle -->
  <rect width="512" height="512" rx="112" fill="url(#bgGrad)" />

  <!-- Outer subtle protective circle -->
  <circle cx="256" cy="256" r="210" fill="none" stroke="#22A46C" stroke-width="4" stroke-opacity="0.4" stroke-dasharray="12 12" />

  <!-- Shield Base for Health & Child Nutrition -->
  <g filter="url(#dropShadow)">
    <path d="M 256 96 C 330 96 384 116 384 176 C 384 290 290 380 256 416 C 222 380 128 290 128 176 C 128 116 182 96 256 96 Z"
          fill="url(#shieldGrad)" />
  </g>

  <!-- Inner Medical Heart & Vital Pulse Symbol in Suposhit Emerald -->
  <path d="M 256 348 C 248 340 180 286 180 230 C 180 198 204 176 234 176 C 248 176 254 182 256 186 C 258 182 264 176 278 176 C 308 176 332 198 332 230 C 332 286 264 340 256 348 Z"
        fill="#167D52" />

  <!-- Lifeline / Growth Pulse Wave -->
  <path d="M 194 238 L 226 238 L 242 208 L 258 266 L 272 222 L 284 238 L 318 238"
        fill="none" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />

  <!-- Gentle Sprout / Growth Leaf Symbol above Shield -->
  <circle cx="256" cy="142" r="12" fill="#167D52" />
</svg>`;

fs.writeFileSync(path.join(iconsDir, 'icon.svg'), svgContent, 'utf8');
console.log('✓ Created public/icons/icon.svg');

// 2. Pure Node.js PNG encoder with standard zlib
function createPng(width, height, getPixel) {
  const rowSize = 1 + width * 4;
  const rawData = Buffer.alloc(height * rowSize);
  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0; // Filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = getPixel(x, y, width, height);
      const pxOffset = rowOffset + 1 + x * 4;
      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData, { level: 9 });

  const table = new Int32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c;
  }

  function crc32(buf) {
    let crc = 0 ^ -1;
    for (let i = 0; i < buf.length; i++) {
      crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF];
    }
    return (crc ^ -1) >>> 0;
  }

  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    const toCrc = Buffer.concat([typeBuf, data]);
    crcBuf.writeUInt32BE(crc32(toCrc), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const header = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // 8-bit depth
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  const ihdr = chunk('IHDR', ihdrData);
  const idat = chunk('IDAT', compressed);
  const iend = chunk('IEND', Buffer.alloc(0));
  return Buffer.concat([header, ihdr, idat, iend]);
}

// Pixel drawing function for SUPOSHIT branding
function renderSuposhitPixel(x, y, w, h, isMaskable = false) {
  // Normalize coords to [-1, 1]
  const nx = (x / w) * 2 - 1;
  const ny = (y / h) * 2 - 1;

  // Maskable safe zone margin factor
  const scale = isMaskable ? 0.72 : 0.88;
  const sx = nx / scale;
  const sy = ny / scale;

  // Background squircle or circle
  const cornerR = isMaskable ? 0.0 : 0.44; // Maskable fills full canvas
  let inBackground = true;
  if (!isMaskable) {
    // Rounded rectangle distance
    const dx = Math.max(0, Math.abs(nx) - (1 - cornerR));
    const dy = Math.max(0, Math.abs(ny) - (1 - cornerR));
    inBackground = (dx * dx + dy * dy) <= (cornerR * cornerR);
  }

  if (!inBackground) {
    return [0, 0, 0, 0]; // Transparent
  }

  // Base emerald gradient: #167D52 to #0E5336
  const gradT = (nx + ny + 2) / 4;
  let bgR = Math.round(22 - gradT * 8);
  let bgG = Math.round(125 - gradT * 42);
  let bgB = Math.round(82 - gradT * 28);

  // Check shield geometry
  // Shield tip at sy = 0.65, top curves around sy = -0.6
  const shieldTop = -0.58;
  const shieldBottom = 0.65;
  const shieldHalfW = 0.52;

  let inShield = false;
  if (sy >= shieldTop && sy <= shieldBottom) {
    let maxW = 0;
    if (sy < -0.2) {
      // Top curved section
      maxW = shieldHalfW;
    } else {
      // Tapering to bottom
      const t = (sy - (-0.2)) / (shieldBottom - (-0.2));
      maxW = shieldHalfW * (1 - Math.pow(t, 1.4));
    }
    if (Math.abs(sx) <= maxW) {
      inShield = true;
    }
  }

  if (inShield) {
    // White/Mint Shield Body
    let sR = 255;
    let sG = 255;
    let sB = 255;

    // Inside Shield: Check Heart and Pulse
    // Heart centered around sy = 0.05, radius ~ 0.28
    const hx = sx;
    const hy = sy - 0.02;

    // Heart shape equation approximation: (x^2 + y^2 - r^2)^3 - x^2 * y^3 < 0
    // Simpler robust geometry: two circles and a triangle
    const cr = 0.16;
    const c1Dist = Math.hypot(hx - 0.12, hy + 0.08);
    const c2Dist = Math.hypot(hx + 0.12, hy + 0.08);
    const inHeartTops = c1Dist <= cr || c2Dist <= cr;
    const inHeartBottom = hy >= -0.04 && hy <= 0.36 && Math.abs(hx) <= (0.28 * (1 - (hy - (-0.04)) / 0.40));

    const inHeart = (inHeartTops || inHeartBottom) && hy <= 0.36;

    if (inHeart) {
      // Emerald Green Heart
      let hR = 22;
      let hG = 125;
      let hB = 82;

      // Pulse Lifeline Wave across heart (white line)
      // Pulse segment: line through (hx, hy)
      let inPulse = false;
      const py = hy - 0.04;
      if (Math.abs(hx) <= 0.24) {
        // Pulse points:
        // [-0.24 to -0.10]: flat py = 0
        // [-0.10 to -0.04]: up to py = -0.08
        // [-0.04 to 0.03]: down to py = +0.10
        // [0.03 to 0.09]: up to py = -0.05
        // [0.09 to 0.24]: flat py = 0
        let targetPy = 0;
        if (hx < -0.10) targetPy = 0;
        else if (hx < -0.04) targetPy = -0.08 * ((hx - (-0.10)) / 0.06);
        else if (hx < 0.03) targetPy = -0.08 + 0.18 * ((hx - (-0.04)) / 0.07);
        else if (hx < 0.09) targetPy = 0.10 - 0.15 * ((hx - 0.03) / 0.06);
        else targetPy = -0.05 * (1 - (hx - 0.09) / 0.05);

        if (Math.abs(py - targetPy) <= 0.024) {
          inPulse = true;
        }
      }

      if (inPulse) {
        return [255, 255, 255, 255]; // White pulse line
      }

      return [hR, hG, hB, 255];
    }

    // Top dot / seed (growth indicator)
    if (Math.hypot(sx, sy - (-0.38)) <= 0.045) {
      return [22, 125, 82, 255];
    }

    return [sR, sG, sB, 255];
  }

  return [bgR, bgG, bgB, 255];
}

// Generate the required PNG sizes
const sizes = [
  { name: 'icon-192x192.png', size: 192, maskable: false },
  { name: 'icon-512x512.png', size: 512, maskable: false },
  { name: 'icon-maskable-512x512.png', size: 512, maskable: true },
  { name: 'apple-touch-icon-180x180.png', size: 180, maskable: false },
];

for (const { name, size, maskable } of sizes) {
  const buf = createPng(size, size, (x, y, w, h) => renderSuposhitPixel(x, y, w, h, maskable));
  const outPath = path.join(iconsDir, name);
  fs.writeFileSync(outPath, buf);
  console.log(`✓ Created public/icons/${name} (${size}x${size}, ${buf.length} bytes)`);
}

console.log('\nAll PWA icons successfully generated!');
