import React, { useMemo } from 'react';

export interface CardBoundingBox {
  id?: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface CorkboardDecorationsProps {
  canvasWidth: number;
  canvasHeight: number;
  isMobile: boolean;
  cards?: CardBoundingBox[];
  showFairyLights?: boolean;
  isHolidayMode?: boolean;
  coupleName?: string;
}

interface EphemeraItem {
  id: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  quote?: string;
  author?: string;
  title?: string;
  sub?: string;
  text?: string;
  flight?: string;
  dest?: string;
  label?: string;
  color?: string;
}

// Check if candidate rectangle overlaps with any card (with safety margin)
function collidesWithCards(
  x: number,
  y: number,
  w: number,
  h: number,
  cards: CardBoundingBox[],
  pad: number = 6
): boolean {
  for (let i = 0; i < cards.length; i++) {
    const c = cards[i];
    if (
      !(
        x + w < c.x - pad ||
        x > c.x + c.width + pad ||
        y + h < c.y - pad ||
        y > c.y + c.height + pad
      )
    ) {
      return true; // Collides with card
    }
  }
  return false;
}

// Check if candidate rectangle overlaps with an already-placed decoration
function collidesWithPlaced(
  x: number,
  y: number,
  w: number,
  h: number,
  placed: EphemeraItem[],
  pad: number = 16
): boolean {
  for (let i = 0; i < placed.length; i++) {
    const p = placed[i];
    if (
      !(
        x + w < p.x - pad ||
        x > p.x + p.w + pad ||
        y + h < p.y - pad ||
        y > p.y + p.h + pad
      )
    ) {
      return true; // Collides with placed decoration
    }
  }
  return false;
}

/**
 * Generates peeking decorations tucked under each card's corners and edges
 * so the area behind cards is never completely empty, creating a natural,
 * layered scrapbook feel!
 */
function generatePeekingEphemera(
  cards: CardBoundingBox[],
  canvasWidth: number,
  canvasHeight: number,
  isMobile: boolean,
  isHolidayMode: boolean = false
): EphemeraItem[] {
  const holidayPeeking = isHolidayMode
    ? [
        { type: 'holiday-wreath', w: 68, h: 68, corner: 'tr', offsetX: -18, offsetY: -22, rot: 10 },
        { type: 'holiday-snowflake', w: 64, h: 64, corner: 'bl', offsetX: -18, offsetY: -18, rot: -12 },
        { type: 'holiday-candy-cane', w: 64, h: 74, corner: 'br', offsetX: -16, offsetY: -20, rot: 8 },
        { type: 'holiday-north-pole-stamp', w: 72, h: 76, corner: 'tl', offsetX: -20, offsetY: -18, rot: -8, label: 'NORTH POLE' },
        { type: 'holiday-gift-tag', w: isMobile ? 140 : 155, h: 78, corner: 'br', offsetX: -32, offsetY: -24, rot: 6, title: 'MERRY & BRIGHT', sub: 'Merry Christmas 🎁' },
      ]
    : [];

  const basePeekingTemplates = [
    {
      type: 'pressed-rose',
      w: 80,
      h: 140,
      corner: 'tr',
      offsetX: -35,
      offsetY: -35,
      rot: 12,
    },
    {
      type: 'ticket-cinema',
      w: isMobile ? 140 : 160,
      h: 75,
      corner: 'bl',
      offsetX: -55,
      offsetY: -45,
      rot: -8,
      title: 'ADMIT TWO',
      sub: 'Couples Row',
    },
    {
      type: 'airmail-stamp',
      w: 82,
      h: 82,
      corner: 'br',
      offsetX: -45,
      offsetY: -35,
      rot: 8,
      label: 'LOVE POST',
    },
    {
      type: 'sticky-note',
      w: isMobile ? 150 : 170,
      h: 100,
      corner: 'tl',
      offsetX: -50,
      offsetY: -30,
      rot: -6,
      text: 'Thinking of you... ♡',
      color: 'bg-[#fef9c3] border-[#fde047] text-stone-800',
    },
    {
      type: 'coffee-stain',
      w: 85,
      h: 85,
      corner: 'tr',
      offsetX: -40,
      offsetY: -40,
      rot: 0,
    },
    {
      type: 'pressed-daisy',
      w: 75,
      h: 135,
      corner: 'br',
      offsetX: -35,
      offsetY: -35,
      rot: -10,
    },
    {
      type: 'heart-doodle',
      w: 90,
      h: 75,
      corner: 'bl',
      offsetX: -45,
      offsetY: -30,
      rot: 6,
      text: 'Us ♡',
    },
    {
      type: 'pressed-lavender',
      w: 70,
      h: 145,
      corner: 'tl',
      offsetX: -30,
      offsetY: -35,
      rot: -12,
    },
    {
      type: 'postage-stamp',
      w: 76,
      h: 84,
      corner: 'tr',
      offsetX: -40,
      offsetY: -35,
      rot: 7,
    },
  ];

  const peekingTemplates = isHolidayMode
    ? basePeekingTemplates.flatMap((t, idx) =>
        idx < holidayPeeking.length ? [holidayPeeking[idx], t] : [t]
      )
    : basePeekingTemplates;

  const peekingItems: EphemeraItem[] = [];

  cards.forEach((c, idx) => {
    const tpl = peekingTemplates[idx % peekingTemplates.length];
    let x = c.x;
    let y = c.y;

    if (tpl.corner === 'tr') {
      x = c.x + c.width + tpl.offsetX;
      y = c.y + tpl.offsetY;
    } else if (tpl.corner === 'bl') {
      x = c.x + tpl.offsetX;
      y = c.y + c.height + tpl.offsetY;
    } else if (tpl.corner === 'br') {
      x = c.x + c.width + tpl.offsetX;
      y = c.y + c.height + tpl.offsetY;
    } else {
      // tl
      x = c.x + tpl.offsetX;
      y = c.y + tpl.offsetY;
    }

    // Keep clamped inside canvas margins
    x = Math.max(12, Math.min(x, canvasWidth - tpl.w - 12));
    y = Math.max(20, Math.min(y, canvasHeight - tpl.h - 20));

    peekingItems.push({
      ...tpl,
      x,
      y,
      rotation: tpl.rot,
      id: `peek-${c.id || idx}`,
    });
  });

  return peekingItems;
}

/**
 * Intelligent open-space detection and gravitation engine:
 * Detects where the cards are located on the corkboard and dynamically
 * places romantic ephemera into the true negative space (open channels,
 * side gutters, staggered gaps, and empty rows) with ZERO card occlusion!
 */
function generateOpenSpaceEphemera(
  cards: CardBoundingBox[],
  canvasWidth: number,
  canvasHeight: number,
  isMobile: boolean,
  isHolidayMode: boolean = false,
  coupleName?: string
): EphemeraItem[] {
  const holidayWideTemplates = isHolidayMode
    ? [
        {
          type: 'holiday-gift-tag',
          w: isMobile ? 160 : 180,
          h: isMobile ? 84 : 92,
          title: `TO: ${(coupleName || 'US').toUpperCase()}`,
          sub: `Merry Christmas ${new Date().getFullYear()} 🎁`,
        },
        {
          type: 'sticky-note',
          w: isMobile ? 165 : 180,
          h: isMobile ? 100 : 110,
          text: 'Hot cocoa, cozy blankets & Christmas lights with you ☕🎄',
          color: 'bg-[#fef2f2] border-[#fca5a5] text-red-950',
        },
        {
          type: 'holiday-gift-tag',
          w: isMobile ? 160 : 180,
          h: isMobile ? 84 : 92,
          title: 'WINTER BUCKET LIST',
          sub: 'Holiday Movies & Snowflakes ❄️',
        },
        {
          type: 'sticky-note',
          w: isMobile ? 165 : 180,
          h: isMobile ? 100 : 110,
          text: 'All I want for Christmas is more memories with you ❤️✨',
          color: 'bg-[#ecfdf5] border-[#86efac] text-emerald-950',
        },
      ]
    : [];

  const wideTemplates = [
    ...holidayWideTemplates,
    {
      type: 'kraft-quote',
      w: isMobile ? 185 : 205,
      h: isMobile ? 105 : 115,
      quote: 'Every love story is beautiful, but ours is my favorite. ❤️',
      author: '— S + A',
      color: 'bg-[#f7eedf] border-[#e2d5c0] text-stone-800',
    },
    {
      type: 'ticket-cinema',
      w: isMobile ? 150 : 165,
      h: isMobile ? 70 : 75,
      title: 'ADMIT TWO',
      sub: 'Couples Row • Forever',
    },
    {
      type: 'boarding-pass',
      w: isMobile ? 185 : 210,
      h: isMobile ? 80 : 88,
      flight: 'PASSENGER: US',
      dest: 'DESTINATION: FOREVER',
    },
    {
      type: 'sticky-note',
      w: isMobile ? 165 : 180,
      h: isMobile ? 100 : 110,
      text: 'With you, even a late-night grocery run is an adventure. 🛒✨',
      color: 'bg-[#fef9c3] border-[#fde047] text-stone-800',
    },
    {
      type: 'kraft-quote',
      w: isMobile ? 185 : 205,
      h: isMobile ? 105 : 115,
      quote: 'You will forever be my always. ✨',
      author: '— Forever & Always',
      color: 'bg-[#fff1f2] border-[#fecdd3] text-stone-800',
    },
    {
      type: 'ticket-cinema',
      w: isMobile ? 150 : 165,
      h: isMobile ? 70 : 75,
      title: 'BOARDWALK PASS',
      sub: 'Ferris Wheel • Endless Rides',
    },
    {
      type: 'sticky-note',
      w: isMobile ? 165 : 180,
      h: isMobile ? 100 : 110,
      text: 'Remember: I loved you yesterday, I love you still, always have, always will. 💖',
      color: 'bg-[#f0fdf4] border-[#bbf7d0] text-stone-800',
    },
    {
      type: 'kraft-quote',
      w: isMobile ? 185 : 205,
      h: isMobile ? 105 : 115,
      quote: 'You make every ordinary moment feel magical. 💫',
      author: '— S + A',
      color: 'bg-[#fefce8] border-[#fef08a] text-stone-800',
    },
    {
      type: 'boarding-pass',
      w: isMobile ? 185 : 210,
      h: isMobile ? 80 : 88,
      flight: 'PASSPORT ENTRY',
      dest: 'ADMITTED: LOVE OF A LIFETIME',
    },
    {
      type: 'sticky-note',
      w: isMobile ? 165 : 180,
      h: isMobile ? 100 : 110,
      text: "Together is my favorite place to be. ☕🏡",
      color: 'bg-[#fdf4ff] border-[#f5d0fe] text-stone-800',
    },
  ];

  const holidayNarrowTemplates = isHolidayMode
    ? [
        { type: 'holiday-wreath', w: 64, h: 64 },
        { type: 'holiday-snowflake', w: 60, h: 60 },
        { type: 'holiday-north-pole-stamp', w: 68, h: 72, label: 'NORTH POLE' },
        { type: 'holiday-candy-cane', w: 60, h: 72 },
      ]
    : [];

  const baseNarrowTemplates = [
    { type: 'pressed-rose', w: 80, h: 145 },
    { type: 'pressed-fern', w: 80, h: 140 },
    { type: 'photostrip', w: 82, h: 170 },
    { type: 'heart-doodle', w: 90, h: 75, text: 'Us ♡' },
    { type: 'airmail-stamp', w: 85, h: 80, label: 'LOVE AIR MAIL' },
    { type: 'coffee-stain', w: 85, h: 85 },
    { type: 'pressed-daisy', w: 75, h: 135 },
    { type: 'pressed-lavender', w: 70, h: 145 },
    { type: 'postage-stamp', w: 76, h: 84, label: 'SWEETHEART' },
    { type: 'heart-doodle', w: 95, h: 75, text: 'Forever ♡' },
  ];

  // Interleave holiday items evenly so they don't cluster at the top
  const narrowTemplates = isHolidayMode
    ? baseNarrowTemplates.flatMap((t, idx) =>
        idx < holidayNarrowTemplates.length ? [t, holidayNarrowTemplates[idx]] : [t]
      )
    : baseNarrowTemplates;

  const placed: EphemeraItem[] = [];
  const sliceHeight = isMobile ? 130 : 115;
  const numSlices = Math.max(1, Math.floor((canvasHeight - 60) / sliceHeight));
  const maxPerSlice = isMobile ? 2 : 3;

  let wideIdx = 0;
  let narrowIdx = 0;

  for (let s = 0; s < numSlices; s++) {
    const sliceYStart = 40 + s * sliceHeight;
    const sliceYEnd = sliceYStart + sliceHeight;
    let placedInSlice = 0;

    // Build responsive candidate X zones:
    // Include true inter-column gutters (between 320px/260px cards) so items scatter evenly top-to-bottom
    const candidateXPositions: number[] = [];
    if (isMobile) {
      if (s % 2 === 0) {
        candidateXPositions.push(296, 610, 12, 330, 650);
      } else {
        candidateXPositions.push(610, 296, 12, 650, 330);
      }
    } else {
      if (s % 2 === 0) {
        candidateXPositions.push(342, 702, 1062, 14, 380, 760);
      } else {
        candidateXPositions.push(702, 342, 14, 1062, 760, 380);
      }
    }

    // Also append full horizontal scan candidates to catch open rows or scattered voids
    for (let x = 16; x < canvasWidth - 85; x += 35) {
      if (!candidateXPositions.includes(x)) {
        candidateXPositions.push(x);
      }
    }

    for (const baseX of candidateXPositions) {
      if (placedInSlice >= maxPerSlice) break;

      for (let y = sliceYStart; y < sliceYEnd; y += 22) {
        if (placedInSlice >= maxPerSlice) break;

        // 1. Try a wide template (for open rows, missing columns, or large gaps)
        const wideTpl = wideTemplates[wideIdx % wideTemplates.length];
        if (
          baseX >= 12 &&
          baseX + wideTpl.w <= canvasWidth - 12 &&
          y + wideTpl.h <= canvasHeight - 20
        ) {
          if (
            !collidesWithCards(baseX, y, wideTpl.w, wideTpl.h, cards, 8) &&
            !collidesWithPlaced(baseX, y, wideTpl.w, wideTpl.h, placed, 18)
          ) {
            const rotation = ((placed.length * 37) % 9) - 4.5;
            placed.push({
              ...wideTpl,
              x: baseX,
              y,
              rotation,
              id: `ephemera-${placed.length}`,
            });
            wideIdx++;
            placedInSlice++;
            break;
          }
        }

        // 2. If wide item cannot fit (e.g. inside an inter-column channel), try narrow template!
        const narrowTpl = narrowTemplates[narrowIdx % narrowTemplates.length];
        if (
          baseX >= 12 &&
          baseX + narrowTpl.w <= canvasWidth - 12 &&
          y + narrowTpl.h <= canvasHeight - 20
        ) {
          if (
            !collidesWithCards(baseX, y, narrowTpl.w, narrowTpl.h, cards, 6) &&
            !collidesWithPlaced(baseX, y, narrowTpl.w, narrowTpl.h, placed, 16)
          ) {
            const rotation = ((placed.length * 41) % 9) - 4.5;
            placed.push({
              ...narrowTpl,
              x: baseX,
              y,
              rotation,
              id: `ephemera-${placed.length}`,
            });
            narrowIdx++;
            placedInSlice++;
            break;
          }
        }
      }
    }
  }

  // Organic, pseudo-random full-board scatter across channels, margins & open spaces
  const seededRand = (seed: number) => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  const channelIcons = isHolidayMode
    ? ['❄️', '🎄', '🎁', '🍬', '⭐', '🔔', '🎅', '🦌', '🧦', '🍪', '✨']
    : ['✨', '🌸', '💖', '🌿', '⭐', '🦋'];

  const scatterCount = Math.max(24, Math.floor((canvasHeight / 110) * (isMobile ? 2.5 : 4)));
  let iconIdx = 0;

  for (let i = 0; i < scatterCount * 3 && iconIdx < scatterCount; i++) {
    const r1 = seededRand(i * 3 + 1);
    const r2 = seededRand(i * 3 + 2);
    const r3 = seededRand(i * 3 + 3);
    const r4 = seededRand(i * 3 + 4);

    const size = Math.round(46 + r3 * 16); // 46px to 62px (larger, varied sizes)
    const rx = Math.round(6 + r1 * Math.max(40, canvasWidth - size - 12));
    const ry = Math.round(75 + r2 * Math.max(100, canvasHeight - size - 95));

    if (
      !collidesWithCards(rx, ry, size, size, cards, 2) &&
      !collidesWithPlaced(rx, ry, size, size, placed, 14)
    ) {
      placed.push({
        id: `channel-${placed.length}`,
        type: 'channel-accent',
        x: rx,
        y: ry,
        w: size,
        h: size,
        rotation: Math.round((r4 - 0.5) * 44), // -22deg to +22deg organic tilt
        text: channelIcons[iconIdx % channelIcons.length],
        label: r3 > 0.45 ? 'sticker' : 'bare',
      });
      iconIdx++;
    }
  }

  return placed;
}

export const CorkboardDecorations: React.FC<CorkboardDecorationsProps> = ({
  canvasWidth,
  canvasHeight,
  isMobile,
  cards = [],
  showFairyLights = true,
  isHolidayMode = false,
  coupleName,
}) => {
  // Generate fairy light bulb nodes along the top width of the board
  const bulbCount = isMobile ? 12 : 22;
  const segmentWidth = canvasWidth / bulbCount;

  // Calculate SVG catenary path for the string light wire
  let wirePath = `M 0,8`;
  for (let i = 0; i < bulbCount; i++) {
    const startX = i * segmentWidth;
    const midX = startX + segmentWidth / 2;
    const endX = (i + 1) * segmentWidth;
    // Sag depth for realistic gravity drape
    const sagY = i % 2 === 0 ? 28 : 22;
    wirePath += ` Q ${midX},${sagY} ${endX},${8 + (i % 2 === 0 ? 2 : 0)}`;
  }

  // Combine peeking under-card ephemera AND open-space gravitating ephemera
  const allDecorations = useMemo(() => {
    const peekingItems = generatePeekingEphemera(cards, canvasWidth, canvasHeight, isMobile, isHolidayMode);
    const openItems = generateOpenSpaceEphemera(cards, canvasWidth, canvasHeight, isMobile, isHolidayMode, coupleName);
    return [...peekingItems, ...openItems];
  }, [cards, canvasWidth, canvasHeight, isMobile, isHolidayMode, coupleName]);

  return (
    <div className="absolute inset-0 pointer-events-none select-none z-[2] overflow-visible">
      {/* =========================================================================
          1. COZY STRING LIGHTS (DRAPED ACROSS THE TOP RIM OF THE CORKBOARD)
      ========================================================================= */}
      {showFairyLights && (
        <div
          className="absolute top-0 left-0 w-full pointer-events-none z-[15]"
          style={{ height: '70px' }}
        >
          {/* SVG Draped Cable Wire */}
          <svg
            className="w-full h-12 overflow-visible"
            viewBox={`0 0 ${canvasWidth} 40`}
            preserveAspectRatio="none"
          >
            {/* Wire soft drop shadow */}
            <path
              d={wirePath}
              stroke="rgba(0, 0, 0, 0.15)"
              strokeWidth="2.5"
              fill="none"
              transform="translate(0, 1.5)"
            />
            {/* Dark pine-green (holiday) or charcoal twisted wire */}
            <path
              d={wirePath}
              stroke={isHolidayMode ? '#14532d' : '#2d3748'}
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          </svg>

          {/* Individual Glowing Light Bulbs */}
          {Array.from({ length: bulbCount }).map((_, i) => {
            const posX = i * segmentWidth + segmentWidth / 2;
            const sagDepth = i % 2 === 0 ? 27 : 21;
            const animClass =
              i % 3 === 0
                ? 'fairy-bulb'
                : i % 3 === 1
                ? 'fairy-bulb-alt'
                : 'fairy-bulb-slow';

            const christmasColors = [
              {
                halo: 'bg-red-500/45',
                bulb: 'from-red-200 via-red-500 to-red-600 border-red-200/70',
                shadow: '0 0 12px rgba(239, 68, 68, 0.9), 0 0 22px rgba(239, 68, 68, 0.45)',
              },
              {
                halo: 'bg-emerald-400/45',
                bulb: 'from-emerald-100 via-emerald-400 to-emerald-600 border-emerald-200/70',
                shadow: '0 0 12px rgba(34, 197, 94, 0.9), 0 0 22px rgba(34, 197, 94, 0.45)',
              },
              {
                halo: 'bg-amber-400/45',
                bulb: 'from-amber-100 via-amber-300 to-amber-500 border-amber-200/70',
                shadow: '0 0 12px rgba(250, 204, 21, 0.9), 0 0 22px rgba(250, 204, 21, 0.45)',
              },
              {
                halo: 'bg-sky-400/45',
                bulb: 'from-sky-100 via-sky-400 to-blue-600 border-sky-200/70',
                shadow: '0 0 12px rgba(56, 189, 248, 0.9), 0 0 22px rgba(56, 189, 248, 0.45)',
              },
              {
                halo: 'bg-pink-400/45',
                bulb: 'from-pink-100 via-pink-400 to-rose-600 border-pink-200/70',
                shadow: '0 0 12px rgba(244, 114, 182, 0.9), 0 0 22px rgba(244, 114, 182, 0.45)',
              },
            ];
            const holidayPalette = christmasColors[i % christmasColors.length];

            return (
              <div
                key={i}
                className="absolute"
                style={{
                  left: `${posX}px`,
                  top: `${sagDepth}px`,
                  transform: 'translate(-50%, 0)',
                }}
              >
                {/* Tiny Socket */}
                <div
                  className={`w-2 h-1.5 mx-auto rounded-t-xs border-b ${
                    isHolidayMode
                      ? 'bg-emerald-900 border-emerald-950'
                      : 'bg-[#854d0e] border-[#713f12]'
                  }`}
                />

                {/* Glowing Light Bulb with Radial Halo */}
                <div className="relative flex items-center justify-center">
                  {/* Outer Glow Halo */}
                  <div
                    className={`absolute -inset-2.5 rounded-full blur-md pointer-events-none ${
                      isHolidayMode ? holidayPalette.halo : 'bg-amber-400/40'
                    } ${animClass}`}
                  />
                  {/* Teardrop Glass Bulb */}
                  <div
                    className={`w-3.5 h-4.5 rounded-b-full rounded-t-xs bg-gradient-to-b shadow-xs border ${
                      isHolidayMode
                        ? holidayPalette.bulb
                        : 'from-amber-100 via-amber-300 to-amber-400 border-amber-200/70'
                    } ${animClass}`}
                    style={{
                      boxShadow: isHolidayMode
                        ? holidayPalette.shadow
                        : '0 0 10px rgba(251, 191, 36, 0.9), 0 0 20px rgba(245, 158, 11, 0.4)',
                    }}
                  >
                    {/* Glowing filament core */}
                    <div className="w-1 h-2 bg-white/90 rounded-full mx-auto mt-1 blur-[0.5px]" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =========================================================================
          2. ROMANTIC SCRAPBOOK EPHEMERA (PEEKING + OPEN SPACE GRAVITATING)
      ========================================================================= */}
      {allDecorations.map((item) => {
        switch (item.type) {
          // A. Vintage Kraft Paper Quote Note
          case 'kraft-quote':
            return (
              <div
                key={item.id}
                className={`absolute w-44 sm:w-52 p-3 rounded-lg border shadow-sm ${item.color} select-none`}
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                {/* Brass Thumbtack */}
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-rose-400 to-rose-700 shadow-sm border border-rose-300">
                  <div className="w-1 h-1 bg-white/70 rounded-full m-0.5" />
                </div>
                <p className="font-handwriting text-sm sm:text-base leading-snug font-bold">
                  "{item.quote}"
                </p>
                <p className="text-right font-handwriting text-xs text-stone-500 mt-1">
                  {item.author}
                </p>
              </div>
            );

          // B. Cinema / Couples Row Ticket Stub
          case 'ticket-cinema':
            return (
              <div
                key={item.id}
                className="absolute w-36 sm:w-44 bg-[#fef2f2] border-2 border-dashed border-rose-300 p-2 sm:p-2.5 rounded-lg shadow-xs flex items-center justify-between select-none"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                {/* Washi Tape Holding Ticket */}
                <div className="washi-tape washi-sage -top-2.5 left-1/2 -translate-x-1/2 scale-75 opacity-75" />
                <div className="border-r border-rose-200 pr-2">
                  <div className="font-mono text-[9px] font-bold text-rose-400 tracking-widest uppercase">
                    PASS
                  </div>
                  <div className="text-sm">🎟️</div>
                </div>
                <div className="pl-2 flex-1">
                  <div className="font-serif font-black text-xs text-rose-900 leading-none">
                    {item.title}
                  </div>
                  <div className="text-[10px] font-sans font-semibold text-rose-600 mt-0.5 leading-tight">
                    {item.sub}
                  </div>
                </div>
              </div>
            );

          // C. Pastel Sticky Note
          case 'sticky-note':
            return (
              <div
                key={item.id}
                className={`absolute w-40 sm:w-48 p-2.5 sm:p-3 rounded-lg border shadow-xs ${item.color} select-none`}
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                {/* Gold Pushpin */}
                <div className="absolute -top-2 left-4 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 shadow-sm border border-yellow-200">
                  <div className="w-1 h-1 bg-white/80 rounded-full m-0.5" />
                </div>
                <p className="font-handwriting text-xs sm:text-sm font-bold leading-relaxed pt-1">
                  {item.text}
                </p>
              </div>
            );

          // D. Pressed Botanical Dried Rose
          case 'pressed-rose':
            return (
              <div
                key={item.id}
                className="absolute flex items-center justify-center filter drop-shadow-xs opacity-85 select-none"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                <div className="washi-tape washi-rose -top-2 left-1/2 -translate-x-1/2 scale-75 opacity-80" />
                <div className="text-3xl sm:text-4xl select-none pt-2">🌹</div>
              </div>
            );

          // E. Pressed Botanical Fern / Leaf
          case 'pressed-fern':
            return (
              <div
                key={item.id}
                className="absolute flex items-center justify-center filter drop-shadow-xs opacity-85 select-none"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                <div className="washi-tape washi-kraft -top-2 left-1/2 -translate-x-1/2 scale-75 opacity-75" />
                <div className="text-3xl sm:text-4xl select-none pt-2">🌿</div>
              </div>
            );

          // F. Pressed Botanical Daisy
          case 'pressed-daisy':
            return (
              <div
                key={item.id}
                className="absolute flex items-center justify-center filter drop-shadow-xs opacity-90 select-none"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                <div className="washi-tape washi-sage -top-2 left-1/2 -translate-x-1/2 scale-75 opacity-80" />
                <div className="text-3xl sm:text-4xl select-none pt-2">🌼</div>
              </div>
            );

          // G. Pressed Botanical Lavender
          case 'pressed-lavender':
            return (
              <div
                key={item.id}
                className="absolute flex items-center justify-center filter drop-shadow-xs opacity-90 select-none"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                <div className="washi-tape washi-rose -top-2 left-1/2 -translate-x-1/2 scale-75 opacity-80" />
                <div className="text-3xl sm:text-4xl select-none pt-2">🪻</div>
              </div>
            );

          // H. Photobooth Strip
          case 'photostrip':
            return (
              <div
                key={item.id}
                className="absolute bg-stone-900 border border-stone-700 p-1.5 pb-2 rounded-xs shadow-md select-none opacity-90"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                  width: '80px',
                }}
              >
                <div className="washi-tape washi-kraft -top-2 left-1/2 -translate-x-1/2 scale-75 opacity-80" />
                <div className="space-y-1.5 pt-1">
                  <div className="w-full h-11 bg-stone-800 rounded-2xs overflow-hidden flex items-center justify-center text-lg">
                    🌅
                  </div>
                  <div className="w-full h-11 bg-stone-800 rounded-2xs overflow-hidden flex items-center justify-center text-lg">
                    ☕
                  </div>
                  <div className="w-full h-11 bg-stone-800 rounded-2xs overflow-hidden flex items-center justify-center text-lg">
                    💖
                  </div>
                </div>
                <div className="font-handwriting text-[9px] text-stone-300 text-center pt-1 tracking-wider">
                  S + A • Always
                </div>
              </div>
            );

          // I. Airmail Vintage Postmark Stamp
          case 'airmail-stamp':
            return (
              <div
                key={item.id}
                className="absolute border-2 border-rose-300/80 rounded-full p-2 text-center text-rose-400/90 font-mono text-[9px] font-bold tracking-widest uppercase opacity-75 select-none"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                  width: '82px',
                  height: '82px',
                  boxShadow: 'inset 0 0 0 2px rgba(244, 63, 94, 0.2)',
                }}
              >
                <div className="border border-dashed border-rose-300 rounded-full w-full h-full flex flex-col items-center justify-center leading-none">
                  <span>AIR MAIL</span>
                  <span className="text-xs my-0.5">✈️</span>
                  <span>LOVE • 1926</span>
                </div>
              </div>
            );

          // J. Hand-drawn Sketched Couple Heart
          case 'heart-doodle':
            return (
              <div
                key={item.id}
                className="absolute font-handwriting font-bold text-rose-500/85 text-lg sm:text-2xl flex items-center gap-1 select-none opacity-85"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                <span className="text-rose-400 text-2xl sm:text-3xl">♡</span>
                <span className="tracking-widest underline decoration-wavy decoration-rose-300">
                  {item.text}
                </span>
                <span className="text-rose-400 text-2xl sm:text-3xl">♡</span>
              </div>
            );

          // K. Boarding Pass / Road Trip Pass
          case 'boarding-pass':
            return (
              <div
                key={item.id}
                className="absolute w-44 sm:w-52 bg-[#fafaf9] border border-stone-300 rounded-md p-2 shadow-2xs font-mono text-[10px] text-stone-700 opacity-90 select-none"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                <div className="washi-tape washi-dots -top-2 left-6 scale-75 opacity-70" />
                <div className="flex items-center justify-between border-b border-stone-200 pb-1 font-bold text-stone-900">
                  <span>BOARDING PASS</span>
                  <span>SEAT 1A & 1B</span>
                </div>
                <div className="pt-1 leading-tight font-sans text-[11px] font-semibold text-rose-700">
                  {item.flight}
                </div>
                <div className="font-sans text-[10px] text-stone-500">
                  {item.dest}
                </div>
              </div>
            );

          // L. Vintage Postage Stamp
          case 'postage-stamp':
            return (
              <div
                key={item.id}
                className="absolute bg-white border border-stone-300 p-1.5 rounded-xs shadow-2xs select-none opacity-85"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                  width: '76px',
                  height: '84px',
                }}
              >
                <div className="border border-dashed border-rose-300 w-full h-full p-1 flex flex-col items-center justify-between text-center">
                  <div className="font-mono text-[8px] font-bold text-rose-400">
                    USA • 25¢
                  </div>
                  <div className="text-xl">🦢</div>
                  <div className="font-serif text-[9px] font-bold text-stone-700">
                    FOREVER
                  </div>
                </div>
              </div>
            );

          // M. Vintage Coffee Mug Stain Ring
          case 'coffee-stain':
            return (
              <div
                key={item.id}
                className="absolute rounded-full border-2 border-amber-800/20 opacity-30 pointer-events-none select-none"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  width: '85px',
                  height: '85px',
                  boxShadow: 'inset 0 0 10px rgba(120, 53, 15, 0.15)',
                }}
              />
            );

          // N. Holiday Gift Tag (2026 Winter Mode)
          case 'holiday-gift-tag':
            return (
              <div
                key={item.id}
                className="absolute w-40 sm:w-44 bg-[#fdfbf7] border-2 border-red-300 rounded-xl p-2.5 shadow-sm select-none"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-red-500 to-red-700 border border-red-300 shadow-xs" />
                <div className="border border-dashed border-emerald-400/70 rounded-lg p-1.5 text-center">
                  <div className="font-mono text-[9px] font-bold text-emerald-700 tracking-wider uppercase">
                    {item.title}
                  </div>
                  <div className="font-handwriting text-xs sm:text-sm font-bold text-red-700 mt-0.5 leading-tight">
                    {item.sub}
                  </div>
                </div>
              </div>
            );

          // O. Holiday Wreath Pin
          case 'holiday-wreath':
            return (
              <div
                key={item.id}
                className="absolute flex items-center justify-center rounded-full bg-emerald-50/90 border-2 border-emerald-300 shadow-sm select-none"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  width: '84px',
                  height: '84px',
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                <span className="text-4xl drop-shadow-xs">🎄</span>
              </div>
            );

          // P. Paper Snowflake Cutout
          case 'holiday-snowflake':
            return (
              <div
                key={item.id}
                className="absolute flex items-center justify-center rounded-full bg-sky-50/90 border border-sky-200 shadow-2xs select-none"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  width: '76px',
                  height: '76px',
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                <span className="text-4xl">❄️</span>
              </div>
            );

          // Q. North Pole Express Stamp
          case 'holiday-north-pole-stamp':
            return (
              <div
                key={item.id}
                className="absolute bg-white border border-red-300 p-1.5 rounded-xs shadow-2xs select-none opacity-90"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  width: '82px',
                  height: '86px',
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                <div className="border border-dashed border-emerald-500 w-full h-full p-1 flex flex-col items-center justify-between text-center">
                  <div className="font-mono text-[8px] font-bold text-red-600">DEC • 2026</div>
                  <div className="text-xl">🎅</div>
                  <div className="font-serif text-[8px] font-bold text-emerald-800">{item.label}</div>
                </div>
              </div>
            );

          // R. Candy Cane Sticker
          case 'holiday-candy-cane':
            return (
              <div
                key={item.id}
                className="absolute flex flex-col items-center justify-center bg-white/90 border border-red-200 rounded-2xl shadow-2xs select-none p-2"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  width: '74px',
                  height: '86px',
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                <span className="text-3xl">🍬</span>
                <span className="font-handwriting text-[11px] font-bold text-red-700 mt-0.5">Cozy</span>
              </div>
            );

          // S. Randomly Scattered Holiday / Scrapbook Accent
          case 'channel-accent':
            return (
              <div
                key={item.id}
                className={`absolute flex items-center justify-center select-none ${
                  item.label === 'sticker'
                    ? 'rounded-full bg-white/90 border border-stone-200/80 shadow-xs'
                    : 'drop-shadow-sm'
                }`}
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  width: `${item.w}px`,
                  height: `${item.h}px`,
                  transform: `rotate(${item.rotation}deg)`,
                }}
              >
                <span className={item.w >= 54 ? 'text-3xl leading-none' : 'text-2xl leading-none'}>
                  {item.text}
                </span>
              </div>
            );

          default:
            return null;
        }
      })}

      {/* Scattered hand-drawn sparkles & stars (or winter snowflakes evenly across the entire board!) */}
      {isHolidayMode ? (
        <>
          <div className="absolute top-[8%] left-[4%] text-sky-400/60 text-lg select-none">❄️</div>
          <div className="absolute top-[16%] right-[5%] text-red-400/55 text-xl select-none">🎄</div>
          <div className="absolute top-[28%] left-[48%] text-sky-400/55 text-base select-none">❄️</div>
          <div className="absolute top-[38%] right-[6%] text-emerald-500/55 text-lg select-none">🎁</div>
          <div className="absolute top-[48%] left-[5%] text-amber-400/60 text-lg select-none">⭐</div>
          <div className="absolute top-[58%] left-[52%] text-sky-400/55 text-xl select-none">❄️</div>
          <div className="absolute top-[68%] right-[4%] text-red-400/55 text-lg select-none">🍬</div>
          <div className="absolute top-[78%] left-[6%] text-emerald-500/55 text-xl select-none">🎄</div>
          <div className="absolute top-[88%] right-[7%] text-sky-400/60 text-lg select-none">❄️</div>
          <div className="absolute top-[94%] left-[46%] text-amber-400/60 text-lg select-none">✨</div>
        </>
      ) : (
        <>
          <div className="absolute top-[10%] left-[4%] text-amber-300/40 text-lg select-none">✦</div>
          <div className="absolute top-[28%] right-[5%] text-rose-300/40 text-xl select-none">✧</div>
          <div className="absolute top-[48%] left-[5%] text-amber-300/35 text-base select-none">⋆</div>
          <div className="absolute top-[68%] right-[5%] text-rose-300/40 text-lg select-none">✦</div>
          <div className="absolute top-[88%] left-[6%] text-amber-300/35 text-xl select-none">✧</div>
        </>
      )}
    </div>
  );
};
