import React, { useState, useEffect, useRef, useMemo } from 'react';
import L from 'leaflet';
import { 
  MapPin, 
  Plus, 
  Search, 
  Calendar, 
  Compass, 
  Sparkles, 
  Check, 
  Trash2, 
  Edit3, 
  Route, 
  Navigation, 
  Heart, 
  ExternalLink, 
  Lightbulb, 
  Eye, 
  Layers,
  ChevronDown,
  ChevronUp,
  X,
  Map as MapIcon,
  List as ListIcon,
  Columns,
  BookOpen,
  Star,
  Camera,
  Locate,
  RefreshCw,
  SlidersHorizontal,
  Globe,
  Video,
  Play,
  Link as LinkIcon,
  ArrowUp
} from 'lucide-react';
import confetti from 'canvas-confetti';
import type { BucketListItem, BucketListStatus, BucketListCategory, CoupleSettings } from '../types';
import { getCouplePartners } from '../types';
import { curatedSuggestions } from '../data/initialBucketList';
import { searchDestinations, PlaceSearchResult } from '../services/placeSearchService';
import { BucketFocusModal } from './BucketFocusModal';
import { useBodyScrollLock } from '../utils/scrollLock';

export type MapSize = 'compact' | 'medium' | 'large';

export const NJ_COORDINATES: [number, number] = [39.85, -74.5];
export const NJ_ZOOM = 8.5;

export interface RoadTripOrigin {
  id: string;
  name: string;
  shortName: string;
  lat: number;
  lng: number;
  description: string;
  isCustom?: boolean;
}

export const PRESET_ROAD_TRIP_ORIGINS: RoadTripOrigin[] = [
  {
    id: 'watkins-glen',
    name: 'Watkins Glen & Finger Lakes, NY',
    shortName: 'Watkins Glen',
    lat: 42.3732,
    lng: -76.8715,
    description: 'Central Finger Lakes gorge, waterfalls & wine trail hub (Default)',
  },
  {
    id: 'cherry-springs',
    name: 'Cherry Springs & PA Wilds, PA',
    shortName: 'Cherry Springs',
    lat: 41.6628,
    lng: -77.8236,
    description: 'International Dark Sky Park & PA Grand Canyon corridor',
  },
  {
    id: 'buffalo',
    name: 'Buffalo & Western NY',
    shortName: 'Buffalo',
    lat: 42.8864,
    lng: -78.8784,
    description: 'Niagara Falls, Lake Erie & Western New York',
  },
  {
    id: 'rochester',
    name: 'Rochester & Lake Ontario, NY',
    shortName: 'Rochester',
    lat: 43.1566,
    lng: -77.6088,
    description: 'Genesee River valley & Lake Ontario shoreline',
  },
  {
    id: 'pittsburgh',
    name: 'Pittsburgh & Western PA',
    shortName: 'Pittsburgh',
    lat: 40.4406,
    lng: -79.9959,
    description: 'Three Rivers, Allegheny & Laurel Highlands',
  },
  {
    id: 'syracuse',
    name: 'Syracuse & Central NY',
    shortName: 'Syracuse',
    lat: 43.0481,
    lng: -76.1474,
    description: 'Central New York & gateway to the Adirondacks',
  },
  {
    id: 'philadelphia',
    name: 'Philadelphia & Eastern PA',
    shortName: 'Philadelphia',
    lat: 39.9526,
    lng: -75.1652,
    description: 'Historic Philly & Pocono Mountains region',
  },
  {
    id: 'nyc',
    name: 'New York City, NY',
    shortName: 'New York City',
    lat: 40.7128,
    lng: -74.0060,
    description: 'Metro NYC, Hudson Valley & Catskills',
  },
];

export const RADIUS_OPTIONS = [
  { label: '50 mi', value: 50 },
  { label: '100 mi', value: 100 },
  { label: '150 mi', value: 150 },
  { label: '250 mi', value: 250 },
  { label: 'All Distances', value: null },
];

export const calculateDistanceMiles = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 3958.8; // Earth's radius in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
};

export const getSourceMeta = (url?: string) => {
  if (!url) return { label: 'Source Link', shortLabel: 'Link', icon: '🔗' };
  const u = url.toLowerCase();
  if (u.includes('instagram.com/reel') || u.includes('instagram.com/reels')) {
    return { label: 'Watch Instagram Reel', shortLabel: 'Instagram Reel 📸', icon: '📸' };
  }
  if (u.includes('instagram.com/p/') || u.includes('instagram.com')) {
    return { label: 'Instagram Post', shortLabel: 'Instagram 📸', icon: '📸' };
  }
  if (u.includes('tiktok.com')) {
    return { label: 'Watch TikTok Video', shortLabel: 'TikTok 🎵', icon: '🎵' };
  }
  if (u.includes('youtube.com') || u.includes('youtu.be')) {
    return { label: 'Watch YouTube Video', shortLabel: 'YouTube ▶️', icon: '▶️' };
  }
  if (u.includes('vimeo.com')) {
    return { label: 'Watch Vimeo Video', shortLabel: 'Vimeo 🎬', icon: '🎬' };
  }
  return { label: 'Open Video / Source Link', shortLabel: 'Source Video 🔗', icon: '🔗' };
};

interface BucketListProps {
  items: BucketListItem[];
  onAddItem: (item: BucketListItem) => void;
  onUpdateItem: (item: BucketListItem) => void;
  onDeleteItem: (id: string) => void;
  settings: CoupleSettings;
  isUnlocked?: boolean;
  onOpenUnlockModal?: () => void;
}

const CATEGORIES: { label: string; value: BucketListCategory; emoji: string }[] = [
  { label: 'Restaurant & Dining', value: 'Restaurant', emoji: '🍽️' },
  { label: 'State Park', value: 'State Park', emoji: '🌲' },
  { label: 'Stargazing', value: 'Stargazing', emoji: '✨' },
  { label: 'Waterfall', value: 'Waterfall', emoji: '💦' },
  { label: 'Hiking & Canyon', value: 'Hiking & Canyon', emoji: '🥾' },
  { label: 'Beach & Coastal', value: 'Beach & Coastal', emoji: '🏖️' },
  { label: 'City & Culture', value: 'City & Culture', emoji: '🏙️' },
  { label: 'Road Trip', value: 'Road Trip', emoji: '🚗' },
  { label: 'Romantic Getaway', value: 'Romantic Getaway', emoji: '🍷' },
];

export const getSpecialSuggestions = (
  title: string, 
  location: string, 
  category: BucketListCategory, 
  rawExtract?: string
): { label: string; text: string; icon: string }[] => {
  const cleanTitle = title.trim() || 'this destination';
  const cleanLoc = location.trim() || 'this beautiful area';

  const list: { label: string; text: string; icon: string }[] = [];

  if (rawExtract && rawExtract.trim().length > 15 && !rawExtract.includes('A breathtaking dream destination')) {
    list.push({
      label: 'Place Highlights',
      icon: '🏛️',
      text: rawExtract.trim(),
    });
  }

  // Tailored suggestions incorporating BOTH name and location
  switch (category) {
    case 'State Park':
    case 'Hiking & Canyon':
      list.push({
        label: 'Scenic & Trails',
        icon: '🌲',
        text: `Exploring the breathtaking trails and panoramic overlooks at ${cleanTitle} in ${cleanLoc}, taking in the fresh air and scenic wonder together.`,
      });
      list.push({
        label: 'Romantic Hike',
        icon: '💖',
        text: `A peaceful couple's hike through ${cleanTitle} (${cleanLoc}) — packing a picnic lunch, finding quiet scenic vistas, and watching the golden hour light across the landscape.`,
      });
      break;

    case 'Waterfall':
      list.push({
        label: 'Waterfalls & Mist',
        icon: '💦',
        text: `Standing before the roaring cascades of ${cleanTitle} in ${cleanLoc}, feeling the cool spray of the gorge and wandering the lush surrounding forest paths.`,
      });
      list.push({
        label: 'Fairy-Tale Walk',
        icon: '✨',
        text: `The fairy-tale mist and thundering waterfalls of ${cleanTitle} in ${cleanLoc} — walking behind the cascades hand-in-hand and taking unforgettable couple photos.`,
      });
      break;

    case 'Stargazing':
      list.push({
        label: 'Dark Sky Night',
        icon: '🌌',
        text: `Sitting side-by-side beneath the dazzling starry sky at ${cleanTitle} in ${cleanLoc}, watching shooting stars and the Milky Way glow across the dark summit.`,
      });
      list.push({
        label: 'Night Under Stars',
        icon: '✨',
        text: `Late-night stargazing at ${cleanTitle} (${cleanLoc}) wrapped in warm thermal blankets with hot cocoa, pointing out constellations together.`,
      });
      break;

    case 'Beach & Coastal':
      list.push({
        label: 'Coastal Sunset',
        icon: '🏖️',
        text: `Walking along the golden shores of ${cleanTitle} in ${cleanLoc}, listening to the gentle ocean waves and watching the sunset together.`,
      });
      list.push({
        label: 'Seaside Escape',
        icon: '🌅',
        text: `A relaxing coastal getaway to ${cleanTitle} (${cleanLoc}) — warm ocean breezes, delicious seaside dinners, and barefoot strolls on the sand.`,
      });
      break;

    case 'City & Culture':
      list.push({
        label: 'Historic Charm',
        icon: '🏙️',
        text: `Immersing ourselves in the rich culture, historic streets, and charming local cafes of ${cleanTitle} in ${cleanLoc}.`,
      });
      list.push({
        label: 'Evening Skyline',
        icon: '🍷',
        text: `Exploring the vibrant architecture and twilight skyline of ${cleanTitle} (${cleanLoc}), followed by a cozy candlelit dinner at an authentic local spot.`,
      });
      break;

    case 'Road Trip':
      list.push({
        label: 'Scenic Road Trip',
        icon: '🚗',
        text: `Rolling down the windows along the scenic route to ${cleanTitle} in ${cleanLoc}, playing our favorite road trip playlist and stopping at panoramic lookouts.`,
      });
      break;

    case 'Restaurant':
      list.push({
        label: 'Romantic Dinner Date',
        icon: '🍽️',
        text: `A romantic candlelit dinner date at ${cleanTitle} in ${cleanLoc} — sharing delicious food, toasting with great drinks, and savoring an unforgettable meal together.`,
      });
      list.push({
        label: 'Foodie Bucket List',
        icon: '🥂',
        text: `Indulging our foodie side at ${cleanTitle} (${cleanLoc}) — tasting their famous signature dishes, treating ourselves to dessert, and soaking in the cozy, lively atmosphere.`,
      });
      list.push({
        label: 'Must-Try Culinary Spot',
        icon: '✨',
        text: `Finally trying ${cleanTitle} in ${cleanLoc} together — exploring new flavors and making sweet memories over incredible food.`,
      });
      break;

    default:
      list.push({
        label: 'Romantic Getaway',
        icon: '🥂',
        text: `A romantic getaway to ${cleanTitle} in ${cleanLoc} — unwinding together, soaking in the scenic atmosphere, and creating memories we will cherish forever.`,
      });
      break;
  }

  // Bucket list dream suggestion
  list.push({
    label: 'Bucket List Adventure',
    icon: '🗺️',
    text: `One of our dream bucket list journeys together to explore ${cleanTitle} in ${cleanLoc}, experiencing unforgettable new adventures hand-in-hand.`,
  });

  return list;
};

export const BucketList: React.FC<BucketListProps> = ({
  items,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  settings,
  isUnlocked = false,
  onOpenUnlockModal,
}) => {
  const [partner1, partner2] = getCouplePartners(settings);

  // Layout mode: 'split' (side-by-side on desktop), 'map', or 'list'
  const [layoutMode, setLayoutMode] = useState<'split' | 'map' | 'list'>('split');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showRouteLoop, setShowRouteLoop] = useState(false);
  const [isHeroCollapsed, setIsHeroCollapsed] = useState(false);
  const [mapSize, setMapSize] = useState<MapSize>(() => {
    try {
      const saved = localStorage.getItem('picturesofme_bucket_list_map_size');
      if (saved === 'compact' || saved === 'medium' || saved === 'large') return saved;
    } catch {}
    return 'compact'; // Default slightly smaller / compact map size
  });

  const handleSetMapSize = (size: MapSize) => {
    setMapSize(size);
    try {
      localStorage.setItem('picturesofme_bucket_list_map_size', size);
    } catch {}
    setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 80);
  };

  // Road Trip Origin & Radius State (Decide what "Within 100 miles" is measured from!)
  const [selectedOrigin, setSelectedOrigin] = useState<RoadTripOrigin>(() => {
    try {
      const saved = localStorage.getItem('picturesofme_bucket_list_origin_hub');
      if (saved) return JSON.parse(saved);
    } catch {}
    return PRESET_ROAD_TRIP_ORIGINS[0];
  });

  const [maxRadiusMiles, setMaxRadiusMiles] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem('picturesofme_bucket_list_radius');
      if (saved !== null) return JSON.parse(saved);
    } catch {}
    return 100;
  });

  const [showOriginSearch, setShowOriginSearch] = useState(false);
  const [customSearchText, setCustomSearchText] = useState('');
  const [isGeocodingOrigin, setIsGeocodingOrigin] = useState(false);
  const [customOriginResults, setCustomOriginResults] = useState<RoadTripOrigin[]>([]);
  const [isLocating, setIsLocating] = useState(false);
  const [originMessage, setOriginMessage] = useState<string | null>(null);

  // Add/Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BucketListItem | null>(null);

  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formCategory, setFormCategory] = useState<BucketListCategory>('State Park');
  const [formStatus, setFormStatus] = useState<BucketListStatus>('wishlist');
  const [formSeason, setFormSeason] = useState('');
  const [formLat, setFormLat] = useState('42.0');
  const [formLng, setFormLng] = useState('-77.0');
  const [formSpecial, setFormSpecial] = useState('');
  const [formTip, setFormTip] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formGoogleMapsUrl, setFormGoogleMapsUrl] = useState('');
  const [formSourceUrl, setFormSourceUrl] = useState('');
  const [formRating, setFormRating] = useState<number | undefined>(undefined);
  const [rawPlaceSummary, setRawPlaceSummary] = useState('');

  // Dynamic suggested edits for "What Makes It Special?" based on destination name & location
  const specialSuggestions = useMemo(() => {
    return getSpecialSuggestions(formTitle, formLocation, formCategory, rawPlaceSummary);
  }, [formTitle, formLocation, formCategory, rawPlaceSummary]);

  // Search state (Google Maps & Places auto-enrichment)
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [searchQueryInput, setSearchQueryInput] = useState('');
  const [locationSearchResults, setLocationSearchResults] = useState<PlaceSearchResult[]>([]);
  const searchDebounceRef = useRef<any>(null);

  // Leaflet map refs
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [id: string]: L.Marker }>({});
  const polylineRef = useRef<L.Polyline | null>(null);
  const prevItemsHashRef = useRef<string>('');
  const modalScrollContainerRef = useRef<HTMLDivElement>(null);

  // Automatically scroll modal back to top when opened & lock background scrolling
  useBodyScrollLock(isModalOpen);

  useEffect(() => {
    if (isModalOpen && modalScrollContainerRef.current) {
      modalScrollContainerRef.current.scrollTop = 0;
    }
  }, [isModalOpen]);

  // Calculate statistics
  const stats = useMemo(() => {
    const visited = items.filter((i) => i.status === 'completed').length;
    const planned = items.filter((i) => i.status === 'planned').length;
    const wishlist = items.filter((i) => i.status === 'wishlist').length;
    const total = items.length;
    const progressPct = total > 0 ? Math.round((visited / total) * 100) : 0;
    return { visited, planned, wishlist, total, progressPct };
  }, [items]);

  // Filter items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedStatus !== 'all' && item.status !== selectedStatus) return false;
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchLoc = item.location.toLowerCase().includes(q);
        const matchCat = item.category.toLowerCase().includes(q);
        const matchSpecial = item.special?.toLowerCase().includes(q);
        return matchTitle || matchLoc || matchCat || matchSpecial;
      }
      return true;
    });
  }, [items, selectedStatus, selectedCategory, searchQuery]);

  // Focus Modal state for viewing up close & more details (like the main page)
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);

  const focusedItem = useMemo(() => {
    if (!focusedItemId) return null;
    return items.find((i) => i.id === focusedItemId) || null;
  }, [focusedItemId, items]);

  const focusedIndex = useMemo(() => {
    if (!focusedItemId) return -1;
    return filteredItems.findIndex((i) => i.id === focusedItemId);
  }, [focusedItemId, filteredItems]);

  const handlePrevFocused = () => {
    if (focusedIndex > 0) {
      const prevItem = filteredItems[focusedIndex - 1];
      setFocusedItemId(prevItem.id);
      setActiveItemId(prevItem.id);
    }
  };

  const handleNextFocused = () => {
    if (focusedIndex >= 0 && focusedIndex < filteredItems.length - 1) {
      const nextItem = filteredItems[focusedIndex + 1];
      setFocusedItemId(nextItem.id);
      setActiveItemId(nextItem.id);
    }
  };

  const focusedDistance = useMemo(() => {
    if (!focusedItem || !selectedOrigin) return null;
    return calculateDistanceMiles(selectedOrigin.lat, selectedOrigin.lng, focusedItem.lat, focusedItem.lng);
  }, [focusedItem, selectedOrigin]);

  // Expose global opener for map popup buttons
  useEffect(() => {
    (window as any).__openBucketFocus = (id: string) => {
      setFocusedItemId(id);
      setActiveItemId(id);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.closePopup();
      }
    };
    return () => {
      delete (window as any).__openBucketFocus;
    };
  }, []);

  // Filter out any curated road trip suggestion already in wishlist/items, calculate distance from selected origin & sort by proximity
  const availableSuggestions = useMemo(() => {
    return curatedSuggestions
      .filter((sugg) => {
        const cleanSugg = sugg.title.toLowerCase().replace(/[^a-z0-9]/g, '');
        return !items.some((item) => {
          const cleanItem = item.title.toLowerCase().replace(/[^a-z0-9]/g, '');
          return cleanItem === cleanSugg || cleanItem.includes(cleanSugg) || cleanSugg.includes(cleanItem);
        });
      })
      .map((sugg) => {
        const distanceMiles = calculateDistanceMiles(
          selectedOrigin.lat,
          selectedOrigin.lng,
          sugg.lat,
          sugg.lng
        );
        return {
          ...sugg,
          distanceMiles,
        };
      })
      .sort((a, b) => a.distanceMiles - b.distanceMiles);
  }, [items, selectedOrigin]);

  const filteredSuggestions = useMemo(() => {
    if (maxRadiusMiles === null) return availableSuggestions;
    return availableSuggestions.filter((sugg) => sugg.distanceMiles <= maxRadiusMiles);
  }, [availableSuggestions, maxRadiusMiles]);

  const displayedSuggestions = useMemo(() => {
    return filteredSuggestions.slice(0, 6);
  }, [filteredSuggestions]);

  // Calculate total road trip loop distance in miles
  const loopMiles = useMemo(() => {
    if (filteredItems.length < 2) return 0;
    let totalKm = 0;
    for (let i = 0; i < filteredItems.length; i++) {
      const p1 = filteredItems[i];
      const p2 = filteredItems[(i + 1) % filteredItems.length];
      const latLng1 = L.latLng(p1.lat, p1.lng);
      const latLng2 = L.latLng(p2.lat, p2.lng);
      totalKm += latLng1.distanceTo(latLng2) / 1000;
    }
    return Math.round(totalKm * 0.621371); // convert to miles
  }, [filteredItems]);

  // Helper to build custom pin icons
  const createPinIcon = (item: BucketListItem, isSelected: boolean) => {
    let pinColor = '#f59e0b'; // amber
    let emoji = '💭';
    if (item.status === 'completed') {
      pinColor = '#10b981'; // emerald
      emoji = '✅';
    } else if (item.status === 'planned') {
      pinColor = '#0284c7'; // sky blue
      emoji = '📅';
    }

    return L.divIcon({
      className: 'custom-bucket-pin',
      html: `
        <div style="
          background: ${pinColor};
          width: ${isSelected ? '36px' : '30px'};
          height: ${isSelected ? '36px' : '30px'};
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          border: 2px solid white;
          transition: all 0.2s ease;
        ">
          <span style="transform: rotate(45deg); font-size: ${isSelected ? '15px' : '12px'};">
            ${emoji}
          </span>
        </div>
      `,
      iconSize: [isSelected ? 36 : 30, isSelected ? 36 : 30],
      iconAnchor: [isSelected ? 18 : 15, isSelected ? 36 : 30],
    });
  };

  // 1. Initialize Leaflet Map lifecycle on the container (independent of clicks/active items)
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    // Clean up any stale leaflet ID if hot-reloaded or re-mounted
    if ((container as any)._leaflet_id && mapInstanceRef.current) {
      try {
        mapInstanceRef.current.remove();
      } catch {}
      mapInstanceRef.current = null;
    }
    if ((container as any)._leaflet_id) {
      delete (container as any)._leaflet_id;
    }

    if (!mapInstanceRef.current) {
      const map = L.map(container, {
        zoomControl: false,
        attributionControl: false,
        maxZoom: 19,
        scrollWheelZoom: false, // Prevents map from capturing mouse wheel and hijacking page scrolling
      }).setView(NJ_COORDINATES, NJ_ZOOM);

      L.control.zoom({ position: 'topright' }).addTo(map);

      // Enable scroll wheel zoom when user focuses/clicks map, disable when mouse leaves
      map.on('focus', () => {
        map.scrollWheelZoom.enable();
      });
      container.addEventListener('mouseleave', () => {
        map.scrollWheelZoom.disable();
      });

      // 100% Free OpenStreetMap tiles (No API key needed, never prompts for billing or keys)
      const tileLayer = L.tileLayer(
        'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }
      );
      tileLayer.addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // ResizeObserver ensures map tiles recalculate size whenever layout or sidebar shifts
    const resizeObserver = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    });
    resizeObserver.observe(container);

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
      resizeObserver.disconnect();
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch {}
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // 2. Invalidate map size whenever layoutMode or mapSize switches (split <-> map)
  useEffect(() => {
    if (mapInstanceRef.current) {
      const timer = setTimeout(() => {
        mapInstanceRef.current?.invalidateSize();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [layoutMode, mapSize]);

  // 3. Update markers and route loop when filteredItems or showRouteLoop changes (NOT on activeItemId change!)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear existing markers
    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    if (polylineRef.current) {
      polylineRef.current.remove();
      polylineRef.current = null;
    }

    const bounds = L.latLngBounds([]);
    const pointsForLoop: L.LatLngExpression[] = [];

    filteredItems.forEach((item) => {
      if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) return;

      const isSelected = item.id === activeItemId;
      const customIcon = createPinIcon(item, isSelected);
      const marker = L.marker([item.lat, item.lng], { icon: customIcon }).addTo(map);

      // Popup
      marker.bindPopup(`
        <div style="font-family: sans-serif; min-width: 200px; padding: 2px;">
          <h4 style="font-weight: bold; margin: 0 0 4px 0; color: #1c1917; font-size: 14px;">${item.title}</h4>
          <p style="margin: 0 0 4px 0; font-size: 11px; color: #78716c;">📍 ${item.location}</p>
          <span style="display: inline-block; font-size: 10px; font-weight: bold; padding: 2px 8px; border-radius: 9999px; background: #fff1f2; color: #be123c;">
            ${item.category}
          </span>
          <p style="margin: 6px 0 0 0; font-size: 11px; color: #44403c; line-height: 1.3;">${(item.special || '').substring(0, 95)}...</p>
          <button onclick="window.__openBucketFocus && window.__openBucketFocus('${item.id}')" style="margin-top: 8px; width: 100%; padding: 5px 8px; background: linear-gradient(to right, #f43f5e, #ec4899); color: white; border: none; border-radius: 8px; font-size: 11px; font-weight: bold; cursor: pointer; box-shadow: 0 1px 3px rgba(0,0,0,0.15);">
            View Up Close &amp; Details →
          </button>
        </div>
      `);

      marker.on('click', () => {
        setActiveItemId(item.id);
        const el = document.getElementById(`bucket-card-${item.id}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });

      markersRef.current[item.id] = marker;
      bounds.extend([item.lat, item.lng]);
      pointsForLoop.push([item.lat, item.lng]);
    });

    // Draw connecting road trip route loop if enabled
    if (showRouteLoop && pointsForLoop.length > 1) {
      const fullLoop = [...pointsForLoop, pointsForLoop[0]];
      const polyline = L.polyline(fullLoop, {
        color: '#f43f5e',
        weight: 3.5,
        opacity: 0.85,
        dashArray: '8, 8',
      }).addTo(map);
      polylineRef.current = polyline;
    }

    // Only auto-fit bounds when items list actually changes, NOT on every card selection!
    const currentHash = filteredItems.map((i) => i.id).join(',');
    if (currentHash !== prevItemsHashRef.current) {
      const isInitialMount = prevItemsHashRef.current === '';
      prevItemsHashRef.current = currentHash;
      if (isInitialMount) {
        // Zoom in on New Jersey by default on initial page load
        map.setView(NJ_COORDINATES, NJ_ZOOM);
      } else if (bounds.isValid() && filteredItems.length > 0) {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
      } else {
        map.setView(NJ_COORDINATES, NJ_ZOOM);
      }
    }
  }, [filteredItems, showRouteLoop]);

  // 4. Update pin styling when activeItemId changes WITHOUT resetting camera bounds
  useEffect(() => {
    filteredItems.forEach((item) => {
      const marker = markersRef.current[item.id];
      if (marker) {
        const isSelected = item.id === activeItemId;
        marker.setIcon(createPinIcon(item, isSelected));
      }
    });
  }, [activeItemId, filteredItems]);

  // Fit all pins manually
  const handleFitAllBounds = () => {
    if (!mapInstanceRef.current) return;
    const bounds = L.latLngBounds([]);
    filteredItems.forEach((item) => {
      if (Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
        bounds.extend([item.lat, item.lng]);
      }
    });
    if (bounds.isValid() && filteredItems.length > 0) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [45, 45], maxZoom: 13 });
    } else {
      mapInstanceRef.current.setView(NJ_COORDINATES, NJ_ZOOM);
    }
  };

  // Center and zoom in on New Jersey
  const handleZoomToNJ = () => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo(NJ_COORDINATES, NJ_ZOOM, { duration: 1.2 });
  };

  // Fly to destination on map when card clicked
  const handleFlyTo = (item: BucketListItem) => {
    setActiveItemId(item.id);
    if (window.innerWidth < 1024) {
      setLayoutMode('map');
    }
    setTimeout(() => {
      if (mapInstanceRef.current && Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
        mapInstanceRef.current.flyTo([item.lat, item.lng], 12, { duration: 1.2 });
        const marker = markersRef.current[item.id];
        if (marker) {
          marker.openPopup();
        }
      }
    }, 50);
    // On mobile / tablet, scroll map into view if clicked
    const mapEl = mapContainerRef.current;
    if (mapEl && window.innerWidth < 1024 && layoutMode !== 'list') {
      mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Open modal for new item
  const handleOpenAddModal = () => {
    if (!isUnlocked) {
      if (onOpenUnlockModal) onOpenUnlockModal();
      return;
    }
    setEditingItem(null);
    setFormTitle('');
    setFormLocation('');
    setFormCategory('State Park');
    setFormStatus('wishlist');
    setFormSeason('');
    setFormLat('42.0');
    setFormLng('-77.0');
    setFormSpecial('');
    setFormTip('');
    setFormNotes('');
    setFormImageUrl('');
    setFormGoogleMapsUrl('');
    setFormSourceUrl('');
    setFormRating(undefined);
    setRawPlaceSummary('');
    setLocationSearchResults([]);
    setSearchQueryInput('');
    setIsModalOpen(true);
  };

  // Open modal to edit existing item
  const handleOpenEditModal = (item: BucketListItem) => {
    if (!isUnlocked) {
      if (onOpenUnlockModal) onOpenUnlockModal();
      return;
    }
    setEditingItem(item);
    setFormTitle(item.title);
    setFormLocation(item.location);
    setFormCategory(item.category);
    setFormStatus(item.status);
    setFormSeason(item.season || '');
    setFormLat(item.lat.toString());
    setFormLng(item.lng.toString());
    setFormSpecial(item.special);
    setRawPlaceSummary(item.special);
    setFormTip(item.coupleTip || '');
    setFormNotes(item.notes || '');
    setFormImageUrl(item.imageUrl || '');
    setFormGoogleMapsUrl(item.googleMapsUrl || '');
    setFormSourceUrl(item.sourceUrl || '');
    setFormRating(item.rating);
    setLocationSearchResults([]);
    setSearchQueryInput(item.title);
    setIsModalOpen(true);
  };

  // Google Maps & Places Search with auto-cover photo and details
  const handleSearchDestination = (query: string) => {
    setSearchQueryInput(query);
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    if (!query.trim() || query.trim().length < 2) {
      setLocationSearchResults([]);
      setIsSearchingLocation(false);
      return;
    }

    setIsSearchingLocation(true);
    searchDebounceRef.current = setTimeout(async () => {
      try {
        const apiKey = settings.googleMapsApiKey || (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY;
        const results = await searchDestinations(query, apiKey);
        setLocationSearchResults(results);
      } catch (err) {
        console.warn('Destination search error:', err);
      } finally {
        setIsSearchingLocation(false);
      }
    }, 350);
  };

  const handleSelectSearchResult = (result: PlaceSearchResult) => {
    setFormTitle(result.title);
    setFormLocation(result.location);
    setFormCategory(result.category);
    setFormLat(result.lat.toFixed(5));
    setFormLng(result.lng.toFixed(5));
    setFormImageUrl(result.imageUrl);
    setFormSpecial(result.special);
    setRawPlaceSummary(result.special);
    if (result.season) setFormSeason(result.season);
    if (result.coupleTip) setFormTip(result.coupleTip);
    if (result.googleMapsUrl) setFormGoogleMapsUrl(result.googleMapsUrl);
    if (result.rating) setFormRating(result.rating);
    setLocationSearchResults([]);
    setSearchQueryInput(result.title);
  };

  // Form Submit
  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isUnlocked) return;

    const titleClean = formTitle.trim() || 'Untitled Dream Destination';
    const locClean = formLocation.trim() || 'Somewhere Beautiful';
    const defaultMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${titleClean} ${locClean}`)}`;

    const itemToSave: BucketListItem = {
      id: editingItem ? editingItem.id : `dest-${Date.now()}`,
      title: titleClean,
      location: locClean,
      category: formCategory,
      status: formStatus,
      season: formSeason.trim() || undefined,
      lat: Number(formLat) || 42.0,
      lng: Number(formLng) || -77.0,
      special: formSpecial.trim() || `An unforgettable journey to ${titleClean} in ${locClean} filled with wonder and romance.`,
      coupleTip: formTip.trim() || undefined,
      notes: formNotes.trim() || undefined,
      imageUrl: formImageUrl.trim() || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
      createdAt: editingItem?.createdAt || Date.now(),
      googleMapsUrl: formGoogleMapsUrl.trim() || defaultMapsUrl,
      sourceUrl: formSourceUrl.trim() || undefined,
      rating: formRating,
    };

    if (editingItem) {
      onUpdateItem(itemToSave);
    } else {
      onAddItem(itemToSave);
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#fb7185', '#34d399', '#fbbf24'],
      });
    }

    setIsModalOpen(false);
  };

  // Handlers for Road Trip Origin & Radius selection
  const handleSelectOrigin = (origin: RoadTripOrigin) => {
    setSelectedOrigin(origin);
    try {
      localStorage.setItem('picturesofme_bucket_list_origin_hub', JSON.stringify(origin));
    } catch {}
    setShowOriginSearch(false);
    setCustomOriginResults([]);
    setOriginMessage(null);
  };

  const handleSelectRadius = (radius: number | null) => {
    setMaxRadiusMiles(radius);
    try {
      localStorage.setItem('picturesofme_bucket_list_radius', JSON.stringify(radius));
    } catch {}
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setOriginMessage('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    setOriginMessage(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setIsLocating(false);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let placeName = 'My Current Location 📍';
        let shortName = 'My Location';
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data.address || {};
            const city = addr.city || addr.town || addr.village || addr.county || 'Local Area';
            const state = addr.state ? `, ${addr.state}` : '';
            placeName = `${city}${state} (My Location 📍)`;
            shortName = city;
          }
        } catch {
          // ignore
        }

        const newOrigin: RoadTripOrigin = {
          id: 'current-gps',
          name: placeName,
          shortName,
          lat,
          lng,
          description: 'GPS coordinates from your device',
          isCustom: true,
        };
        handleSelectOrigin(newOrigin);
      },
      (err) => {
        setIsLocating(false);
        setOriginMessage('Could not retrieve GPS position. Please check location permissions.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSearchOrigin = async (query: string) => {
    if (!query.trim()) return;
    setIsGeocodingOrigin(true);
    setOriginMessage(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          query
        )}&addressdetails=1&limit=5`
      );
      if (res.ok) {
        const list = await res.json();
        if (list.length === 0) {
          setOriginMessage(`No areas found for "${query}". Try typing a city, state or zip code.`);
        } else {
          const formatted: RoadTripOrigin[] = list.map((item: any, idx: number) => {
            const title = item.name || item.display_name.split(',')[0];
            const addr = item.address || {};
            const city = addr.city || addr.town || addr.village || addr.county || title;
            const state = addr.state ? `, ${addr.state}` : '';
            return {
              id: `custom-${idx}-${Date.now()}`,
              name: `${city}${state}`,
              shortName: city,
              lat: parseFloat(item.lat),
              lng: parseFloat(item.lon),
              description: item.display_name,
              isCustom: true,
            };
          });
          setCustomOriginResults(formatted);
        }
      }
    } catch {
      setOriginMessage('Failed to reach geocoding service. Please check your internet connection.');
    } finally {
      setIsGeocodingOrigin(false);
    }
  };

  // Open modal pre-filled with search for attractions in an area
  const handleOpenAddModalWithSearch = (initialQuery: string) => {
    if (!isUnlocked) {
      if (onOpenUnlockModal) onOpenUnlockModal();
      return;
    }
    handleOpenAddModal();
    handleSearchDestination(initialQuery);
  };

  // Add a curated suggestion with 1 click
  const handleAddCuratedSuggestion = (sugg: typeof curatedSuggestions[0]) => {
    if (!isUnlocked) {
      if (onOpenUnlockModal) onOpenUnlockModal();
      return;
    }

    const newItem: BucketListItem = {
      ...sugg,
      id: `dest-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      status: 'wishlist',
      createdAt: Date.now(),
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${sugg.title} ${sugg.location}`)}`,
    };

    onAddItem(newItem);
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 },
      colors: ['#fb7185', '#38bdf8', '#34d399', '#fbbf24'],
    });
  };

  // Quick Status Toggle with celebratory confetti when completing
  const handleToggleStatus = (item: BucketListItem, newStatus: BucketListStatus) => {
    if (!isUnlocked) {
      if (onOpenUnlockModal) onOpenUnlockModal();
      return;
    }
    onUpdateItem({ ...item, status: newStatus });
    if (newStatus === 'completed') {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10b981', '#34d399', '#6ee7b7', '#fb7185'],
      });
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6 space-y-3 sm:space-y-5">
      {/* ================= COMPACT HERO STATS BANNER ================= */}
      <div className="bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400 rounded-2xl sm:rounded-3xl p-3 sm:p-4 text-white shadow-md relative overflow-hidden transition-all duration-300">
        {/* Subtle decorative watermark */}
        <Compass className="absolute -bottom-6 -right-6 w-32 h-32 sm:w-44 sm:h-44 text-white/10 pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          {/* Title & Couple Tag */}
          <div className="flex items-center justify-between sm:block">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-2xl font-serif font-bold tracking-tight">
                Our Travel Bucket List 🌲
              </h2>
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-white text-[11px] font-semibold">
                <Sparkles className="w-3 h-3 text-amber-200" />
                <span>{partner1} &amp; {partner2}</span>
              </span>
            </div>

            {/* Completion Percentage Badge on Mobile */}
            <div className="sm:hidden font-mono font-bold text-xs bg-black/20 px-2 py-0.5 rounded-lg text-amber-200">
              {stats.progressPct}% Explored
            </div>
          </div>

          {/* Right Header Controls: Quick Stats pill & Collapse toggle */}
          <div className="flex items-center justify-between sm:justify-end gap-2">
            {isHeroCollapsed && (
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-semibold bg-white/20 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                <span>✅ {stats.visited}</span>
                <span>📅 {stats.planned}</span>
                <span>💭 {stats.wishlist}</span>
                <span className="text-amber-200 font-mono font-bold">{stats.progressPct}%</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setIsHeroCollapsed(!isHeroCollapsed)}
              className="px-2.5 py-1 bg-white/20 hover:bg-white/30 rounded-full text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer backdrop-blur-sm"
              title={isHeroCollapsed ? "Expand stats banner" : "Collapse banner for more map view"}
            >
              <span className="hidden sm:inline">{isHeroCollapsed ? 'Show Stats' : 'Collapse'}</span>
              {isHeroCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {!isHeroCollapsed && (
          <div className="mt-3 pt-3 border-t border-white/15 animate-in fade-in duration-200">
            {/* Compact Inline Counter Badges */}
            <div className="grid grid-cols-4 gap-1.5 sm:flex sm:items-center sm:gap-2">
              <div className="bg-white/20 backdrop-blur-md px-2 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-white/20 text-center min-w-0">
                <span className="block text-sm sm:text-lg font-bold font-mono leading-tight">{stats.visited}</span>
                <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-rose-100 font-semibold block truncate">Visited ✅</span>
              </div>
              <div className="bg-white/20 backdrop-blur-md px-2 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-white/20 text-center min-w-0">
                <span className="block text-sm sm:text-lg font-bold font-mono leading-tight">{stats.planned}</span>
                <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-rose-100 font-semibold block truncate">Planned 📅</span>
              </div>
              <div className="bg-white/20 backdrop-blur-md px-2 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-white/20 text-center min-w-0">
                <span className="block text-sm sm:text-lg font-bold font-mono leading-tight">{stats.wishlist}</span>
                <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-rose-100 font-semibold block truncate">Wishlist 💭</span>
              </div>
              <div className="bg-white/20 backdrop-blur-md px-2 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-white/20 text-center min-w-0">
                <span className="block text-sm sm:text-lg font-bold font-mono leading-tight">{stats.total}</span>
                <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-rose-100 font-semibold block truncate">Total 🗺️</span>
              </div>
            </div>

            {/* Slim Progress Bar */}
            <div className="mt-2.5 sm:mt-3 pt-2 sm:pt-2.5 border-t border-white/15 flex items-center justify-between gap-3 text-[11px]">
              <span className="hidden sm:inline font-bold text-white/90">Trip Goal Progress:</span>
              <span className="hidden sm:inline font-mono font-bold text-amber-200">{stats.progressPct}% Explored</span>
              <div className="w-full sm:max-w-xs bg-black/25 h-1.5 sm:h-2 rounded-full overflow-hidden p-0.5">
                <div 
                  className="bg-white h-full rounded-full transition-all duration-500 shadow-sm"
                  style={{ width: `${stats.progressPct}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= TOOLBAR & VIEW CONTROLS ================= */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-3 sm:p-4 rounded-2xl border border-stone-200 shadow-xs">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search restaurants, parks, waterfalls, dining, sights..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400"
          />
        </div>

        {/* Category Dropdown Filter */}
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 text-xs font-bold text-stone-700 bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 cursor-pointer"
        >
          <option value="all">All Categories 🏕️</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>
          ))}
        </select>

        {/* Road Trip Route Loop Toggle */}
        <button
          onClick={() => setShowRouteLoop(!showRouteLoop)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
            showRouteLoop
              ? 'bg-rose-50 border-rose-300 text-rose-700 shadow-xs'
              : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
          }`}
          title="Connect destinations into an optimal road trip loop"
        >
          <Route className="w-4 h-4 text-rose-500" />
          <span className="hidden sm:inline">Road Trip Route</span>
          {showRouteLoop && loopMiles > 0 && (
            <span className="font-mono text-[10px] bg-rose-200 text-rose-900 px-1.5 py-0.5 rounded-full">
              ~{loopMiles} mi
            </span>
          )}
        </button>

        {/* Mobile View Mode Switcher (Cards vs Map) */}
        <div className="flex lg:hidden items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200">
          <button
            onClick={() => setLayoutMode('split')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              layoutMode !== 'map' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            <ListIcon className="w-3.5 h-3.5" />
            <span>Cards</span>
          </button>
          <button
            onClick={() => setLayoutMode('map')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              layoutMode === 'map' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>Map</span>
          </button>
        </div>

        {/* View Mode Switcher (Split, Map, List) */}
        <div className="hidden lg:flex items-center gap-1 bg-stone-100 p-1 rounded-xl">
          <button
            onClick={() => setLayoutMode('split')}
            className={`p-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
              layoutMode === 'split' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-800'
            }`}
            title="Split Screen: Cards + Interactive Map"
          >
            <Columns className="w-3.5 h-3.5" />
            <span>Split</span>
          </button>
          <button
            onClick={() => setLayoutMode('map')}
            className={`p-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
              layoutMode === 'map' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-800'
            }`}
            title="Map View"
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>Map</span>
          </button>
          <button
            onClick={() => setLayoutMode('list')}
            className={`p-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
              layoutMode === 'list' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-800'
            }`}
            title="List Cards View"
          >
            <ListIcon className="w-3.5 h-3.5" />
            <span>Cards</span>
          </button>
        </div>

        {/* Add Destination Button (Protected) */}
        {isUnlocked ? (
          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm shadow-rose-200 transition-all cursor-pointer active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Destination</span>
          </button>
        ) : (
          <button
            onClick={onOpenUnlockModal}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-stone-100 hover:bg-rose-50 text-stone-600 hover:text-rose-600 text-xs font-bold rounded-xl border border-stone-200 transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Destination</span>
          </button>
        )}
      </div>

      {/* ================= STATUS PILL FILTERS ================= */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
          <button
            onClick={() => setSelectedStatus('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              selectedStatus === 'all'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
            }`}
          >
            All Places ({items.length})
          </button>
          <button
            onClick={() => setSelectedStatus('wishlist')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
              selectedStatus === 'wishlist'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
            }`}
          >
            <span>💭 Wishlist ({stats.wishlist})</span>
          </button>
          <button
            onClick={() => setSelectedStatus('planned')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
              selectedStatus === 'planned'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
            }`}
          >
            <span>📅 Planned ({stats.planned})</span>
          </button>
          <button
            onClick={() => setSelectedStatus('completed')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
              selectedStatus === 'completed'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
            }`}
          >
            <span>✅ Visited ({stats.visited})</span>
          </button>
        </div>

        {/* Curated Recommendations Trigger Banner */}
        <button
          onClick={() => setShowSuggestions(!showSuggestions)}
          className="text-xs font-bold text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5 text-rose-500" />
          <span>Road Trip Ideas ({filteredSuggestions.length} near {selectedOrigin.shortName})</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showSuggestions ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* ================= CURATED RECOMMENDATIONS ACCORDION ================= */}
      {showSuggestions && (
        <div className="bg-gradient-to-br from-amber-50/80 via-rose-50/60 to-pink-50/70 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border-2 border-rose-200/80 shadow-md animate-in fade-in slide-in-from-top-3 duration-300 space-y-3.5 sm:space-y-4">
          
          {/* Header row */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif text-lg sm:text-xl font-bold text-stone-900 flex items-center gap-1.5">
                  <Compass className="w-5 h-5 text-rose-500 shrink-0" />
                  <span>Popular Road Trip Escapes</span>
                </h3>
                <span className="text-xs font-mono font-bold bg-rose-200/90 text-rose-900 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                  🚗 {maxRadiusMiles ? `Within ${maxRadiusMiles} mi` : 'All Distances'} of {selectedOrigin.shortName}
                </span>
              </div>
              <p className="text-xs text-stone-600 mt-1 max-w-2xl leading-snug">
                Driving distances are calculated directly from your selected travel hub. Select a regional hub below, use your device GPS, or search any city to explore road trips anywhere!
              </p>
            </div>
            <button
              onClick={() => setShowSuggestions(false)}
              className="p-1.5 text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-200/60 cursor-pointer transition-colors"
              title="Close road trip recommendations"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Road Trip Origin Hub & Radius Controls Bar */}
          <div className="bg-white/95 backdrop-blur-xs rounded-2xl p-3 sm:p-3.5 border border-rose-200 shadow-2xs space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span className="shrink-0">Center Hub:</span>
                <span className="font-mono text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100 truncate max-w-[200px] sm:max-w-md">
                  {selectedOrigin.name}
                </span>
              </div>

              {/* Radius Selector */}
              <div className="flex items-center gap-1 shrink-0 overflow-x-auto pb-0.5 sm:pb-0">
                <span className="text-[11px] font-semibold text-stone-500 mr-1 shrink-0">Radius:</span>
                {RADIUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    onClick={() => handleSelectRadius(opt.value)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                      maxRadiusMiles === opt.value
                        ? 'bg-rose-500 text-white shadow-2xs'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Hub Pills & Location / Search buttons */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-stone-100">
              <span className="text-[10px] uppercase tracking-wider font-bold text-stone-400 mr-0.5">Quick Hubs:</span>
              {PRESET_ROAD_TRIP_ORIGINS.slice(0, 5).map((hub) => (
                <button
                  key={hub.id}
                  onClick={() => handleSelectOrigin(hub)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    selectedOrigin.id === hub.id
                      ? 'bg-rose-100 text-rose-900 border border-rose-300 font-bold shadow-2xs'
                      : 'bg-stone-50 hover:bg-stone-100 text-stone-600 border border-stone-200'
                  }`}
                >
                  {hub.shortName}
                </button>
              ))}

              {/* More Hubs Dropdown */}
              <select
                value={selectedOrigin.id}
                onChange={(e) => {
                  const found = PRESET_ROAD_TRIP_ORIGINS.find((h) => h.id === e.target.value);
                  if (found) handleSelectOrigin(found);
                }}
                className="text-xs bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200 rounded-full px-2.5 py-1 cursor-pointer focus:outline-hidden focus:ring-1 focus:ring-rose-400"
              >
                <option value="" disabled>More Hubs...</option>
                {PRESET_ROAD_TRIP_ORIGINS.map((hub) => (
                  <option key={hub.id} value={hub.id}>
                    {hub.name}
                  </option>
                ))}
              </select>

              {/* Use My GPS Location Button */}
              <button
                onClick={handleUseCurrentLocation}
                disabled={isLocating}
                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-full text-xs font-bold transition-all inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                title="Calculate road trips from your current device GPS position"
              >
                <Locate className={`w-3 h-3 text-amber-600 ${isLocating ? 'animate-spin' : ''}`} />
                <span>{isLocating ? 'Locating...' : 'My Location 📍'}</span>
              </button>

              {/* Custom Search Toggle */}
              <button
                onClick={() => setShowOriginSearch(!showOriginSearch)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all inline-flex items-center gap-1 cursor-pointer ${
                  showOriginSearch
                    ? 'bg-stone-800 text-white'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200'
                }`}
              >
                <Search className="w-3 h-3" />
                <span>Search Area</span>
              </button>
            </div>

            {/* Expandable Custom Area Search Box */}
            {showOriginSearch && (
              <div className="pt-2 border-t border-stone-100 animate-in fade-in duration-200">
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSearchOrigin(customSearchText);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={customSearchText}
                      onChange={(e) => setCustomSearchText(e.target.value)}
                      placeholder="Type any city, town, national park, or zip code (e.g. Cleveland, OH, Denver, CO)..."
                      className="w-full text-xs pl-8 pr-3 py-1.5 rounded-xl border border-stone-300 focus:outline-hidden focus:ring-2 focus:ring-rose-400 bg-white"
                      autoFocus
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isGeocodingOrigin || !customSearchText.trim()}
                    className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1 shrink-0"
                  >
                    {isGeocodingOrigin ? <RefreshCw className="w-3 h-3 animate-spin" /> : 'Set Center 📍'}
                  </button>
                </form>

                {/* Search Error */}
                {originMessage && (
                  <p className="text-[11px] text-rose-600 mt-1 font-medium">{originMessage}</p>
                )}

                {/* Custom Search Results Dropdown */}
                {customOriginResults.length > 0 && (
                  <div className="mt-2 bg-white rounded-xl border border-stone-200 shadow-sm divide-y divide-stone-100 max-h-48 overflow-y-auto">
                    {customOriginResults.map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => {
                          handleSelectOrigin(res);
                          setCustomOriginResults([]);
                          setShowOriginSearch(false);
                          setCustomSearchText('');
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-rose-50 flex items-center justify-between text-xs transition-colors cursor-pointer"
                      >
                        <div>
                          <p className="font-bold text-stone-800">{res.name}</p>
                          <p className="text-[10px] text-stone-500 truncate max-w-sm">{res.description}</p>
                        </div>
                        <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md shrink-0">
                          Set Origin 📍
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {displayedSuggestions.length === 0 ? (
              <div className="col-span-full bg-white rounded-2xl p-6 sm:p-8 text-center border border-rose-200 shadow-xs space-y-3">
                <Compass className="w-10 h-10 text-rose-400 mx-auto animate-bounce" />
                {availableSuggestions.length === 0 ? (
                  <>
                    <h4 className="font-serif font-bold text-base text-stone-800">
                      🎉 You've added all 16 road trip escapes to your bucket list!
                    </h4>
                    <p className="text-xs text-stone-500 max-w-md mx-auto">
                      Use the Search bar above to search and add any other dream national park, city, or beach worldwide.
                    </p>
                  </>
                ) : (
                  <>
                    <h4 className="font-serif font-bold text-base text-stone-800">
                      No road trip escapes within {maxRadiusMiles} miles of {selectedOrigin.shortName}
                    </h4>
                    <p className="text-xs text-stone-500 max-w-md mx-auto">
                      The closest curated spot is <strong className="text-stone-800">{availableSuggestions[0]?.title}</strong>, located <strong>{availableSuggestions[0]?.distanceMiles} miles</strong> away.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        onClick={() => handleSelectRadius(null)}
                        className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                      >
                        Show All Distances 🗺️
                      </button>
                      <button
                        onClick={() => handleOpenAddModalWithSearch(selectedOrigin.name)}
                        className="px-3 py-1.5 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
                      >
                        Search Google Maps for {selectedOrigin.shortName} Attractions 🔍
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              displayedSuggestions.map((sugg) => (
                <div 
                  key={sugg.id}
                  className="bg-white rounded-2xl p-3.5 border border-rose-100 shadow-xs flex flex-col justify-between hover:shadow-md transition-all duration-300 animate-in fade-in zoom-in-95"
                >
                  <div>
                    <div className="relative aspect-[16/9] rounded-xl overflow-hidden mb-2.5">
                      <img 
                        src={sugg.imageUrl} 
                        alt={sugg.title} 
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover" 
                      />
                      <span className="absolute bottom-2 left-2 bg-stone-900/85 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {sugg.category}
                      </span>
                      <span className="absolute top-2 right-2 bg-emerald-700 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                        🚗 {sugg.distanceMiles} mi from {selectedOrigin.shortName}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-1">
                      <h4 className="font-bold text-sm text-stone-900 leading-snug">{sugg.title}</h4>
                      <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md shrink-0">
                        {sugg.distanceMiles} mi
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                      <span>{sugg.location}</span>
                    </p>
                    <p className="text-xs text-stone-700 mt-2 leading-snug line-clamp-3">
                      {sugg.special}
                    </p>
                    {sugg.coupleTip && (
                      <div className="mt-2.5 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-snug">
                        <span className="font-bold">Couple's Tip: </span>{sugg.coupleTip}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 mt-3 border-t border-stone-100 flex items-center justify-between">
                    <span className="text-[10px] font-mono font-medium text-stone-500">
                      Best: {sugg.season}
                    </span>
                    <button
                      onClick={() => handleAddCuratedSuggestion(sugg)}
                      className="px-3 py-1 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-xs font-bold rounded-lg shadow-2xs transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add to Wishlist</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ================= MAIN SPLIT VIEW (LIST + MAP) ================= */}
      <div className={`grid gap-5 items-start ${
        layoutMode === 'split' 
          ? 'grid-cols-1 lg:grid-cols-12' 
          : layoutMode === 'map' 
            ? 'grid-cols-1' 
            : 'grid-cols-1'
      }`}>
        {/* Left Column: Bucket List Cards (Shown in 'split' or 'list' mode) */}
        {layoutMode !== 'map' && (
          <div className={`${
            layoutMode === 'split' 
              ? (mapSize === 'compact' ? 'lg:col-span-8' : mapSize === 'large' ? 'lg:col-span-6' : 'lg:col-span-7') 
              : 'w-full'
          } space-y-3.5 transition-all duration-300`}>
            {filteredItems.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border-2 border-dashed border-stone-200">
                <Compass className="w-12 h-12 text-stone-300 mx-auto mb-3" />
                <h3 className="font-serif text-xl font-bold text-stone-700">No destinations found</h3>
                <p className="text-xs text-stone-500 mt-1 max-w-xs mx-auto">
                  Try adjusting your search or filters, or add a dream spot for you and your partner to visit!
                </p>
                {isUnlocked && (
                  <button
                    onClick={handleOpenAddModal}
                    className="mt-4 px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
                  >
                    Add a Destination
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {filteredItems.map((item) => {
                  const isActive = item.id === activeItemId;
                  return (
                    <div
                      key={item.id}
                      id={`bucket-card-${item.id}`}
                      onClick={() => {
                        setActiveItemId(item.id);
                        setFocusedItemId(item.id);
                        // On desktop split view, gently center the map pin in background if visible
                        if (window.innerWidth >= 1024 && layoutMode === 'split' && mapInstanceRef.current && Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
                          mapInstanceRef.current.panTo([item.lat, item.lng]);
                        }
                      }}
                      className={`bg-white rounded-2xl border transition-all duration-300 overflow-hidden flex flex-col justify-between cursor-pointer ${
                        isActive
                          ? 'border-rose-400 ring-2 ring-rose-300/60 shadow-lg'
                          : 'border-stone-200/90 hover:border-stone-300 shadow-xs hover:shadow-md'
                      }`}
                    >
                      <div>
                        {/* Destination Photo Header */}
                        <div className="relative aspect-[16/10] bg-stone-900 overflow-hidden group">
                          <img
                            src={item.imageUrl || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80'}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                          {/* Hover view details cue */}
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/80 text-white text-xs font-bold shadow-lg">
                              <Eye className="w-3.5 h-3.5 text-rose-300" />
                              <span>View up close &amp; details</span>
                            </span>
                          </div>

                          {/* Status Pill on Photo */}
                          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider shadow-xs ${
                              item.status === 'completed'
                                ? 'bg-emerald-600 text-white'
                                : item.status === 'planned'
                                  ? 'bg-sky-600 text-white'
                                  : 'bg-amber-500 text-stone-900'
                            }`}>
                              {item.status === 'completed' ? 'Visited ✅' : item.status === 'planned' ? 'Planned 📅' : 'Wishlist 💭'}
                            </span>
                            <span className="text-[10px] font-bold bg-white/95 text-stone-800 px-2.5 py-1 rounded-full shadow-xs">
                              {item.category}
                            </span>
                            {item.rating && (
                              <span className="text-[10px] font-bold bg-amber-400 text-stone-900 px-2 py-1 rounded-full shadow-xs flex items-center gap-0.5">
                                <Star className="w-2.5 h-2.5 fill-stone-900 text-stone-900" />
                                <span>{item.rating.toFixed(1)}</span>
                              </span>
                            )}
                            {item.sourceUrl && (
                              <a
                                href={item.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-bold shadow-xs transition-colors"
                                title={getSourceMeta(item.sourceUrl).label}
                              >
                                <span>{getSourceMeta(item.sourceUrl).icon}</span>
                                <span>{getSourceMeta(item.sourceUrl).shortLabel}</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>

                          {/* Action Buttons for Unlocked Editors */}
                          {isUnlocked && (
                            <div className="absolute top-2.5 right-2.5 flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenEditModal(item);
                                }}
                                className="p-1.5 rounded-full bg-white/90 hover:bg-white text-stone-700 shadow-md"
                                title="Edit Destination"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (window.confirm(`Delete "${item.title}" from your bucket list?`)) {
                                    onDeleteItem(item.id);
                                  }
                                }}
                                className="p-1.5 rounded-full bg-white/90 hover:bg-red-500 hover:text-white text-red-500 shadow-md"
                                title="Delete Destination"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          {/* Title on Photo Bottom */}
                          <div className="absolute bottom-2.5 left-3 right-3 text-white">
                            <h3 className="font-serif text-base sm:text-lg font-bold leading-snug drop-shadow-md">
                              {item.title}
                            </h3>
                            <p className="text-[11px] text-stone-200 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
                              <span className="truncate">{item.location}</span>
                            </p>
                          </div>
                        </div>

                        {/* Card Details Body */}
                        <div className="p-3.5 space-y-2.5">
                          {/* What makes it special */}
                          <p className="text-xs text-stone-700 leading-relaxed line-clamp-3">
                            {item.special}
                          </p>

                          {/* Couple's Tip */}
                          {item.coupleTip && (
                            <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200 text-[11px] text-amber-950 leading-snug flex items-start gap-1.5">
                              <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold">Couple's Tip: </span>
                                <span>{item.coupleTip}</span>
                              </div>
                            </div>
                          )}

                          {/* Couple Notes if present */}
                          {item.notes && (
                            <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-200/80 text-[11px] text-rose-950 font-handwriting text-sm leading-snug">
                              📝 "{item.notes}"
                            </div>
                          )}

                          {/* Card Links: Google Maps & Source/Video Link */}
                          <div className="pt-0.5 flex flex-wrap items-center gap-2">
                            <a
                              href={item.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.title} ${item.location}`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg border border-rose-200 transition-colors"
                              title="Open in Google Maps"
                            >
                              <MapPin className="w-3 h-3 text-rose-500" />
                              <span>View on Google Maps</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>

                            {item.sourceUrl && (
                              <a
                                href={item.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-pink-700 hover:text-pink-800 bg-pink-50 hover:bg-pink-100 px-2.5 py-1 rounded-lg border border-pink-200 transition-colors shadow-2xs"
                                title={getSourceMeta(item.sourceUrl).label}
                              >
                                <span>{getSourceMeta(item.sourceUrl).icon}</span>
                                <span>{getSourceMeta(item.sourceUrl).label}</span>
                                <ExternalLink className="w-2.5 h-2.5 text-pink-500" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Card Footer: Status Switcher */}
                      <div className="px-3.5 py-2.5 bg-stone-50 border-t border-stone-100 flex items-center justify-between text-xs">
                        <span className="text-[10px] font-mono text-stone-500">
                          {item.season ? `Best: ${item.season}` : 'Year-round'}
                        </span>

                        {isUnlocked ? (
                          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => handleToggleStatus(item, 'wishlist')}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                                item.status === 'wishlist'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300 font-extrabold'
                                  : 'text-stone-400 hover:text-stone-700'
                              }`}
                              title="Mark as Wishlist"
                            >
                              Wishlist
                            </button>
                            <button
                              onClick={() => handleToggleStatus(item, 'planned')}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                                item.status === 'planned'
                                  ? 'bg-sky-100 text-sky-800 border border-sky-300 font-extrabold'
                                  : 'text-stone-400 hover:text-stone-700'
                              }`}
                              title="Mark as Planned"
                            >
                              Planned
                            </button>
                            <button
                              onClick={() => handleToggleStatus(item, 'completed')}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                                item.status === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 font-extrabold'
                                  : 'text-stone-400 hover:text-stone-700'
                              }`}
                              title="Mark as Visited!"
                            >
                              Visited
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] font-bold text-stone-600 flex items-center gap-1">
                            <span>View on Map</span>
                            <Navigation className="w-3 h-3 text-rose-500" />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Right Column: Interactive Leaflet Map (Shown in 'split' on lg screens, or full-width in 'map' mode; hidden on mobile in 'split' mode to keep card scroll butter-smooth) */}
        <div className={`${
          layoutMode === 'split' 
            ? `hidden lg:block ${mapSize === 'compact' ? 'lg:col-span-4' : mapSize === 'large' ? 'lg:col-span-6' : 'lg:col-span-5'} lg:sticky lg:top-[calc(var(--site-header-height,136px)+16px)] lg:self-start lg:z-10 ${
                mapSize === 'compact' 
                  ? 'lg:h-[min(480px,calc(100vh-var(--site-header-height,136px)-32px))]' 
                  : mapSize === 'large' 
                    ? 'lg:h-[calc(100vh-var(--site-header-height,136px)-32px)]' 
                    : 'lg:h-[min(560px,calc(100vh-var(--site-header-height,136px)-32px))]'
              }` 
            : layoutMode === 'map' 
              ? 'w-full h-[calc(100vh-130px)] min-h-[500px] relative z-0' 
              : 'hidden'
        } min-h-[380px] transition-all duration-300 isolate`}>
          <div className="w-full h-full min-h-[380px] rounded-3xl overflow-hidden border-2 border-stone-200 shadow-md relative bg-stone-100 isolate">
            <div ref={mapContainerRef} className="w-full h-full min-h-[380px]" />

            {/* Map Top Floating Controls: Fit All, Zoom NJ & Dynamic Size Switcher */}
            <div className="absolute top-3 left-3 right-3 z-30 flex items-center justify-between gap-1.5 pointer-events-none">
              <div className="flex items-center gap-1.5 pointer-events-auto">
                {layoutMode === 'map' && (
                  <button
                    type="button"
                    onClick={() => {
                      setLayoutMode('split');
                      setTimeout(() => {
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }, 50);
                    }}
                    className="bg-stone-900/95 hover:bg-stone-900 text-white px-3 py-1.5 rounded-xl border border-stone-800 shadow-md text-[11px] font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer backdrop-blur-md"
                    title="Return to destination cards"
                  >
                    <ListIcon className="w-3.5 h-3.5 text-rose-400" />
                    <span>← Cards</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleFitAllBounds}
                  className="bg-white/95 hover:bg-white text-stone-700 hover:text-stone-900 px-2.5 py-1.5 rounded-xl border border-stone-200 shadow-md text-[11px] font-bold flex items-center gap-1 transition-all active:scale-95 cursor-pointer backdrop-blur-md"
                  title="Fit all destinations on map"
                >
                  <Compass className="w-3.5 h-3.5 text-rose-500" />
                  <span className="hidden sm:inline">Fit All</span>
                </button>

                <button
                  type="button"
                  onClick={handleZoomToNJ}
                  className="bg-white/95 hover:bg-white text-stone-700 hover:text-rose-600 px-2.5 py-1.5 rounded-xl border border-stone-200 shadow-md text-[11px] font-bold flex items-center gap-1 transition-all active:scale-95 cursor-pointer backdrop-blur-md"
                  title="Center and zoom in on New Jersey"
                >
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  <span>Zoom NJ 🏖️</span>
                </button>
              </div>

              {/* Dynamic Size Switcher in Split Mode */}
              {layoutMode === 'split' && (
                <div className="pointer-events-auto bg-white/95 backdrop-blur-md p-1 rounded-xl border border-stone-200 shadow-md flex items-center gap-1 text-[10px] font-bold mr-10">
                  <span className="text-stone-400 px-0.5 hidden xl:inline">Map:</span>
                  <button
                    type="button"
                    onClick={() => handleSetMapSize('compact')}
                    className={`px-1.5 py-0.5 rounded-lg transition-all cursor-pointer ${
                      mapSize === 'compact'
                        ? 'bg-rose-500 text-white shadow-2xs font-extrabold'
                        : 'text-stone-600 hover:bg-stone-100'
                    }`}
                    title="Compact map size (leaves more room for cards)"
                  >
                    S
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetMapSize('medium')}
                    className={`px-1.5 py-0.5 rounded-lg transition-all cursor-pointer ${
                      mapSize === 'medium'
                        ? 'bg-rose-500 text-white shadow-2xs font-extrabold'
                        : 'text-stone-600 hover:bg-stone-100'
                    }`}
                    title="Balanced map size"
                  >
                    M
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetMapSize('large')}
                    className={`px-1.5 py-0.5 rounded-lg transition-all cursor-pointer ${
                      mapSize === 'large'
                        ? 'bg-rose-500 text-white shadow-2xs font-extrabold'
                        : 'text-stone-600 hover:bg-stone-100'
                    }`}
                    title="Expanded map size"
                  >
                    L
                  </button>
                </div>
              )}
            </div>

            {/* Map Floating Legend */}
            <div className="absolute bottom-3 left-3 z-30 bg-white/90 backdrop-blur-md px-3 py-2 rounded-xl border border-stone-200 shadow-sm text-[10px] font-bold flex items-center gap-2.5">
              <span className="flex items-center gap-1 text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Visited
              </span>
              <span className="flex items-center gap-1 text-sky-700">
                <span className="w-2 h-2 rounded-full bg-sky-500"></span> Planned
              </span>
              <span className="flex items-center gap-1 text-amber-700">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span> Wishlist
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= ADD / EDIT DESTINATION MODAL ================= */}
      {isModalOpen && (
        <div 
          ref={modalScrollContainerRef}
          className="fixed inset-0 z-[10000] overflow-y-auto overscroll-contain bg-black/70 backdrop-blur-xs p-3 sm:p-6"
        >
          {/* Centering Wrapper that never pushes content into negative coordinates */}
          <div className="min-h-full flex items-start sm:items-center justify-center py-4 sm:py-8">
            <div className="relative w-full max-w-xl bg-white rounded-3xl p-5 sm:p-7 shadow-2xl border border-stone-200 animate-in fade-in zoom-in-95 duration-200">
              {/* Sticky Top Header with Close Button */}
              <div className="sticky -top-5 sm:-top-7 -mx-5 sm:-mx-7 px-5 sm:px-7 pt-4 pb-3 mb-4 bg-white/95 backdrop-blur-md border-b border-stone-100 rounded-t-3xl z-20 flex items-start justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold mb-1">
                    <Compass className="w-3.5 h-3.5" />
                    <span>{editingItem ? 'Edit Destination' : 'Add Dream Trip Destination'}</span>
                  </div>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 leading-tight">
                    {editingItem ? 'Update Trip Spot' : 'Where Should We Go Next?'}
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Add national parks, restaurants, romantic getaways, or scenic summits to your bucket list.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors shrink-0 -mt-1 -mr-1 cursor-pointer"
                  title="Close (Esc)"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveForm} className="space-y-4">
              {/* Google Maps & Places Live Search Box */}
              <div className="p-3.5 bg-gradient-to-r from-stone-50 via-rose-50/40 to-stone-50 rounded-2xl border border-stone-200 shadow-2xs">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold text-stone-700 flex items-center gap-1.5 uppercase tracking-wider">
                    <MapPin className="w-3.5 h-3.5 text-rose-500" />
                    <span>Search Destination (Google Maps &amp; Places)</span>
                  </label>
                  <span className="text-[10px] text-stone-400 font-medium">
                    Auto-pulls cover photo &amp; details
                  </span>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={searchQueryInput}
                    placeholder="Type e.g. Blue Pointe Grille, Watkins Glen, Carbone NYC, Banff..."
                    onChange={(e) => handleSearchDestination(e.target.value)}
                    className="w-full pl-9 pr-20 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 shadow-inner"
                  />
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />

                  {searchQueryInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQueryInput('');
                        setLocationSearchResults([]);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 text-xs px-1.5 py-0.5 rounded-md hover:bg-stone-100 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {isSearchingLocation && (
                  <div className="flex items-center gap-2 mt-2 px-1 text-xs text-rose-600 animate-pulse font-medium">
                    <Sparkles className="w-3.5 h-3.5 animate-spin" />
                    <span>Searching Google Maps &amp; places for cover photo &amp; details...</span>
                  </div>
                )}

                {/* Search Results Dropdown List */}
                {locationSearchResults.length > 0 && (
                  <div className="mt-2.5 bg-white rounded-xl border border-stone-200 overflow-hidden shadow-lg divide-y divide-stone-100 max-h-72 overflow-y-auto">
                    <div className="px-3 py-1.5 bg-stone-50 text-[10px] uppercase tracking-wider font-bold text-stone-500 flex items-center justify-between">
                      <span>Found {locationSearchResults.length} places (Click to auto-fill)</span>
                      <span className="text-rose-600 font-bold">Cover photo ready ✨</span>
                    </div>
                    {locationSearchResults.map((res, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleSelectSearchResult(res)}
                        className="p-2.5 hover:bg-rose-50/80 cursor-pointer transition-colors flex items-center gap-3 group"
                      >
                        {/* Cover Photo Thumbnail */}
                        <div className="w-14 h-14 rounded-lg bg-stone-200 overflow-hidden shrink-0 shadow-2xs relative">
                          {res.imageUrl ? (
                            <img
                              src={res.imageUrl}
                              alt={res.title}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-stone-400">
                              <Camera className="w-5 h-5" />
                            </div>
                          )}
                          <span className="absolute bottom-0 right-0 bg-black/60 text-white text-[9px] px-1 rounded-tl-sm font-bold">
                            {res.source === 'google-maps' ? 'GM' : 'Wiki'}
                          </span>
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-xs text-stone-900 group-hover:text-rose-600 truncate">
                              {res.title}
                            </p>
                            {res.rating && (
                              <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.2 rounded-sm flex items-center gap-0.5 shrink-0">
                                <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                                {res.rating.toFixed(1)}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-500 truncate mt-0.5">
                            📍 {res.location}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] bg-stone-100 text-stone-700 px-2 py-0.5 rounded-full font-semibold">
                              {res.category}
                            </span>
                            <span className="text-[10px] text-rose-500 font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                              Auto-fill form →
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cover Photo Live Preview (When photo is populated) */}
              {formImageUrl && (
                <div className="relative rounded-2xl overflow-hidden border border-stone-200 shadow-md group">
                  <div className="h-40 w-full bg-stone-900 overflow-hidden">
                    <img
                      src={formImageUrl}
                      alt={formTitle || 'Destination Cover'}
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none" />

                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/90 text-white text-[10px] font-bold backdrop-blur-md shadow-xs">
                      <Sparkles className="w-3 h-3" />
                      <span>Cover Photo Ready ✨</span>
                    </span>
                    {formRating && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-full bg-amber-400 text-stone-900 text-[10px] font-bold backdrop-blur-md shadow-xs">
                        <Star className="w-3 h-3 fill-stone-900 text-stone-900" />
                        <span>{formRating.toFixed(1)}</span>
                      </span>
                    )}
                  </div>

                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    {formSourceUrl && (
                      <a
                        href={formSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pink-600/90 hover:bg-pink-600 text-white text-[10px] font-bold shadow-md transition-colors"
                        title={getSourceMeta(formSourceUrl).label}
                      >
                        <span>{getSourceMeta(formSourceUrl).icon}</span>
                        <span>{getSourceMeta(formSourceUrl).shortLabel}</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                    {formGoogleMapsUrl && (
                      <a
                        href={formGoogleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 hover:bg-white text-stone-800 text-[10px] font-bold shadow-md transition-colors"
                      >
                        <MapPin className="w-3 h-3 text-rose-500" />
                        <span>Google Maps</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>

                  <div className="absolute bottom-2.5 left-3 right-3 text-white pointer-events-none">
                    <h4 className="font-serif font-bold text-sm sm:text-base leading-snug drop-shadow-md">
                      {formTitle || 'Preview Destination'}
                    </h4>
                    <p className="text-[11px] text-stone-200 truncate mt-0.5">
                      📍 {formLocation || 'Location will show here'}
                    </p>
                  </div>
                </div>
              )}

              {/* Title & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Destination Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Watkins Glen State Park"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Location / City, State *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Finger Lakes, NY"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400"
                  />
                </div>
              </div>

              {/* Category & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-bold"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Current Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-bold"
                  >
                    <option value="wishlist">💭 Wishlist (Future Dream)</option>
                    <option value="planned">📅 Planned (Booking Soon)</option>
                    <option value="completed">✅ Visited (Completed!)</option>
                  </select>
                </div>
              </div>

              {/* Best Season & Image URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Best Season / Timing
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Autumn Foliage, New Moon Weekends"
                    value={formSeason}
                    onChange={(e) => setFormSeason(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Photo URL (Unsplash or Image Link)
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400"
                  />
                </div>
              </div>

              {/* Coordinates (Latitude & Longitude) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                    Latitude
                  </label>
                  <input
                    type="text"
                    required
                    value={formLat}
                    onChange={(e) => setFormLat(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                    Longitude
                  </label>
                  <input
                    type="text"
                    required
                    value={formLng}
                    onChange={(e) => setFormLng(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg font-mono"
                  />
                </div>
              </div>

              {/* What makes it special (Optional with Dynamic Suggested Edits) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                    <span>What Makes It Special?</span>
                    <span className="text-[10px] text-stone-400 font-normal">(Optional)</span>
                  </label>

                  {specialSuggestions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const randomSugg = specialSuggestions[Math.floor(Math.random() * specialSuggestions.length)];
                        setFormSpecial(randomSugg.text);
                      }}
                      className="text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-rose-500" />
                      <span>Auto-Suggest Description</span>
                    </button>
                  )}
                </div>

                <textarea
                  rows={3}
                  placeholder={`e.g. The romantic atmosphere, scenic viewpoints, or why ${formTitle || 'this spot'} in ${formLocation || 'the area'} is special to us...`}
                  value={formSpecial}
                  onChange={(e) => setFormSpecial(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 leading-relaxed"
                />

                {/* Clickable Suggested Edits Chips based on searched place & location */}
                {specialSuggestions.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-stone-400 block">
                      💡 Click to insert a suggested description for {formTitle || 'this destination'}:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {specialSuggestions.map((sugg, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setFormSpecial(sugg.text)}
                          className={`text-[11px] px-2.5 py-1 rounded-lg border text-left transition-all flex items-center gap-1 cursor-pointer shadow-2xs ${
                            formSpecial === sugg.text
                              ? 'bg-rose-100 text-rose-800 border-rose-300 font-bold ring-1 ring-rose-400'
                              : 'bg-white hover:bg-rose-50/80 text-stone-700 hover:text-rose-700 border-stone-200'
                          }`}
                          title={sugg.text}
                        >
                          <span>{sugg.icon}</span>
                          <span>{sugg.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Instagram Reel / Video / Source Link (Optional) */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-pink-500" />
                    <span>Instagram Reel / Video / Source Link</span>
                  </span>
                  <span className="text-[10px] text-stone-400 font-normal">Optional</span>
                </label>
                <div className="relative">
                  <input
                    type="url"
                    placeholder="https://www.instagram.com/reel/... (or TikTok, YouTube, blog post)"
                    value={formSourceUrl}
                    onChange={(e) => setFormSourceUrl(e.target.value)}
                    className="w-full pl-9 pr-24 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400"
                  />
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-stone-400">
                    <LinkIcon className="w-3.5 h-3.5" />
                  </div>
                  {formSourceUrl && (
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-pink-100 text-pink-700 flex items-center gap-1 shadow-2xs">
                        <span>{getSourceMeta(formSourceUrl).icon}</span>
                        <span>{getSourceMeta(formSourceUrl).shortLabel}</span>
                      </span>
                    </div>
                  )}
                </div>
                <p className="text-[10px] text-stone-400 mt-1">
                  Have an Instagram Reel, TikTok, or YouTube video saved of this spot? Paste it here to watch it anytime directly from the destination card!
                </p>
              </div>

              {/* Couple Tip & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                    <span>Couple's Pro-Tip</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Hike early before 9am, bring red light headlamps..."
                    value={formTip}
                    onChange={(e) => setFormTip(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Our Personal Notes / Itinerary
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Cabin rental booked for October..."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400"
                  />
                </div>
              </div>

              {/* Sticky Bottom Actions Bar */}
              <div className="sticky -bottom-5 sm:-bottom-7 -mx-5 sm:-mx-7 px-5 sm:px-7 py-3 mt-4 bg-white/95 backdrop-blur-md border-t border-stone-200 rounded-b-3xl z-20 flex items-center justify-between gap-2 shadow-sm">
                <button
                  type="button"
                  onClick={() => modalScrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="text-xs text-stone-500 hover:text-stone-800 flex items-center gap-1 font-semibold cursor-pointer py-1 px-2 rounded-lg hover:bg-stone-100 transition-colors"
                  title="Scroll back to top"
                >
                  <ArrowUp className="w-3.5 h-3.5 text-rose-500" />
                  <span className="hidden sm:inline">Back to top</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-bold bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer"
                  >
                    {editingItem ? 'Save Changes' : 'Add to Bucket List'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
      )}
      {/* Close-Up Focus Modal (Same as main page polaroids) */}
      <BucketFocusModal
        item={focusedItem}
        isOpen={!!focusedItem}
        onClose={() => setFocusedItemId(null)}
        onToggleStatus={handleToggleStatus}
        onEdit={handleOpenEditModal}
        onDelete={onDeleteItem}
        onFlyTo={handleFlyTo}
        onPrev={handlePrevFocused}
        onNext={handleNextFocused}
        hasPrev={focusedIndex > 0}
        hasNext={focusedIndex >= 0 && focusedIndex < filteredItems.length - 1}
        currentIndex={focusedIndex >= 0 ? focusedIndex : undefined}
        totalCount={filteredItems.length}
        isUnlocked={isUnlocked}
        originName={selectedOrigin?.shortName}
        distanceMiles={focusedDistance}
        partner1={partner1}
        partner2={partner2}
      />
    </div>
  );
};
