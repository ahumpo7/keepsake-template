export type MoodType = 
  | 'romantic' 
  | 'adventure' 
  | 'cozy' 
  | 'laughing' 
  | 'foodie' 
  | 'first-time' 
  | 'stargazing'
  | 'spontaneous';

export type TapeStyle = 'rose' | 'kraft' | 'washi-dots' | 'sage' | 'grid';
export type StickerType = 'heart' | 'stars' | 'sparkle' | 'camera' | 'coffee' | 'kiss' | 'ticket' | 'wine';
export type PhotoFilter = 'normal' | 'vintage' | 'warm' | 'disposable' | 'bw' | 'sunset';

export interface PhotoItem {
  id: string;
  url: string;
  caption?: string;
  filter?: PhotoFilter;
  mediaType?: 'image' | 'video';
}

export interface MemoryLocation {
  name: string;
  city: string;
  lat: number;
  lng: number;
}

export interface Memory {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  location: MemoryLocation;
  extraLocations?: MemoryLocation[];
  photos: PhotoItem[];
  note: string;
  writtenBy: string;
  mood: MoodType;
  tags: string[];
  favorite?: boolean;
  songTitle?: string;
  songUrl?: string;
  tapeStyle?: TapeStyle;
  sticker?: StickerType;
  secretNote?: string;
  isSecretScratched?: boolean;
  createdAt: number;
  orderIndex?: number;
  // Position on corkboard (desktop: 3 columns)
  position?: {
    x: number;
    y: number;
    rotation: number;
  };
  // Device-aware separate position for mobile (2 columns)
  mobilePosition?: {
    x: number;
    y: number;
    rotation: number;
  };
}

export interface CoupleSettings {
  userName1: string;
  userName2: string;
  startDate: string; // YYYY-MM-DD
  cloudinaryCloudName?: string;
  cloudinaryUploadPreset?: string;
  customTitle?: string;
  musicAutoPlay?: boolean;
  /** Legacy plaintext passcode (kept only for backward compatibility before hashing) */
  passcode?: string;
  /** SHA-256 hashed passphrase */
  passcodeHash?: string;
  /** When true, even viewing the scrapbook requires entering the passphrase */
  requirePasscodeToView?: boolean;
  /** True once initial onboarding & Supabase setup has been completed */
  setupCompleted?: boolean;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  googleMapsApiKey?: string;
  /** Currently selected board theme */
  activeTheme?: BoardThemeId;
  /** Year for which activeTheme was manually chosen (so upcoming yearly themes auto-activate on Jan 1) */
  activeThemeYear?: number;
  /** Scheduled themes per year (e.g. { 2027: 'starrynight', 2028: 'botanical' }) */
  yearlyThemes?: Record<number, BoardThemeId>;
}

export type BoardThemeId =
  | 'classic'
  | 'synthwave80s'
  | 'retro90s'
  | 'starrynight'
  | 'botanical'
  | 'cozyautumn'
  | 'coastalsummer'
  | 'pasteldream'
  | 'midnightnoir'
  | 'artdecogold'
  | 'cherryblossom';

/**
 * Returns the two partner names from settings, defaulting to Partner 1 & Partner 2.
 */
export function getCouplePartners(settings?: Partial<CoupleSettings>): [string, string] {
  const n1 = settings?.userName1?.trim() || 'Partner 1';
  const n2 = settings?.userName2?.trim() || 'Partner 2';
  return [n1, n2];
}

export interface Milestone {
  id: string;
  title: string;
  date: string;
  description: string;
  icon: string;
  completed: boolean;
}

export type BucketListStatus = 'wishlist' | 'planned' | 'completed';

export type AppTab = 
  | 'scrapbook' 
  | 'map' 
  | 'bucketlist' 
  | 'photobooth' 
  | 'milestones' 
  | 'roulette';

export type BucketListCategory = 
  | 'Restaurant'
  | 'State Park' 
  | 'Stargazing' 
  | 'Waterfall' 
  | 'Hiking & Canyon' 
  | 'Beach & Coastal' 
  | 'City & Culture' 
  | 'Road Trip' 
  | 'Romantic Getaway';

export interface BucketListItem {
  id: string;
  title: string;
  location: string;
  category: BucketListCategory;
  status: BucketListStatus;
  season?: string;
  lat: number;
  lng: number;
  special: string;
  coupleTip?: string;
  notes?: string;
  imageUrl?: string;
  targetDate?: string;
  createdAt?: number;
  googleMapsUrl?: string;
  rating?: number;
  sourceUrl?: string; // Optional link to Instagram Reel, TikTok, YouTube, blog post, or article
}

