import type { BoardThemeId, CoupleSettings } from '../types';

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  emoji: string;
  description: string;
  isDark: boolean;
  previewGradient: string;
  accentHex: string;
  metaThemeColor: string;
  bodyClass: string;
  headerClass: string;
  boardClass: string;
  footerClass: string;
  mobileDockClass: string;
  titleClass: string;
}

/**
 * Classic Keepsake + 10 distinct themed editions users can choose from
 * for their current board or schedule for an upcoming year.
 */
export const BOARD_THEMES: BoardTheme[] = [
  {
    id: 'classic',
    name: 'Classic Keepsake',
    emoji: '📌',
    description: 'Warm cream paper & traditional corkboard scrapbook',
    isDark: false,
    previewGradient: 'linear-gradient(135deg, #faf7f2 0%, #f3e8d8 50%, #fda4af 100%)',
    accentHex: '#f43f5e',
    metaThemeColor: '#faf7f2',
    bodyClass: '',
    headerClass: '',
    boardClass: '',
    footerClass: '',
    mobileDockClass: '',
    titleClass: '',
  },
  {
    id: 'synthwave80s',
    name: '80s Synthwave',
    emoji: '📼',
    description: 'Neon magenta, electric cyan & retro grid',
    isDark: true,
    previewGradient: 'linear-gradient(135deg, #0b051d 0%, #ff2a85 55%, #00f0ff 100%)',
    accentHex: '#ff2a85',
    metaThemeColor: '#0b051d',
    bodyClass: 'theme-80s',
    headerClass: 'theme-80s-header',
    boardClass: 'theme-80s-board',
    footerClass: 'theme-80s-footer',
    mobileDockClass: 'theme-80s-mobile-dock',
    titleClass: 'theme-80s-neon-title',
  },
  {
    id: 'retro90s',
    name: '90s Nostalgia',
    emoji: '💿',
    description: 'Teal, grape & playful Memphis pop-art vibes',
    isDark: false,
    previewGradient: 'linear-gradient(135deg, #ecfeff 0%, #2dd4bf 50%, #a855f7 100%)',
    accentHex: '#0d9488',
    metaThemeColor: '#ecfeff',
    bodyClass: 'theme-90s',
    headerClass: 'theme-themed-header',
    boardClass: 'theme-themed-board',
    footerClass: 'theme-themed-footer',
    mobileDockClass: 'theme-themed-mobile-dock',
    titleClass: 'theme-90s-title',
  },
  {
    id: 'starrynight',
    name: 'Starry Night',
    emoji: '🌌',
    description: 'Deep indigo cosmos, gold stars & twilight glow',
    isDark: true,
    previewGradient: 'linear-gradient(135deg, #090d24 0%, #1e1b4b 55%, #fbbf24 100%)',
    accentHex: '#fbbf24',
    metaThemeColor: '#090d24',
    bodyClass: 'theme-starry',
    headerClass: 'theme-themed-header',
    boardClass: 'theme-themed-board',
    footerClass: 'theme-themed-footer',
    mobileDockClass: 'theme-themed-mobile-dock',
    titleClass: 'theme-starry-title',
  },
  {
    id: 'botanical',
    name: 'Botanical Garden',
    emoji: '🌿',
    description: 'Sage green, eucalyptus & pressed-flower warmth',
    isDark: false,
    previewGradient: 'linear-gradient(135deg, #f2f7f2 0%, #a7c4a0 55%, #4d7c5b 100%)',
    accentHex: '#15803d',
    metaThemeColor: '#f2f7f2',
    bodyClass: 'theme-botanical',
    headerClass: 'theme-themed-header',
    boardClass: 'theme-themed-board',
    footerClass: 'theme-themed-footer',
    mobileDockClass: 'theme-themed-mobile-dock',
    titleClass: 'theme-botanical-title',
  },
  {
    id: 'cozyautumn',
    name: 'Cozy Autumn',
    emoji: '🍂',
    description: 'Burnt amber, cinnamon & spiced latte tones',
    isDark: false,
    previewGradient: 'linear-gradient(135deg, #fef7ed 0%, #f59e0b 55%, #b45309 100%)',
    accentHex: '#d97706',
    metaThemeColor: '#fef7ed',
    bodyClass: 'theme-autumn',
    headerClass: 'theme-themed-header',
    boardClass: 'theme-themed-board',
    footerClass: 'theme-themed-footer',
    mobileDockClass: 'theme-themed-mobile-dock',
    titleClass: 'theme-autumn-title',
  },
  {
    id: 'coastalsummer',
    name: 'Coastal Summer',
    emoji: '🐚',
    description: 'Seafoam, sunlit sand & Mediterranean blue',
    isDark: false,
    previewGradient: 'linear-gradient(135deg, #f0f9ff 0%, #38bdf8 55%, #fef08a 100%)',
    accentHex: '#0284c7',
    metaThemeColor: '#f0f9ff',
    bodyClass: 'theme-coastal',
    headerClass: 'theme-themed-header',
    boardClass: 'theme-themed-board',
    footerClass: 'theme-themed-footer',
    mobileDockClass: 'theme-themed-mobile-dock',
    titleClass: 'theme-coastal-title',
  },
  {
    id: 'pasteldream',
    name: 'Pastel Dream',
    emoji: '☁️',
    description: 'Lavender mist, cotton candy pink & soft clouds',
    isDark: false,
    previewGradient: 'linear-gradient(135deg, #fdf4ff 0%, #f5d0fe 50%, #bae6fd 100%)',
    accentHex: '#c026d3',
    metaThemeColor: '#fdf4ff',
    bodyClass: 'theme-pastel',
    headerClass: 'theme-themed-header',
    boardClass: 'theme-themed-board',
    footerClass: 'theme-themed-footer',
    mobileDockClass: 'theme-themed-mobile-dock',
    titleClass: 'theme-pastel-title',
  },
  {
    id: 'midnightnoir',
    name: 'Midnight Noir',
    emoji: '🖤',
    description: 'Sleek charcoal, silver & warm champagne accents',
    isDark: true,
    previewGradient: 'linear-gradient(135deg, #0f1115 0%, #27272a 55%, #e5e7eb 100%)',
    accentHex: '#e4e4e7',
    metaThemeColor: '#0f1115',
    bodyClass: 'theme-noir',
    headerClass: 'theme-themed-header',
    boardClass: 'theme-themed-board',
    footerClass: 'theme-themed-footer',
    mobileDockClass: 'theme-themed-mobile-dock',
    titleClass: 'theme-noir-title',
  },
  {
    id: 'artdecogold',
    name: 'Art Deco Gold',
    emoji: '✨',
    description: 'Emerald velvet & gilded 1920s champagne gold',
    isDark: true,
    previewGradient: 'linear-gradient(135deg, #04241c 0%, #064e3b 55%, #eab308 100%)',
    accentHex: '#eab308',
    metaThemeColor: '#04241c',
    bodyClass: 'theme-artdeco',
    headerClass: 'theme-themed-header',
    boardClass: 'theme-themed-board',
    footerClass: 'theme-themed-footer',
    mobileDockClass: 'theme-themed-mobile-dock',
    titleClass: 'theme-artdeco-title',
  },
  {
    id: 'cherryblossom',
    name: 'Cherry Blossom',
    emoji: '🌸',
    description: 'Soft sakura pink, warm ivory & spring petals',
    isDark: false,
    previewGradient: 'linear-gradient(135deg, #fff5f7 0%, #fbcfe8 55%, #f472b6 100%)',
    accentHex: '#db2777',
    metaThemeColor: '#fff5f7',
    bodyClass: 'theme-sakura',
    headerClass: 'theme-themed-header',
    boardClass: 'theme-themed-board',
    footerClass: 'theme-themed-footer',
    mobileDockClass: 'theme-themed-mobile-dock',
    titleClass: 'theme-sakura-title',
  },
];

export const ALL_THEME_BODY_CLASSES = BOARD_THEMES.map((t) => t.bodyClass).filter(Boolean);

export function getThemeById(id?: BoardThemeId): BoardTheme {
  return BOARD_THEMES.find((t) => t.id === id) || BOARD_THEMES[0];
}

/**
 * Resolves the active theme for the current year:
 * - If the current year has a scheduled theme in `yearlyThemes` and the user
 *   hasn't manually overridden `activeTheme` during this year, activate it.
 * - Otherwise use `activeTheme`, falling back to `classic`.
 */
export function resolveActiveThemeId(settings?: Partial<CoupleSettings>, year?: number): BoardThemeId {
  const currentYear = year ?? getEasternYear();
  const scheduled = settings?.yearlyThemes?.[currentYear];
  if (scheduled && settings?.activeThemeYear !== currentYear) {
    return scheduled;
  }
  return settings?.activeTheme || scheduled || 'classic';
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

/**
 * Holiday cheer is active during December in Eastern Time.
 */
export function isHoliday2026Active(): boolean {
  const { month } = getEasternDateParts();
  return month === 12;
}

/**
 * Date Wrapped ("Our Movie") is disabled for Dec 2026 and will
 * automatically unlock every December starting December 2027.
 */
export function isDateWrappedAvailable(): boolean {
  const { year, month } = getEasternDateParts();
  return month === 12 && year >= 2027;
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

export function getActiveBoardYear(): number {
  return getEasternYear();
}
