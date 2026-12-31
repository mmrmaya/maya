const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

/**
 * 64x64 yüksek yoğunluklu, sıkı pikselli, çok tonlu gölgeli Ajan Mim amblemi.
 * Tamamen özgün karakter: dalgalı kestane saç, bebek mavisi bere, iri parlak gözler,
 * pembe yanaklar, lila dedektif pelerini, pembe fiyonk ve altın büyüteç.
 */
const SIZE = 64;
const buf = new Uint8ClampedArray(SIZE * SIZE * 4);

function hexToRgba(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    255,
  ];
}

function setPx(x, y, hex) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= SIZE || iy < 0 || iy >= SIZE) return;
  const [r, g, b, a] = hexToRgba(hex);
  const idx = (iy * SIZE + ix) * 4;
  buf[idx] = r;
  buf[idx + 1] = g;
  buf[idx + 2] = b;
  buf[idx + 3] = a;
}

function fillRect(x, y, w, h, hex) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) setPx(x + i, y + j, hex);
}

function fillEllipse(cx, cy, rx, ry, hex, outlineHex = null) {
  const minX = Math.floor(cx - rx - 1);
  const maxX = Math.ceil(cx + rx + 1);
  const minY = Math.floor(cy - ry - 1);
  const maxY = Math.ceil(cy + ry + 1);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d <= 1.0) {
        setPx(x, y, hex);
      } else if (outlineHex) {
        const dxo = (x - cx) / (rx + 1.15);
        const dyo = (y - cy) / (ry + 1.15);
        if (dxo * dxo + dyo * dyo <= 1.0) setPx(x, y, outlineHex);
      }
    }
  }
}

function fillRoundedSquare(x, y, w, h, r, hex, outlineHex = null) {
  for (let py = y - 2; py <= y + h + 1; py++) {
    for (let px = x - 2; px <= x + w + 1; px++) {
      const cx = Math.max(x + r, Math.min(x + w - 1 - r, px));
      const cy = Math.max(y + r, Math.min(y + h - 1 - r, py));
      const dist = Math.hypot(px - cx, py - cy);
      if (dist <= r) {
        setPx(px, py, hex);
      } else if (outlineHex && dist <= r + 1.5) {
        setPx(px, py, outlineHex);
      }
    }
  }
}

function drawSparkle(cx, cy, hex) {
  setPx(cx, cy, '#FFFFFF');
  setPx(cx - 1, cy, hex);
  setPx(cx + 1, cy, hex);
  setPx(cx, cy - 1, hex);
  setPx(cx, cy + 1, hex);
  setPx(cx - 2, cy, hex);
  setPx(cx + 2, cy, hex);
  setPx(cx, cy - 2, hex);
  setPx(cx, cy + 2, hex);
}

const INK = '#4B3A55';
const HAIR_DARK = '#593326';
const HAIR = '#7E4D3B';
const HAIR_MID = '#9B624C';
const HAIR_HI = '#C2896F';
const SKIN = '#FFE7D6';
const SKIN_SHADE = '#F5C9B2';
const SKIN_BLUSH = '#F59BB9';
const SKIN_BLUSH_SOFT = '#FCD0DF';
const EYE_DARK = '#341F40';
const EYE_MID = '#6B4984';
const EYE_LOW = '#C9A8E8';
const CAPE = '#C9B6E8';
const CAPE_SHADE = '#A38CD1';
const CAPE_HI = '#E5DAF7';
const BERET = '#AFD4F0';
const BERET_HI = '#DFF1FD';
const BERET_SHADE = '#7BAED6';

// 1. Yumuşak pastel yuvarlak rozet arka planı (2 tonlu)
fillRoundedSquare(3, 3, 58, 58, 16, '#FFF5F9', INK);
for (let y = 36; y < 60; y++) {
  for (let x = 5; x < 59; x++) {
    const idx = (y * SIZE + x) * 4;
    if (buf[idx] === 255 && buf[idx + 1] === 245 && buf[idx + 2] === 249) {
      setPx(x, y, '#FCE2EE');
    }
  }
}

// 2. Arka dalgalı kestane saç (pufur pufur kıvrımlar!)
fillEllipse(32, 34, 21, 19, HAIR_DARK, INK);
fillEllipse(15, 42, 7, 9, HAIR, INK);
fillEllipse(49, 42, 7, 9, HAIR, INK);
fillEllipse(17, 48, 6, 6, HAIR_DARK, INK);
fillEllipse(47, 48, 6, 6, HAIR_DARK, INK);
fillEllipse(32, 31, 19, 16, HAIR);

// 3. Lila dedektif pelerini & beyaz yaka + pembe fiyonk
fillEllipse(32, 54, 15, 9, CAPE, INK);
fillEllipse(32, 56, 13, 6, CAPE_SHADE);
fillEllipse(32, 51, 11, 4, CAPE_HI);
// Beyaz Peter Pan yaka
fillEllipse(26, 48, 5, 3, '#FFFFFF', INK);
fillEllipse(38, 48, 5, 3, '#FFFFFF', INK);
// Pembe fiyonk
fillEllipse(29, 50, 3, 2, '#F5A9C4', INK);
fillEllipse(35, 50, 3, 2, '#F5A9C4', INK);
fillRect(31, 49, 2, 3, '#E0759D');

// 4. Boyun & Yuvarlak Chibi Yüz
fillRect(29, 43, 6, 5, SKIN_SHADE);
fillEllipse(32, 34, 13.5, 12.2, SKIN, INK);
// Yumuşak alın ve çene gölgesi
fillEllipse(32, 25, 11, 3, SKIN_SHADE);
fillRect(27, 44, 10, 1, SKIN_SHADE);

// 5. İri Parlak Çok Tonlu Anime Gözler
function drawAnimeEye(ex, ey) {
  // Üst kirpik yay
  fillRect(ex - 4, ey - 4, 8, 2, EYE_DARK);
  setPx(ex - 5, ey - 3, EYE_DARK);
  setPx(ex + 4, ey - 3, EYE_DARK);
  // Göz bebeği ovali
  fillEllipse(ex, ey, 3.6, 4.2, EYE_DARK);
  fillEllipse(ex, ey + 1, 2.7, 2.8, EYE_MID);
  fillRect(ex - 2, ey + 2, 4, 2, EYE_LOW);
  // İkiz parlak beyaz parıltı
  fillRect(ex - 2, ey - 2, 2, 2, '#FFFFFF');
  setPx(ex + 2, ey + 1, '#FFFFFF');
}
drawAnimeEye(25, 34);
drawAnimeEye(39, 34);

// 6. 2 Tonlu Yumuşak Pembe Yanaklar + Tatlı Gülümseme
fillEllipse(21, 39, 3.2, 1.8, SKIN_BLUSH_SOFT);
fillRect(20, 39, 3, 1, SKIN_BLUSH);
fillEllipse(43, 39, 3.2, 1.8, SKIN_BLUSH_SOFT);
fillRect(41, 39, 3, 1, SKIN_BLUSH);
// Minik kavisli gülümseme
setPx(30, 41, '#C96B84');
setPx(31, 42, '#C96B84');
setPx(32, 42, '#C96B84');
setPx(33, 41, '#C96B84');

// 7. Kabarık Ön Saç, Kahkül Tutamları & Parlak Saç Şeridi
fillEllipse(32, 21, 15.5, 7.5, HAIR, INK);
// Kahkül tutamları
fillEllipse(21, 27, 4, 5, HAIR);
fillEllipse(27, 26, 3.5, 4.5, HAIR);
fillEllipse(33, 26, 3.5, 5, HAIR);
fillEllipse(39, 26, 3.5, 4.5, HAIR);
fillEllipse(43, 27, 4, 5, HAIR);
// Yan perçem bukleleri
fillEllipse(17, 36, 3.5, 8.5, HAIR, INK);
fillEllipse(47, 36, 3.5, 8.5, HAIR, INK);
// Anime saç parlaklık şeridi
fillRect(21, 21, 4, 2, HAIR_HI);
fillRect(27, 20, 4, 2, HAIR_HI);
fillRect(34, 20, 4, 2, HAIR_HI);
fillRect(40, 21, 3, 2, HAIR_HI);
fillRect(16, 34, 2, 5, HAIR_MID);
fillRect(46, 34, 2, 5, HAIR_MID);
// İki küçük pembe yıldız toka
setPx(19, 28, '#F5A9C4');
setPx(20, 28, '#FFFFFF');
setPx(44, 28, '#F5A9C4');
setPx(43, 28, '#FFFFFF');

// 8. Eğik Bebek Mavisi Dedektif Beresi
fillRect(31, 7, 3, 3, INK); // tepe sapı
fillEllipse(32, 14, 14.5, 5.5, BERET, INK);
fillEllipse(29, 12, 7.5, 2.2, BERET_HI);
fillEllipse(37, 16, 7.5, 1.8, BERET_SHADE);

// 9. Sağ Altta Parlayan Altın Büyüteç
// Sap
for (let i = 0; i < 7; i++) {
  fillRect(51 + i * 0.6, 51 + i * 0.8, 3, 3, INK);
  fillRect(52 + i * 0.6, 52 + i * 0.8, 1, 1, '#8A5640');
}
// Altın çerçeve + parlak cam
fillEllipse(49, 48, 6.2, 6.2, '#F9E2A0', INK);
fillEllipse(49, 48, 4.2, 4.2, '#D8F1FF', '#D4AA52');
fillRect(47, 46, 2, 2, '#FFFFFF');
setPx(46, 48, '#FFFFFF');

// 10. Köşelerde Parıltılar
drawSparkle(11, 13, '#F9E2A0');
drawSparkle(53, 15, '#F5A9C4');

// PNG kodlayıcı (256x256 = 64x4 tam piksel ölçekli!)
function crc32(b) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) {
    c ^= b[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}
function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([sig, makeChunk('IHDR', ihdr), makeChunk('IDAT', zlib.deflateSync(raw, { level: 9 })), makeChunk('IEND', Buffer.alloc(0))]);
}

const outSize = 256;
const scale = 4;
const outRgba = Buffer.alloc(outSize * outSize * 4, 0);
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const srcIdx = (y * SIZE + x) * 4;
    if (buf[srcIdx + 3] === 0) continue;
    for (let dy = 0; dy < scale; dy++) {
      for (let dx = 0; dx < scale; dx++) {
        const dstIdx = ((y * scale + dy) * outSize + (x * scale + dx)) * 4;
        outRgba[dstIdx] = buf[srcIdx];
        outRgba[dstIdx + 1] = buf[srcIdx + 1];
        outRgba[dstIdx + 2] = buf[srcIdx + 2];
        outRgba[dstIdx + 3] = buf[srcIdx + 3];
      }
    }
  }
}

const png = encodePng(outSize, outSize, outRgba);
const root = path.resolve(__dirname, '..');
for (const rel of ['public/icon.png', 'build/icon.png']) {
  const dest = path.join(root, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, png);
  console.log('Generated 64x64 tight pixel icon:', dest);
}
