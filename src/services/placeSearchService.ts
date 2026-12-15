import type { BucketListCategory } from '../types';

export interface PlaceSearchResult {
  title: string;
  location: string;
  lat: number;
  lng: number;
  imageUrl: string;
  special: string;
  category: BucketListCategory;
  season?: string;
  coupleTip?: string;
  googleMapsUrl: string;
  rating?: number;
  source: 'google-maps' | 'wikimedia' | 'osm';
}

const CATEGORY_DEFAULT_PHOTOS: Record<BucketListCategory, string> = {
  'Restaurant': 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80',
  'State Park': 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
  'Waterfall': 'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1200&q=80',
  'Stargazing': 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=1200&q=80',
  'Hiking & Canyon': 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80',
  'Beach & Coastal': 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
  'City & Culture': 'https://images.unsplash.com/photo-1477959858617-67f30bc75b82?auto=format&fit=crop&w=1200&q=80',
  'Road Trip': 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80',
  'Romantic Getaway': 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=1200&q=80',
};

export const detectCategory = (text: string): BucketListCategory => {
  const t = text.toLowerCase();
  if (
    t.includes('restaurant') ||
    t.includes('bistro') ||
    t.includes('diner') ||
    t.includes('cafe') ||
    t.includes('café') ||
    t.includes('bakery') ||
    t.includes('eatery') ||
    t.includes('tavern') ||
    t.includes('grill') ||
    t.includes('pub') ||
    t.includes('brewery') ||
    t.includes('winery') ||
    t.includes('steakhouse') ||
    t.includes('sushi') ||
    t.includes('pizzeria') ||
    t.includes('pizza') ||
    t.includes('dining') ||
    t.includes('kitchen') ||
    t.includes('food') ||
    t.includes('cocktail bar')
  ) {
    return 'Restaurant';
  }
  if (t.includes('waterfall') || t.includes('falls') || t.includes('cascade')) return 'Waterfall';
  if (t.includes('dark sky') || t.includes('stargaz') || t.includes('astronomy') || t.includes('observatory') || t.includes('planetarium')) return 'Stargazing';
  if (t.includes('national park') || t.includes('state park') || t.includes('provincial park') || t.includes('nature reserve')) return 'State Park';
  if (t.includes('canyon') || t.includes('gorge') || t.includes('trail') || t.includes('hike') || t.includes('summit') || t.includes('peak') || t.includes('mountain') || t.includes('ridge')) return 'Hiking & Canyon';
  if (t.includes('beach') || t.includes('coast') || t.includes('island') || t.includes('sea') || t.includes('ocean') || t.includes('bay') || t.includes('cove') || t.includes('reef')) return 'Beach & Coastal';
  if (t.includes('museum') || t.includes('historic') || t.includes('cathedral') || t.includes('castle') || t.includes('palace') || t.includes('downtown') || t.includes('city') || t.includes('tower')) return 'City & Culture';
  if (t.includes('highway') || t.includes('scenic drive') || t.includes('road trip') || t.includes('byway')) return 'Road Trip';
  return 'Romantic Getaway';
};

export const suggestSeasonAndTip = (category: BucketListCategory, locationStr: string): { season: string; tip: string } => {
  switch (category) {
    case 'Restaurant':
      return {
        season: 'Any romantic date night, anniversary, or food crawl',
        tip: 'Reserve a cozy candlelit table ahead of time, ask about the chef’s signature dish, and save room to share a decadent dessert.',
      };
    case 'Waterfall':
      return {
        season: 'Late Spring runoff or crisp Autumn foliage',
        tip: 'Visit early in the morning before 9 AM for peaceful mist views and wear waterproof trail shoes.',
      };
    case 'Stargazing':
      return {
        season: 'New Moon weekends from April to October',
        tip: 'Pack red-light headlamps to preserve night vision, reclining camp chairs, and extra warm layers.',
      };
    case 'State Park':
      return {
        season: 'May through October for peak trail conditions',
        tip: 'Pack a picnic basket, download offline trail maps, and catch sunset at the main overlook.',
      };
    case 'Hiking & Canyon':
      return {
        season: 'September – November for cool temps and vibrant leaves',
        tip: 'Hike out for sunrise to beat the heat, and bring plenty of water plus high-energy trail snacks.',
      };
    case 'Beach & Coastal':
      return {
        season: 'June through September for warm breezes',
        tip: 'Stay for golden-hour sunset on the beach and pack a cozy blanket for after dark.',
      };
    case 'City & Culture':
      return {
        season: 'Spring (April–May) or Fall (September–October)',
        tip: 'Wander off the main tourist streets to find a charming local bakery or wine bar.',
      };
    case 'Road Trip':
      return {
        season: 'Early Autumn foliage (Late September – Mid October)',
        tip: 'Queue up our favorite road trip playlist and pull over at historic scenic turnouts.',
      };
    default:
      return {
        season: 'Any romantic long weekend together',
        tip: 'Book a cozy cabin or boutique stay with a fireplace or scenic balcony.',
      };
  }
};

// Singleton loader for Google Maps Places Library
let googleMapsLoaderPromise: Promise<any> | null = null;

export function loadGoogleMapsSDK(apiKey: string): Promise<any> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if ((window as any).google?.maps?.places) return Promise.resolve((window as any).google);
  if (googleMapsLoaderPromise) return googleMapsLoaderPromise;

  googleMapsLoaderPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById('google-maps-js');
    if (existing) {
      if ((window as any).google?.maps) {
        resolve((window as any).google);
      } else {
        existing.addEventListener('load', () => resolve((window as any).google));
        existing.addEventListener('error', (e) => reject(e));
      }
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-maps-js';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&v=weekly&loading=async`;
    script.async = true;
    script.onload = () => resolve((window as any).google);
    script.onerror = (err) => {
      googleMapsLoaderPromise = null;
      reject(err);
    };
    document.head.appendChild(script);
  });

  return googleMapsLoaderPromise;
}

/**
 * Searches places via Google Maps Places API (New) using client SDK
 */
export async function searchGoogleMapsPlaces(query: string, apiKey: string): Promise<PlaceSearchResult[]> {
  try {
    const google = await loadGoogleMapsSDK(apiKey);
    if (!google?.maps?.importLibrary) return [];

    const { Place } = await google.maps.importLibrary('places');
    const request = {
      textQuery: query,
      fields: [
        'displayName',
        'formattedAddress',
        'location',
        'photos',
        'rating',
        'editorialSummary',
        'types',
        'googleMapsURI',
        'websiteURI',
      ],
      isOpenNow: false,
    };

    const response = await Place.searchByText(request);
    const places = response.places || [];

    const results: PlaceSearchResult[] = places.slice(0, 5).map((place: any) => {
      const title = place.displayName || query;
      const location = place.formattedAddress || '';
      const lat = place.location ? place.location.lat() : 42.0;
      const lng = place.location ? place.location.lng() : -77.0;

      // Extract high-res cover photo
      let imageUrl = '';
      if (place.photos && place.photos.length > 0) {
        try {
          imageUrl = place.photos[0].getURI({ maxWidth: 1200, maxHeight: 800 });
        } catch {
          // getURI fallback
        }
      }

      const combinedText = `${title} ${location} ${(place.types || []).join(' ')}`;
      const category = detectCategory(combinedText);
      if (!imageUrl) {
        imageUrl = CATEGORY_DEFAULT_PHOTOS[category];
      }

      const { season, tip } = suggestSeasonAndTip(category, location);
      const special = place.editorialSummary || `An unforgettable journey to ${title} (${location}) filled with wonder and romance.`;
      const googleMapsUrl = place.googleMapsURI || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title} ${location}`)}`;

      return {
        title,
        location,
        lat,
        lng,
        imageUrl,
        special,
        category,
        season,
        coupleTip: tip,
        googleMapsUrl,
        rating: place.rating,
        source: 'google-maps',
      };
    });

    return results;
  } catch (err) {
    console.warn('Google Maps Places search error, falling back to OSM/Wikimedia:', err);
    return [];
  }
}

/**
 * Searches places via OpenStreetMap Nominatim + Wikipedia/Wikimedia
 * Provides rich cover photos, summaries, and coordinates with zero API key requirement
 */
export async function searchOpenStreetMapWikimedia(query: string): Promise<PlaceSearchResult[]> {
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      query
    )}&addressdetails=1&extratags=1&limit=4`;

    const res = await fetch(nomUrl, {
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!res.ok) return [];
    const nomList = await res.json();
    if (!Array.isArray(nomList) || nomList.length === 0) return [];

    const results: PlaceSearchResult[] = await Promise.all(
      nomList.map(async (item: any) => {
        const title = item.name || item.display_name.split(',')[0];
        const addr = item.address || {};
        const location = [
          addr.city || addr.town || addr.village || addr.county,
          addr.state,
          addr.country !== 'United States' ? addr.country : undefined,
        ]
          .filter(Boolean)
          .join(', ') || item.display_name;

        const lat = parseFloat(item.lat) || 42.0;
        const lng = parseFloat(item.lon) || -77.0;

        const combinedText = `${title} ${location} ${item.type || ''} ${item.addresstype || ''}`;
        const category = detectCategory(combinedText);
        const { season, tip } = suggestSeasonAndTip(category, location);

        // Fetch high-res cover photo & summary from Wikipedia/Wikimedia
        let imageUrl = '';
        let special = '';

        try {
          const wikiTag = item.extratags?.wikipedia;
          const wikiTitle = wikiTag ? wikiTag.replace(/^[a-z]+:/i, '') : title;

          const wikiRes = await fetch(
            `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`
          );

          if (wikiRes.ok) {
            const wikiData = await wikiRes.json();
            if (wikiData.originalimage?.source || wikiData.thumbnail?.source) {
              imageUrl = wikiData.originalimage?.source || wikiData.thumbnail?.source;
            }
            if (wikiData.extract) {
              special = wikiData.extract;
            }
          }
        } catch {
          // Ignore wiki fetch failure
        }

        // If no wiki photo found, try general Wikipedia search
        if (!imageUrl) {
          try {
            const sRes = await fetch(
              `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
                title
              )}&utf8=&format=json&origin=*`
            );
            if (sRes.ok) {
              const sData = await sRes.json();
              const firstTitle = sData.query?.search?.[0]?.title;
              if (firstTitle) {
                const subWikiRes = await fetch(
                  `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(firstTitle)}`
                );
                if (subWikiRes.ok) {
                  const subWikiData = await subWikiRes.json();
                  imageUrl = subWikiData.originalimage?.source || subWikiData.thumbnail?.source || '';
                  if (!special && subWikiData.extract) {
                    special = subWikiData.extract;
                  }
                }
              }
            }
          } catch {
            // Ignore
          }
        }

        if (!imageUrl) {
          imageUrl = CATEGORY_DEFAULT_PHOTOS[category];
        }

        if (!special) {
          special = `A breathtaking dream destination in ${location} waiting for us to experience together.`;
        }

        const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${title} ${location}`
        )}`;

        return {
          title,
          location,
          lat,
          lng,
          imageUrl,
          special,
          category,
          season,
          coupleTip: tip,
          googleMapsUrl,
          source: 'wikimedia',
        };
      })
    );

    return results;
  } catch (err) {
    console.warn('Nominatim / Wikimedia search error:', err);
    return [];
  }
}

/**
 * Universal destination search: tries Google Maps if API key provided, otherwise uses OpenStreetMap + Wikimedia
 */
export async function searchDestinations(query: string, googleApiKey?: string): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  if (googleApiKey && googleApiKey.trim().length > 10) {
    const googleResults = await searchGoogleMapsPlaces(trimmed, googleApiKey.trim());
    if (googleResults.length > 0) {
      return googleResults;
    }
  }

  // Fall back or default to OSM + Wikimedia
  return searchOpenStreetMapWikimedia(trimmed);
}
