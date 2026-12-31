import React, { useEffect, useRef, useState } from 'react';

const INK = '#4B3A55';
const WHITE = '#FFFFFF';
const CHEEK = 'rgba(247, 155, 185, 0.55)';

/**
 * Yumuşak vektör çizimini gerçek 32-bit piksel sanatına (net alfa eşiği + keskin #4B3A55 piksel kontur)
 * dönüştürür; böylece hayvanların piksel yoğunluğu oda ve karakterle %100 uyumlu olur!
 */
function snapToCrispPixelArt(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const solid = new Uint8Array(w * h);

  // 1. Yarı saydam bulanık kenarları keskin piksel eşiğine çek (anti-aliasing silinir!)
  for (let i = 0; i < w * h; i++) {
    const a = d[i * 4 + 3];
    if (a >= 115) {
      d[i * 4 + 3] = 255;
      solid[i] = 1;
    } else if (a >= 25 && a < 115) {
      // Yumuşak zemin gölgesi (y > h * 0.82) yarı saydam kalabilir
      const py = Math.floor(i / w);
      if (py < h * 0.84) {
        d[i * 4 + 3] = 0;
      }
    } else {
      d[i * 4 + 3] = 0;
    }
  }

  // 2. Dış kenarlara 1px net koyu mürdüm (#4B3A55) piksel kontur ekle
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (!solid[idx]) continue;
      if (!solid[idx - 1] || !solid[idx + 1] || !solid[idx - w] || !solid[idx + w]) {
        const p = idx * 4;
        // Zaten koyu değilse koyu mürdüm kontur bas
        if (d[p] + d[p + 1] + d[p + 2] > 260) {
          d[p] = 75;
          d[p + 1] = 58;
          d[p + 2] = 85;
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
}

function drawAnimeEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  irisColor: string,
  blink: boolean
) {
  if (blink) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y + 1, r * 0.85, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    return;
  }
  // Outer dark iris
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rich lower iris glow
  ctx.fillStyle = irisColor;
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.22, r * 0.72, r * 0.74, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deep pupil
  ctx.fillStyle = '#2B1B36';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.05, r * 0.42, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Big sparkle + tiny secondary sparkle
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.arc(x - r * 0.34, y - r * 0.36, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + r * 0.32, y + r * 0.34, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
}

function drawCheeks(ctx: CanvasRenderingContext2D, lx: number, rx: number, y: number, r = 5.5) {
  ctx.fillStyle = CHEEK;
  ctx.beginPath();
  ctx.ellipse(lx, y, r, r * 0.55, 0, 0, Math.PI * 2);
  ctx.ellipse(rx, y, r, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawRibbon(ctx: CanvasRenderingContext2D, cx: number, cy: number, col = '#F5A9C4') {
  ctx.fillStyle = col;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx - 7, cy, 6.5, 4.2, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + 7, cy, 6.5, 4.2, 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#E0759D';
  ctx.beginPath();
  ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawRealisticCat(
  ctx: CanvasRenderingContext2D,
  petId: string,
  breath: number,
  tailWave: number,
  blink: boolean
) {
  const palettes: Record<
    string,
    {
      fur: string;
      light: string;
      shade: string;
      belly: string;
      earIn: string;
      stripe?: string;
      point?: string;
      eyeL: string;
      eyeR: string;
      folded?: boolean;
      fluffy?: boolean;
    }
  > = {
    sarman: {
      fur: '#F6B97A',
      light: '#FDE0B8',
      shade: '#DD9352',
      belly: '#FFF6E8',
      earIn: '#F5A9C4',
      stripe: '#C97A3A',
      eyeL: '#6A4A3C',
      eyeR: '#6A4A3C',
    },
    siyam: {
      fur: '#F8EFE2',
      light: '#FFFBF4',
      shade: '#DFCEBA',
      belly: '#FFFDF8',
      earIn: '#5A3E36',
      point: '#6B4B41',
      eyeL: '#5BC2F7',
      eyeR: '#5BC2F7',
    },
    tekir: {
      fur: '#BFC6D1',
      light: '#E3E8EF',
      shade: '#949DAB',
      belly: '#F6F8FB',
      earIn: '#F3B0C5',
      stripe: '#667080',
      eyeL: '#66BA8E',
      eyeR: '#66BA8E',
    },
    scottish: {
      fur: '#CFC8DC',
      light: '#EAE6F3',
      shade: '#A79DBD',
      belly: '#F7F4FC',
      earIn: '#E6B2C6',
      eyeL: '#E59F43',
      eyeR: '#E59F43',
      folded: true,
    },
    van: {
      fur: '#FFFDF9',
      light: '#FFFFFF',
      shade: '#E7DFEE',
      belly: '#FFFFFF',
      earIn: '#F7B4C9',
      eyeL: '#5BC2F7',
      eyeR: '#E8A543',
      fluffy: true,
    },
  };

  const p = palettes[petId] ?? palettes.sarman;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  // Curved fluffy tail behind body
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(84, 86);
  ctx.bezierCurveTo(108, 86, 114, 62 + tailWave, 98, 52 + tailWave);
  ctx.bezierCurveTo(90, 48 + tailWave, 86, 56 + tailWave, 92, 62 + tailWave);
  ctx.bezierCurveTo(100, 68 + tailWave, 96, 78, 82, 78);
  ctx.closePath();
  ctx.fillStyle = p.point ?? p.fur;
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Seated anatomical cat body (curved pear silhouette + fur gradient)
  const bGrd = ctx.createRadialGradient(58, 72 + breath, 6, 62, 78 + breath, 32);
  bGrd.addColorStop(0, p.light);
  bGrd.addColorStop(0.65, p.fur);
  bGrd.addColorStop(1, p.shade);
  ctx.fillStyle = bGrd;
  ctx.beginPath();
  ctx.moveTo(42, 64 + breath);
  ctx.bezierCurveTo(34, 80, 36, 98, 62, 98);
  ctx.bezierCurveTo(90, 98, 92, 78, 82, 64 + breath);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fluffy chest patch
  ctx.fillStyle = p.belly;
  ctx.beginPath();
  ctx.ellipse(62, 82 + breath, 15, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back tabby stripes if tabby
  if (p.stripe) {
    ctx.strokeStyle = p.stripe;
    ctx.lineWidth = 2.6;
    for (const sy of [72, 79, 86]) {
      ctx.beginPath();
      ctx.moveTo(39, sy);
      ctx.lineTo(48, sy + 2);
      ctx.moveTo(85, sy);
      ctx.lineTo(76, sy + 2);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
  }

  // Front tucked paws
  for (const px of [51, 73]) {
    ctx.fillStyle = p.point ?? WHITE;
    ctx.beginPath();
    ctx.ellipse(px, 95, 8.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px - 2.5, 97);
    ctx.lineTo(px - 2.5, 100);
    ctx.moveTo(px + 2.5, 97);
    ctx.lineTo(px + 2.5, 100);
    ctx.stroke();
  }

  // Ears
  if (p.folded) {
    // Scottish Fold cute folded ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = p.shade;
      ctx.beginPath();
      ctx.ellipse(62 + dir * 23, 35 + breath, 10, 7, dir * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Pointed anatomical cat ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = p.point ?? p.fur;
      ctx.beginPath();
      ctx.moveTo(62 + dir * 11, 29 + breath);
      ctx.quadraticCurveTo(62 + dir * 24, 10 + breath, 62 + dir * 27, 24 + breath);
      ctx.lineTo(62 + dir * 24, 42 + breath);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = p.earIn;
      ctx.beginPath();
      ctx.moveTo(62 + dir * 14, 30 + breath);
      ctx.lineTo(62 + dir * 22, 18 + breath);
      ctx.lineTo(62 + dir * 22, 36 + breath);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Soft anatomical head with cheek fluff
  const hGrd = ctx.createRadialGradient(56, 38 + breath, 6, 62, 46 + breath, 30);
  hGrd.addColorStop(0, p.light);
  hGrd.addColorStop(0.7, p.fur);
  hGrd.addColorStop(1, p.shade);
  ctx.fillStyle = hGrd;
  ctx.beginPath();
  ctx.ellipse(62, 47 + breath, p.fluffy ? 29 : 26, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Siamese dark face mask OR Tabby forehead stripes
  if (p.point) {
    ctx.fillStyle = p.point;
    ctx.beginPath();
    ctx.ellipse(62, 52 + breath, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.stripe) {
    ctx.strokeStyle = p.stripe;
    ctx.lineWidth = 2.6;
    for (const ox of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(62 + ox, 27 + breath);
      ctx.lineTo(62 + ox * 0.8, 35 + breath);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
  }

  // Expressive anime eyes + pink cheeks + dainty muzzle & whiskers
  drawAnimeEye(ctx, 50, 48 + breath, 5.4, p.eyeL, blink);
  drawAnimeEye(ctx, 74, 48 + breath, 5.4, p.eyeR, blink);
  drawCheeks(ctx, 41, 83, 55 + breath, 5.2);

  // Cute pink nose & :3 mouth
  ctx.fillStyle = p.point ? '#3E2B26' : '#F48FB1';
  ctx.beginPath();
  ctx.moveTo(59.5, 52 + breath);
  ctx.lineTo(64.5, 52 + breath);
  ctx.lineTo(62, 55 + breath);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(59, 56 + breath, 3, 0, Math.PI * 0.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(65, 56 + breath, 3, Math.PI * 0.1, Math.PI);
  ctx.stroke();

  // Delicate whiskers
  ctx.lineWidth = 1.4;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(62 + dir * 20, 52 + breath);
    ctx.lineTo(62 + dir * 32, 50 + breath);
    ctx.moveTo(62 + dir * 20, 56 + breath);
    ctx.lineTo(62 + dir * 32, 57 + breath);
    ctx.stroke();
  }

  // Signature pastel bow
  drawRibbon(ctx, 62, 68 + breath, petId === 'siyam' ? '#AFD4F0' : '#F5A9C4');
}

function drawRealisticDog(
  ctx: CanvasRenderingContext2D,
  petId: string,
  breath: number,
  tailWave: number,
  blink: boolean
) {
  const isHusky = petId === 'kurt_kopegi';
  const isBW = petId === 'siyah_beyaz_kopek';

  const fur = isHusky ? '#AEB8C6' : isBW ? '#FBF9F7' : '#F2C98A';
  const light = isHusky ? '#E3E9F0' : isBW ? '#FFFFFF' : '#FCE5BA';
  const shade = isHusky ? '#7D8899' : isBW ? '#D6D1DA' : '#D9A660';
  const belly = '#FFFDF9';
  const earCol = isHusky ? '#6B7585' : isBW ? '#3D3546' : '#D8A25C';
  const eyeCol = isHusky ? '#63C5FA' : '#5A3A2E';

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  // Wagging fluffy tail
  ctx.fillStyle = isHusky ? '#8A95A5' : fur;
  ctx.beginPath();
  ctx.ellipse(94, 72 + tailWave, 14, 7.5, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Seated puppy torso
  const bGrd = ctx.createRadialGradient(58, 72 + breath, 6, 62, 78 + breath, 30);
  bGrd.addColorStop(0, light);
  bGrd.addColorStop(0.65, fur);
  bGrd.addColorStop(1, shade);
  ctx.fillStyle = bGrd;
  ctx.beginPath();
  ctx.moveTo(40, 64 + breath);
  ctx.bezierCurveTo(34, 82, 38, 98, 62, 98);
  ctx.bezierCurveTo(88, 98, 92, 80, 84, 64 + breath);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Black spots for siyah_beyaz_kopek
  if (isBW) {
    ctx.fillStyle = '#3D3546';
    ctx.beginPath();
    ctx.ellipse(45, 78 + breath, 9, 10, 0.2, 0, Math.PI * 2);
    ctx.ellipse(79, 82 + breath, 7, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fluffy chest
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(62, 82 + breath, 14, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front paws
  for (const px of [50, 74]) {
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(px, 95, 8.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Collar + gold charm
  ctx.fillStyle = isHusky ? '#AFD4F0' : '#F5A9C4';
  ctx.beginPath();
  ctx.roundRect(45, 65 + breath, 34, 7, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F9E2A0';
  ctx.beginPath();
  ctx.arc(62, 73 + breath, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ears (Husky = tall pointed wolf ears, Golden/BW = soft floppy ears!)
  if (isHusky) {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = earCol;
      ctx.beginPath();
      ctx.moveTo(62 + dir * 10, 29 + breath);
      ctx.lineTo(62 + dir * 24, 9 + breath);
      ctx.lineTo(62 + dir * 27, 36 + breath);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E8DCE8';
      ctx.beginPath();
      ctx.moveTo(62 + dir * 13, 29 + breath);
      ctx.lineTo(62 + dir * 22, 16 + breath);
      ctx.lineTo(62 + dir * 23, 33 + breath);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = earCol;
      ctx.beginPath();
      ctx.ellipse(62 + dir * 27, 48 + breath, 9.5, 16, dir * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Head
  const hGrd = ctx.createRadialGradient(56, 38 + breath, 6, 62, 46 + breath, 28);
  hGrd.addColorStop(0, light);
  hGrd.addColorStop(0.7, fur);
  hGrd.addColorStop(1, shade);
  ctx.fillStyle = hGrd;
  ctx.beginPath();
  ctx.ellipse(62, 46 + breath, 26, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Facial markings
  if (isHusky) {
    // Classic wolf/husky cream facial mask
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.ellipse(62, 54 + breath, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(51, 46 + breath, 9, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(73, 46 + breath, 9, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isBW) {
    // Cute black eye patch on left eye!
    ctx.fillStyle = '#3D3546';
    ctx.beginPath();
    ctx.ellipse(49, 44 + breath, 12, 11, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Golden lighter muzzle
    ctx.fillStyle = '#FFF3DC';
    ctx.beginPath();
    ctx.ellipse(62, 55 + breath, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawAnimeEye(ctx, 50, 46 + breath, 5.2, eyeCol, blink);
  drawAnimeEye(ctx, 74, 46 + breath, 5.2, eyeCol, blink);
  drawCheeks(ctx, 40, 84, 53 + breath, 5);

  // Puppy nose + happy tongue
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(62, 52 + breath, 4.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F58EB0';
  ctx.beginPath();
  ctx.ellipse(62, 59 + breath, 4.2, 4.5, 0, 0, Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(58.5, 56.5 + breath, 3.5, 0, Math.PI * 0.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(65.5, 56.5 + breath, 3.5, Math.PI * 0.1, Math.PI);
  ctx.stroke();
}

function drawWoodlandOrFarmPet(
  ctx: CanvasRenderingContext2D,
  petId: string,
  breath: number,
  tailWave: number,
  blink: boolean
) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  // === KOALA ===
  if (petId === 'koala') {
    // Chubby silver-grey body
    ctx.fillStyle = '#A8B0BC';
    ctx.beginPath();
    ctx.ellipse(62, 80 + breath, 24, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EFF2F6';
    ctx.beginPath();
    ctx.ellipse(62, 83 + breath, 14, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Paws
    for (const px of [46, 78]) {
      ctx.fillStyle = '#929BA8';
      ctx.beginPath();
      ctx.ellipse(px, 92, 8, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Big fluffy round koala ears with white fur rim!
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#A8B0BC';
      ctx.beginPath();
      ctx.arc(62 + dir * 28, 36 + breath, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F2F4F8';
      ctx.beginPath();
      ctx.arc(62 + dir * 27, 37 + breath, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Round head
    ctx.fillStyle = '#BCC3CE';
    ctx.beginPath();
    ctx.ellipse(62, 47 + breath, 25, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawAnimeEye(ctx, 49, 46 + breath, 4.8, '#3B2C42', blink);
    drawAnimeEye(ctx, 75, 46 + breath, 4.8, '#3B2C42', blink);
    drawCheeks(ctx, 41, 83, 53 + breath, 4.8);
    // Signature big dark oval koala nose
    ctx.fillStyle = '#4B3F52';
    ctx.beginPath();
    ctx.ellipse(62, 51 + breath, 6, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.ellipse(60, 48 + breath, 2, 3, -0.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // === PANDA ===
  if (petId === 'panda') {
    // Round white belly + black shoulders & legs
    ctx.fillStyle = '#FFFDFB';
    ctx.beginPath();
    ctx.ellipse(62, 80 + breath, 25, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Black shoulder band
    ctx.fillStyle = '#383042';
    ctx.beginPath();
    ctx.ellipse(62, 69 + breath, 23, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Black chubby legs
    for (const px of [45, 79]) {
      ctx.fillStyle = '#383042';
      ctx.beginPath();
      ctx.ellipse(px, 93, 9.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F5B8CC';
      ctx.beginPath();
      ctx.arc(px, 93, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tiny green bamboo sprig in right paw!
    ctx.strokeStyle = '#5CA876';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(86, 90);
    ctx.lineTo(96, 62 + breath);
    ctx.stroke();
    ctx.fillStyle = '#8AD49E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(101, 66 + breath, 7, 3.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Round black panda ears
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#383042';
      ctx.beginPath();
      ctx.arc(62 + dir * 22, 26 + breath, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // White head
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(62, 46 + breath, 26, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Iconic tilted black eye patches
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#383042';
      ctx.beginPath();
      ctx.ellipse(62 + dir * 12, 47 + breath, 8.5, 10, dir * -0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    drawAnimeEye(ctx, 51, 47 + breath, 4.4, '#6A547A', blink);
    drawAnimeEye(ctx, 73, 47 + breath, 4.4, '#6A547A', blink);
    drawCheeks(ctx, 41, 83, 55 + breath, 4.8);
    ctx.fillStyle = '#383042';
    ctx.beginPath();
    ctx.ellipse(62, 53 + breath, 4.2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // === SİNCAP (Squirrel) ===
  if (petId === 'sincap') {
    // HUGE curled fluffy squirrel tail!
    ctx.fillStyle = '#C9723F';
    ctx.beginPath();
    ctx.moveTo(76, 86);
    ctx.bezierCurveTo(116, 86, 122, 36 + tailWave, 94, 24 + tailWave);
    ctx.bezierCurveTo(76, 18 + tailWave, 72, 42 + tailWave, 84, 52 + tailWave);
    ctx.bezierCurveTo(96, 62 + tailWave, 88, 76, 74, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cream tail stripe
    ctx.fillStyle = '#F6DFC2';
    ctx.beginPath();
    ctx.ellipse(96, 46 + tailWave, 7, 14, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = '#D6824C';
    ctx.beginPath();
    ctx.ellipse(58, 79 + breath, 21, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF1DF';
    ctx.beginPath();
    ctx.ellipse(56, 82 + breath, 12, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cute acorn held in paws!
    ctx.fillStyle = '#C89B6E';
    ctx.beginPath();
    ctx.ellipse(56, 82 + breath, 7, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7B4F33';
    ctx.beginPath();
    ctx.ellipse(56, 76 + breath, 8, 4.2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tufted ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#C9723F';
      ctx.beginPath();
      ctx.ellipse(58 + dir * 16, 26 + breath, 6.5, 11, dir * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Head
    ctx.fillStyle = '#DC8A54';
    ctx.beginPath();
    ctx.ellipse(58, 47 + breath, 23, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawAnimeEye(ctx, 47, 46 + breath, 4.8, '#4E3129', blink);
    drawAnimeEye(ctx, 69, 46 + breath, 4.8, '#4E3129', blink);
    drawCheeks(ctx, 39, 77, 53 + breath, 4.8);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(58, 52 + breath, 2.8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // === TİLKİ (Fox) ===
  if (petId === 'tilki') {
    // Big fluffy white-tipped fox tail
    ctx.fillStyle = '#EC8242';
    ctx.beginPath();
    ctx.moveTo(78, 86);
    ctx.bezierCurveTo(114, 92, 118, 56 + tailWave, 96, 48 + tailWave);
    ctx.bezierCurveTo(84, 44 + tailWave, 80, 62 + tailWave, 76, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF9F2';
    ctx.beginPath();
    ctx.ellipse(101, 56 + tailWave, 9, 7, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Seated slender fox body
    ctx.fillStyle = '#EE8849';
    ctx.beginPath();
    ctx.moveTo(42, 64 + breath);
    ctx.bezierCurveTo(36, 82, 38, 98, 62, 98);
    ctx.bezierCurveTo(86, 98, 88, 80, 80, 64 + breath);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF8F0';
    ctx.beginPath();
    ctx.ellipse(61, 80 + breath, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dark fox stockings/paws
    for (const px of [51, 71]) {
      ctx.fillStyle = '#4B3A55';
      ctx.beginPath();
      ctx.ellipse(px, 95, 7, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tall pointed fox ears (dark tips!)
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#EE8849';
      ctx.beginPath();
      ctx.moveTo(61 + dir * 10, 29 + breath);
      ctx.lineTo(61 + dir * 27, 8 + breath);
      ctx.lineTo(61 + dir * 25, 38 + breath);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF6EC';
      ctx.beginPath();
      ctx.moveTo(61 + dir * 13, 30 + breath);
      ctx.lineTo(61 + dir * 23, 16 + breath);
      ctx.lineTo(61 + dir * 22, 35 + breath);
      ctx.closePath();
      ctx.fill();
    }
    // Pointed cheek head
    ctx.fillStyle = '#F29354';
    ctx.beginPath();
    ctx.ellipse(61, 47 + breath, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cream lower cheeks
    ctx.fillStyle = '#FFF8F0';
    ctx.beginPath();
    ctx.ellipse(47, 55 + breath, 12, 8, 0.2, 0, Math.PI * 2);
    ctx.ellipse(75, 55 + breath, 12, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    drawAnimeEye(ctx, 49, 46 + breath, 5, '#D48A3B', blink);
    drawAnimeEye(ctx, 73, 46 + breath, 5, '#D48A3B', blink);
    drawCheeks(ctx, 40, 82, 54 + breath, 4.6);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(61, 53 + breath, 3.6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // === YAVRU GEYİK (Fawn) ===
  if (petId === 'geyik') {
    // Little white fawn tail
    ctx.fillStyle = '#FFF8EE';
    ctx.beginPath();
    ctx.ellipse(88, 76 + tailWave * 0.5, 7, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Warm caramel body + white fawn spots!
    ctx.fillStyle = '#D9A173';
    ctx.beginPath();
    ctx.ellipse(62, 81 + breath, 24, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF5E6';
    for (const [sx, sy] of [
      [48, 76],
      [56, 72],
      [74, 75],
      [80, 82],
      [44, 84],
    ]) {
      ctx.beginPath();
      ctx.arc(sx, sy + breath, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Delicate hooves
    for (const px of [50, 74]) {
      ctx.fillStyle = '#6B4D44';
      ctx.beginPath();
      ctx.ellipse(px, 95, 6.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Tall graceful deer ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#D9A173';
      ctx.beginPath();
      ctx.ellipse(62 + dir * 24, 28 + breath, 12, 6.5, dir * -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F7C6D4';
      ctx.beginPath();
      ctx.ellipse(62 + dir * 23, 29 + breath, 7, 3.5, dir * -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sweet fawn head
    ctx.fillStyle = '#E2AE82';
    ctx.beginPath();
    ctx.ellipse(62, 46 + breath, 23, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF5E6';
    ctx.beginPath();
    ctx.ellipse(62, 55 + breath, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    drawAnimeEye(ctx, 50, 46 + breath, 5.4, '#593A2E', blink);
    drawAnimeEye(ctx, 74, 46 + breath, 5.4, '#593A2E', blink);
    drawCheeks(ctx, 42, 82, 53 + breath, 4.6);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(62, 52 + breath, 3.6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // === KUZU (Lamb) ===
  if (petId === 'kuzu') {
    // Cloud-fluffy wool body (overlapping scalloped circles!)
    ctx.fillStyle = '#FFFBF0';
    for (const [cx, cy, r] of [
      [44, 78, 12],
      [80, 78, 12],
      [52, 88, 13],
      [72, 88, 13],
      [62, 74, 15],
      [62, 85, 15],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy + breath, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(62, 81 + breath, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Little dark hooves
    for (const px of [50, 74]) {
      ctx.fillStyle = '#5E4B56';
      ctx.beginPath();
      ctx.ellipse(px, 97, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Droopy soft peach ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#F7DFCF';
      ctx.beginPath();
      ctx.ellipse(62 + dir * 25, 45 + breath, 9, 5.5, dir * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Soft peach lamb face
    ctx.fillStyle = '#FCE8DA';
    ctx.beginPath();
    ctx.ellipse(62, 48 + breath, 21, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Fluffy wool cloud tuft on top of head!
    ctx.fillStyle = '#FFFBF0';
    for (const [cx, cy, r] of [
      [50, 31, 8],
      [62, 28, 9.5],
      [74, 31, 8],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy + breath, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    drawAnimeEye(ctx, 51, 48 + breath, 4.8, '#4E3958', blink);
    drawAnimeEye(ctx, 73, 48 + breath, 4.8, '#4E3958', blink);
    drawCheeks(ctx, 43, 81, 54 + breath, 4.8);
    ctx.fillStyle = '#F497B6';
    ctx.beginPath();
    ctx.ellipse(62, 53 + breath, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    drawRibbon(ctx, 62, 68 + breath, '#F5A9C4');
    return;
  }

  // === KEÇİ (Baby Goat) ===
  // Cream-and-cocoa patched body
  ctx.fillStyle = '#F5ECD9';
  ctx.beginPath();
  ctx.ellipse(62, 81 + breath, 24, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#C4A484';
  ctx.beginPath();
  ctx.ellipse(47, 79 + breath, 9, 10, 0.2, 0, Math.PI * 2);
  ctx.fill();
  for (const px of [50, 74]) {
    ctx.fillStyle = '#5E4B56';
    ctx.beginPath();
    ctx.ellipse(px, 95, 6.5, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cute tiny curved goat horns!
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#D9C4A9';
    ctx.beginPath();
    ctx.moveTo(62 + dir * 8, 28 + breath);
    ctx.quadraticCurveTo(62 + dir * 18, 12 + breath, 62 + dir * 22, 18 + breath);
    ctx.quadraticCurveTo(62 + dir * 16, 22 + breath, 62 + dir * 14, 30 + breath);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Side ears
    ctx.fillStyle = '#E8D8BE';
    ctx.beginPath();
    ctx.ellipse(62 + dir * 26, 40 + breath, 10, 5, dir * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Head
  ctx.fillStyle = '#F8F1E3';
  ctx.beginPath();
  ctx.ellipse(62, 47 + breath, 22, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Cute tiny chin beard tuft!
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.moveTo(57, 65 + breath);
  ctx.lineTo(62, 73 + breath);
  ctx.lineTo(67, 65 + breath);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawAnimeEye(ctx, 51, 46 + breath, 4.8, '#C88D48', blink);
  drawAnimeEye(ctx, 73, 46 + breath, 4.8, '#C88D48', blink);
  drawCheeks(ctx, 43, 81, 53 + breath, 4.6);
  ctx.fillStyle = '#E8A5B8';
  ctx.beginPath();
  ctx.ellipse(62, 53 + breath, 3.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Yuva 1: Yüksek Çözünürlüklü 128x112 32-bit Stüdyo Kalitesinde Halı Arkadaşları
 * (5 Kedi, 3 Köpek, Koala, Panda, Sincap, Tilki, Yavru Geyik, Kuzu, Keçi)
 */
export const KawaiiFloorPet: React.FC<{
  petId: string;
  size?: number;
  animate?: boolean;
  onClick?: () => void;
}> = ({ petId, size = 94, animate = true, onClick }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (petId === 'none') return;
    let frame = 0;

    const draw = () => {
      if (animate && document.hidden) return;
      const c = ref.current;
      if (!c) return;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.clearRect(0, 0, 64, 56);
      ctx.save();
      ctx.scale(0.5, 0.5);

      const f = frame % 8;
      const blink = animate && f === 7;
      const breath = animate && f % 4 >= 2 ? 1.4 : 0;
      const tailWave = animate ? Math.sin((frame * Math.PI) / 4) * 4 : 0;

      // Soft ground contact shadow
      ctx.fillStyle = 'rgba(75, 58, 85, 0.22)';
      ctx.beginPath();
      ctx.ellipse(62, 99, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      if (['sarman', 'siyam', 'tekir', 'scottish', 'van'].includes(petId)) {
        drawRealisticCat(ctx, petId, breath, tailWave, blink);
      } else if (['golden', 'siyah_beyaz_kopek', 'kurt_kopegi'].includes(petId)) {
        drawRealisticDog(ctx, petId, breath, tailWave, blink);
      } else {
        drawWoodlandOrFarmPet(ctx, petId, breath, tailWave, blink);
      }

      ctx.restore();
      snapToCrispPixelArt(ctx, 64, 56);

      frame = (frame + 1) % 32;
    };

    draw();
    if (!animate) return;
    const id = window.setInterval(draw, 950);
    return () => clearInterval(id);
  }, [petId, animate]);

  if (petId === 'none') return null;

  return (
    <canvas
      ref={ref}
      width={64}
      height={56}
      onClick={onClick}
      style={{
        width: size,
        height: Math.round((size * 56) / 64),
        imageRendering: 'pixelated',
        cursor: onClick ? 'pointer' : 'default',
        display: 'block',
      }}
    />
  );
};

/**
 * Yuva 2: Yüksek Çözünürlüklü Kuş Tüneği (Muhabbet Kuşu & Mini Sultan Papağanı) (88x88)
 */
export const KawaiiBirdPet: React.FC<{
  birdId: string;
  size?: number;
  animate?: boolean;
  onClick?: () => void;
}> = ({ birdId, size = 60, animate = true, onClick }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (birdId === 'none') return;
    let frame = 0;

    const draw = () => {
      if (animate && document.hidden) return;
      const c = ref.current;
      if (!c) return;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.clearRect(0, 0, 44, 44);
      ctx.save();
      ctx.scale(0.5, 0.5);

      const f = frame % 4;
      const hop = animate && f === 2 ? -3 : 0;
      const blink = animate && f === 3;

      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;

      // Wooden perch
      ctx.fillStyle = '#D9A773';
      ctx.beginPath();
      ctx.roundRect(8, 70, 72, 8, 4);
      ctx.fill();
      ctx.stroke();

      const isParrot = birdId === 'parrot_sun';
      const bodyCol = birdId === 'budgie_mint' ? '#B8E2C8' : isParrot ? '#F9E2A0' : '#AFD4F0';
      const wingCol = birdId === 'budgie_mint' ? '#86CCA0' : isParrot ? '#E6C973' : '#7BAED9';
      const headCol = isParrot ? '#FFF4C4' : '#FFFDF9';

      // Tail feathers
      ctx.fillStyle = wingCol;
      ctx.beginPath();
      ctx.ellipse(26, 64 + hop, 12, 6, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Plump body
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(46, 52 + hop, 19, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Wing
      ctx.fillStyle = wingCol;
      ctx.beginPath();
      ctx.ellipse(40, 54 + hop, 12, 9, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = headCol;
      ctx.beginPath();
      ctx.ellipse(50, 32 + hop, 16, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (isParrot) {
        // Cockatiel crest
        ctx.fillStyle = '#F9E2A0';
        ctx.beginPath();
        ctx.ellipse(48, 15 + hop, 4.5, 8, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F5A9C4';
        ctx.beginPath();
        ctx.ellipse(54, 17 + hop, 3.5, 6.5, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      drawAnimeEye(ctx, 56, 30 + hop, 4, '#382342', blink);
      ctx.fillStyle = '#F59BB9';
      ctx.beginPath();
      ctx.arc(48, 36 + hop, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Curved beak
      ctx.fillStyle = '#F7B86E';
      ctx.beginPath();
      ctx.ellipse(67, 34 + hop, 6, 4.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Little feet
      ctx.strokeStyle = '#E09556';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(41, 67);
      ctx.lineTo(41, 71);
      ctx.moveTo(51, 67);
      ctx.lineTo(51, 71);
      ctx.stroke();

      ctx.restore();
      snapToCrispPixelArt(ctx, 44, 44);

      frame = (frame + 1) % 24;
    };

    draw();
    if (!animate) return;
    const id = window.setInterval(draw, 1050);
    return () => clearInterval(id);
  }, [birdId, animate]);

  if (birdId === 'none') return null;

  return (
    <canvas
      ref={ref}
      width={44}
      height={44}
      onClick={onClick}
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
        cursor: onClick ? 'pointer' : 'default',
        display: 'block',
      }}
    />
  );
};

/**
 * Yuva 3: Cam Akvaryum Köşesi (Palyaço Balığı, Melek Balığı, Caretta Caretta Yavrusu) (140x92)
 */
export const KawaiiAquarium: React.FC<{
  pets: string[];
  width?: number;
  onFeed?: () => void;
}> = ({ pets, width = 114, onFeed }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [feedingTicks, setFeedingTicks] = useState(0);

  useEffect(() => {
    if (pets.length === 0) return;
    let frame = 0;

    const draw = () => {
      if (document.hidden) return;
      const c = ref.current;
      if (!c) return;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.clearRect(0, 0, 70, 46);
      ctx.save();
      ctx.scale(0.5, 0.5);

      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;

      // Glass tank
      const wGrd = ctx.createLinearGradient(0, 10, 0, 82);
      wGrd.addColorStop(0, '#E0F5FF');
      wGrd.addColorStop(0.25, '#BCE7FA');
      wGrd.addColorStop(1, '#94D4F0');
      ctx.fillStyle = wGrd;
      ctx.beginPath();
      ctx.roundRect(4, 10, 132, 72, 6);
      ctx.fill();
      ctx.stroke();

      // Sand bed & pastel pebbles
      ctx.fillStyle = '#F5E4CC';
      ctx.fillRect(6, 70, 128, 10);
      for (const [px, py, col] of [
        [24, 76, '#F5A9C4'],
        [68, 77, '#C9B6E8'],
        [112, 76, '#B8E2C8'],
      ] as [number, number, string][]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(px, py, 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Aquatic plants
      ctx.fillStyle = '#7DC996';
      ctx.beginPath();
      ctx.ellipse(18, 58, 5, 14, -0.15, 0, Math.PI * 2);
      ctx.ellipse(122, 56, 5.5, 16, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Wooden stand
      ctx.fillStyle = '#DFD3F5';
      ctx.beginPath();
      ctx.roundRect(2, 82, 136, 8, 3);
      ctx.fill();
      ctx.stroke();

      const t = frame * 0.22;

      // Clownfish
      if (pets.includes('clownfish')) {
        const fx = 38 + Math.sin(t) * 20;
        const fy = 40 + Math.cos(t * 1.4) * 7;
        ctx.fillStyle = '#FF934F';
        ctx.beginPath();
        ctx.ellipse(fx - 12, fy, 6, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(fx, fy, 11, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = WHITE;
        ctx.fillRect(fx - 3, fy - 6, 4.5, 12);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(fx + 5, fy - 1, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Angelfish
      if (pets.includes('angelfish')) {
        const ax = 94 + Math.cos(t * 0.8) * 20;
        const ay = 36 + Math.sin(t * 1.2) * 7;
        ctx.fillStyle = '#F9E2A0';
        ctx.beginPath();
        ctx.moveTo(ax - 3, ay - 7);
        ctx.lineTo(ax + 6, ay - 16);
        ctx.lineTo(ax + 6, ay - 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax - 3, ay + 7);
        ctx.lineTo(ax + 6, ay + 16);
        ctx.lineTo(ax + 6, ay + 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.ellipse(ax, ay, 10, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#AFD4F0';
        ctx.fillRect(ax - 2, ay - 8, 4, 16);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ax - 5, ay - 1, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Baby Caretta Caretta sea turtle
      if (pets.includes('caretta')) {
        const tx = 68 + Math.sin(t * 0.6) * 26;
        const ty = 58 + Math.cos(t) * 4;
        ctx.fillStyle = '#8AD49E';
        ctx.beginPath();
        ctx.ellipse(tx - 10, ty + 3, 5.5, 3, -0.3, 0, Math.PI * 2);
        ctx.ellipse(tx + 9, ty + 3, 6.5, 3.2, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#C99B6B';
        ctx.beginPath();
        ctx.ellipse(tx, ty, 13, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#E5BE92';
        ctx.beginPath();
        ctx.ellipse(tx, ty - 1.5, 8.5, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8AD49E';
        ctx.beginPath();
        ctx.ellipse(tx + 15, ty - 1, 6.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(tx + 17, ty - 2, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bubbles
      const b1 = 68 - ((frame * 3) % 52);
      const b2 = 68 - (((frame + 9) * 3) % 52);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.strokeStyle = '#6FB2D6';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(26, b1, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(110, b2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (feedingTicks > 0) {
        ctx.fillStyle = '#E5A44C';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(38 + i * 20, 18 + ((frame * 2 + i * 4) % 28), 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Glass shine
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(11, 16, 3, 20);

      ctx.restore();
      snapToCrispPixelArt(ctx, 70, 46);

      frame = (frame + 1) % 240;
    };

    draw();
    const id = window.setInterval(draw, 550);
    return () => clearInterval(id);
  }, [pets, feedingTicks]);

  if (pets.length === 0) return null;

  return (
    <canvas
      ref={ref}
      width={70}
      height={46}
      onClick={() => {
        setFeedingTicks(1);
        window.setTimeout(() => setFeedingTicks(0), 2500);
        onFeed?.();
      }}
      title="Akvaryuma yem atmak için tıkla!"
      style={{
        width,
        height: Math.round((width * 46) / 70),
        imageRendering: 'pixelated',
        cursor: 'pointer',
        display: 'block',
      }}
    />
  );
};
