import React, { useEffect, useRef } from 'react';

export type CatBreedId = 'sarman' | 'siyam' | 'tekir' | 'scottish';

interface CatSpriteProps {
  breed: CatBreedId;
  size?: number;
  onClick?: () => void;
}

const INK = '#4B3A55';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawCat(ctx: CanvasRenderingContext2D, breed: CatBreedId, frame: number) {
  ctx.clearRect(0, 0, 44, 36);
  const f = frame % 4;
  const tailY = f % 2 === 0 ? 0 : -2;
  const blink = f === 3;

  // Paletler
  const palettes: Record<
    CatBreedId,
    { body: string; shade: string; stripe: string; ear: string; faceMask?: string; eye: string; belly: string }
  > = {
    sarman: {
      body: '#F6B87A',
      shade: '#E09855',
      stripe: '#C97B38',
      ear: '#F5A9C4',
      eye: '#3A2644',
      belly: '#FFF1DE',
    },
    siyam: {
      body: '#F7EFE4',
      shade: '#E5D5C3',
      stripe: '#5B4038',
      ear: '#5B4038',
      faceMask: '#6A4C43',
      eye: '#59B4F2', // parlak Siyam mavi gözü!
      belly: '#FFFBF5',
    },
    tekir: {
      body: '#C0C5CE',
      shade: '#9AA1AD',
      stripe: '#646B78',
      ear: '#F5A9C4',
      eye: '#5BA37A',
      belly: '#F4F6FA',
    },
    scottish: {
      body: '#D4CDDC',
      shade: '#B5AAC4',
      stripe: '#988BA8',
      ear: '#B5AAC4',
      eye: '#E09A48',
      belly: '#F5F0FA',
    },
  };

  const p = palettes[breed] ?? palettes.sarman;

  // Zemin gölgesi
  px(ctx, 7, 32, 30, 3, 'rgba(75, 58, 85, 0.22)');

  // Kuyruk (sallanan)
  px(ctx, 32, 22 + tailY, 9, 5, INK);
  px(ctx, 33, 23 + tailY, 7, 3, breed === 'siyam' ? p.stripe : p.body);
  px(ctx, 38, 20 + tailY, 4, 5, INK);
  px(ctx, 39, 21 + tailY, 2, 3, breed === 'siyam' ? p.stripe : p.stripe);

  // Gövde
  px(ctx, 11, 18, 23, 14, INK);
  px(ctx, 12, 19, 21, 12, p.body);
  px(ctx, 16, 22, 12, 9, p.belly);
  // Tekir / Sarman sırt çizgileri
  if (breed === 'sarman' || breed === 'tekir') {
    px(ctx, 26, 20, 4, 2, p.stripe);
    px(ctx, 28, 24, 4, 2, p.stripe);
  }
  // Patiler
  px(ctx, 13, 29, 6, 4, INK);
  px(ctx, 14, 30, 4, 2, breed === 'siyam' ? p.stripe : '#FFFFFF');
  px(ctx, 24, 29, 6, 4, INK);
  px(ctx, 25, 30, 4, 2, breed === 'siyam' ? p.stripe : '#FFFFFF');

  // Kafa
  px(ctx, 9, 6, 24, 15, INK);
  px(ctx, 10, 7, 22, 13, p.body);
  px(ctx, 10, 18, 22, 2, p.shade);

  // Kulaklar (Scottish Fold kıvrık, diğerleri dik!)
  if (breed === 'scottish') {
    // Kıvrık sevimli kulaklar!
    px(ctx, 8, 6, 6, 5, INK);
    px(ctx, 9, 7, 4, 3, p.shade);
    px(ctx, 28, 6, 6, 5, INK);
    px(ctx, 29, 7, 4, 3, p.shade);
  } else {
    px(ctx, 10, 2, 6, 5, INK);
    px(ctx, 11, 3, 4, 4, breed === 'siyam' ? p.stripe : p.body);
    px(ctx, 12, 4, 2, 2, p.ear);
    px(ctx, 26, 2, 6, 5, INK);
    px(ctx, 27, 3, 4, 4, breed === 'siyam' ? p.stripe : p.body);
    px(ctx, 28, 4, 2, 2, p.ear);
  }

  // Siyam koyu yüz maskesi
  if (p.faceMask) {
    px(ctx, 13, 10, 16, 8, p.faceMask);
  } else if (breed === 'sarman' || breed === 'tekir') {
    // Alın çizgileri
    px(ctx, 19, 7, 1, 3, p.stripe);
    px(ctx, 21, 7, 1, 3, p.stripe);
    px(ctx, 23, 7, 1, 3, p.stripe);
  }

  // Gözler
  if (blink) {
    px(ctx, 14, 13, 4, 1, INK);
    px(ctx, 24, 13, 4, 1, INK);
  } else {
    px(ctx, 14, 11, 4, 4, p.eye);
    px(ctx, 15, 11, 1, 1, '#FFFFFF');
    px(ctx, 24, 11, 4, 4, p.eye);
    px(ctx, 25, 11, 1, 1, '#FFFFFF');
  }

  // Pembe yanaklar & burun
  px(ctx, 12, 15, 3, 2, '#F5A9C4');
  px(ctx, 27, 15, 3, 2, '#F5A9C4');
  px(ctx, 20, 14, 2, 1, '#F5A9C4');
  px(ctx, 19, 16, 4, 1, INK);

  // Boynunda pembe fiyonk
  px(ctx, 17, 19, 8, 4, INK);
  px(ctx, 18, 20, 2, 2, '#F5A9C4');
  px(ctx, 22, 20, 2, 2, '#F5A9C4');
  px(ctx, 20, 20, 2, 2, '#E0759D');
}

export const CatSprite: React.FC<CatSpriteProps> = ({ breed, size = 78, onClick }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let frame = 0;
    const render = () => {
      const c = ref.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      drawCat(ctx, breed, frame);
      frame = (frame + 1) % 24;
    };
    render();
    const id = window.setInterval(render, 450);
    return () => clearInterval(id);
  }, [breed]);

  return (
    <canvas
      ref={ref}
      width={44}
      height={36}
      onClick={onClick}
      style={{
        width: size,
        height: Math.round((size * 36) / 44),
        imageRendering: 'pixelated',
        cursor: onClick ? 'pointer' : 'default',
        display: 'block',
        filter: 'drop-shadow(0 2px 1px rgba(75,58,85,0.22))',
      }}
    />
  );
};
