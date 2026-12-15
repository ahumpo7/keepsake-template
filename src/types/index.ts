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
  passcode?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  googleMapsApiKey?: string;
}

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
  | 'recipes' 
  | 'milestones' 
  | 'roulette' 
  | 'scavengerhunt';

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

// --- Scavenger Hunt / Aisle Rivals Types ---

export interface ScavengerPrompt {
  id: string;
  title: string;
  icon: string;
  category: string;
  badge: string;
  points: number;
  description: string;
  hint: string;
  verificationCriteria: string;
}

export interface ScavengerTheme {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  icon: string;
  accentColor: string;
  badgeColor: string;
  description: string;
  coopOnly?: boolean;
  prompts: ScavengerPrompt[];
}

export type ScavengerPlayer = 'Stephanie' | 'Andrew';

export interface ScavengerSubmission {
  id: string;
  promptId: string;
  promptTitle: string;
  promptIcon: string;
  player: ScavengerPlayer;
  timestamp: number;
  photoUrl: string;
  defenseNote?: string;
  status: 'pending' | 'approved' | 'rejected';
  verifiedBy?: ScavengerPlayer;
  verifiedAt?: number;
  rejectionReason?: string;
  pointsEarned: number;
}

export interface ScavengerMatchRecord {
  id: string;
  date: string;
  timestamp: number;
  themeId: string;
  themeName: string;
  winner: ScavengerPlayer | 'Tie';
  stephanieScore: number;
  andrewScore: number;
  stephanieVerifiedCount: number;
  andrewVerifiedCount: number;
  targetGoal: number;
  photos: {
    player: ScavengerPlayer;
    title: string;
    photoUrl: string;
    note?: string;
  }[];
}

export interface ScavengerScoreboard {
  stephanieWins: number;
  andrewWins: number;
  totalMatches: number;
  matchHistory: ScavengerMatchRecord[];
  lastUpdated: number;
}

export interface ScavengerGameState {
  matchId: string;
  themeId: string;
  themeName: string;
  targetGoal: number; // e.g. 5, 8, 10, 12 finds
  status: 'lobby' | 'active' | 'completed';
  winner?: ScavengerPlayer | 'Tie';
  activePrompts: ScavengerPrompt[];
  submissions: ScavengerSubmission[];
  swappedPromptIds: {
    Stephanie: string[];
    Andrew: string[];
  };
  stephanieScore: number;
  andrewScore: number;
  stephanieVerifiedCount: number;
  andrewVerifiedCount: number;
  startedAt: number;
  completedAt?: number;
}

export const INITIAL_SCOREBOARD: ScavengerScoreboard = {
  stephanieWins: 0,
  andrewWins: 1,
  totalMatches: 1,
  matchHistory: [
    {
      id: 'match-inaugural-01',
      date: 'November 2026',
      timestamp: 1731600000000,
      themeId: 'supermarket',
      themeName: 'Supermarket & Grocery (Walmart)',
      winner: 'Andrew',
      stephanieScore: 680,
      andrewScore: 820,
      stephanieVerifiedCount: 5,
      andrewVerifiedCount: 6,
      targetGoal: 6,
      photos: []
    }
  ],
  lastUpdated: Date.now()
};

export type RecipeCategory = 'all' | 'dinner' | 'dessert' | 'snack' | 'cocktail' | 'brunch';

export interface RecipeIngredient {
  id: string;
  text: string;
  checked?: boolean;
}

export interface RecipeComment {
  id: string;
  author: string; // 'Stephanie' | 'Andrew' | 'Both' | string
  text: string;
  createdAt: number;
  rating?: number; // 1-5 stars
  tag?: string; // e.g. "🤤 10/10 Must Repeat", "🍷 Date Night", etc.
  photoUrl?: string; // Optional picture of the cooked meal
}

export interface RecipeStep {
  id: string;
  stepNumber: number;
  instruction: string;
  timerMinutes?: number;
}

export interface RecipeCard {
  id: string;
  title: string;
  servings?: string;
  prepTime?: string;
  cookTime?: string;
  category: RecipeCategory;
  rating?: number; // overall / average rating 1-5
  partnerRatings?: Record<string, number>; // e.g. { 'Stephanie': 5, 'Andrew': 5 }
  comments?: RecipeComment[]; // Tasting notes and reviews
  imageUrl?: string;
  videoUrl?: string; // mp4, youtube, tiktok, instagram reel
  sourceUrl?: string; // webpage / blog link
  shoppingList: RecipeIngredient[];
  steps: RecipeStep[];
  notes?: string;
  cookedCount?: number;
  favorite?: boolean;
  sharedBy?: string;
  createdAt: number;
}

