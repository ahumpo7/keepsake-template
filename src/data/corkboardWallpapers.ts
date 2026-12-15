export interface CorkboardWallpaper {
  id: string;
  name: string;
  emoji: string;
  category: 'natural' | 'pastel' | 'dark' | 'vintage';
  backgroundColor: string;
  borderColor: string;
  backgroundImage: string;
  backgroundSize?: string;
  backgroundPosition?: string;
  isDark?: boolean;
}

export const CORKBOARD_WALLPAPERS: CorkboardWallpaper[] = [
  {
    id: 'cork',
    name: 'Warm Cork',
    emoji: '📌',
    category: 'natural',
    backgroundColor: '#f6f2ea',
    borderColor: '#d6c7b2',
    backgroundImage: `
      radial-gradient(#dfd4c3 1px, transparent 1px),
      radial-gradient(#e5dcce 1px, #f6f2ea 1px)
    `,
    backgroundSize: '24px 24px, 24px 24px',
    backgroundPosition: '0 0, 12px 12px',
    isDark: false,
  },
  {
    id: 'graph-grid',
    name: 'Cozy Grid',
    emoji: '📐',
    category: 'vintage',
    backgroundColor: '#faf8f5',
    borderColor: '#e2dad1',
    backgroundImage: `
      linear-gradient(to right, rgba(165, 142, 120, 0.12) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(165, 142, 120, 0.12) 1px, transparent 1px)
    `,
    backgroundSize: '24px 24px',
    isDark: false,
  },
  {
    id: 'blush-linen',
    name: 'Blush Linen',
    emoji: '🌸',
    category: 'pastel',
    backgroundColor: '#fdf4f5',
    borderColor: '#f2ced2',
    backgroundImage: `
      radial-gradient(rgba(244, 114, 182, 0.20) 1px, transparent 1px),
      radial-gradient(rgba(251, 113, 133, 0.12) 1px, #fdf4f5 1px)
    `,
    backgroundSize: '20px 20px, 20px 20px',
    backgroundPosition: '0 0, 10px 10px',
    isDark: false,
  },
  {
    id: 'french-dots',
    name: 'Vintage Dots',
    emoji: '⚪',
    category: 'vintage',
    backgroundColor: '#fbf9f5',
    borderColor: '#e5ded4',
    backgroundImage: `
      radial-gradient(rgba(180, 145, 120, 0.20) 1.5px, transparent 1.5px),
      radial-gradient(rgba(180, 145, 120, 0.12) 1.5px, #fbf9f5 1.5px)
    `,
    backgroundSize: '28px 28px, 28px 28px',
    backgroundPosition: '0 0, 14px 14px',
    isDark: false,
  },
  {
    id: 'midnight-stars',
    name: 'Midnight Stars',
    emoji: '🌌',
    category: 'dark',
    backgroundColor: '#181e2b',
    borderColor: '#2b344a',
    backgroundImage: `
      radial-gradient(rgba(253, 224, 71, 0.55) 1px, transparent 1px),
      radial-gradient(rgba(255, 255, 255, 0.3) 1px, transparent 1px),
      radial-gradient(rgba(244, 114, 182, 0.35) 1px, transparent 1px)
    `,
    backgroundSize: '48px 48px, 24px 24px, 36px 36px',
    backgroundPosition: '0 0, 12px 12px, 18px 24px',
    isDark: true,
  },
  {
    id: 'sage-botanical',
    name: 'Sage Herbarium',
    emoji: '🌿',
    category: 'natural',
    backgroundColor: '#f3f6f3',
    borderColor: '#cbddcb',
    backgroundImage: `
      radial-gradient(rgba(74, 124, 89, 0.18) 1.2px, transparent 1.2px),
      radial-gradient(rgba(74, 124, 89, 0.10) 1.2px, #f3f6f3 1.2px)
    `,
    backgroundSize: '22px 22px, 22px 22px',
    backgroundPosition: '0 0, 11px 11px',
    isDark: false,
  },
  {
    id: 'kraft-studio',
    name: 'Kraft Studio',
    emoji: '📜',
    category: 'vintage',
    backgroundColor: '#eeddc7',
    borderColor: '#cfba9f',
    backgroundImage: `
      radial-gradient(rgba(125, 90, 55, 0.16) 1px, transparent 1px),
      radial-gradient(rgba(125, 90, 55, 0.10) 1px, #eeddc7 1px)
    `,
    backgroundSize: '20px 20px, 20px 20px',
    backgroundPosition: '0 0, 10px 10px',
    isDark: false,
  },
  {
    id: 'lavender-mist',
    name: 'Lavender Mist',
    emoji: '🪻',
    category: 'pastel',
    backgroundColor: '#f9f6fd',
    borderColor: '#e5d8f4',
    backgroundImage: `
      radial-gradient(rgba(168, 85, 247, 0.18) 1.5px, transparent 1.5px),
      radial-gradient(rgba(192, 132, 252, 0.10) 1.5px, #f9f6fd 1.5px)
    `,
    backgroundSize: '26px 26px, 26px 26px',
    backgroundPosition: '0 0, 13px 13px',
    isDark: false,
  },
];
