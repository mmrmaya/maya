import React from 'react';
import iconUrl from '../../public/icon.png';

interface MayaEmblemProps {
  size?: number;
  className?: string;
  title?: string;
}

export const MayaEmblem: React.FC<MayaEmblemProps> = ({
  size = 48,
  className,
  title = "Mim'in Odası",
}) => {
  return (
    <img
      src={iconUrl}
      alt={title}
      title={title}
      className={className}
      draggable={false}
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
        display: 'block',
        flexShrink: 0,
      }}
    />
  );
};
