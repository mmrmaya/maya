import React, { useEffect, useState } from 'react';
import { usePlannerStore } from '../store/usePlannerStore';

const COLORS = ['#F5A9C4', '#C9B6E8', '#AFD4F0', '#B8E2C8', '#F9E2A0', '#F9C6A8'];

export const ConfettiBurst: React.FC = () => {
  const confettiTick = usePlannerStore((s) => s.confettiTick);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (confettiTick === 0) return;
    setVisible(true);
    const t = window.setTimeout(() => setVisible(false), 3200);
    return () => clearTimeout(t);
  }, [confettiTick]);

  if (!visible) return null;

  const pieces = Array.from({ length: 36 }, (_, i) => ({
    id: i,
    left: `${(i * 2.8) % 100}%`,
    color: COLORS[i % COLORS.length],
    delay: `${(i % 7) * 0.12}s`,
    size: 8 + (i % 4) * 3,
  }));

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 200,
      }}
    >
      <style>{`
        @keyframes mimConfettiFall {
          0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(105vh) rotate(520deg); opacity: 0.2; }
        }
      `}</style>
      {pieces.map((p) => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            top: -16,
            left: p.left,
            width: p.size,
            height: p.size,
            background: p.color,
            border: '1.5px solid #4B3A55',
            borderRadius: 2,
            animation: `mimConfettiFall 2.6s ease-in ${p.delay} forwards`,
          }}
        />
      ))}
    </div>
  );
};
