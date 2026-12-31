import React, { useEffect, useRef } from 'react';
import type { Outfit } from '../types/models';
import type { MimAnimState } from '../store/usePlannerStore';
import {
  BOTTOMS,
  DRESSES,
  HAIR_COLORS,
  SHOES,
  SKIN_TONES,
  TOPS,
} from './wardrobeCatalog';
import {
  DOLL_H,
  DOLL_W,
  drawBaseBody,
  drawFace,
} from './paperDollEngine';

// Stüdyo chibi piksel-art görselleri
import sprCozyBow from '../../public/sprites/mim_cozy_bow.png';
import sprDress from '../../public/sprites/mim_studio_dress.png';
import sprJeans from '../../public/sprites/mim_studio_jeans.png';
import sprShirtSkirt from '../../public/sprites/mim_studio_shirt_skirt.png';
import sprShoulder from '../../public/sprites/mim_shoulder_nohat.png';
import sprLong from '../../public/sprites/mim_long_nohat.png';
import sprBob from '../../public/sprites/mim_bob_nohat.png';
import sprTwinBuns from '../../public/sprites/mim_twinbuns_nohat.png';
import sprPigtails from '../../public/sprites/mim_pigtails_nohat.png';
import sprSingleBun from '../../public/sprites/mim_singlebun_nohat.png';
import sprPonytail from '../../public/sprites/mim_ponytail_nohat.png';
import sprPixie from '../../public/sprites/mim_pixie_nohat.png';
import sprFluffyCurl from '../../public/sprites/mim_fluffy_curl_nohat.png';
import sprBigBow from '../../public/sprites/studio_big_bow.png';

// Gerçek stüdyo aktivite pozları
import sprStudy from '../../public/sprites/mim_study.png';
import sprCook from '../../public/sprites/mim_cook.png';
import sprSport from '../../public/sprites/mim_sport.png';
import sprCelebrate from '../../public/sprites/mim_celebrate.png';
import sprSleep from '../../public/sprites/mim_sleep.png';

const CANVAS_W = 200;
const CANVAS_H = 310;
const HEAD_TOP_Y = 52;
const EYE_Y = 114;
const NECK_Y = 148;
const WAIST_Y = 212;
const SHOE_Y = 268;
const FEET_Y = 300;

const ANIM_CLASS: Record<MimAnimState, string> = {
  idle: 'mim-anim-breathe',
  wake: 'mim-anim-jump',
  sleep: 'mim-anim-sleep',
  work: 'mim-anim-breathe',
  study: 'mim-anim-breathe',
  cook: 'mim-anim-bob',
  sport: 'mim-anim-jump',
  swim: 'mim-anim-bob',
  rest: 'mim-anim-breathe',
  celebrate: 'mim-anim-jump',
};

const IMG_CACHE = new Map<string, Promise<HTMLImageElement>>();
function loadImg(src: string): Promise<HTMLImageElement> {
  let p = IMG_CACHE.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
    IMG_CACHE.set(src, p);
  }
  return p;
}

const RENDER_CACHE = new Map<string, HTMLCanvasElement>();
const MAX_RENDER_CACHE = 24;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6; break;
      case gn: h = ((bn - rn) / d + 2) / 6; break;
      case bn: h = ((rn - gn) / d + 4) / 6; break;
    }
  }
  return [h * 360, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = (((h % 360) + 360) % 360) / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [
    Math.round(hue2rgb(hn + 1 / 3) * 255),
    Math.round(hue2rgb(hn) * 255),
    Math.round(hue2rgb(hn - 1 / 3) * 255),
  ];
}

// Kıyafet & saç rengini hedef renge DOĞRU parlaklıkla eşler (koyu mor/lila artık soluk pembe olmaz!)
function tintPixel(
  r: number,
  g: number,
  b: number,
  targetHex: string,
  baseL = 0.72,
  satScale = 1.0,
): [number, number, number] {
  const [, , l] = rgbToHsl(r, g, b);
  const [tr, tg, tb] = hexToRgb(targetHex);
  const [th, ts, tl] = rgbToHsl(tr, tg, tb);
  const ratio = l / Math.max(0.2, baseL);
  const newL = Math.max(0.16, Math.min(0.95, tl * (0.38 + 0.62 * ratio)));
  const newS = Math.max(0.05, Math.min(0.92, ts * satScale));
  return hslToRgb(th, newS, newL);
}

interface SpriteAnchor {
  src: string;
  headTopY: number;
  neckY: number;
  waistY: number;
  shoeY: number;
  feetY: number;
  baseTopL: number;
  baseBottomL: number;
  baseShoeL: number;
}

const HAIR_MAP: Record<string, SpriteAnchor> = {
  long_wave: { src: sprLong, headTopY: 6, neckY: 100, waistY: 158, shoeY: 214, feetY: 252, baseTopL: 0.76, baseBottomL: 0.42, baseShoeL: 0.42 },
  fluffy_curl: { src: sprFluffyCurl, headTopY: 6, neckY: 100, waistY: 158, shoeY: 214, feetY: 252, baseTopL: 0.76, baseBottomL: 0.42, baseShoeL: 0.42 },
  shoulder: { src: sprShoulder, headTopY: 6, neckY: 100, waistY: 158, shoeY: 214, feetY: 252, baseTopL: 0.76, baseBottomL: 0.42, baseShoeL: 0.42 },
  bob: { src: sprBob, headTopY: 6, neckY: 100, waistY: 158, shoeY: 214, feetY: 252, baseTopL: 0.76, baseBottomL: 0.42, baseShoeL: 0.42 },
  twin_buns: { src: sprTwinBuns, headTopY: 6, neckY: 100, waistY: 158, shoeY: 214, feetY: 252, baseTopL: 0.76, baseBottomL: 0.42, baseShoeL: 0.42 },
  pigtails: { src: sprPigtails, headTopY: 6, neckY: 100, waistY: 158, shoeY: 214, feetY: 252, baseTopL: 0.76, baseBottomL: 0.42, baseShoeL: 0.42 },
  bun: { src: sprSingleBun, headTopY: 26, neckY: 120, waistY: 178, shoeY: 234, feetY: 272, baseTopL: 0.76, baseBottomL: 0.42, baseShoeL: 0.42 },
  ponytail: { src: sprPonytail, headTopY: 6, neckY: 100, waistY: 158, shoeY: 214, feetY: 252, baseTopL: 0.76, baseBottomL: 0.42, baseShoeL: 0.42 },
  short_pixie: { src: sprPixie, headTopY: 6, neckY: 100, waistY: 158, shoeY: 214, feetY: 252, baseTopL: 0.76, baseBottomL: 0.42, baseShoeL: 0.42 },
  half_up: { src: sprLong, headTopY: 6, neckY: 100, waistY: 158, shoeY: 214, feetY: 252, baseTopL: 0.76, baseBottomL: 0.42, baseShoeL: 0.42 },
};

const GARMENT_SPECS: Record<'cozy' | 'dress' | 'jeans' | 'shirt_skirt' | 'cape_pleated', SpriteAnchor> = {
  cozy: { src: sprCozyBow, headTopY: 38, neckY: 126, waistY: 196, shoeY: 248, feetY: 278, baseTopL: 0.78, baseBottomL: 0.78, baseShoeL: 0.90 },
  dress: { src: sprDress, headTopY: 8, neckY: 116, waistY: 172, shoeY: 248, feetY: 282, baseTopL: 0.82, baseBottomL: 0.82, baseShoeL: 0.76 },
  jeans: { src: sprJeans, headTopY: 8, neckY: 106, waistY: 170, shoeY: 238, feetY: 270, baseTopL: 0.86, baseBottomL: 0.74, baseShoeL: 0.88 },
  shirt_skirt: { src: sprShirtSkirt, headTopY: 8, neckY: 104, waistY: 162, shoeY: 224, feetY: 256, baseTopL: 0.90, baseBottomL: 0.74, baseShoeL: 0.44 },
  cape_pleated: { src: sprShoulder, headTopY: 6, neckY: 100, waistY: 158, shoeY: 214, feetY: 252, baseTopL: 0.76, baseBottomL: 0.42, baseShoeL: 0.42 },
};

const POSE_SPRITES: Partial<Record<MimAnimState, string>> = {
  study: sprStudy,
  work: sprStudy,
  rest: sprStudy,
  cook: sprCook,
  sport: sprSport,
  swim: sprSport,
  celebrate: sprCelebrate,
  wake: sprCelebrate,
  sleep: sprSleep,
};

function selectTopBodyKey(topId: string): keyof typeof GARMENT_SPECS {
  if (topId === 'knit_sweater_pink' || topId === 'turtleneck_cream' || topId === 'sky_hoodie' || topId === 'cozy_pajama') {
    return 'jeans'; // Kazak / Hoodie silueti!
  }
  if (topId === 'lilac_cozy_cardigan' || topId === 'mint_cardigan' || topId === 'star_trench') {
    return 'cozy'; // Düğmeli cepli hırka silueti!
  }
  if (topId === 'classic_shirt_white' || topId === 'tie_shirt_blue' || topId === 'butter_blouse' || topId === 'sailor_top' || topId === 'berry_vest') {
    return 'shirt_skirt'; // Kurdeleli gömlek / bluz silueti!
  }
  return 'cape_pleated'; // Dedektif pelerini!
}

function selectBottomBodyKey(bottomId: string): keyof typeof GARMENT_SPECS {
  if (bottomId === 'cozy_pajama_pants') return 'cozy';
  if (bottomId === 'mom_jeans' || bottomId === 'palazzo_cream' || bottomId === 'cargo_mint' || bottomId === 'cream_shorts' || bottomId === 'denim_overalls') {
    return 'jeans';
  }
  if (bottomId === 'plaid_skirt') return 'shirt_skirt';
  return 'cape_pleated';
}

function selectShoeBodyKey(shoeId: string): keyof typeof GARMENT_SPECS {
  if (shoeId === 'bunny_slippers') return 'cozy';
  if (shoeId === 'pink_maryjanes') return 'dress';
  if (shoeId === 'white_sneakers') return 'jeans';
  return 'cape_pleated'; // brown_boots, lilac_loafers, star_boots
}

function isSkinPixel(r: number, g: number, b: number): boolean {
  const [h, s, l] = rgbToHsl(r, g, b);
  return (h >= 8 && h <= 42 && s >= 0.12 && s <= 0.78 && l >= 0.68 && l <= 0.96)
    || (r > 220 && g > 175 && b > 155 && r >= g && g >= b - 8);
}

function isBrownHairPixel(r: number, g: number, b: number): boolean {
  const [h, s, l] = rgbToHsl(r, g, b);
  if (l > 0.80) return false;
  if (h >= 210 && h <= 330 && s > 0.14) return false;
  return ((h >= 346 || h <= 50) && s >= 0.10 && l >= 0.10 && l <= 0.78);
}

function isPlumHairPixel(r: number, g: number, b: number): boolean {
  const [h, s, l] = rgbToHsl(r, g, b);
  return l <= 0.56 && (h >= 265 || h <= 24) && s >= 0.08;
}

// --- Aksesuarlar (TAM BAŞINA OTURAN HİZALAMA!) ---
function drawStudioAccessories(
  ctx: CanvasRenderingContext2D,
  outfit: Outfit,
  bigBowImg: HTMLImageElement | null,
  skipDefaultBowAndGlasses: boolean,
) {
  const acc = outfit.accessoryId;
  const cx = CANVAS_W / 2;

  // 1. Büyük pembe kurdele — tam kafasının tepesine oturur (boşluk SIFIR!)
  if ((acc === 'pink_bow' || acc === 'bow_and_glasses') && !skipDefaultBowAndGlasses && bigBowImg) {
    const bw = 114;
    const bh = Math.round((bigBowImg.height / bigBowImg.width) * bw);
    ctx.drawImage(bigBowImg, Math.round(cx - bw / 2), 26, bw, bh);
  }

  // 2. Yuvarlak gözlük — tam göz hizasında
  if ((acc === 'glasses' || acc === 'bow_and_glasses') && !skipDefaultBowAndGlasses) {
    ctx.strokeStyle = '#4B3455';
    ctx.lineWidth = 2.6;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (const gx of [cx - 21, cx + 21]) {
      ctx.beginPath();
      ctx.arc(gx, EYE_Y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 6, EYE_Y - 1);
    ctx.lineTo(cx + 6, EYE_Y - 1);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(cx - 29, EYE_Y - 8, 5, 3);
    ctx.fillRect(cx + 13, EYE_Y - 8, 5, 3);
  }

  // 3. Bebek mavisi bere — saçın üstüne tam oturur!
  if (acc === 'blue_beret') {
    ctx.fillStyle = '#AFD4F0';
    ctx.strokeStyle = '#4B3A55';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(cx - 8, 63, 41, 16, -0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D4EAFA';
    ctx.beginPath();
    ctx.ellipse(cx - 14, 58, 22, 5.5, -0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4B3A55';
    ctx.fillRect(cx - 12, 43, 5, 6);
  }

  // 4. Yıldız tokalar
  if (acc === 'star_clip') {
    const drawStar = (sx: number, sy: number) => {
      ctx.fillStyle = '#F9E2A0';
      ctx.strokeStyle = '#4B3A55';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
    };
    drawStar(cx - 31, 80);
    drawStar(cx + 31, 80);
  }

  // 5. Pastel kulaklık
  if (acc === 'headphones') {
    ctx.strokeStyle = '#4B3A55';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, 102, 50, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    ctx.strokeStyle = '#C9B6E8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, 102, 50, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    for (const ex of [cx - 48, cx + 48]) {
      ctx.fillStyle = '#F5A9C4';
      ctx.strokeStyle = '#4B3A55';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(ex, 114, 8, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 6. Kedi kulağı tacı
  if (acc === 'cat_ears') {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#F5A9C4';
      ctx.strokeStyle = '#4B3A55';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + dir * 15, 64);
      ctx.lineTo(cx + dir * 31, 34);
      ctx.lineTo(cx + dir * 41, 68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF0F6';
      ctx.beginPath();
      ctx.moveTo(cx + dir * 20, 62);
      ctx.lineTo(cx + dir * 30, 43);
      ctx.lineTo(cx + dir * 36, 64);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 7. Çiçek tacı
  if (acc === 'flower_crown') {
    const colors = ['#F5A9C4', '#F9E2A0', '#B8E2C8', '#AFD4F0', '#F5A9C4'];
    colors.forEach((col, i) => {
      const fx = cx - 32 + i * 16;
      const fy = 64 + Math.abs(i - 2) * 3;
      ctx.fillStyle = col;
      ctx.strokeStyle = '#4B3A55';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx, fy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 8. Mini prenses tacı
  if (acc === 'princess_crown') {
    ctx.fillStyle = '#F9E2A0';
    ctx.strokeStyle = '#4B3A55';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 20, 62);
    ctx.lineTo(cx - 22, 38);
    ctx.lineTo(cx - 9, 50);
    ctx.lineTo(cx, 33);
    ctx.lineTo(cx + 9, 50);
    ctx.lineTo(cx + 22, 38);
    ctx.lineTo(cx + 20, 62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF69B4';
    ctx.beginPath();
    ctx.arc(cx, 53, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 9. Pembe şapka
  if (acc === 'pastel_cap') {
    ctx.fillStyle = '#F5A9C4';
    ctx.strokeStyle = '#4B3A55';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, 68, 40, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E082A6';
    ctx.beginPath();
    ctx.ellipse(cx + 8, 69, 44, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 10. Zarif mini kolye büyüteç
  if (acc === 'magnifier') {
    ctx.strokeStyle = '#8B5E3C';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 10, 150);
    ctx.lineTo(cx, 165);
    ctx.lineTo(cx + 10, 150);
    ctx.stroke();
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx + 4, 173);
    ctx.lineTo(cx + 9, 179);
    ctx.stroke();
    ctx.fillStyle = '#D9F1FF';
    ctx.strokeStyle = '#D4A854';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, 169, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 11. Nane atkı
  if (acc === 'scarf') {
    ctx.fillStyle = '#B8E2C8';
    ctx.strokeStyle = '#4B3A55';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx - 25, 144, 50, 14, 7);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx + 8, 153, 13, 27, 5);
    ctx.fill();
    ctx.stroke();
  }
}

// Belirli bir dikey şeridi (üst / alt / ayakkabı) tam hizalı ve temiz şekilde çizer
function renderGarmentSlice(
  img: HTMLImageElement,
  spec: SpriteAnchor,
  zone: 'top' | 'bottom' | 'dress' | 'shoes',
  tintHex: string | null,
  baseL: number,
  skinColorHex: string,
  isDefaultSkin: boolean,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = CANVAS_W;
  c.height = CANVAS_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const scale = (FEET_Y - NECK_Y) / (spec.feetY - spec.neckY);
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const x0 = Math.round((CANVAS_W - w) / 2);

  // Her bölgeyi kendi anatomik noktasına (boyun / bel / ayak) hizala!
  let y0 = Math.round(NECK_Y - spec.neckY * scale);
  let yMin = NECK_Y;
  let yMax = FEET_Y + 4;

  if (zone === 'top') {
    y0 = Math.round(NECK_Y - spec.neckY * scale);
    yMin = NECK_Y - 1;
    yMax = WAIST_Y + 2;
  } else if (zone === 'bottom') {
    y0 = Math.round(WAIST_Y - spec.waistY * scale);
    yMin = WAIST_Y;
    yMax = SHOE_Y + 2;
  } else if (zone === 'dress') {
    y0 = Math.round(NECK_Y - spec.neckY * scale);
    yMin = NECK_Y - 1;
    yMax = SHOE_Y + 2;
  } else if (zone === 'shoes') {
    y0 = Math.round(FEET_Y - spec.feetY * scale);
    yMin = SHOE_Y;
    yMax = FEET_Y + 6;
  }

  ctx.drawImage(img, x0, y0, w, h);

  const imgData = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
  const d = imgData.data;
  const cx = CANVAS_W / 2;

  for (let y = 0; y < CANVAS_H; y++) {
    for (let x = 0; x < CANVAS_W; x++) {
      const idx = (y * CANVAS_W + x) * 4;
      if (d[idx + 3] < 20) continue;

      if (y < yMin || y > yMax) {
        d[idx + 3] = 0;
        continue;
      }

      // Üst/elbise bölgesinde omuz dışındaki eski saçları konturuyla birlikte temizle
      if ((zone === 'top' || zone === 'dress') && y < NECK_Y + 48) {
        const maxHalfWidth = 20 + Math.max(0, y - NECK_Y) * 0.62;
        if (Math.abs(x - cx) > maxHalfWidth) {
          d[idx + 3] = 0;
          continue;
        }
      }

      const r = d[idx], g = d[idx + 1], b = d[idx + 2];
      const [, s, l] = rgbToHsl(r, g, b);

      // Sadece gerçek el/önkol, boyun ve bacak bölgelerini ten olarak kabul et
      const isHandOrNeckZone =
        (zone === 'top' || zone === 'dress') &&
        ((y < NECK_Y + 8 && Math.abs(x - cx) < 12) || (y > 176 && Math.abs(x - cx) > 29));
      const isLegZone =
        (zone === 'bottom' && y > 238 && spec !== GARMENT_SPECS.jeans && spec !== GARMENT_SPECS.cozy) ||
        (zone === 'dress' && y > 250);
      const isActualSkin = (isHandOrNeckZone || isLegZone) && isSkinPixel(r, g, b);

      if (isActualSkin) {
        if (!isDefaultSkin) {
          const [nr, ng, nb] = tintPixel(r, g, b, skinColorHex, 0.85, 0.92);
          d[idx] = nr; d[idx + 1] = ng; d[idx + 2] = nb;
        }
        continue;
      }

      // Koyu dış çizgileri ve saf beyaz yaka/çorap/kurdele detaylarını koru
      if (!tintHex || l < 0.28 || (s < 0.08 && l > 0.90)) continue;

      const [nr, ng, nb] = tintPixel(r, g, b, tintHex, baseL, 0.96);
      d[idx] = nr; d[idx + 1] = ng; d[idx + 2] = nb;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return c;
}

async function composeStudioPose(outfit: Outfit, state: MimAnimState): Promise<HTMLCanvasElement> {
  const poseSrc = POSE_SPRITES[state]!;
  const img = await loadImg(poseSrc);
  const out = document.createElement('canvas');
  out.width = CANVAS_W;
  out.height = CANVAS_H;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const targetH = state === 'sleep' ? 210 : 254;
  const scale = Math.min(targetH / img.height, (CANVAS_W - 8) / img.width);
  const dw = Math.round(img.width * scale);
  const dh = Math.round(img.height * scale);
  const dx = Math.round((CANVAS_W - dw) / 2);
  const dy = Math.round(FEET_Y - dh);
  ctx.drawImage(img, dx, dy, dw, dh);

  const hairColorHex = HAIR_COLORS.find((x) => x.id === outfit.hairColorId)?.color ?? '#7B4B3A';
  const skinColorHex = SKIN_TONES.find((x) => x.id === (outfit.skinToneId ?? 'peach'))?.color ?? '#FFE5D4';
  const isDefaultHair = outfit.hairColorId === 'chestnut';
  const isDefaultSkin = (outfit.skinToneId ?? 'peach') === 'peach';

  if (!isDefaultHair || !isDefaultSkin) {
    const imgData = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    const d = imgData.data;
    const headEndY = Math.round(dy + dh * 0.56);
    for (let y = dy; y < dy + dh; y++) {
      for (let x = dx; x < dx + dw; x++) {
        const idx = (y * CANVAS_W + x) * 4;
        if (d[idx + 3] < 40) continue;
        const r = d[idx], g = d[idx + 1], b = d[idx + 2];
        const [, , l] = rgbToHsl(r, g, b);
        if (l < 0.24) continue;
        if (!isDefaultSkin && isSkinPixel(r, g, b)) {
          const [nr, ng, nb] = tintPixel(r, g, b, skinColorHex, 0.85, 0.92);
          d[idx] = nr; d[idx + 1] = ng; d[idx + 2] = nb;
        } else if (!isDefaultHair && y < headEndY && isBrownHairPixel(r, g, b)) {
          const [nr, ng, nb] = tintPixel(r, g, b, hairColorHex, 0.45, 0.95);
          d[idx] = nr; d[idx + 1] = ng; d[idx + 2] = nb;
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return out;
}

async function composeStudioMim(outfit: Outfit, state: MimAnimState): Promise<HTMLCanvasElement> {
  const key = JSON.stringify({
    h: outfit.hairId,
    hc: outfit.hairColorId,
    sk: outfit.skinToneId ?? 'peach',
    f: outfit.faceId,
    a: outfit.accessoryId,
    d: outfit.dressId ?? 'none',
    t: outfit.topId,
    b: outfit.bottomId,
    sh: outfit.shoeId,
    st: state,
  });

  const cached = RENDER_CACHE.get(key);
  if (cached) return cached;

  if (POSE_SPRITES[state]) {
    const posed = await composeStudioPose(outfit, state);
    if (RENDER_CACHE.size >= MAX_RENDER_CACHE) {
      const firstKey = RENDER_CACHE.keys().next().value;
      if (firstKey) RENDER_CACHE.delete(firstKey);
    }
    RENDER_CACHE.set(key, posed);
    return posed;
  }

  const out = document.createElement('canvas');
  out.width = CANVAS_W;
  out.height = CANVAS_H;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const hairColorHex = HAIR_COLORS.find((x) => x.id === outfit.hairColorId)?.color ?? '#7B4B3A';
  const skinColorHex = SKIN_TONES.find((x) => x.id === (outfit.skinToneId ?? 'peach'))?.color ?? '#FFE5D4';
  const dressHex = DRESSES.find((x) => x.id === (outfit.dressId ?? 'none'))?.color ?? null;
  const topHex = TOPS.find((x) => x.id === outfit.topId)?.color ?? '#C9B6E8';
  const bottomHex = BOTTOMS.find((x) => x.id === outfit.bottomId)?.color ?? '#6E5A7E';
  const shoeHex = SHOES.find((x) => x.id === outfit.shoeId)?.color ?? '#7B4B3A';

  const hairSpec = HAIR_MAP[outfit.hairId] ?? HAIR_MAP.shoulder;
  const hasDress = Boolean(outfit.dressId && outfit.dressId !== 'none');
  const isDefaultSkin = (outfit.skinToneId ?? 'peach') === 'peach';

  // Tam Özel Kurdeleli Kombin (Erik Moru) ise orijinal mim_cozy_bow'u tek parça pürüzsüz çiz;
  // başka saç rengi seçildiğinde ise gözlüksüz stüdyo saç + ayrı gözlük/kurdele katmanı kullan (kare kutu ASLA oluşmaz!)
  const useFullCozy =
    !hasDress &&
    outfit.hairColorId === 'plum_purple' &&
    outfit.topId === 'lilac_cozy_cardigan' &&
    outfit.bottomId === 'cozy_pajama_pants' &&
    outfit.shoeId === 'bunny_slippers' &&
    (outfit.hairId === 'long_wave' || outfit.hairId === 'fluffy_curl') &&
    (outfit.accessoryId === 'bow_and_glasses' || outfit.accessoryId === 'pink_bow');

  if (useFullCozy) {
    const cozyImg = await loadImg(sprCozyBow);
    const spec = GARMENT_SPECS.cozy;
    const scale = (FEET_Y - NECK_Y) / (spec.feetY - spec.neckY);
    const bw = Math.round(cozyImg.width * scale);
    const bh = Math.round(cozyImg.height * scale);
    const bx = Math.round((CANVAS_W - bw) / 2);
    const by = Math.round(NECK_Y - spec.neckY * scale);
    ctx.drawImage(cozyImg, bx, by, bw, bh);

    if (outfit.hairColorId !== 'plum_purple' || !isDefaultSkin) {
      const data = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
      const d = data.data;
      const cx = CANVAS_W / 2;
      for (let y = 0; y < CANVAS_H; y++) {
        for (let x = 0; x < CANVAS_W; x++) {
          const idx = (y * CANVAS_W + x) * 4;
          if (d[idx + 3] < 20) continue;
          const r = d[idx], g = d[idx + 1], b = d[idx + 2];
          if (!isDefaultSkin && isSkinPixel(r, g, b)) {
            const [nr, ng, nb] = tintPixel(r, g, b, skinColorHex, 0.85, 0.92);
            d[idx] = nr; d[idx + 1] = ng; d[idx + 2] = nb;
          } else if (outfit.hairColorId !== 'plum_purple' && y < NECK_Y + 56 && isPlumHairPixel(r, g, b)) {
            // Gözler ve yuvarlak gözlük çerçevesini koru (kahküller tam boyansın, gözlük çerçevesi koyu kalsın!)
            const inGlassesBox = y >= 102 && y <= 140 && Math.abs(x - cx) <= 37;
            if (inGlassesBox) continue;
            const [nr, ng, nb] = tintPixel(r, g, b, hairColorHex, 0.34, 0.95);
            d[idx] = nr; d[idx + 1] = ng; d[idx + 2] = nb;
          }
        }
      }
      ctx.putImageData(data, 0, 0);
    }

    if (RENDER_CACHE.size >= MAX_RENDER_CACHE) {
      const firstKey = RENDER_CACHE.keys().next().value;
      if (firstKey) RENDER_CACHE.delete(firstKey);
    }
    RENDER_CACHE.set(key, out);
    return out;
  }

  // --- 3 BÖLGELİ GERÇEK STÜDYO KIYAFET MONTAJI (ÜST + ALT + AYAKKABI AYRI AYRI DEĞİŞİR!) ---
  const shoeKey = selectShoeBodyKey(outfit.shoeId);
  const shoeSpec = GARMENT_SPECS[shoeKey];
  const needShoeTint = outfit.shoeId === 'lilac_loafers' || outfit.shoeId === 'star_boots';

  const bigBowPromise =
    outfit.accessoryId === 'pink_bow' || outfit.accessoryId === 'bow_and_glasses'
      ? loadImg(sprBigBow)
      : Promise.resolve(null);

  if (hasDress) {
    const dressSpec = GARMENT_SPECS.dress;
    const [dressImg, shoeImg, headImg, bigBowImg] = await Promise.all([
      loadImg(dressSpec.src),
      loadImg(shoeSpec.src),
      loadImg(hairSpec.src),
      bigBowPromise,
    ]);

    const dressTint = outfit.dressId === 'princess_ruffle' ? null : dressHex;
    ctx.drawImage(renderGarmentSlice(shoeImg, shoeSpec, 'shoes', needShoeTint ? shoeHex : null, shoeSpec.baseShoeL, skinColorHex, isDefaultSkin), 0, 0);
    ctx.drawImage(renderGarmentSlice(dressImg, dressSpec, 'dress', dressTint, dressSpec.baseTopL, skinColorHex, isDefaultSkin), 0, 0);

    // Kafa + Saç
    const headCanvas = renderHeadLayer(headImg, hairSpec, outfit.hairColorId, hairColorHex, skinColorHex, isDefaultSkin);
    ctx.drawImage(headCanvas, 0, 0);
    drawStudioAccessories(ctx, outfit, bigBowImg, false);
  } else {
    const topKey = selectTopBodyKey(outfit.topId);
    const bottomKey = selectBottomBodyKey(outfit.bottomId);
    const topSpec = GARMENT_SPECS[topKey];
    const bottomSpec = GARMENT_SPECS[bottomKey];

    const [topImg, bottomImg, shoeImg, headImg, bigBowImg] = await Promise.all([
      loadImg(topSpec.src),
      loadImg(bottomSpec.src),
      loadImg(shoeSpec.src),
      loadImg(hairSpec.src),
      bigBowPromise,
    ]);

    const isDefaultTop =
      (topKey === 'cozy' && outfit.topId === 'lilac_cozy_cardigan') ||
      (topKey === 'jeans' && outfit.topId === 'turtleneck_cream') ||
      (topKey === 'shirt_skirt' && outfit.topId === 'classic_shirt_white') ||
      (topKey === 'cape_pleated' && outfit.topId === 'detective_cape');

    const isDefaultBottom =
      (bottomKey === 'cozy' && outfit.bottomId === 'cozy_pajama_pants') ||
      (bottomKey === 'jeans' && outfit.bottomId === 'mom_jeans') ||
      (bottomKey === 'shirt_skirt' && outfit.bottomId === 'plaid_skirt') ||
      (bottomKey === 'cape_pleated' && outfit.bottomId === 'pleated_skirt');

    // Alt -> Ayakkabı -> Üst -> Kafa/Saç -> Aksesuar sırasıyla pürüzsüz birleştir!
    ctx.drawImage(renderGarmentSlice(shoeImg, shoeSpec, 'shoes', needShoeTint ? shoeHex : null, shoeSpec.baseShoeL, skinColorHex, isDefaultSkin), 0, 0);
    ctx.drawImage(renderGarmentSlice(bottomImg, bottomSpec, 'bottom', isDefaultBottom ? null : bottomHex, bottomSpec.baseBottomL, skinColorHex, isDefaultSkin), 0, 0);
    ctx.drawImage(renderGarmentSlice(topImg, topSpec, 'top', isDefaultTop ? null : topHex, topSpec.baseTopL, skinColorHex, isDefaultSkin), 0, 0);

    const headCanvas = renderHeadLayer(headImg, hairSpec, outfit.hairColorId, hairColorHex, skinColorHex, isDefaultSkin);
    ctx.drawImage(headCanvas, 0, 0);
    drawStudioAccessories(ctx, outfit, bigBowImg, false);
  }

  if (RENDER_CACHE.size >= MAX_RENDER_CACHE) {
    const firstKey = RENDER_CACHE.keys().next().value;
    if (firstKey) RENDER_CACHE.delete(firstKey);
  }
  RENDER_CACHE.set(key, out);
  return out;
}

function renderHeadLayer(
  headImg: HTMLImageElement,
  hairSpec: SpriteAnchor,
  hairColorId: string,
  hairColorHex: string,
  skinColorHex: string,
  isDefaultSkin: boolean,
): HTMLCanvasElement {
  const headCanvas = document.createElement('canvas');
  headCanvas.width = CANVAS_W;
  headCanvas.height = CANVAS_H;
  const hctx = headCanvas.getContext('2d')!;
  hctx.imageSmoothingEnabled = true;
  hctx.imageSmoothingQuality = 'high';

  const headScale = (NECK_Y - HEAD_TOP_Y) / (hairSpec.neckY - hairSpec.headTopY);
  const hw = Math.round(headImg.width * headScale);
  const hh = Math.round(headImg.height * headScale);
  const hx = Math.round((CANVAS_W - hw) / 2);
  const hy = Math.round(NECK_Y - hairSpec.neckY * headScale);
  hctx.drawImage(headImg, hx, hy, hw, hh);

  const hData = hctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
  const hd = hData.data;
  const cx = CANVAS_W / 2;
  const isDefaultHairColor = hairColorId === 'chestnut';

  for (let y = 0; y < CANVAS_H; y++) {
    for (let x = 0; x < CANVAS_W; x++) {
      const idx = (y * CANVAS_W + x) * 4;
      if (hd[idx + 3] < 20) continue;

      const r = hd[idx], g = hd[idx + 1], b = hd[idx + 2];

      if (y > NECK_Y + 1) {
        const minSideX = 24 + (y - NECK_Y) * 0.26;
        if (y > NECK_Y + 52 || Math.abs(x - cx) < minSideX || !isBrownHairPixel(r, g, b)) {
          hd[idx + 3] = 0;
          continue;
        }
      }

      if (!isDefaultSkin && y <= NECK_Y + 1 && isSkinPixel(r, g, b)) {
        const [nr, ng, nb] = tintPixel(r, g, b, skinColorHex, 0.85, 0.92);
        hd[idx] = nr; hd[idx + 1] = ng; hd[idx + 2] = nb;
        continue;
      }

      // Yalnızca 2 yuvarlak göz bebeğini koru (dikdörtgen kutu izi ASLA kalmaz!)
      const inLeftEye = Math.hypot(x - (cx - 21), y - (EYE_Y + 2)) <= 11.5;
      const inRightEye = Math.hypot(x - (cx + 21), y - (EYE_Y + 2)) <= 11.5;
      if (inLeftEye || inRightEye) continue;

      if (!isDefaultHairColor && isBrownHairPixel(r, g, b)) {
        const [nr, ng, nb] = tintPixel(r, g, b, hairColorHex, 0.45, 0.96);
        hd[idx] = nr; hd[idx + 1] = ng; hd[idx + 2] = nb;
      }
    }
  }
  hctx.putImageData(hData, 0, 0);
  return headCanvas;
}

interface MimLiveSpriteProps {
  outfit: Outfit;
  state: MimAnimState;
  height?: number;
  onClick?: (e: React.MouseEvent) => void;
}

export const MimLiveSprite: React.FC<MimLiveSpriteProps> = ({
  outfit,
  state,
  height = 172,
  onClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const anim = ANIM_CLASS[state] ?? 'mim-anim-breathe';

  useEffect(() => {
    let cancelled = false;
    composeStudioMim(outfit, state).then((composed) => {
      if (cancelled) return;
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(composed, 0, 0);
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [outfit, state]);

  return (
    <div
      onClick={onClick}
      className={anim}
      style={{
        display: 'inline-flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        cursor: onClick ? 'pointer' : 'default',
        userSelect: 'none',
      }}
    >
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        style={{
          height,
          width: Math.round((height * CANVAS_W) / CANVAS_H),
          imageRendering: 'auto',
          display: 'block',
        }}
      />
    </div>
  );
};

const THUMB_CACHE = new Map<string, string>();

async function renderStudioThumb(
  category: keyof Outfit,
  itemId: string,
  outfit: Outfit,
): Promise<string> {
  const hairColorId = outfit.hairColorId;
  const skinToneId = outfit.skinToneId ?? 'peach';
  const cacheKey = `${category}|${itemId}|${category === 'hairId' ? hairColorId : ''}|${category === 'faceId' ? skinToneId : ''}`;
  const existing = THUMB_CACHE.get(cacheKey);
  if (existing) return existing;

  const hairHex = HAIR_COLORS.find((x) => x.id === hairColorId)?.color ?? '#7B4B3A';
  const skinHex = SKIN_TONES.find((x) => x.id === skinToneId)?.color ?? '#FFE5D4';
  const isDefaultSkin = skinToneId === 'peach';

  const thumb = document.createElement('canvas');
  thumb.width = 64;
  thumb.height = 64;
  const ctx = thumb.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  let srcCanvas: HTMLCanvasElement | null = null;
  let sx = 30, sy = 30, sw = 140, sh = 140;

  if (category === 'hairId') {
    const spec = HAIR_MAP[itemId] ?? HAIR_MAP.shoulder;
    const img = await loadImg(spec.src);
    srcCanvas = renderHeadLayer(img, spec, hairColorId, hairHex, skinHex, isDefaultSkin);
    sx = 28; sy = 38; sw = 144; sh = 144;
  } else if (category === 'hairColorId') {
    const colHex = HAIR_COLORS.find((x) => x.id === itemId)?.color ?? '#7B4B3A';
    const spec = HAIR_MAP.shoulder;
    const img = await loadImg(spec.src);
    srcCanvas = renderHeadLayer(img, spec, itemId, colHex, skinHex, isDefaultSkin);
    sx = 34; sy = 44; sw = 132; sh = 132;
  } else if (category === 'skinToneId') {
    const sHex = SKIN_TONES.find((x) => x.id === itemId)?.color ?? '#FFE5D4';
    const spec = HAIR_MAP.bob;
    const img = await loadImg(spec.src);
    srcCanvas = renderHeadLayer(img, spec, 'chestnut', '#7B4B3A', sHex, itemId === 'peach');
    sx = 46; sy = 64; sw = 108; sh = 108;
  } else if (category === 'dressId') {
    if (itemId !== 'none') {
      const spec = GARMENT_SPECS.dress;
      const img = await loadImg(spec.src);
      const hex = DRESSES.find((x) => x.id === itemId)?.color ?? null;
      srcCanvas = renderGarmentSlice(img, spec, 'dress', itemId === 'princess_ruffle' ? null : hex, spec.baseTopL, skinHex, isDefaultSkin);
      sx = 36; sy = 144; sw = 128; sh = 124;
    }
  } else if (category === 'topId') {
    const key = selectTopBodyKey(itemId);
    const spec = GARMENT_SPECS[key];
    const img = await loadImg(spec.src);
    const hex = TOPS.find((x) => x.id === itemId)?.color ?? null;
    const isDef =
      (key === 'cozy' && itemId === 'lilac_cozy_cardigan') ||
      (key === 'jeans' && itemId === 'turtleneck_cream') ||
      (key === 'shirt_skirt' && itemId === 'classic_shirt_white') ||
      (key === 'cape_pleated' && itemId === 'detective_cape');
    srcCanvas = renderGarmentSlice(img, spec, 'top', isDef ? null : hex, spec.baseTopL, skinHex, isDefaultSkin);
    sx = 36; sy = 144; sw = 128; sh = 74;
  } else if (category === 'bottomId') {
    const key = selectBottomBodyKey(itemId);
    const spec = GARMENT_SPECS[key];
    const img = await loadImg(spec.src);
    const hex = BOTTOMS.find((x) => x.id === itemId)?.color ?? null;
    const isDef =
      (key === 'cozy' && itemId === 'cozy_pajama_pants') ||
      (key === 'jeans' && itemId === 'mom_jeans') ||
      (key === 'shirt_skirt' && itemId === 'plaid_skirt') ||
      (key === 'cape_pleated' && itemId === 'pleated_skirt');
    srcCanvas = renderGarmentSlice(img, spec, 'bottom', isDef ? null : hex, spec.baseBottomL, skinHex, isDefaultSkin);
    sx = 46; sy = 208; sw = 108; sh = 66;
  } else if (category === 'shoeId') {
    const key = selectShoeBodyKey(itemId);
    const spec = GARMENT_SPECS[key];
    const img = await loadImg(spec.src);
    const hex = SHOES.find((x) => x.id === itemId)?.color ?? null;
    const needTint = itemId === 'lilac_loafers' || itemId === 'star_boots';
    srcCanvas = renderGarmentSlice(img, spec, 'shoes', needTint ? hex : null, spec.baseShoeL, skinHex, isDefaultSkin);
    sx = 56; sy = 264; sw = 88; sh = 40;
  } else if (category === 'accessoryId') {
    if (itemId === 'none') {
      const spec = HAIR_MAP.bob;
      const img = await loadImg(spec.src);
      srcCanvas = renderHeadLayer(img, spec, hairColorId, hairHex, skinHex, isDefaultSkin);
      sx = 40; sy = 50; sw = 120; sh = 120;
    } else {
      const accC = document.createElement('canvas');
      accC.width = CANVAS_W;
      accC.height = CANVAS_H;
      const actx = accC.getContext('2d')!;
      actx.imageSmoothingEnabled = true;
      actx.imageSmoothingQuality = 'high';
      const bigBowImg = itemId === 'pink_bow' || itemId === 'bow_and_glasses' ? await loadImg(sprBigBow) : null;
      drawStudioAccessories(actx, { ...outfit, accessoryId: itemId }, bigBowImg, false);
      srcCanvas = accC;
      if (itemId === 'glasses') {
        sx = 52; sy = 90; sw = 96; sh = 48;
      } else if (itemId === 'magnifier' || itemId === 'scarf') {
        sx = 64; sy = 140; sw = 72; sh = 50;
      } else if (itemId === 'bow_and_glasses') {
        sx = 34; sy = 22; sw = 132; sh = 114;
      } else {
        sx = 36; sy = 22; sw = 128; sh = 104;
      }
    }
  } else if (category === 'faceId') {
    const full = document.createElement('canvas');
    full.width = DOLL_W;
    full.height = DOLL_H;
    const fctx = full.getContext('2d')!;
    fctx.imageSmoothingEnabled = false;
    drawBaseBody(fctx, skinHex);
    drawFace(fctx, itemId, 'idle');
    srcCanvas = full;
    sx = 15; sy = 18; sw = 34; sh = 30;
  }

  if (srcCanvas) {
    const scale = Math.min(58 / sw, 58 / sh);
    const dw = Math.round(sw * scale);
    const dh = Math.round(sh * scale);
    ctx.drawImage(srcCanvas, sx, sy, sw, sh, Math.round((64 - dw) / 2), Math.round((64 - dh) / 2), dw, dh);
  }

  const url = thumb.toDataURL();
  THUMB_CACHE.set(cacheKey, url);
  return url;
}

export const WardrobeItemThumb: React.FC<{
  category: keyof Outfit;
  itemId: string;
  outfit: Outfit;
  size?: number;
}> = ({ category, itemId, outfit, size = 50 }) => {
  const hairColorId = outfit.hairColorId;
  const skinToneId = outfit.skinToneId ?? 'peach';
  const cacheKey = `${category}|${itemId}|${category === 'hairId' ? hairColorId : ''}|${category === 'faceId' ? skinToneId : ''}`;
  const [src, setSrc] = React.useState<string>(() => THUMB_CACHE.get(cacheKey) ?? '');

  useEffect(() => {
    let cancelled = false;
    const cached = THUMB_CACHE.get(cacheKey);
    if (cached) {
      setSrc(cached);
      return;
    }
    renderStudioThumb(category, itemId, outfit).then((url) => {
      if (!cancelled) setSrc(url);
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cacheKey, category, itemId, hairColorId, skinToneId]);

  return (
    <div
      style={{
        width: size,
        height: size,
        background: '#FFFDF9',
        border: '1.5px solid var(--ink)',
        borderRadius: 6,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {src ? (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          style={{ width: size, height: size, objectFit: 'contain', display: 'block' }}
        />
      ) : null}
    </div>
  );
};
