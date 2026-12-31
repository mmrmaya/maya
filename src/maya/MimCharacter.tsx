import React from 'react';
import type { Outfit } from '../types/models';
import type { MimAnimState } from '../store/usePlannerStore';

import idleImg from '../../public/sprites/mim_idle.png';
import sleepImg from '../../public/sprites/mim_sleep.png';
import studyImg from '../../public/sprites/mim_study.png';
import cookImg from '../../public/sprites/mim_cook.png';
import sportImg from '../../public/sprites/mim_sport.png';
import celebrateImg from '../../public/sprites/mim_celebrate.png';

interface MimCharacterProps {
  state: MimAnimState;
  outfit?: Outfit;
  height?: number;
  onClick?: (e: React.MouseEvent) => void;
}

const SPRITE_FOR_STATE: Record<MimAnimState, string> = {
  idle: idleImg,
  wake: celebrateImg,
  sleep: sleepImg,
  work: studyImg,
  study: studyImg,
  cook: cookImg,
  sport: sportImg,
  swim: celebrateImg,
  rest: studyImg,
  celebrate: celebrateImg,
};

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

// Dolap'ta seçilen renk temasına göre ince görsel uyum filtresi
function getOutfitFilter(outfit?: Outfit): string {
  if (!outfit) return 'none';
  const filters: string[] = [];
  if (outfit.hairColorId === 'lavender') filters.push('hue-rotate(-25deg)');
  else if (outfit.hairColorId === 'berry') filters.push('hue-rotate(-40deg) saturate(1.12)');
  else if (outfit.hairColorId === 'honey') filters.push('brightness(1.06) saturate(1.08)');
  else if (outfit.hairColorId === 'midnight') filters.push('contrast(1.08) brightness(0.94)');
  return filters.length ? filters.join(' ') : 'none';
}

export const MimCharacter: React.FC<MimCharacterProps> = ({
  state,
  outfit,
  height = 172,
  onClick,
}) => {
  const src = SPRITE_FOR_STATE[state] ?? idleImg;
  const anim = ANIM_CLASS[state] ?? 'mim-anim-breathe';

  return (
    <div
      onClick={onClick}
      className={anim}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        cursor: onClick ? 'pointer' : 'default',
        userSelect: 'none',
      }}
    >
      <img
        src={src}
        alt="Ajan Mim"
        draggable={false}
        style={{
          height,
          width: 'auto',
          imageRendering: 'pixelated',
          filter: `${getOutfitFilter(outfit)} drop-shadow(0 4px 2px rgba(75,58,85,0.22))`,
          display: 'block',
        }}
      />
    </div>
  );
};
