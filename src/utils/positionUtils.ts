import type { Memory } from '../types';

/**
 * Calculates the exact canonical grid slot positions for a memory card at a given index.
 * - Desktop: 3-column layout (card width = 320, card height = 440)
 * - Mobile: 2-column layout (card width = 280, card height = 420)
 * Both layouts maintain the exact same chronological / canonical sequence across all devices!
 */
export function getCanonicalSlotPositions(index: number) {
  // Desktop 3-column layout
  const deskCol = index % 3;
  const deskRow = Math.floor(index / 3);
  const desktopPosition = {
    x: 24 + deskCol * 430,
    y: 24 + deskRow * 440 + (deskCol === 1 ? 24 : deskCol === 2 ? 12 : 0),
    rotation: Math.round(((deskCol - 1) * 2.2) * 10) / 10,
  };

  // Mobile 2-column layout
  const mobCol = index % 2;
  const mobRow = Math.floor(index / 2);
  const mobilePosition = {
    x: mobCol === 0 ? 16 : 395,
    y: 20 + mobRow * 435 + (mobCol === 1 ? 26 : 0),
    rotation: Math.round((mobCol === 0 ? -2.2 : 2.2) * 10) / 10,
  };

  return { desktopPosition, mobilePosition };
}

/**
 * Calculates the device-aware effective position of a polaroid card.
 * Keeps desktop and mobile in 100% synchronized order.
 */
export function getEffectiveCardPosition(
  memory: Memory,
  isMobile: boolean,
  defaultPosition?: { x: number; y: number; rotation: number },
  index: number = 0
): { x: number; y: number; rotation: number } {
  const effectiveIndex = typeof memory.orderIndex === 'number' ? memory.orderIndex : index;
  const { desktopPosition, mobilePosition } = getCanonicalSlotPositions(effectiveIndex);

  if (isMobile) {
    if (memory.mobilePosition && (memory.mobilePosition.x !== 0 || memory.mobilePosition.y !== 0)) {
      return {
        x: Math.max(8, Math.min(memory.mobilePosition.x, 560)),
        y: Math.max(8, memory.mobilePosition.y),
        rotation: memory.mobilePosition.rotation ?? mobilePosition.rotation,
      };
    }
    return defaultPosition || mobilePosition;
  }

  // Desktop
  if (memory.position && (memory.position.x !== 0 || memory.position.y !== 0)) {
    return {
      x: Math.max(8, Math.min(memory.position.x, 920)),
      y: Math.max(8, memory.position.y),
      rotation: memory.position.rotation ?? desktopPosition.rotation,
    };
  }

  return defaultPosition || desktopPosition;
}

