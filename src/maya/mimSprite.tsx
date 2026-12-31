import React, { useEffect, useRef } from 'react';
import type { Outfit } from '../types/models';
import type { MimAnimState } from '../store/usePlannerStore';
import {
  BOTTOMS,
  HAIR_COLORS,
  SHOES,
  SKIN_TONES,
  TOPS,
} from './wardrobeCatalog';

const INK = '#4B3A55';
const EYE_DARK = '#341F40';
const EYE_MID = '#6B4984';
const EYE_LOW = '#C9A8E8';
const CHEEK = '#F59BB9';
const CHEEK_SOFT = '#FCD0DF';
const WHITE = '#FFFFFF';
const SOCK = '#FFFDF9';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function ellipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  outline?: string
) {
  const minX = Math.floor(cx - rx - 2);
  const maxX = Math.ceil(cx + rx + 2);
  const minY = Math.floor(cy - ry - 2);
  const maxY = Math.ceil(cy + ry + 2);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d <= 1.0) {
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, 1, 1);
      } else if (outline) {
        const dxo = (x - cx) / (rx + 1.35);
        const dyo = (y - cy) / (ry + 1.35);
        if (dxo * dxo + dyo * dyo <= 1.0) {
          ctx.fillStyle = outline;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
}

function rbox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = INK
) {
  px(ctx, x + 2, y, w - 4, 2, outline);
  px(ctx, x + 2, y + h - 2, w - 4, 2, outline);
  px(ctx, x, y + 2, 2, h - 4, outline);
  px(ctx, x + w - 2, y + 2, 2, h - 4, outline);
  px(ctx, x + 1, y + 1, 1, 1, outline);
  px(ctx, x + w - 2, y + 1, 1, 1, outline);
  px(ctx, x + 1, y + h - 2, 1, 1, outline);
  px(ctx, x + w - 2, y + h - 2, 1, 1, outline);
  px(ctx, x + 2, y + 2, w - 4, h - 4, fill);
}

function getColor(list: { id: string; color?: string; accent?: string }[], id: string, fallback: string) {
  const found = list.find((i) => i.id === id);
  return { main: found?.color ?? fallback, accent: found?.accent ?? WHITE };
}

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, parseInt(clean.slice(0, 2), 16) + amount));
  const g = Math.max(0, Math.min(255, parseInt(clean.slice(2, 4), 16) + amount));
  const b = Math.max(0, Math.min(255, parseInt(clean.slice(4, 6), 16) + amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * 96x128 yüksek yoğunluklu, sıkı pikselli, tam özelleştirilebilir Ajan Mim!
 * Dolap'taki tüm seçimler (8 saç, 6 saç rengi, 4 ten rengi, 6 yüz, 10 aksesuar, 8 üst, 8 alt, 6 ayakkabı)
 * anında bu karakterde ve odada canlı olarak görünür.
 */
export function drawMim96x128(
  ctx: CanvasRenderingContext2D,
  outfit: Outfit,
  state: MimAnimState,
  frame: number
): void {
  ctx.clearRect(0, 0, 96, 128);

  const skinCol = getColor(SKIN_TONES, outfit.skinToneId ?? 'peach', '#FFE7D6');
  const SKIN = skinCol.main;
  const SKIN_SHADE = skinCol.accent;

  const hairCol = getColor(HAIR_COLORS, outfit.hairColorId, '#7E4D3B');
  const HAIR = hairCol.main;
  const HAIR_HI = hairCol.accent;
  const HAIR_DARK = shadeHex(HAIR, -28);

  const topCol = getColor(TOPS, outfit.topId, '#C9B6E8');
  const TOP = topCol.main;
  const TOP_SHADE = shadeHex(TOP, -22);
  const TOP_HI = shadeHex(TOP, 24);

  const botCol = getColor(BOTTOMS, outfit.bottomId, '#6E5A7E');
  const BOT = botCol.main;
  const BOT_SHADE = shadeHex(BOT, -22);

  const shoeCol = getColor(SHOES, outfit.shoeId, '#7B4B3A');
  const SHOE = shoeCol.main;
  const SHOE_SHADE = shadeHex(SHOE, -22);

  const f = frame % 6;

  // Yumuşak zemin gölgesi
  if (state !== 'swim') {
    ellipse(ctx, 48, 121, 22, 4, 'rgba(75, 58, 85, 0.22)');
  }

  let bobY = 0;
  if (state === 'idle') bobY = f % 4 === 2 ? 1 : 0;
  if (state === 'celebrate') bobY = f % 2 === 0 ? -7 : 0;
  if (state === 'sport') bobY = f % 2 === 0 ? -4 : 1;
  if (state === 'swim') bobY = f % 2 === 0 ? 2 : 4;
  if (state === 'wake') bobY = f % 2 === 0 ? -2 : 0;

  // --- UYUMA POZU (Pembe kalpli battaniyeye sarılı sevimli Ajan Mim) ---
  if (state === 'sleep') {
    const breath = f % 4 >= 2 ? 2 : 0;
    // Kalpli pembe battaniye
    ellipse(ctx, 48, 92 + breath, 29, 24, '#F8B9CF', INK);
    ellipse(ctx, 48, 96 + breath, 26, 18, '#F5A6C2');
    ellipse(ctx, 48, 76 + breath, 22, 8, '#FCE4EE', INK);
    // Battaniye kalpleri
    px(ctx, 32, 88 + breath, 5, 4, '#E87EA5');
    px(ctx, 56, 92 + breath, 5, 4, '#E87EA5');
    px(ctx, 44, 102 + breath, 5, 4, '#E87EA5');
    // Beyaz terlikler
    ellipse(ctx, 37, 114 + breath, 7, 5, WHITE, INK);
    ellipse(ctx, 59, 114 + breath, 7, 5, WHITE, INK);
    // Saç & baş
    ellipse(ctx, 48, 52 + breath, 25, 22, HAIR, INK);
    ellipse(ctx, 27, 64 + breath, 8, 10, HAIR_DARK, INK);
    ellipse(ctx, 69, 64 + breath, 8, 10, HAIR_DARK, INK);
    ellipse(ctx, 48, 56 + breath, 18, 15, SKIN, INK);
    // Ön kahkül
    ellipse(ctx, 48, 41 + breath, 20, 9, HAIR, INK);
    px(ctx, 36, 40 + breath, 7, 3, HAIR_HI);
    px(ctx, 52, 40 + breath, 7, 3, HAIR_HI);
    // Kapalı huzurlu uyku gözleri
    px(ctx, 36, 57 + breath, 8, 2, EYE_DARK);
    px(ctx, 38, 59 + breath, 4, 1, EYE_DARK);
    px(ctx, 52, 57 + breath, 8, 2, EYE_DARK);
    px(ctx, 54, 59 + breath, 4, 1, EYE_DARK);
    ellipse(ctx, 35, 62 + breath, 4, 2, CHEEK_SOFT);
    ellipse(ctx, 61, 62 + breath, 4, 2, CHEEK_SOFT);
    px(ctx, 46, 63 + breath, 4, 2, '#C96B84');
    // Yüzen uyku bulutları
    const zOff = (f % 4) * 2;
    ellipse(ctx, 66, 22 - zOff, 7, 4, '#EFE8FA', '#9D83D4');
    if (f % 4 >= 1) ellipse(ctx, 78, 13 - zOff, 10, 6, '#EFE8FA', '#9D83D4');
    return;
  }

  const cx = 48;
  const headCy = 42 + bobY;
  const bodyTop = 66 + bobY;

  // --- KATMAN 0: DALGALI ARKA SAÇ (8 stil) ---
  ellipse(ctx, cx, headCy + 2, 26, 23, HAIR_DARK, INK);
  ellipse(ctx, cx, headCy - 1, 24, 20, HAIR);

  if (outfit.hairId === 'shoulder') {
    ellipse(ctx, cx - 21, headCy + 14, 9, 13, HAIR, INK);
    ellipse(ctx, cx + 21, headCy + 14, 9, 13, HAIR, INK);
    ellipse(ctx, cx - 19, headCy + 22, 7, 7, HAIR_DARK, INK);
    ellipse(ctx, cx + 19, headCy + 22, 7, 7, HAIR_DARK, INK);
  } else if (outfit.hairId === 'long_wave') {
    ellipse(ctx, cx - 22, headCy + 24, 10, 24, HAIR, INK);
    ellipse(ctx, cx + 22, headCy + 24, 10, 24, HAIR, INK);
    ellipse(ctx, cx - 21, headCy + 42, 8, 9, HAIR_DARK, INK);
    ellipse(ctx, cx + 21, headCy + 42, 8, 9, HAIR_DARK, INK);
    px(ctx, cx - 24, headCy + 20, 3, 18, HAIR_HI);
    px(ctx, cx + 21, headCy + 20, 3, 18, HAIR_HI);
  } else if (outfit.hairId === 'bob') {
    ellipse(ctx, cx - 20, headCy + 11, 8, 10, HAIR, INK);
    ellipse(ctx, cx + 20, headCy + 11, 8, 10, HAIR, INK);
  } else if (outfit.hairId === 'pigtails') {
    ellipse(ctx, cx - 27, headCy + 22, 8, 18, HAIR, INK);
    ellipse(ctx, cx + 27, headCy + 22, 8, 18, HAIR, INK);
    rbox(ctx, cx - 29, headCy + 8, 8, 5, '#F5A9C4');
    rbox(ctx, cx + 21, headCy + 8, 8, 5, '#F5A9C4');
  } else if (outfit.hairId === 'ponytail') {
    ellipse(ctx, cx + 26, headCy + 18, 9, 20, HAIR, INK);
    rbox(ctx, cx + 20, headCy + 4, 8, 5, '#F5A9C4');
  } else if (outfit.hairId === 'bun') {
    ellipse(ctx, cx, headCy - 24, 11, 9, HAIR, INK);
    ellipse(ctx, cx - 2, headCy - 26, 5, 3, HAIR_HI);
  } else if (outfit.hairId === 'twin_buns') {
    ellipse(ctx, cx - 21, headCy - 17, 10, 9, HAIR, INK);
    ellipse(ctx, cx + 21, headCy - 17, 10, 9, HAIR, INK);
    ellipse(ctx, cx - 22, headCy - 19, 4, 3, HAIR_HI);
    ellipse(ctx, cx + 20, headCy - 19, 4, 3, HAIR_HI);
  }

  // --- KATMAN 1-3: BACAKLAR, ÇORAP, AYAKKABI & ALT KIYAFET ---
  px(ctx, cx - 5, bodyTop - 4, 10, 8, SKIN_SHADE);

  if (state !== 'swim') {
    const legShift = state === 'sport' && f % 2 === 0 ? 3 : 0;
    // Bacaklar
    rbox(ctx, cx - 15 - legShift, bodyTop + 28, 12, 24, SKIN);
    rbox(ctx, cx + 3 + legShift, bodyTop + 28, 12, 24, SKIN);
    // Beyaz çoraplar
    px(ctx, cx - 13 - legShift, bodyTop + 36, 8, 8, SOCK);
    px(ctx, cx + 5 + legShift, bodyTop + 36, 8, 8, SOCK);
    // Detaylı yuvarlak ayakkabı / bot
    ellipse(ctx, cx - 9 - legShift, bodyTop + 49, 8.5, 6.5, SHOE, INK);
    px(ctx, cx - 13 - legShift, bodyTop + 46, 5, 2, WHITE);
    px(ctx, cx - 15 - legShift, bodyTop + 52, 12, 2, SHOE_SHADE);

    ellipse(ctx, cx + 9 + legShift, bodyTop + 49, 8.5, 6.5, SHOE, INK);
    px(ctx, cx + 6 + legShift, bodyTop + 46, 5, 2, WHITE);
    px(ctx, cx + 3 + legShift, bodyTop + 52, 12, 2, SHOE_SHADE);

    // Alt kıyafet (8 stil)
    const isSkirt = outfit.bottomId.includes('skirt');
    if (isSkirt) {
      // Geniş pileli etek
      ellipse(ctx, cx, bodyTop + 26, 22, 12, BOT, INK);
      rbox(ctx, cx - 21, bodyTop + 18, 42, 18, BOT);
      px(ctx, cx - 19, bodyTop + 31, 38, 3, BOT_SHADE);
      // Pile çizgileri
      px(ctx, cx - 11, bodyTop + 20, 2, 14, INK);
      px(ctx, cx, bodyTop + 20, 2, 14, INK);
      px(ctx, cx + 10, bodyTop + 20, 2, 14, INK);
      if (outfit.bottomId === 'plaid_skirt') {
        px(ctx, cx - 19, bodyTop + 26, 38, 2, '#F5A9C4');
      }
    } else {
      rbox(ctx, cx - 17, bodyTop + 18, 34, 12, BOT);
      rbox(ctx, cx - 16 - legShift, bodyTop + 26, 14, 16, BOT);
      rbox(ctx, cx + 2 + legShift, bodyTop + 26, 14, 16, BOT);
      px(ctx, cx - 14 - legShift, bodyTop + 38, 10, 2, BOT_SHADE);
      px(ctx, cx + 4 + legShift, bodyTop + 38, 10, 2, BOT_SHADE);
    }
  }

  // --- KATMAN 4: ÜST KIYAFET & KOLLAR (8 stil) ---
  ellipse(ctx, cx, bodyTop + 11, 21, 13, TOP, INK);
  rbox(ctx, cx - 19, bodyTop, 38, 23, TOP);
  px(ctx, cx - 17, bodyTop + 2, 34, 4, TOP_HI);
  px(ctx, cx - 17, bodyTop + 17, 34, 4, TOP_SHADE);
  // Beyaz Peter Pan yaka + pembe fiyonk
  ellipse(ctx, cx - 8, bodyTop + 4, 8, 4.5, WHITE, INK);
  ellipse(ctx, cx + 8, bodyTop + 4, 8, 4.5, WHITE, INK);
  ellipse(ctx, cx - 4, bodyTop + 7, 4.5, 3, topCol.accent === WHITE ? '#F5A9C4' : topCol.accent, INK);
  ellipse(ctx, cx + 4, bodyTop + 7, 4.5, 3, topCol.accent === WHITE ? '#F5A9C4' : topCol.accent, INK);
  px(ctx, cx - 2, bodyTop + 6, 4, 4, '#E0759D');

  // Kollar (duruma göre hareketli)
  if (state === 'celebrate' || state === 'wake' || (state === 'sport' && f % 2 === 0)) {
    rbox(ctx, cx - 31, bodyTop - 10, 12, 18, TOP);
    ellipse(ctx, cx - 25, bodyTop - 12, 5, 4, SKIN, INK);
    rbox(ctx, cx + 19, bodyTop - 12, 12, 20, TOP);
    ellipse(ctx, cx + 25, bodyTop - 14, 5, 4, SKIN, INK);
  } else if (state === 'work') {
    const ts = (f % 2) * 2;
    rbox(ctx, cx - 29, bodyTop + 4 + ts, 11, 15, TOP);
    rbox(ctx, cx + 18, bodyTop + 6 - ts, 11, 15, TOP);
  } else {
    rbox(ctx, cx - 29, bodyTop + 3, 11, 18, TOP);
    ellipse(ctx, cx - 24, bodyTop + 21, 4.5, 4, SKIN, INK);
    rbox(ctx, cx + 18, bodyTop + 3, 11, 18, TOP);
    ellipse(ctx, cx + 24, bodyTop + 21, 4.5, 4, SKIN, INK);
  }

  // --- KATMAN 5: YUVARLAK CHİBİ KAFA & PARLAK ANİME GÖZLER (6 yüz) ---
  ellipse(ctx, cx, headCy + 3, 21, 18.5, SKIN, INK);
  ellipse(ctx, cx, headCy - 9, 17, 4, SKIN_SHADE);
  px(ctx, cx - 8, headCy + 20, 16, 2, SKIN_SHADE);

  const isBlink = state === 'idle' && f === 5;
  const isHappySquint = state === 'celebrate';

  const drawAnimeEye = (ex: number, ey: number, closed: boolean) => {
    if (closed) {
      px(ctx, ex - 6, ey + 1, 12, 2, EYE_DARK);
      px(ctx, ex - 4, ey - 1, 8, 2, EYE_DARK);
      return;
    }
    px(ctx, ex - 6, ey - 6, 12, 2, EYE_DARK);
    px(ctx, ex - 7, ey - 5, 2, 2, EYE_DARK);
    px(ctx, ex + 5, ey - 5, 2, 2, EYE_DARK);
    ellipse(ctx, ex, ey, 5.2, 6.2, EYE_DARK);
    ellipse(ctx, ex, ey + 1.5, 4, 4.2, EYE_MID);
    px(ctx, ex - 3, ey + 3, 6, 3, EYE_LOW);
    px(ctx, ex - 3, ey - 3, 3, 3, WHITE);
    px(ctx, ex + 2, ey + 2, 2, 2, WHITE);
    if (outfit.faceId === 'sparkle') {
      px(ctx, ex + 1, ey - 4, 2, 2, '#F9E2A0');
    }
  };

  drawAnimeEye(cx - 10, headCy + 4, isBlink || isHappySquint);
  drawAnimeEye(cx + 10, headCy + 4, isBlink || isHappySquint || outfit.faceId === 'wink');

  // 2 tonlu yumuşak pembe yanaklar
  const blushR = outfit.faceId === 'blush' ? 6 : 4.8;
  ellipse(ctx, cx - 15, headCy + 11, blushR, 2.8, CHEEK_SOFT);
  px(ctx, cx - 17, headCy + 11, 5, 2, CHEEK);
  ellipse(ctx, cx + 15, headCy + 11, blushR, 2.8, CHEEK_SOFT);
  px(ctx, cx + 12, headCy + 11, 5, 2, CHEEK);

  // Ağız
  if (outfit.faceId === 'cat_smile') {
    px(ctx, cx - 4, headCy + 14, 2, 2, '#C96B84');
    px(ctx, cx - 2, headCy + 16, 2, 2, '#C96B84');
    px(ctx, cx, headCy + 14, 2, 2, '#C96B84');
    px(ctx, cx + 2, headCy + 16, 2, 2, '#C96B84');
  } else if (state === 'celebrate' || outfit.faceId === 'curious') {
    ellipse(ctx, cx, headCy + 15, 3.5, 3, '#E87EA5', '#C96B84');
  } else {
    px(ctx, cx - 4, headCy + 14, 2, 2, '#C96B84');
    px(ctx, cx - 2, headCy + 15, 4, 2, '#C96B84');
    px(ctx, cx + 2, headCy + 14, 2, 2, '#C96B84');
  }

  // --- KATMAN 6: KABARIK ÖN SAÇ & KAHKÜL ---
  ellipse(ctx, cx, headCy - 14, 23, 11, HAIR, INK);
  ellipse(ctx, cx - 15, headCy - 5, 6, 7, HAIR);
  ellipse(ctx, cx - 6, headCy - 6, 5.5, 7, HAIR);
  ellipse(ctx, cx + 3, headCy - 6, 5.5, 7.5, HAIR);
  ellipse(ctx, cx + 13, headCy - 5, 6, 7, HAIR);
  // Parlak anime saç şeridi
  px(ctx, cx - 15, headCy - 15, 6, 3, HAIR_HI);
  px(ctx, cx - 5, headCy - 16, 7, 3, HAIR_HI);
  px(ctx, cx + 6, headCy - 15, 6, 3, HAIR_HI);
  // Yan yüz bukleleri
  if (outfit.hairId !== 'short_pixie') {
    ellipse(ctx, cx - 22, headCy + 6, 5, 13, HAIR, INK);
    ellipse(ctx, cx + 22, headCy + 6, 5, 13, HAIR, INK);
  }

  // --- KATMAN 7: AKSESUARLAR (10 stil) ---
  if (outfit.accessoryId === 'blue_beret' || outfit.accessoryId === 'magnifier') {
    px(ctx, cx - 1, headCy - 31, 4, 4, INK);
    ellipse(ctx, cx + 2, headCy - 23, 20, 8, '#AFD4F0', INK);
    ellipse(ctx, cx - 3, headCy - 25, 10, 3, '#DFF1FD');
    ellipse(ctx, cx + 8, headCy - 20, 9, 2.5, '#7BAED6');
  }
  if (outfit.accessoryId === 'magnifier' && state !== 'celebrate') {
    ellipse(ctx, cx + 10, bodyTop + 12, 5.5, 5.5, '#F9E2A0', INK);
    ellipse(ctx, cx + 10, bodyTop + 12, 3.2, 3.2, '#D8F1FF');
    px(ctx, cx + 13, bodyTop + 16, 3, 5, '#7B4B3A');
  }
  if (outfit.accessoryId === 'pink_bow') {
    ellipse(ctx, cx - 8, headCy - 23, 9, 6, '#F5A9C4', INK);
    ellipse(ctx, cx + 8, headCy - 23, 9, 6, '#F5A9C4', INK);
    ellipse(ctx, cx, headCy - 23, 4, 4, '#E0759D', INK);
  }
  if (outfit.accessoryId === 'glasses') {
    ellipse(ctx, cx - 10, headCy + 4, 8, 8, 'rgba(216,240,255,0.22)', INK);
    ellipse(ctx, cx + 10, headCy + 4, 8, 8, 'rgba(216,240,255,0.22)', INK);
    px(ctx, cx - 2, headCy + 4, 4, 2, INK);
  }
  if (outfit.accessoryId === 'headphones') {
    ellipse(ctx, cx, headCy - 18, 24, 9, 'transparent', '#C9B6E8');
    rbox(ctx, cx - 28, headCy - 2, 7, 14, '#C9B6E8');
    rbox(ctx, cx + 21, headCy - 2, 7, 14, '#C9B6E8');
  }
  if (outfit.accessoryId === 'star_clip') {
    ellipse(ctx, cx + 14, headCy - 10, 4.5, 4.5, '#F9E2A0', INK);
    px(ctx, cx + 13, headCy - 11, 2, 2, WHITE);
  }
  if (outfit.accessoryId === 'cat_ears') {
    ellipse(ctx, cx - 15, headCy - 23, 7, 8, '#C9B6E8', INK);
    ellipse(ctx, cx - 15, headCy - 22, 3.5, 4.5, '#F5A9C4');
    ellipse(ctx, cx + 15, headCy - 23, 7, 8, '#C9B6E8', INK);
    ellipse(ctx, cx + 15, headCy - 22, 3.5, 4.5, '#F5A9C4');
  }
  if (outfit.accessoryId === 'scarf') {
    rbox(ctx, cx - 16, bodyTop - 2, 32, 9, '#B8E2C8');
    rbox(ctx, cx + 6, bodyTop + 5, 9, 16, '#B8E2C8');
  }
  if (outfit.accessoryId === 'flower_crown') {
    ellipse(ctx, cx - 13, headCy - 20, 5.5, 5.5, '#F5A9C4', INK);
    ellipse(ctx, cx, headCy - 22, 6, 6, '#F9E2A0', INK);
    ellipse(ctx, cx + 13, headCy - 20, 5.5, 5.5, '#AFD4F0', INK);
  }

  // --- AKTİVİTE EŞYALARI ---
  if (state === 'celebrate') {
    // Havaya kaldırılan parlak altın büyüteç + kalpler
    px(ctx, cx + 24, bodyTop - 22, 4, 9, '#7B4B3A');
    ellipse(ctx, cx + 27, bodyTop - 31, 10, 10, '#F9E2A0', INK);
    ellipse(ctx, cx + 27, bodyTop - 31, 6.5, 6.5, '#D8F1FF', '#D4AA52');
    px(ctx, cx + 24, bodyTop - 34, 3, 3, WHITE);
    const hy = headCy - 28 - (f % 3) * 3;
    ellipse(ctx, 14, hy, 5, 4.5, '#F5A9C4', INK);
    ellipse(ctx, 82, hy + 8, 4, 3.5, '#F5A9C4', INK);
  } else if (state === 'study') {
    rbox(ctx, cx - 18, bodyTop + 8, 36, 17, '#AFD4F0');
    px(ctx, cx - 15, bodyTop + 10, 14, 13, WHITE);
    px(ctx, cx + 1, bodyTop + 10, 14, 13, '#FFF6F9');
  } else if (state === 'cook') {
    rbox(ctx, cx - 18, bodyTop + 10, 36, 18, '#AFD4F0');
    px(ctx, cx - 2 + (f % 3) * 2, bodyTop + 1, 4, 12, '#8A5640');
    ellipse(ctx, cx - 6, bodyTop + 4 - (f % 3) * 2, 3, 3, WHITE);
    ellipse(ctx, cx + 8, bodyTop + 2 + (f % 2) * 2, 3, 3, WHITE);
  } else if (state === 'sport') {
    const dy = f % 2 === 0 ? bodyTop - 18 : bodyTop + 12;
    rbox(ctx, cx - 34, dy, 16, 7, '#F5A9C4');
    rbox(ctx, cx + 18, dy, 16, 7, '#F5A9C4');
  } else if (state === 'rest') {
    rbox(ctx, cx + 18, bodyTop + 10, 13, 12, '#F9E2A0');
    px(ctx, cx + 22, bodyTop + 2 - (f % 2) * 2, 2, 6, WHITE);
  } else if (state === 'swim') {
    rbox(ctx, 10, bodyTop + 14, 76, 20, '#AFD4F0', '#7BAED6');
    px(ctx, 16 + (f % 4) * 3, bodyTop + 19, 18, 3, WHITE);
    px(ctx, 48 - (f % 4) * 3, bodyTop + 25, 22, 3, '#DFF1FD');
  }
}

interface MimSpriteCanvasProps {
  outfit: Outfit;
  state: MimAnimState;
  scale?: number;
  onClick?: (e: React.MouseEvent) => void;
}

export const MimSpriteCanvas: React.FC<MimSpriteCanvasProps> = ({
  outfit,
  state,
  scale = 1.45,
  onClick,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const c = ref.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      drawMim96x128(ctx, outfit, state, frame);
      frame = (frame + 1) % 60;
    };
    draw();
    const timer = window.setInterval(draw, 250);
    return () => clearInterval(timer);
  }, [outfit, state]);

  return (
    <canvas
      ref={ref}
      width={96}
      height={128}
      onClick={onClick}
      style={{
        width: Math.round(96 * scale),
        height: Math.round(128 * scale),
        imageRendering: 'pixelated',
        cursor: onClick ? 'pointer' : 'default',
        display: 'block',
      }}
    />
  );
};
