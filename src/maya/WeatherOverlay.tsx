import React from 'react';

export type WeatherEffect = 'none' | 'rain' | 'sakura' | 'snow' | 'sparkles';

interface WeatherOverlayProps {
  effect: WeatherEffect;
}

export const WeatherOverlay: React.FC<WeatherOverlayProps> = ({ effect }) => {
  if (effect === 'none') return null;

  const items = Array.from({ length: 10 }, (_, i) => ({
    id: i,
    left: `${(i * 9.8 + 3) % 96}%`,
    delay: `${(i % 5) * 0.6}s`,
    duration:
      effect === 'rain'
        ? `${1.2 + (i % 3) * 0.25}s`
        : `${4.8 + (i % 4) * 0.9}s`,
    size: effect === 'rain' ? 2 : 7 + (i % 2) * 3,
  }));

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 8,
      }}
    >
      <style>{`
        @keyframes wxRain {
          0% { transform: translateY(-20px) translateX(0); opacity: 0.85; }
          100% { transform: translateY(420px) translateX(-16px); opacity: 0.25; }
        }
        @keyframes wxDrift {
          0% { transform: translateY(-16px) translateX(0) rotate(0deg); opacity: 0.95; }
          50% { transform: translateY(190px) translateX(18px) rotate(140deg); opacity: 0.9; }
          100% { transform: translateY(420px) translateX(-10px) rotate(280deg); opacity: 0.2; }
        }
        @keyframes wxTwinkle {
          0%, 100% { transform: scale(0.7); opacity: 0.3; }
          50% { transform: scale(1.25); opacity: 1; }
        }
      `}</style>

      {items.map((p) => {
        if (effect === 'rain') {
          return (
            <div
              key={p.id}
              style={{
                position: 'absolute',
                top: -16,
                left: p.left,
                width: 2,
                height: 14,
                background: 'rgba(130, 185, 235, 0.85)',
                borderRadius: 2,
                animation: `wxRain ${p.duration} linear ${p.delay} infinite`,
              }}
            />
          );
        }

        if (effect === 'sakura') {
          return (
            <div
              key={p.id}
              style={{
                position: 'absolute',
                top: -14,
                left: p.left,
                width: p.size,
                height: p.size * 0.75,
                background: '#F7B2CD',
                border: '1px solid #D97A9E',
                borderRadius: '60% 20% 60% 20%',
                animation: `wxDrift ${p.duration} ease-in-out ${p.delay} infinite`,
              }}
            />
          );
        }

        if (effect === 'snow') {
          return (
            <div
              key={p.id}
              style={{
                position: 'absolute',
                top: -14,
                left: p.left,
                width: p.size * 0.8,
                height: p.size * 0.8,
                background: '#FFFFFF',
                border: '1px solid #C8E2F7',
                borderRadius: 2,
                animation: `wxDrift ${p.duration} linear ${p.delay} infinite`,
              }}
            />
          );
        }

        return (
          <div
            key={p.id}
            style={{
              position: 'absolute',
              top: `${(p.id * 17) % 85}%`,
              left: p.left,
              color: p.id % 2 === 0 ? '#F9E2A0' : '#F5A9C4',
              fontSize: 12 + (p.id % 3) * 3,
              textShadow: '0 0 3px #4B3A55',
              animation: `wxTwinkle ${1.6 + (p.id % 4) * 0.4}s ease-in-out ${p.delay} infinite`,
            }}
          >
            ✦
          </div>
        );
      })}
    </div>
  );
};
