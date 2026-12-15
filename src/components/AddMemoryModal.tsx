import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  X, 
  Upload, 
  Link as LinkIcon, 
  MapPin, 
  Calendar, 
  Heart, 
  Sparkles, 
  Music, 
  Image as ImageIcon,
  Search,
  Navigation,
  HelpCircle,
  Check,
  Video,
  Play,
  Film,
  Plus,
  Trash2
} from 'lucide-react';
import type { Memory, MemoryLocation, PhotoItem, MoodType, TapeStyle, StickerType, CoupleSettings, PhotoFilter } from '../types';
import { getCouplePartners } from '../types';
import { uploadImage } from '../services/storageService';
import { formatImageUrl, isGoogleDriveUrl, isVideoMedia, getVideoEmbedDetails } from '../utils/imageUrl';
import { searchLocations, getCurrentCoordinates, reverseGeocode, extractStateHint, US_STATES, type LocationResult } from '../services/locationService';
import { MemoryAudioPlayer } from './MemoryAudioPlayer';
import { useBodyScrollLock } from '../utils/scrollLock';

interface AddMemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (memory: Memory) => void;
  editMemory?: Memory | null;
  settings: CoupleSettings;
}

export const AddMemoryModal: React.FC<AddMemoryModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editMemory,
  settings,
}) => {
  useBodyScrollLock(isOpen);

  const [title, setTitle] = useState(editMemory?.title || '');
  const [date, setDate] = useState(editMemory?.date || new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(editMemory?.time || '7:00 PM');
  
  // Location states
  const [locationName, setLocationName] = useState(editMemory?.location.name || '');
  const [locationCity, setLocationCity] = useState(editMemory?.location.city || '');
  const [lat, setLat] = useState<number>(editMemory?.location.lat || 39.8407);
  const [lng, setLng] = useState<number>(editMemory?.location.lng || -75.1843);
  const [extraLocations, setExtraLocations] = useState<MemoryLocation[]>(editMemory?.extraLocations || []);
  const [stateFilter, setStateFilter] = useState<string>(() => {
    const hint = extractStateHint(editMemory?.location.city || '');
    return hint ? hint.abbr : '';
  });

  // Extra stop search states
  const [activeExtraSearchIdx, setActiveExtraSearchIdx] = useState<number | null>(null);
  const [extraSearchInput, setExtraSearchInput] = useState('');
  const [extraSearchResults, setExtraSearchResults] = useState<LocationResult[]>([]);
  const [isSearchingExtraLoc, setIsSearchingExtraLoc] = useState(false);
  
  // Location search autocomplete states
  const [locSearchInput, setLocSearchInput] = useState('');
  const [searchResults, setSearchResults] = useState<LocationResult[]>([]);
  const [isSearchingLoc, setIsSearchingLoc] = useState(false);
  const [isGettingGPS, setIsGettingGPS] = useState(false);

  // Photos state (clean out any legacy "Photo" placeholder captions)
  const [photos, setPhotos] = useState<PhotoItem[]>(
    editMemory?.photos.map((p) => ({
      ...p,
      url: formatImageUrl(p.url),
      caption: p.caption === 'Photo' ? '' : (p.caption || ''),
    })) || [
      {
        id: 'p-default',
        url: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=1000&q=80',
        caption: '',
        filter: 'warm',
      },
    ]
  );

  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoCaption, setNewPhotoCaption] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const [partner1, partner2] = getCouplePartners(settings);

  // Other memory properties
  const [note, setNote] = useState(editMemory?.note || '');
  const [writtenBy, setWrittenBy] = useState<string>(
    editMemory?.writtenBy || partner1
  );
  const [mood, setMood] = useState<MoodType>(editMemory?.mood || 'romantic');
  const [tagInput, setTagInput] = useState(editMemory?.tags.join(', ') || 'Date Night, Favorite');
  const [songTitle, setSongTitle] = useState(editMemory?.songTitle || '');
  const [songUrl, setSongUrl] = useState(editMemory?.songUrl || '');
  const [tapeStyle, setTapeStyle] = useState<TapeStyle>(editMemory?.tapeStyle || 'rose');
  const [sticker, setSticker] = useState<StickerType>(editMemory?.sticker || 'heart');
  const [secretNote, setSecretNote] = useState(editMemory?.secretNote || '');
  const [favorite, setFavorite] = useState(editMemory?.favorite || false);

  const moods: { label: string; value: MoodType }[] = [
    { label: '🌹 Romantic', value: 'romantic' },
    { label: '☕ Cozy', value: 'cozy' },
    { label: '🌲 Adventure', value: 'adventure' },
    { label: '😂 Laughing', value: 'laughing' },
    { label: '💫 First Time', value: 'first-time' },
    { label: '🌌 Stargazing', value: 'stargazing' },
    { label: '🍕 Foodie', value: 'foodie' },
  ];

  const tapeStyles: { label: string; value: TapeStyle }[] = [
    { label: 'Rose Gold', value: 'rose' },
    { label: 'Kraft Paper', value: 'kraft' },
    { label: 'Polka Dots', value: 'washi-dots' },
    { label: 'Sage Botanical', value: 'sage' },
    { label: 'Lilac Grid', value: 'grid' },
  ];

  const stickers: { label: string; value: StickerType; emoji: string }[] = [
    { label: 'Heart', value: 'heart', emoji: '💖' },
    { label: 'Stars', value: 'stars', emoji: '✨' },
    { label: 'Camera', value: 'camera', emoji: '📷' },
    { label: 'Coffee', value: 'coffee', emoji: '☕' },
    { label: 'Kiss', value: 'kiss', emoji: '💋' },
    { label: 'Ticket', value: 'ticket', emoji: '🎟️' },
    { label: 'Wine', value: 'wine', emoji: '🍷' },
  ];

  // Effective state hint: explicit State dropdown OR auto-detected from Stop 1 / previous stops
  const effectiveStateHint =
    stateFilter ||
    extractStateHint(locationCity)?.abbr ||
    extraLocations.map((l) => extractStateHint(l.city)?.abbr).find(Boolean) ||
    '';

  // Auto-update stateFilter when user types a state in City/State field
  useEffect(() => {
    const detected = extractStateHint(locationCity);
    if (detected && !stateFilter) {
      setStateFilter(detected.abbr);
    }
  }, [locationCity]);

  // Debounced auto lookup location search (Stop 1)
  useEffect(() => {
    if (!locSearchInput || locSearchInput.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingLoc(true);
      const results = await searchLocations(locSearchInput, {
        stateHint: effectiveStateHint || undefined,
        lat,
        lng,
      });
      setSearchResults(results);
      setIsSearchingLoc(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [locSearchInput, effectiveStateHint, lat, lng]);

  // Debounced auto lookup location search (Extra Stops)
  useEffect(() => {
    if (activeExtraSearchIdx === null || !extraSearchInput || extraSearchInput.trim().length < 2) {
      setExtraSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingExtraLoc(true);
      const results = await searchLocations(extraSearchInput, {
        stateHint: effectiveStateHint || undefined,
        lat,
        lng,
      });
      setExtraSearchResults(results);
      setIsSearchingExtraLoc(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [extraSearchInput, activeExtraSearchIdx, effectiveStateHint, lat, lng]);

  // Synchronize or reset form fields whenever modal opens or editMemory changes
  useEffect(() => {
    if (!isOpen) return;

    if (editMemory) {
      setTitle(editMemory.title);
      setDate(editMemory.date);
      setTime(editMemory.time || '7:00 PM');
      setLocationName(editMemory.location.name);
      setLocationCity(editMemory.location.city);
      setLat(editMemory.location.lat);
      setLng(editMemory.location.lng);
      setExtraLocations(editMemory.extraLocations || []);
      setStateFilter(extractStateHint(editMemory.location.city)?.abbr || '');
      setPhotos(
        editMemory.photos.map((p) => ({
          ...p,
          url: formatImageUrl(p.url),
          caption: p.caption === 'Photo' ? '' : (p.caption || ''),
        }))
      );
      setNote(editMemory.note || '');
      setWrittenBy(editMemory.writtenBy || partner1);
      setMood(editMemory.mood || 'romantic');
      setTagInput(editMemory.tags.join(', '));
      setSongTitle(editMemory.songTitle || '');
      setSongUrl(editMemory.songUrl || '');
      setTapeStyle(editMemory.tapeStyle || 'rose');
      setSticker(editMemory.sticker || 'heart');
      setSecretNote(editMemory.secretNote || '');
      setFavorite(editMemory.favorite || false);
    } else {
      setTitle('');
      setDate(new Date().toISOString().split('T')[0]);
      setTime('7:00 PM');
      setLocationName('');
      setLocationCity('');
      setLat(39.8407);
      setLng(-75.1843);
      setExtraLocations([]);
      setStateFilter('');
      setPhotos([
        {
          id: 'p-default',
          url: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=1000&q=80',
          caption: '',
          filter: 'warm',
        },
      ]);
      setNote('');
      setWrittenBy(partner1);
      setMood('romantic');
      setTagInput('Date Night, Favorite');
      setSongTitle('');
      setSongUrl('');
      setTapeStyle('rose');
      setSticker('heart');
      setSecretNote('');
      setFavorite(false);
    }
    setNewPhotoUrl('');
    setNewPhotoCaption('');
    setLocSearchInput('');
    setSearchResults([]);
    setActiveExtraSearchIdx(null);
    setExtraSearchInput('');
    setExtraSearchResults([]);
  }, [isOpen, editMemory]);

  const handleSelectLocation = (loc: LocationResult) => {
    setLocationName(loc.name);
    setLocationCity(loc.city);
    setLat(loc.lat);
    setLng(loc.lng);
    const detected = extractStateHint(loc.city || loc.displayName);
    if (detected) setStateFilter(detected.abbr);
    setSearchResults([]);
    setLocSearchInput('');
  };

  const handleLookupCityCoordinates = async () => {
    const q = locationCity.trim() || locationName.trim();
    if (!q || q.length < 3) return;
    setIsSearchingLoc(true);
    const results = await searchLocations(q, {
      stateHint: effectiveStateHint || undefined,
      lat,
      lng,
    });
    setIsSearchingLoc(false);
    if (results && results.length > 0) {
      const best = results[0];
      setLat(best.lat);
      setLng(best.lng);
      if (!locationCity.trim()) {
        setLocationCity(best.city);
      }
    }
  };

  const handleAddExtraStop = () => {
    setExtraLocations((prev) => [
      ...prev,
      {
        name: '',
        city: stateFilter ? `${stateFilter}` : '',
        lat,
        lng,
      },
    ]);
  };

  const handleUpdateExtraStop = (idx: number, patch: Partial<MemoryLocation>) => {
    setExtraLocations((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveExtraStop = (idx: number) => {
    setExtraLocations((prev) => prev.filter((_, i) => i !== idx));
    if (activeExtraSearchIdx === idx) {
      setActiveExtraSearchIdx(null);
      setExtraSearchInput('');
      setExtraSearchResults([]);
    }
  };

  const handleLookupExtraStopCoordinates = async (idx: number) => {
    const stop = extraLocations[idx];
    if (!stop) return;
    const q = stop.city.trim() || stop.name.trim();
    if (!q || q.length < 2) return;
    setIsSearchingExtraLoc(true);
    const results = await searchLocations(q, {
      stateHint: extractStateHint(stop.city)?.abbr || effectiveStateHint || undefined,
      lat,
      lng,
    });
    setIsSearchingExtraLoc(false);
    if (results && results.length > 0) {
      const best = results[0];
      handleUpdateExtraStop(idx, {
        lat: best.lat,
        lng: best.lng,
        city: stop.city.trim() ? stop.city : best.city,
      });
    }
  };

  const handleGetCurrentLocation = async () => {
    setIsGettingGPS(true);
    const coords = await getCurrentCoordinates();
    if (coords) {
      setLat(coords.lat);
      setLng(coords.lng);
      const details = await reverseGeocode(coords.lat, coords.lng);
      if (details) {
        setLocationName(details.name);
        setLocationCity(details.city);
      }
    } else {
      alert('Could not access current location. Please ensure location permissions are enabled in your browser.');
    }
    setIsGettingGPS(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const result = await uploadImage(file, settings);
      const isVideo = result.mediaType === 'video' || file.type.startsWith('video/');
      setPhotos([
        ...photos,
        {
          id: `p-${Date.now()}`,
          url: result.url,
          caption: newPhotoCaption.trim(),
          filter: 'warm',
          mediaType: isVideo ? 'video' : 'image',
        },
      ]);
      setNewPhotoCaption('');
    } catch (err) {
      console.error('Upload failed:', err);
      alert('Could not upload media. Please check format or file size.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddPhotoByUrl = () => {
    const rawUrl = newPhotoUrl.trim();
    if (!rawUrl) return;
    
    const isVideo = isVideoMedia(rawUrl);
    // Automatically convert Google Drive / Dropbox share link to direct media URL if image!
    const formattedUrl = isVideo ? rawUrl : formatImageUrl(rawUrl);

    setPhotos([
      ...photos,
      {
        id: `p-${Date.now()}`,
        url: formattedUrl,
        caption: newPhotoCaption.trim(),
        filter: 'warm',
        mediaType: isVideo ? 'video' : 'image',
      },
    ]);
    setNewPhotoUrl('');
    setNewPhotoCaption('');
  };

  const handleUpdateCaption = (id: string, caption: string) => {
    setPhotos(photos.map((p) => (p.id === id ? { ...p, caption } : p)));
  };

  const handleUpdateFilter = (id: string, filter: PhotoFilter) => {
    setPhotos(photos.map((p) => (p.id === id ? { ...p, filter } : p)));
  };

  const handleRemovePhoto = (id: string) => {
    if (photos.length <= 1) {
      alert('Every date memory needs at least one photo or video!');
      return;
    }
    setPhotos(photos.filter((p) => p.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !locationName.trim() || !note.trim()) {
      alert('Please fill out the title, location, and a little note!');
      return;
    }

    let finalLat = Number(lat);
    let finalLng = Number(lng);

    // Auto-resolve coordinates if city or address was provided and coordinates are default or invalid
    if (locationCity.trim() && (!finalLat || !finalLng || (Math.abs(finalLat - 39.0997) < 0.001 && Math.abs(finalLng - (-94.5786)) < 0.001))) {
      try {
        const results = await searchLocations(locationCity.trim());
        if (results && results.length > 0) {
          finalLat = results[0].lat;
          finalLng = results[0].lng;
        }
      } catch {}
    }

    const tagsArray = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const cleanedExtraLocations = extraLocations
      .filter((loc) => loc.name.trim().length > 0)
      .map((loc) => ({
        name: loc.name.trim(),
        city: loc.city.trim(),
        lat: Number(loc.lat) || finalLat || 39.8407,
        lng: Number(loc.lng) || finalLng || -75.1843,
      }));

    const memoryToSave: Memory = {
      id: editMemory?.id || `mem-${Date.now()}`,
      title: title.trim(),
      date,
      time,
      location: {
        name: locationName.trim(),
        city: locationCity.trim(),
        lat: finalLat || 39.8407,
        lng: finalLng || -75.1843,
      },
      extraLocations: cleanedExtraLocations.length > 0 ? cleanedExtraLocations : undefined,
      photos: photos.map((p) => ({
        ...p,
        url: formatImageUrl(p.url),
        caption: p.caption === 'Photo' ? '' : p.caption?.trim(),
      })),
      note: note.trim(),
      writtenBy,
      mood,
      tags: tagsArray,
      favorite,
      songTitle: songTitle.trim() || undefined,
      songUrl: songUrl.trim() || undefined,
      tapeStyle,
      sticker,
      secretNote: secretNote.trim() || undefined,
      isSecretScratched: editMemory?.isSecretScratched || false,
      createdAt: editMemory?.createdAt || Date.now(),
      position: editMemory?.position,
      mobilePosition: editMemory?.mobilePosition,
    };

    onSave(memoryToSave);

    confetti({
      particleCount: 75,
      spread: 70,
      origin: { y: 0.6 },
    });

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[10000] overflow-y-auto overscroll-contain p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        className="min-h-full flex items-start sm:items-center justify-center py-4 sm:py-8"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="relative w-full max-w-2xl bg-[#faf7f2] rounded-3xl p-6 sm:p-8 shadow-2xl border border-stone-200">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer z-10"
          >
            <X className="w-5 h-5" />
          </button>

        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold mb-2">
            <Heart className="w-3.5 h-3.5 fill-rose-500" />
            <span>{editMemory ? 'Edit Memory' : 'Capture A Date Moment'}</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
            {editMemory ? 'Update This Moment' : 'Save A Beautiful Date'}
          </h2>
          <p className="font-handwriting text-stone-600 text-lg">
            Add pictures, dates, location, and your personal note for each other.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider">
              Date Title / Memory Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Sunset Cliffs & Gelato, Late Night Drive..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-base bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-serif font-bold text-stone-900"
            />
          </div>

          {/* Date & Time & Written By */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider">
                Date *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider">
                Time (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 7:30 PM"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider">
                Written By
              </label>
              <select
                value={writtenBy}
                onChange={(e) => setWrittenBy(e.target.value as any)}
                className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-semibold"
              >
                <option value={partner1}>{partner1}</option>
                <option value={partner2}>{partner2}</option>
                <option value="Both">Both of Us ❤️</option>
              </select>
            </div>
          </div>

          {/* ================= LOCATION SECTION WITH AUTO LOOKUP ================= */}
          <div className="p-4 bg-white/80 rounded-2xl border border-stone-200 space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-rose-500" />
                <span>Date Location &amp; Coordinates</span>
              </label>
              <button
                type="button"
                onClick={handleGetCurrentLocation}
                disabled={isGettingGPS}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-full border border-rose-200 transition-colors"
                title="Use current device location"
              >
                <Navigation className={`w-3 h-3 ${isGettingGPS ? 'animate-spin' : ''}`} />
                <span>{isGettingGPS ? 'Finding GPS...' : '📍 Use Current Location'}</span>
              </button>
            </div>

            {/* Auto Lookup Search Input + State Narrowing Filter */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="🔎 Search venue, park, or address (e.g. 'Nellie's Crumb Cafe', 'Longwood Gardens')..."
                    value={locSearchInput}
                    onChange={(e) => setLocSearchInput(e.target.value)}
                    className="w-full pl-9 pr-20 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 focus:bg-white text-stone-900"
                  />
                  {isSearchingLoc && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-stone-400 animate-pulse font-medium">
                      Searching...
                    </span>
                  )}
                </div>

                {/* Autocomplete Dropdown List */}
                {searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-xl z-30 max-h-52 overflow-y-auto divide-y divide-stone-100">
                    {searchResults.map((loc, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleSelectLocation(loc)}
                        className="p-2.5 hover:bg-rose-50 cursor-pointer transition-colors text-left"
                      >
                        <div className="font-bold text-xs text-stone-900 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>{loc.name}</span>
                        </div>
                        <div className="text-[11px] text-stone-500 truncate pl-5">
                          {loc.displayName}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* State Narrowing Dropdown (Auto-detected from City/State or selectable) */}
              <div className="sm:w-36 shrink-0">
                <select
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-bold text-stone-700 cursor-pointer"
                  title="Narrow location search to this state"
                >
                  <option value="">🌎 All States</option>
                  {Object.entries(US_STATES).map(([abbr, name]) => (
                    <option key={abbr} value={abbr}>
                      📍 {abbr} — {name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Selected Venue Name & City */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-stone-600 mb-1">
                  Venue / Place Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Nellie's Crumb Cafe, Monarch Coffee..."
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-600 mb-1 flex items-center justify-between">
                  <span>City / State or Address</span>
                  <button
                    type="button"
                    onClick={handleLookupCityCoordinates}
                    className="text-[10px] font-bold text-rose-500 hover:text-rose-600 underline cursor-pointer"
                  >
                    📍 Find Coordinates
                  </button>
                </label>
                <input
                  type="text"
                  placeholder="e.g. 1341 Delsea Dr Unit B, Deptford, NJ 08096"
                  value={locationCity}
                  onChange={(e) => setLocationCity(e.target.value)}
                  onBlur={handleLookupCityCoordinates}
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-semibold"
                />
              </div>
            </div>

            {/* Map Pin Drop Indicator */}
            <div className="flex items-center justify-between px-3 py-1.5 bg-rose-50/70 border border-rose-200/60 rounded-xl text-[11px]">
              <div className="flex items-center gap-1.5 text-stone-700">
                <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>
                  Stop 1 Pin: <strong className="text-stone-900">{locationName || 'Date Location'}</strong>
                </span>
                <span className="text-stone-400">({lat ? lat.toFixed(4) : '39.8324'}, {lng ? lng.toFixed(4) : '-75.1248'})</span>
              </div>
              <span className="text-emerald-700 font-bold flex items-center gap-1">
                ✓ Ready for Love Map
              </span>
            </div>

            {/* Extra Stops (Multi-Place Date Route) */}
            {extraLocations.map((stop, idx) => (
              <div
                key={idx}
                className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-900 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {idx + 2}
                    </span>
                    <span>Stop {idx + 2} (Connected on Love Map)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveExtraStop(idx)}
                    className="text-[11px] font-bold text-red-500 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                </div>

                {/* Smart Search for this Extra Stop */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={`🔎 Search Stop ${idx + 2}${effectiveStateHint ? ` (filtering ${effectiveStateHint})` : ''}...`}
                    value={activeExtraSearchIdx === idx ? extraSearchInput : ''}
                    onFocus={() => {
                      if (activeExtraSearchIdx !== idx) {
                        setActiveExtraSearchIdx(idx);
                        setExtraSearchInput('');
                        setExtraSearchResults([]);
                      }
                    }}
                    onChange={(e) => {
                      setActiveExtraSearchIdx(idx);
                      setExtraSearchInput(e.target.value);
                    }}
                    className="w-full pl-8 pr-20 py-1.5 text-xs bg-white border border-amber-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-400"
                  />
                  {isSearchingExtraLoc && activeExtraSearchIdx === idx && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-stone-400 animate-pulse">
                      Searching...
                    </span>
                  )}

                  {activeExtraSearchIdx === idx && extraSearchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-xl z-30 max-h-48 overflow-y-auto divide-y divide-stone-100">
                      {extraSearchResults.map((res, rIdx) => (
                        <div
                          key={rIdx}
                          onClick={() => {
                            handleUpdateExtraStop(idx, {
                              name: res.name,
                              city: res.city,
                              lat: res.lat,
                              lng: res.lng,
                            });
                            setActiveExtraSearchIdx(null);
                            setExtraSearchInput('');
                            setExtraSearchResults([]);
                          }}
                          className="p-2 hover:bg-amber-50 cursor-pointer transition-colors text-left"
                        >
                          <div className="font-bold text-xs text-stone-900 flex items-center gap-1.5">
                            <MapPin className="w-3 h-3 text-amber-600 shrink-0" />
                            <span>{res.name}</span>
                          </div>
                          <div className="text-[10px] text-stone-500 truncate pl-4.5">
                            {res.displayName}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Venue / Place Name *"
                    value={stop.name}
                    onChange={(e) => handleUpdateExtraStop(idx, { name: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-400 font-semibold"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="City / State or Address"
                      value={stop.city}
                      onChange={(e) => handleUpdateExtraStop(idx, { city: e.target.value })}
                      onBlur={() => handleLookupExtraStopCoordinates(idx)}
                      className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-400 font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => handleLookupExtraStopCoordinates(idx)}
                      className="px-2 py-1 text-[10px] font-bold bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg shrink-0 cursor-pointer"
                      title="Find Coordinates"
                    >
                      📍
                    </button>
                  </div>
                </div>
                <div className="text-[10px] text-stone-500">
                  Pin: <strong>{stop.name || `Stop ${idx + 2}`}</strong> ({stop.lat.toFixed(4)}, {stop.lng.toFixed(4)})
                </div>
              </div>
            ))}

            {/* Add Another Place Button */}
            <button
              type="button"
              onClick={handleAddExtraStop}
              className="w-full py-2 px-3 rounded-xl border border-dashed border-rose-300 bg-rose-50/50 hover:bg-rose-50 text-rose-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Place / Stop on This Date</span>
            </button>
          </div>

          {/* ================= PHOTOS & VIDEOS SECTION WITH EDITABLE CAPTION ================= */}
          <div className="p-4 bg-white/80 rounded-2xl border border-stone-200 space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center gap-1.5">
                <Film className="w-4 h-4 text-rose-500" />
                <span>Photos &amp; Videos ({photos.length}) &amp; Captions</span>
              </label>
              <span className="text-[11px] text-stone-500">
                Google Drive, YouTube, Video Link, or Upload
              </span>
            </div>

            {/* List of current photos/videos with inline editable caption! */}
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {photos.map((p, idx) => {
                const isVideo = isVideoMedia(p.url, p.mediaType);
                const ytDetails = getVideoEmbedDetails(p.url);

                return (
                  <div 
                    key={p.id} 
                    className="flex items-center gap-3 p-2 bg-stone-50 rounded-xl border border-stone-200"
                  >
                    <div className="relative w-14 h-14 rounded-lg overflow-hidden shrink-0 border border-stone-300 bg-stone-900">
                      {isVideo ? (
                        ytDetails?.thumbnail ? (
                          <div className="relative w-full h-full">
                            <img src={ytDetails.thumbnail} alt="video thumb" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                              <Play className="w-4 h-4 text-white fill-white" />
                            </div>
                          </div>
                        ) : (
                          <div className="relative w-full h-full bg-stone-900 flex items-center justify-center">
                            <video src={p.url} className="w-full h-full object-cover" muted playsInline />
                            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                              <Play className="w-4 h-4 text-white fill-white" />
                            </div>
                          </div>
                        )
                      ) : (
                        <img src={p.url} alt="pic" className="w-full h-full object-cover" />
                      )}
                      {isVideo && (
                        <span className="absolute bottom-0.5 right-0.5 bg-black/75 text-[9px] font-bold text-rose-300 px-1 rounded-xs flex items-center gap-0.5 pointer-events-none">
                          <Video className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-stone-700 flex items-center gap-1">
                          {isVideo ? <Video className="w-3 h-3 text-rose-500" /> : <ImageIcon className="w-3 h-3 text-stone-500" />}
                          <span>{isVideo ? 'Video' : 'Photo'} #{idx + 1} Caption:</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(p.id)}
                          className="text-stone-400 hover:text-red-500 p-1 cursor-pointer"
                          title="Remove media"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <input
                        type="text"
                        placeholder="Write a cute caption or leave blank..."
                        value={p.caption || ''}
                        onChange={(e) => handleUpdateCaption(p.id, e.target.value)}
                        className="w-full px-2.5 py-1 text-xs bg-white border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-handwriting text-base"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add More Photos / Videos Inputs */}
            <div className="pt-2 border-t border-stone-200 space-y-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1 flex gap-1.5">
                  <input
                    type="url"
                    placeholder="Paste Google Drive, YouTube, Video Link, or Image URL..."
                    value={newPhotoUrl}
                    onChange={(e) => setNewPhotoUrl(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400"
                  />
                  <button
                    type="button"
                    onClick={handleAddPhotoByUrl}
                    className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl shrink-0 transition-colors shadow-xs cursor-pointer"
                  >
                    Add Media
                  </button>
                </div>

                <label className="flex items-center justify-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 rounded-xl cursor-pointer text-xs font-bold shrink-0 transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'Uploading...' : 'Upload Media'}</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={isUploading}
                  />
                </label>
              </div>

              {/* Media Support hint */}
              <div className="p-2.5 bg-blue-50/80 border border-blue-200 rounded-xl flex items-start gap-2 text-[11px] text-blue-900 leading-snug">
                <HelpCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Photos &amp; Videos Supported:</span> Upload video clips (.mp4, .mov, .webm) or photos directly from your device, or paste a link from Google Drive, Google Photos, or YouTube!
                  <span className="font-semibold block text-blue-800 mt-0.5">
                    Tip: For Google Drive links, make sure sharing is set to <u>"Anyone with the link can view"</u>.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Story / Personal Note */}
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider">
              The Story / Personal Note *
            </label>
            <textarea
              required
              rows={3}
              placeholder="What happened? What made this date so special or funny? A message from your heart..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-handwriting text-xl leading-relaxed text-stone-900"
            />
          </div>

          {/* Secret Scratch-Off Note */}
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl">
            <label className="block text-xs font-bold text-amber-900 mb-1 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Secret Hidden Note (Optional Scratch-Off)</span>
            </label>
            <input
              type="text"
              placeholder="A secret surprise note or invitation for your partner to scratch off..."
              value={secretNote}
              onChange={(e) => setSecretNote(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-amber-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-400 font-medium"
            />
          </div>

          {/* Decorative Customizer: Mood, Washi Tape, Sticker */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider">
                Mood / Vibe
              </label>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value as any)}
                className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-semibold"
              >
                {moods.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider">
                Washi Tape Style
              </label>
              <select
                value={tapeStyle}
                onChange={(e) => setTapeStyle(e.target.value as any)}
                className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-semibold"
              >
                {tapeStyles.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider">
                Sticker
              </label>
              <select
                value={sticker}
                onChange={(e) => setSticker(e.target.value as any)}
                className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-semibold"
              >
                {stickers.map((s) => (
                  <option key={s.value} value={s.value}>{s.emoji} {s.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Song vibe & Tags */}
          <div className="space-y-3 p-3.5 bg-rose-50/50 rounded-2xl border border-rose-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Music className="w-3.5 h-3.5 text-rose-500" />
                    <span>Memory Song Title</span>
                  </span>
                  <span className="text-[10px] text-rose-600 font-normal">Autoplays on card open!</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lover — Taylor Swift"
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider flex items-center justify-between">
                  <span>Optional Song Link</span>
                  <span className="text-[10px] text-stone-400 font-normal">Spotify / YouTube / MP3</span>
                </label>
                <input
                  type="url"
                  placeholder="https://open.spotify.com/track/... or audio link"
                  value={songUrl}
                  onChange={(e) => setSongUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400"
                />
              </div>
            </div>

            {/* Live Audio Preview Test */}
            {(songTitle.trim() || songUrl.trim()) && (
              <div className="pt-1">
                <p className="text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1.5">
                  Live Melody Preview (Test Song):
                </p>
                <MemoryAudioPlayer
                  songTitle={songTitle}
                  songUrl={songUrl}
                  autoPlay={false}
                  variant="card"
                />
              </div>
            )}
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider">
              Tags (comma separated)
            </label>
            <input
              type="text"
              placeholder="e.g. Coffee, First Date, Sunset"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400"
            />
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-stone-200">
            <button
              type="button"
              onClick={() => setFavorite(!favorite)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                favorite ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              <Heart className={`w-4 h-4 ${favorite ? 'fill-rose-500 text-rose-500' : 'text-stone-400'}`} />
              <span>{favorite ? 'Marked as Favorite' : 'Mark as Favorite'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 text-xs sm:text-sm font-bold bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white rounded-xl shadow-md shadow-rose-200 transition-all active:scale-95"
              >
                {editMemory ? 'Save Changes' : 'Pin to Scrapbook'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  </div>
  );
};
