export const PREVIEW_2027_PARAM = 'preview2027';
export const PREVIEW_2027_SECRET = 'retro80s';
const PREVIEW_2027_STORAGE_KEY = 'pom_preview_2027';

export interface YearEdition {
  year: number;
  label: string;
  themeName: string;
  emoji: string;
  is80s: boolean;
}

export const YEAR_EDITIONS: Record<number, YearEdition> = {
  2026: {
    year: 2026,
    label: '2026 Board',
    themeName: 'Classic Keepsake',
    emoji: '📌',
    is80s: false,
  },
  2027: {
    year: 2027,
    label: '2027 Board',
    themeName: '80s Synthwave Edition',
    emoji: '📼',
    is80s: true,
  },
};

/**
 * Checks if the private 2027 preview link (?preview2027=andrew80s) was used
 * and persists it in sessionStorage for this tab only (never localStorage,
 * so the regular link stays a 2026 surprise!).
 */
export function checkAndInit2027Preview(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const paramVal = params.get(PREVIEW_2027_PARAM);
    if (paramVal === PREVIEW_2027_SECRET) {
      sessionStorage.setItem(PREVIEW_2027_STORAGE_KEY, PREVIEW_2027_SECRET);
      return true;
    }
    return sessionStorage.getItem(PREVIEW_2027_STORAGE_KEY) === PREVIEW_2027_SECRET;
  } catch {
    return false;
  }
}

/**
 * Returns { year, month, day } in Eastern Time (America/New_York),
 * so New Year's rollover and December holiday mode happen at midnight ET.
 */
export function getEasternDateParts(): { year: number; month: number; day: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(new Date());
    const year = Number(parts.find((p) => p.type === 'year')?.value);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    if (year && month && day) return { year, month, day };
  } catch {
    // Fallback if Intl timeZone is unavailable
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

export function getEasternYear(): number {
  return getEasternDateParts().year;
}

export function isReal2027OrLater(): boolean {
  return getEasternYear() >= 2027;
}

export function is2027ExperienceActive(): boolean {
  return isReal2027OrLater() || checkAndInit2027Preview();
}

/**
 * Holiday cheer is active during December in Eastern Time (e.g. Dec 2026,
 * automatically removed Jan 1, and automatically re-added Dec 2027+),
 * except when previewing the clean New Year's 2027 launch.
 */
export function isHoliday2026Active(): boolean {
  const { month } = getEasternDateParts();
  return month === 12 && !is2027PreviewOnly();
}

export function getHolidayCountdownText(): string | null {
  const { year, month, day } = getEasternDateParts();
  if (month !== 12) return null;
  if (day < 25) {
    const diff = 25 - day;
    return `🎄 ${diff} day${diff === 1 ? '' : 's'} until Christmas!`;
  }
  if (day === 25) {
    return '🎁 Merry Christmas!';
  }
  const daysToNewYear = 32 - day;
  return `✨ ${daysToNewYear} day${daysToNewYear === 1 ? '' : 's'} until ${year + 1}!`;
}

export function is2027PreviewOnly(): boolean {
  return !isReal2027OrLater() && checkAndInit2027Preview();
}

export function exit2027Preview(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(PREVIEW_2027_STORAGE_KEY);
    const url = new URL(window.location.href);
    url.searchParams.delete(PREVIEW_2027_PARAM);
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history/storage errors
  }
}

export function getActiveBoardYear(): number {
  const realYear = getEasternYear();
  if (realYear >= 2027) return realYear;
  if (checkAndInit2027Preview()) return 2027;
  return 2026;
}
