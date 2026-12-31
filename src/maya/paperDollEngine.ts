import type { Outfit } from '../types/models';
import type { MimAnimState } from '../store/usePlannerStore';
import { BOTTOMS, DRESSES, HAIR_COLORS, SHOES, SKIN_TONES, TOPS } from './wardrobeCatalog';

export const DOLL_W = 64;
export const DOLL_H = 84;
const INK = '#4B3A55';
const WHITE = '#FFFFFF';

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}

function shiftHex(hex: string, delta: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v + delta)));
  return `rgb(${clamp(r)},${clamp(g)},${clamp(b)})`;
}

function makePalette(baseHex: string) {
  return {
    base: baseHex,
    light: shiftHex(baseHex, 28),
    shine: shiftHex(baseHex, 52),
    shade: shiftHex(baseHex, -26),
    deep: shiftHex(baseHex, -50),
  };
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, fill: string, outline?: string) {
  const x0 = Math.floor(cx - rx - 1.5);
  const x1 = Math.ceil(cx + rx + 1.5);
  const y0 = Math.floor(cy - ry - 1.5);
  const y1 = Math.ceil(cy + ry + 1.5);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d <= 1.0) {
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, 1, 1);
      } else if (outline) {
        const dxo = (x - cx) / (rx + 1.05);
        const dyo = (y - cy) / (ry + 1.05);
        if (dxo * dxo + dyo * dyo <= 1.0) {
          ctx.fillStyle = outline;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
}

function outlineBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, shade?: string) {
  px(ctx, x - 1, y, w + 2, h, INK);
  px(ctx, x, y - 1, w, h + 2, INK);
  px(ctx, x, y, w, h, fill);
  if (shade && w >= 4) {
    px(ctx, x, y, 1, h, shade);
    px(ctx, x + w - 1, y, 1, h, shade);
  }
}

// ============================================================================
// KATMAN 1: ARKA SAÇ (10 Tamamen Farklı Model — 0 Renk Sızıntısı!)
// ============================================================================
export function drawBackHair(ctx: CanvasRenderingContext2D, hairId: string, hairHex: string) {
  const h = makePalette(hairHex);

  if (hairId === 'short_pixie') {
    disc(ctx, 32, 27, 15, 12, h.shade, INK);
    return;
  }

  if (hairId === 'bob') {
    disc(ctx, 32, 30, 16.5, 14, h.shade, INK);
    disc(ctx, 32, 32, 15, 11, h.base);
    return;
  }

  if (hairId === 'bun') {
    // Tepede simetrik yuvarlak topuz + yatay pembe toka!
    disc(ctx, 32, 12, 6.5, 5.2, h.base, INK);
    disc(ctx, 31, 10.5, 3.5, 2, h.light);
    px(ctx, 27, 16, 10, 2, '#F5A9C4');
    px(ctx, 26, 16, 1, 2, INK);
    px(ctx, 37, 16, 1, 2, INK);
    disc(ctx, 32, 29, 15.5, 13, h.shade, INK);
    return;
  }

  if (hairId === 'twin_buns') {
    // Çift topuz + iki yan kuyruk!
    for (const dir of [-1, 1]) {
      disc(ctx, 32 + dir * 13, 17, 5, 4.5, h.base, INK);
      disc(ctx, 32 + dir * 13, 15.5, 2.5, 1.5, h.light);
      px(ctx, 32 + dir * 11 - 1, 20, 3, 2, '#F5A9C4');
      // Yan kuyruk
      disc(ctx, 32 + dir * 18, 36, 4.2, 13, h.base, INK);
      disc(ctx, 32 + dir * 19, 46, 3.5, 5, h.shade, INK);
      px(ctx, 32 + dir * 17, 30, 2, 12, h.light);
    }
    disc(ctx, 32, 29, 15.5, 13, h.shade, INK);
    return;
  }

  if (hairId === 'pigtails') {
    // İki yan örgü / kuyruk (topuzsuz!)
    for (const dir of [-1, 1]) {
      disc(ctx, 32 + dir * 17, 38, 4.5, 14, h.base, INK);
      // Örgü boğum çizgileri
      for (let py = 32; py <= 48; py += 4) {
        px(ctx, 32 + dir * 17 - 2, py, 5, 1, h.deep);
      }
      px(ctx, 32 + dir * 17 - 1, 51, 3, 2, '#F5A9C4');
      disc(ctx, 32 + dir * 17, 54, 2.5, 2.5, h.shade, INK);
    }
    disc(ctx, 32, 29, 15.5, 13, h.shade, INK);
    return;
  }

  if (hairId === 'ponytail') {
    // Sağ yana savrulan yüksek at kuyruğu!
    disc(ctx, 46, 26, 5.5, 6, h.base, INK);
    disc(ctx, 50, 38, 5, 12, h.base, INK);
    disc(ctx, 51, 48, 3.5, 5, h.shade, INK);
    px(ctx, 48, 31, 2, 12, h.light);
    disc(ctx, 32, 29, 15.5, 13, h.shade, INK);
    return;
  }

  if (hairId === 'shoulder' || hairId === 'half_up') {
    // Omuz hizası yumuşak dalgalı saç
    disc(ctx, 32, 34, 17.5, 16, h.shade, INK);
    disc(ctx, 18, 44, 5, 6, h.base, INK);
    disc(ctx, 46, 44, 5, 6, h.base, INK);
    disc(ctx, 32, 34, 16, 13, h.base);
    if (hairId === 'half_up') {
      px(ctx, 28, 17, 8, 2, '#F5A9C4');
    }
    return;
  }

  if (hairId === 'fluffy_curl') {
    // Kabarık kıvırcık / gür uzun dalgalı saç (referanstaki ikonik hacim!)
    for (const dir of [-1, 1]) {
      disc(ctx, 32 + dir * 16, 36, 7.5, 9, h.shade, INK);
      disc(ctx, 32 + dir * 18, 47, 7.5, 9, h.base, INK);
      disc(ctx, 32 + dir * 16, 56, 6.5, 7, h.shade, INK);
      px(ctx, 32 + dir * 17, 42, 2, 8, h.light);
      px(ctx, 32 + dir * 15, 51, 2, 6, h.light);
    }
    disc(ctx, 32, 42, 17, 20, h.deep, INK);
    disc(ctx, 32, 38, 15.5, 17, h.shade);
    return;
  }

  // Varsayılan: 'long_wave' (uzun dalgalı saç)
  for (const dir of [-1, 1]) {
    disc(ctx, 32 + dir * 14, 42, 6, 12, h.base, INK);
    disc(ctx, 32 + dir * 15, 54, 5.5, 7, h.shade, INK);
    px(ctx, 32 + dir * 14, 38, 2, 11, h.light);
  }
  disc(ctx, 32, 41, 16, 19, h.deep, INK);
  disc(ctx, 32, 37, 15, 16, h.shade);
}

// ============================================================================
// KATMAN 2: GÖVDE & TEN RENGİ (Tüm 5 Ten Rengi %100 Eşit ve Pürüzsüz!)
// ============================================================================
export function drawBaseBody(ctx: CanvasRenderingContext2D, skinHex: string) {
  const s = makePalette(skinHex);

  // Zemin gölgesi
  disc(ctx, 32, 81, 14, 2.5, 'rgba(75,58,85,0.18)');

  // Bacaklar + diz gölgesi + beyaz çoraplar
  for (const lx of [24, 34]) {
    outlineBox(ctx, lx, 62, 6, 14, s.base, s.shade);
    // Beyaz çorap
    px(ctx, lx, 70, 6, 6, WHITE);
    px(ctx, lx, 70, 6, 1, '#DFD8E8');
  }

  // Gövde (iç ten)
  outlineBox(ctx, 23, 45, 18, 17, s.base, s.shade);

  // Rahat aşağı duran kollar ve eller
  for (const dir of [-1, 1]) {
    const ax = dir === -1 ? 18 : 41;
    outlineBox(ctx, ax, 47, 5, 13, s.base, s.shade);
    disc(ctx, ax + 2.5, 61, 2.5, 2.2, s.base, INK);
  }

  // Boyun
  outlineBox(ctx, 29, 41, 6, 5, s.shade);
  px(ctx, 30, 42, 4, 3, s.base);

  // Kulaklar
  disc(ctx, 18.5, 32.5, 2.5, 3, s.base, INK);
  disc(ctx, 45.5, 32.5, 2.5, 3, s.base, INK);

  // Yuvarlak sevimli chibi kafa
  disc(ctx, 32, 31, 13.5, 11.8, s.base, INK);
  // Hafif çene & üst gölge
  disc(ctx, 32, 23, 11, 4, s.shade);
  disc(ctx, 32, 31.5, 12.2, 10.2, s.base);
}

// ============================================================================
// KATMAN 3: AYAKKABI & TAVŞAN PUF TERLİK (6 Farklı Model)
// ============================================================================
export function drawShoes(ctx: CanvasRenderingContext2D, shoeId: string) {
  const opt = SHOES.find((s) => s.id === shoeId) ?? SHOES[0];
  const p = makePalette(opt.color ?? '#7B4B3A');

  if (shoeId === 'bunny_slippers') {
    for (const sx of [23, 33]) {
      // Tavşan kulakları
      px(ctx, sx + 1, 72, 2, 4, INK);
      px(ctx, sx + 1, 73, 1, 3, WHITE);
      px(ctx, sx + 5, 72, 2, 4, INK);
      px(ctx, sx + 6, 73, 1, 3, WHITE);
      // Puf beyaz gövde
      outlineBox(ctx, sx, 75, 8, 6, '#FFF9FC', '#F0DCE8');
      // Minik gözler ve pembe yanaklar
      px(ctx, sx + 2, 77, 1, 1, INK);
      px(ctx, sx + 5, 77, 1, 1, INK);
      px(ctx, sx + 1, 78, 1, 1, '#FF9BC9');
      px(ctx, sx + 6, 78, 1, 1, '#FF9BC9');
      px(ctx, sx + 3, 78, 2, 1, '#F5A9C4');
    }
    return;
  }

  for (const sx of [23, 33]) {
    const h = shoeId === 'star_boots' ? 7 : 6;
    const sy = 81 - h;
    outlineBox(ctx, sx, sy, 8, h, p.base, p.shade);
    px(ctx, sx + 1, sy + 1, 3, 1, p.light);
    // Taban
    px(ctx, sx, 80, 8, 1, p.deep);
    if (shoeId === 'white_sneakers') {
      px(ctx, sx, 79, 8, 2, '#E5DCEB');
      px(ctx, sx + 2, sy + 1, 4, 1, '#F5A9C4');
    } else if (shoeId === 'brown_boots' || shoeId === 'star_boots') {
      px(ctx, sx + 3, sy + 1, 2, 1, p.deep);
      px(ctx, sx + 3, sy + 3, 2, 1, p.deep);
      if (shoeId === 'star_boots') px(ctx, sx + 3, sy + 1, 2, 2, '#F9E2A0');
    } else if (shoeId === 'pink_maryjanes') {
      px(ctx, sx + 1, sy, 6, 2, WHITE);
      px(ctx, sx + 2, sy + 1, 4, 1, p.base);
    } else if (shoeId === 'lilac_loafers') {
      px(ctx, sx + 3, sy + 1, 2, 2, '#F9E2A0');
    }
  }
}

// ============================================================================
// KATMAN 4: ALT KIYAFET (10 Gerçek Piksel Model — Kot, Bol, Pijama, Etek, Şort!)
// ============================================================================
export function drawBottom(ctx: CanvasRenderingContext2D, bottomId: string) {
  const opt = BOTTOMS.find((b) => b.id === bottomId) ?? BOTTOMS[0];
  const p = makePalette(opt.color ?? '#6E5A7E');
  const acc = opt.accent ?? WHITE;

  if (opt.garmentType === 'pants' || opt.garmentType === 'wide_pants' || opt.garmentType === 'overalls') {
    const isWide = opt.garmentType === 'wide_pants';
    // Kalça / bel bloğu
    outlineBox(ctx, 22, 59, 20, 6, p.base, p.shade);
    // Sol & Sağ pantolon bacakları (doğal dökümlü!)
    const lw = isWide ? 10 : 8;
    const lx = isWide ? 21 : 22;
    const rx = isWide ? 33 : 34;

    outlineBox(ctx, lx, 63, lw, 13, p.base, p.shade);
    outlineBox(ctx, rx, 63, lw, 13, p.base, p.shade);

    // İç bacak birleşimi (boşluk olmasın)
    px(ctx, 24, 60, 16, 4, p.base);
    // Dikey ışık ve diz kat gölgeleri
    px(ctx, lx + 2, 64, 2, 9, p.light);
    px(ctx, rx + 2, 64, 2, 9, p.light);
    px(ctx, lx + 1, 69, lw - 2, 1, p.shade);
    px(ctx, rx + 1, 69, lw - 2, 1, p.shade);

    // Alt büzgü / kıvrık paça
    if (bottomId === 'cozy_pajama_pants') {
      px(ctx, lx + 1, 74, lw - 2, 2, p.shade);
      px(ctx, rx + 1, 74, lw - 2, 2, p.shade);
    } else {
      px(ctx, lx, 74, lw, 2, acc);
      px(ctx, rx, 74, lw, 2, acc);
    }

    if (!isWide) {
      // Kot bel bandı, metal düğme, ön cepler
      px(ctx, 22, 59, 20, 2, p.shade);
      px(ctx, 31, 59, 2, 2, '#F9E2A0');
      px(ctx, 23, 62, 3, 2, p.deep);
      px(ctx, 38, 62, 3, 2, p.deep);
    }
    return;
  }

  if (opt.garmentType === 'shorts') {
    outlineBox(ctx, 22, 59, 20, 8, p.base, p.shade);
    px(ctx, 31, 64, 2, 4, INK);
    px(ctx, 23, 60, 18, 1, p.shade);
    px(ctx, 31, 59, 2, 2, '#F9E2A0');
    return;
  }

  if (opt.garmentType === 'maxi_skirt') {
    // Ayak bileğine inen katlı prenses / lila etek
    for (let row = 0; row < 16; row++) {
      const y = 59 + row;
      const spread = Math.floor(row * 0.45);
      const x = 22 - spread;
      const w = 20 + spread * 2;
      px(ctx, x - 1, y, w + 2, 1, INK);
      px(ctx, x, y, w, 1, row === 5 || row === 11 ? p.shade : p.base);
      px(ctx, x + 2, y, 2, 1, p.light);
      px(ctx, x + w - 4, y, 2, 1, p.shade);
    }
    px(ctx, 15, 75, 34, 1, INK);
    px(ctx, 16, 74, 32, 1, acc);
    return;
  }

  // Pileli mini etek / Ekose kolej etek
  const isPlaid = opt.garmentType === 'plaid_skirt';
  for (let row = 0; row < 11; row++) {
    const y = 59 + row;
    const spread = Math.floor(row * 0.55);
    const x = 22 - spread;
    const w = 20 + spread * 2;
    px(ctx, x - 1, y, w + 2, 1, INK);
    px(ctx, x, y, w, 1, p.base);
    // Dikey pile gölgeleri
    for (let px0 = x + 3; px0 < x + w - 2; px0 += 5) {
      px(ctx, px0, y, 1, 1, p.deep);
      if (px0 + 1 < x + w - 1) px(ctx, px0 + 1, y, 1, 1, p.light);
    }
    if (isPlaid && (row === 3 || row === 7)) {
      px(ctx, x, y, w, 1, acc);
    }
  }
  px(ctx, 17, 70, 30, 1, INK);
}

// ============================================================================
// KATMAN 5: ÜST KIYAFET & TAM BOY ELBİSELER (7 Elbise + 13 Üst!)
// ============================================================================
export function drawTopOrDress(ctx: CanvasRenderingContext2D, outfit: Outfit) {
  const dressOpt = DRESSES.find((d) => d.id === (outfit.dressId ?? 'none'));

  // --- A. TAM BOY ELBİSE ---
  if (dressOpt && dressOpt.id !== 'none') {
    const p = makePalette(dressOpt.color ?? '#F5A9C4');
    const acc = dressOpt.accent ?? WHITE;

    // Puf kollar
    disc(ctx, 19.5, 49, 4, 4.5, p.base, INK);
    disc(ctx, 19.5, 48, 2, 2, p.light);
    disc(ctx, 44.5, 49, 4, 4.5, p.base, INK);
    disc(ctx, 44.5, 48, 2, 2, p.light);

    // Üst korsaj
    outlineBox(ctx, 22, 45, 20, 14, p.base, p.shade);
    px(ctx, 26, 46, 12, 11, p.light);
    px(ctx, 28, 47, 8, 9, p.base);

    // Açılan pileli etek
    const skirtRows = dressOpt.garmentType === 'starry_dress' ? 16 : 13;
    for (let row = 0; row < skirtRows; row++) {
      const y = 59 + row;
      const spread = Math.floor(row * 0.6);
      const x = 22 - spread;
      const w = 20 + spread * 2;
      px(ctx, x - 1, y, w + 2, 1, INK);
      px(ctx, x, y, w, 1, p.base);
      for (let gx = x + 3; gx < x + w - 2; gx += 5) {
        px(ctx, gx, y, 1, 1, p.shade);
      }
      if (dressOpt.garmentType === 'gingham_dress' && row % 3 === 0) {
        px(ctx, x, y, w, 1, 'rgba(255,255,255,0.45)');
      }
    }
    const hemY = 59 + skirtRows;
    const hemSpread = Math.floor(skirtRows * 0.6);
    px(ctx, 22 - hemSpread, hemY - 2, 20 + hemSpread * 2, 2, acc); // Beyaz dantel etek ucu
    px(ctx, 21 - hemSpread, hemY, 22 + hemSpread * 2, 1, INK);

    // Desenler (çiçekli / yıldızlı)
    if (dressOpt.garmentType === 'floral_dress') {
      for (const [fx, fy] of [[24, 63], [32, 66], [40, 63], [28, 68], [36, 68]]) {
        px(ctx, fx, fy, 2, 2, acc);
      }
    } else if (dressOpt.garmentType === 'starry_dress') {
      for (const [sx, sy] of [[23, 64], [32, 67], [41, 64], [27, 70], [37, 70]]) {
        px(ctx, sx, sy, 2, 2, '#F9E2A0');
      }
    }

    // Bel kuşağı + fiyonk
    px(ctx, 22, 57, 20, 2, acc);
    px(ctx, 29, 56, 6, 4, acc);
    px(ctx, 31, 57, 2, 2, p.shade);

    // Beyaz bebe yakası
    px(ctx, 25, 45, 5, 3, WHITE);
    px(ctx, 34, 45, 5, 3, WHITE);
    px(ctx, 25, 48, 5, 1, INK);
    px(ctx, 34, 48, 5, 1, INK);
    return;
  }

  // --- B. ÜST KIYAFET (13 Farklı Model) ---
  const topOpt = TOPS.find((t) => t.id === outfit.topId) ?? TOPS[0];
  const p = makePalette(topOpt.color ?? '#C9B6E8');
  const acc = topOpt.accent ?? WHITE;
  const botOpt = BOTTOMS.find((b) => b.id === outfit.bottomId);

  // Uzun kollar (tüm kazak, gömlek, hırka, hoodie, trençkotlarda!)
  if (topOpt.garmentType !== 'cape') {
    for (const dir of [-1, 1]) {
      const ax = dir === -1 ? 17 : 41;
      outlineBox(ctx, ax, 46, 6, 13, p.base, p.shade);
      px(ctx, ax, 57, 6, 2, p.shade); // Manşet
    }
  } else {
    // Dedektif pelerini kanatları
    for (let row = 0; row < 12; row++) {
      const y = 45 + row;
      const sp = Math.floor(row * 0.5);
      px(ctx, 21 - sp, y, 22 + sp * 2, 1, INK);
      px(ctx, 22 - sp, y, 20 + sp * 2, 1, p.base);
      px(ctx, 22 - sp, y, 2, 1, p.shade);
      px(ctx, 40 + sp, y, 2, 1, p.shade);
    }
    px(ctx, 16, 57, 32, 1, INK);
    // Beyaz yaka & pembe kurdele
    px(ctx, 25, 45, 5, 3, WHITE);
    px(ctx, 34, 45, 5, 3, WHITE);
    px(ctx, 29, 47, 6, 3, '#F5A9C4');
    px(ctx, 30, 50, 2, 3, '#E0759D');
    px(ctx, 32, 50, 2, 3, '#E0759D');
    return;
  }

  // Ana gövde (bel bandının hafif üstüne dökülür — çok doğal durur!)
  const torsoH = topOpt.garmentType === 'cozy_cardigan' || topOpt.garmentType === 'trench' ? 17 : 15;
  outlineBox(ctx, 22, 45, 20, torsoH, p.base, p.shade);
  px(ctx, 25, 46, 14, torsoH - 2, p.light);
  px(ctx, 26, 47, 12, torsoH - 3, p.base);

  if (topOpt.garmentType === 'cozy_cardigan') {
    // İkonik cepli lila hırka: bebek mavisi iç tişört, pembe kalp düğmeler, iki ön cep, alt ribana!
    px(ctx, 29, 45, 6, 5, '#8BD3F7');
    px(ctx, 30, 50, 4, 11, '#F585B8');
    for (const by of [51, 54, 57]) {
      px(ctx, 31, by, 2, 2, '#FFD1E6');
    }
    // İki ön cep
    outlineBox(ctx, 23, 55, 5, 4, p.light);
    outlineBox(ctx, 36, 55, 5, 4, p.light);
    // Alt ribana
    px(ctx, 22, 60, 20, 2, p.shade);
  } else if (topOpt.garmentType === 'sweater' || topOpt.garmentType === 'turtleneck') {
    px(ctx, 22, 58, 20, 2, p.shade);
    for (let sx = 25; sx <= 39; sx += 4) px(ctx, sx, 48, 1, 9, p.shade);
    if (topOpt.garmentType === 'turtleneck') {
      outlineBox(ctx, 28, 43, 8, 4, p.base);
    }
  } else if (topOpt.garmentType === 'shirt' || topOpt.garmentType === 'tie_shirt') {
    px(ctx, 26, 45, 4, 3, WHITE);
    px(ctx, 34, 45, 4, 3, WHITE);
    if (topOpt.garmentType === 'tie_shirt') {
      px(ctx, 29, 47, 6, 3, acc);
      px(ctx, 31, 50, 2, 6, acc);
    } else {
      for (const by of [49, 53, 57]) px(ctx, 31, by, 2, 1, INK);
    }
  } else if (topOpt.garmentType === 'cardigan') {
    px(ctx, 29, 45, 6, torsoH, WHITE);
    px(ctx, 28, 45, 1, torsoH, INK);
    px(ctx, 35, 45, 1, torsoH, INK);
    for (const by of [49, 53, 57]) px(ctx, 26, by, 2, 2, acc);
  } else if (topOpt.garmentType === 'hoodie') {
    outlineBox(ctx, 26, 54, 12, 5, p.shade);
    px(ctx, 29, 46, 1, 6, WHITE);
    px(ctx, 34, 46, 1, 6, WHITE);
  } else if (topOpt.garmentType === 'sailor') {
    px(ctx, 24, 45, 16, 4, acc);
    px(ctx, 27, 49, 10, 2, acc);
    px(ctx, 30, 49, 4, 3, '#F5A9C4');
  } else if (topOpt.garmentType === 'pajama') {
    for (const [sx, sy] of [[25, 49], [36, 50], [28, 55], [37, 56]]) px(ctx, sx, sy, 2, 2, acc);
  } else if (topOpt.garmentType === 'vest') {
    px(ctx, 27, 45, 10, 4, WHITE);
    px(ctx, 22, 58, 20, 2, p.deep);
  } else if (topOpt.garmentType === 'trench') {
    px(ctx, 22, 55, 20, 2, acc);
    px(ctx, 30, 54, 4, 4, '#F9E2A0');
    px(ctx, 27, 48, 2, 2, p.deep);
    px(ctx, 35, 48, 2, 2, p.deep);
  }

  // Kot salopet askıları üstün üstünden geçer!
  if (botOpt?.garmentType === 'overalls') {
    const ov = makePalette(botOpt.color ?? '#86B2DB');
    outlineBox(ctx, 25, 46, 3, 14, ov.base);
    outlineBox(ctx, 36, 46, 3, 14, ov.base);
    outlineBox(ctx, 26, 52, 12, 8, ov.base, ov.shade);
    px(ctx, 26, 51, 2, 2, '#F9E2A0');
    px(ctx, 36, 51, 2, 2, '#F9E2A0');
  }
}

// ============================================================================
// KATMAN 6: YÜZ & İFADELER (6 Farklı İfade + Uyku Gözleri!)
// ============================================================================
export function drawFace(ctx: CanvasRenderingContext2D, faceId: string, state: MimAnimState) {
  if (state === 'sleep') {
    // Huzurlu kapalı uyku gözleri
    for (const ex of [23, 37]) {
      px(ctx, ex, 32, 4, 1, INK);
      px(ctx, ex + 1, 33, 2, 1, INK);
    }
    px(ctx, 20, 35, 3, 2, '#F9AFC9');
    px(ctx, 41, 35, 3, 2, '#F9AFC9');
    px(ctx, 31, 37, 2, 1, INK);
    return;
  }

  // Sol & Sağ iri parlak anime gözleri
  const drawEye = (ex: number, wink: boolean) => {
    if (wink) {
      px(ctx, ex, 32, 5, 1, INK);
      px(ctx, ex + 1, 31, 3, 1, INK);
      return;
    }
    px(ctx, ex, 29, 5, 6, INK);
    px(ctx, ex + 1, 31, 3, 3, '#7C4B7E');
    px(ctx, ex + 2, 31, 2, 2, '#361E3F');
    px(ctx, ex + 1, 30, 2, 2, WHITE);
    if (faceId === 'sparkle') {
      px(ctx, ex + 3, 33, 1, 1, '#F9E2A0');
    } else {
      px(ctx, ex + 3, 33, 1, 1, WHITE);
    }
  };

  drawEye(22, false);
  drawEye(37, faceId === 'wink');

  // Pembe yanaklar
  const blushCol = faceId === 'blush' ? '#FF8CB8' : '#F9AFC9';
  const bw = faceId === 'blush' ? 5 : 4;
  px(ctx, 19, 35, bw, 2, blushCol);
  px(ctx, 45 - bw, 35, bw, 2, blushCol);

  // Ağız
  if (faceId === 'cat_smile') {
    px(ctx, 29, 37, 2, 1, INK);
    px(ctx, 31, 38, 2, 1, INK);
    px(ctx, 33, 37, 2, 1, INK);
  } else if (state === 'celebrate' || state === 'wake') {
    px(ctx, 30, 36, 4, 3, '#F27EA8');
    px(ctx, 30, 36, 4, 1, INK);
  } else {
    px(ctx, 30, 37, 4, 1, INK);
    px(ctx, 31, 38, 2, 1, '#E0759D');
  }

  if (faceId === 'curious') {
    px(ctx, 47, 23, 2, 2, '#F9E2A0');
    px(ctx, 47, 26, 2, 1, '#F9E2A0');
  }
}

// ============================================================================
// KATMAN 7: ÖN SAÇ & KÂKÜL (Tüm 11 Saç Rengiyle %100 Temiz!)
// ============================================================================
export function drawFrontHair(ctx: CanvasRenderingContext2D, hairId: string, hairHex: string) {
  const h = makePalette(hairHex);

  // Üst saç kubbesi (kafanın üstünü pürüzsüz sarar)
  disc(ctx, 32, 23, 14.5, 7.5, h.base, INK);
  // Parlak saç ışığı şeridi
  px(ctx, 23, 20, 6, 2, h.light);
  px(ctx, 35, 20, 6, 2, h.light);
  px(ctx, 25, 19, 3, 1, h.shine);
  px(ctx, 36, 19, 3, 1, h.shine);

  // Kâkül tutamları (gözlerin üstüne tatlı iniş)
  const bangCols = [20, 24, 28, 32, 36, 40];
  bangCols.forEach((bx, idx) => {
    const bh = idx === 2 || idx === 3 ? 6 : 5;
    px(ctx, bx, 23, 4, bh, h.base);
    px(ctx, bx + 1, 24, 2, bh - 2, h.light);
    px(ctx, bx, 23 + bh, 3, 1, INK);
  });

  // Yanak çerçeveleyen yan perçemler
  const sideLen = hairId === 'short_pixie' ? 8 : 13;
  for (const dir of [-1, 1]) {
    const sx = dir === -1 ? 18 : 43;
    px(ctx, sx, 25, 3, sideLen, h.base);
    px(ctx, sx + (dir === -1 ? -1 : 3), 25, 1, sideLen, INK);
    px(ctx, sx + 1, 26, 1, sideLen - 3, h.light);
    px(ctx, sx, 25 + sideLen, 3, 1, INK);
  }
}

// ============================================================================
// KATMAN 8: AKSESUARLAR (13 Model — Tam Koordinatlı, Sıfır Kayma!)
// ============================================================================
export function drawAccessory(ctx: CanvasRenderingContext2D, accessoryId: string, state: MimAnimState) {
  if (accessoryId === 'none' || state === 'sleep') return;

  const drawGlasses = () => {
    for (const gx of [21, 36]) {
      px(ctx, gx, 28, 7, 1, INK);
      px(ctx, gx, 35, 7, 1, INK);
      px(ctx, gx - 1, 29, 1, 6, INK);
      px(ctx, gx + 7, 29, 1, 6, INK);
      px(ctx, gx, 29, 7, 6, 'rgba(220,244,255,0.22)');
      px(ctx, gx + 1, 30, 1, 1, 'rgba(255,255,255,0.75)');
    }
    px(ctx, 28, 31, 8, 1, INK);
  };

  const drawBigPinkBow = (withSideBows: boolean) => {
    // Sarkan 2 geniş kurdele ucu
    for (const dir of [-1, 1]) {
      const tx = 32 + dir * 9;
      disc(ctx, tx, 17, 4.5, 4, '#E83B92', INK);
      px(ctx, tx - 1, 16, 2, 2, '#FF9AD0');
    }
    // Kocaman kabarık sol & sağ pembe kanatlar!
    disc(ctx, 23, 11, 7.5, 5.5, '#FF49A4', INK);
    disc(ctx, 22, 9.5, 3.5, 2, '#FFAAD6');
    px(ctx, 25, 11, 3, 1, '#C42273');

    disc(ctx, 41, 11, 7.5, 5.5, '#FF49A4', INK);
    disc(ctx, 42, 9.5, 3.5, 2, '#FFAAD6');
    px(ctx, 36, 11, 3, 1, '#C42273');

    // Orta düğüm
    outlineBox(ctx, 29, 9, 6, 5, '#FF6CB8', '#D92E84');
    px(ctx, 31, 10, 2, 2, '#FFD4EC');

    if (withSideBows) {
      // İki yanda minik pembe saç tokası fiyonkları
      for (const bx of [19, 42]) {
        px(ctx, bx - 1, 24, 5, 3, INK);
        px(ctx, bx, 25, 3, 1, '#FF5CAA');
        px(ctx, bx + 1, 25, 1, 1, WHITE);
      }
    }
  };

  if (accessoryId === 'pink_bow') {
    drawBigPinkBow(true);
  } else if (accessoryId === 'bow_and_glasses') {
    drawBigPinkBow(true);
    drawGlasses();
  } else if (accessoryId === 'glasses') {
    drawGlasses();
  } else if (accessoryId === 'blue_beret') {
    disc(ctx, 35, 12, 2, 1.5, '#7BAED9', INK);
    disc(ctx, 33, 16, 12.5, 5, '#AFD4F0', INK);
    disc(ctx, 31, 14.5, 7, 2, '#D9EEFF');
    px(ctx, 22, 19, 20, 2, '#7FAED9');
  } else if (accessoryId === 'magnifier') {
    px(ctx, 31, 45, 2, 4, '#D9A74A');
    disc(ctx, 32, 51, 3.5, 3.5, '#DCF4FF', INK);
    px(ctx, 31, 50, 1, 1, WHITE);
    px(ctx, 34, 53, 2, 3, '#C98A3E');
  } else if (accessoryId === 'star_clip') {
    outlineBox(ctx, 41, 23, 4, 4, '#F9E2A0');
    px(ctx, 42, 24, 2, 2, WHITE);
  } else if (accessoryId === 'headphones') {
    for (let a = -12; a <= 12; a++) {
      const hy = Math.round(16 + (a * a) / 28);
      px(ctx, 32 + a, hy, 2, 2, '#C9B6E8');
    }
    outlineBox(ctx, 16, 29, 3, 7, '#C9B6E8', '#9A82C9');
    outlineBox(ctx, 45, 29, 3, 7, '#C9B6E8', '#9A82C9');
  } else if (accessoryId === 'cat_ears') {
    for (const dir of [-1, 1]) {
      const ex = 32 + dir * 10;
      disc(ctx, ex, 15, 4, 4.5, '#C9B6E8', INK);
      disc(ctx, ex, 15.5, 2, 2.5, '#F5A9C4');
    }
  } else if (accessoryId === 'scarf') {
    outlineBox(ctx, 23, 43, 18, 5, '#B8E2C8', '#86C9A0');
    outlineBox(ctx, 35, 47, 5, 10, '#B8E2C8', '#86C9A0');
  } else if (accessoryId === 'flower_crown') {
    const cols = ['#F5A9C4', '#F9E2A0', '#AFD4F0', '#B8E2C8', '#F5A9C4'];
    cols.forEach((col, i) => {
      disc(ctx, 20 + i * 6, 17 + (i % 2), 3, 3, col, INK);
      px(ctx, 20 + i * 6, 17 + (i % 2), 1, 1, WHITE);
    });
  } else if (accessoryId === 'princess_crown') {
    outlineBox(ctx, 26, 13, 12, 4, '#F9E2A0', '#D9A74A');
    px(ctx, 26, 10, 2, 3, '#F9E2A0');
    px(ctx, 31, 9, 2, 4, '#F9E2A0');
    px(ctx, 36, 10, 2, 3, '#F9E2A0');
    px(ctx, 31, 14, 2, 2, '#FF69B4');
  } else if (accessoryId === 'pastel_cap') {
    disc(ctx, 32, 17, 13, 5, '#F5A9C4', INK);
    outlineBox(ctx, 20, 19, 24, 3, '#E0759D');
  }
}

// ============================================================================
// KATMAN 9: DURUMA ÖZEL PİKSEL EŞYALAR (Okuma / Mutfak / Spor / Kutla / Uyku)
// ============================================================================
export function drawActionProp(ctx: CanvasRenderingContext2D, state: MimAnimState) {
  if (state === 'study' || state === 'work' || state === 'rest') {
    outlineBox(ctx, 22, 54, 20, 12, '#AFD4F0', '#7BAED9');
    px(ctx, 24, 55, 7, 10, '#FFFDF5');
    px(ctx, 33, 55, 7, 10, '#FFFDF5');
    px(ctx, 31, 55, 2, 10, INK);
  } else if (state === 'cook') {
    px(ctx, 38, 49, 2, 8, '#C99B6B');
    outlineBox(ctx, 23, 55, 18, 10, '#AFD4F0', '#7BAED9');
    px(ctx, 25, 56, 14, 2, '#F9E2A0');
    px(ctx, 28, 50, 2, 3, 'rgba(255,255,255,0.85)');
    px(ctx, 34, 48, 2, 4, 'rgba(255,255,255,0.85)');
  } else if (state === 'sport' || state === 'swim') {
    for (const dx of [13, 45]) {
      outlineBox(ctx, dx, 55, 6, 3, '#F5A9C4');
      outlineBox(ctx, dx - 1, 53, 2, 7, '#E0759D');
      outlineBox(ctx, dx + 5, 53, 2, 7, '#E0759D');
    }
  } else if (state === 'celebrate' || state === 'wake') {
    disc(ctx, 13, 20, 3, 3, '#FF69B4', INK);
    disc(ctx, 51, 18, 3, 3, '#F9E2A0', INK);
    disc(ctx, 50, 48, 4.5, 4.5, '#E0F5FF', INK);
    px(ctx, 46, 52, 2, 4, '#C98A3E');
  } else if (state === 'sleep') {
    outlineBox(ctx, 18, 56, 28, 23, '#FCE4EE', '#F5A9C4');
    px(ctx, 18, 56, 28, 4, '#F5A9C4');
    px(ctx, 48, 20, 5, 1, '#C9B6E8');
    px(ctx, 50, 21, 2, 2, '#C9B6E8');
    px(ctx, 48, 23, 5, 1, '#C9B6E8');
  }
}

/**
 * Tam 8+1 Katmanlı Chibi Ajan Mim Çizici (64x84 net piksel tuval!)
 */
export function renderPaperDoll(ctx: CanvasRenderingContext2D, outfit: Outfit, state: MimAnimState) {
  ctx.clearRect(0, 0, DOLL_W, DOLL_H);
  const hairHex = HAIR_COLORS.find((x) => x.id === outfit.hairColorId)?.color ?? '#7B4B3A';
  const skinHex = SKIN_TONES.find((x) => x.id === (outfit.skinToneId ?? 'peach'))?.color ?? '#FFE5D4';

  drawBackHair(ctx, outfit.hairId, hairHex);
  drawBaseBody(ctx, skinHex);
  drawShoes(ctx, outfit.shoeId);
  if ((outfit.dressId ?? 'none') === 'none') {
    drawBottom(ctx, outfit.bottomId);
  }
  drawTopOrDress(ctx, outfit);
  drawFace(ctx, outfit.faceId, state);
  drawFrontHair(ctx, outfit.hairId, hairHex);
  drawAccessory(ctx, outfit.accessoryId, state);
  if (state !== 'idle') {
    drawActionProp(ctx, state);
  }
}
