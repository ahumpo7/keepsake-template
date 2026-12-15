import React, { useMemo } from 'react';

interface Snowflake {
  id: number;
  leftPercent: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
  driftPx: number;
}

export const SnowfallOverlay: React.FC = () => {
  const flakes = useMemo<Snowflake[]>(() => {
    return Array.from({ length: 28 }, (_, i) => {
      // Deterministic pseudo-random spread across screen
      const seed = (i * 37 + 13) % 100;
      return {
        id: i,
        leftPercent: (i * 3.6 + (seed % 5)) % 98,
        sizePx: 4 + (seed % 5),
        durationSec: 9 + (seed % 8),
        delaySec: -((i * 1.7) % 12),
        opacity: 0.45 + ((seed % 4) * 0.12),
        driftPx: ((i % 2 === 0 ? 1 : -1) * (18 + (seed % 24))),
      };
    });
  }, []);

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-[35]"
      aria-hidden="true"
    >
      {flakes.map((f) => (
        <div
          key={f.id}
          className="holiday-snowflake"
          style={
            {
              left: `${f.leftPercent}%`,
              width: `${f.sizePx}px`,
              height: `${f.sizePx}px`,
              opacity: f.opacity,
              animationDuration: `${f.durationSec}s`,
              animationDelay: `${f.delaySec}s`,
              '--snow-drift': `${f.driftPx}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
