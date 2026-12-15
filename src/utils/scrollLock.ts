import { useEffect } from 'react';

let activeLocksCount = 0;
let scrollYPosition = 0;
let originalBodyStyles: {
  position: string;
  top: string;
  width: string;
  overflow: string;
  paddingRight: string;
} | null = null;
let originalHtmlOverflow = '';

/**
 * Robust cross-browser scroll lock for both mobile and desktop.
 * Uses position: fixed and negative top offset to prevent iOS rubber-banding
 * and desktop mouse wheel background bleed-through.
 */
export const lockBodyScroll = () => {
  if (typeof document === 'undefined') return;

  if (activeLocksCount === 0) {
    scrollYPosition = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    
    const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;

    originalBodyStyles = {
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
      overflow: document.body.style.overflow,
      paddingRight: document.body.style.paddingRight,
    };
    originalHtmlOverflow = document.documentElement.style.overflow;

    if (scrollBarWidth > 0) {
      document.body.style.paddingRight = `${scrollBarWidth}px`;
    }

    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollYPosition}px`;
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
  }
  activeLocksCount++;
};

/**
 * Releases a lock on background body scrolling and restores scroll position.
 */
export const unlockBodyScroll = () => {
  if (typeof document === 'undefined') return;

  activeLocksCount--;
  if (activeLocksCount <= 0) {
    activeLocksCount = 0;
    if (originalBodyStyles) {
      document.body.style.position = originalBodyStyles.position;
      document.body.style.top = originalBodyStyles.top;
      document.body.style.width = originalBodyStyles.width;
      document.body.style.overflow = originalBodyStyles.overflow;
      document.body.style.paddingRight = originalBodyStyles.paddingRight;
      originalBodyStyles = null;
    }
    document.documentElement.style.overflow = originalHtmlOverflow;

    window.scrollTo(0, scrollYPosition);
  }
};

/**
 * React hook to lock body scrolling whenever `isLocked` is true.
 */
export const useBodyScrollLock = (isLocked: boolean) => {
  useEffect(() => {
    if (!isLocked) return;
    lockBodyScroll();
    return () => {
      unlockBodyScroll();
    };
  }, [isLocked]);
};
