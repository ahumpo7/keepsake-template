export interface LocationResult {
  name: string;
  city: string;
  lat: number;
  lng: number;
  displayName: string;
  state?: string;
}

export interface LocationSearchOptions {
  stateHint?: string;
  lat?: number;
  lng?: number;
}

export const US_STATES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  DC: 'District of Columbia',
};

/**
 * Extracts a US state abbreviation + full name from freeform text like "Deptford, NJ 08096" or "New Jersey".
 */
export function extractStateHint(text?: string): { abbr: string; name: string } | null {
  if (!text || !text.trim()) return null;
  const trimmed = text.trim();

  // Check full state names first
  const lower = trimmed.toLowerCase();
  for (const [abbr, name] of Object.entries(US_STATES)) {
    const escaped = name.toLowerCase().replace(/\s+/g, '\\s+');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
      return { abbr, name };
    }
  }

  // Check 2-letter state abbreviations (uppercase or comma/space-delimited)
  const tokens = trimmed.toUpperCase().match(/\b[A-Z]{2}\b/g);
  if (tokens) {
    for (let i = tokens.length - 1; i >= 0; i--) {
      const code = tokens[i];
      if (US_STATES[code]) {
        return { abbr: code, name: US_STATES[code] };
      }
    }
  }

  return null;
}

function matchesState(item: LocationResult, hint: { abbr: string; name: string }): boolean {
  const hay = `${item.state || ''} ${item.city} ${item.displayName}`.toLowerCase();
  return (
    hay.includes(hint.name.toLowerCase()) ||
    new RegExp(`\\b${hint.abbr.toLowerCase()}\\b`).test(hay)
  );
}

export async function searchLocations(
  query: string,
  options?: LocationSearchOptions
): Promise<LocationResult[]> {
  if (!query || query.trim().length < 2) return [];

  const cleanQuery = (q: string) =>
    q
      .replace(/\b(unit|apt|apartment|suite|ste|bldg|building|fl|floor|rm|room|#)\s*[a-z0-9\-]+/gi, '')
      .replace(/,\s*,/g, ',')
      .replace(/\s+/g, ' ')
      .trim();

  const rawTrimmed = query.trim();
  const stateHint = extractStateHint(options?.stateHint) || extractStateHint(rawTrimmed);
  const queryAlreadyHasState = Boolean(extractStateHint(rawTrimmed));

  // Build search candidates (state-biased first when stateHint is available!)
  const candidates: string[] = [];
  if (stateHint && !queryAlreadyHasState) {
    candidates.push(`${rawTrimmed}, ${stateHint.name}`);
  }
  candidates.push(rawTrimmed);

  const cleaned = cleanQuery(rawTrimmed);
  if (cleaned && cleaned.toLowerCase() !== rawTrimmed.toLowerCase()) {
    candidates.push(stateHint && !queryAlreadyHasState ? `${cleaned}, ${stateHint.name}` : cleaned);
  }
  if (rawTrimmed.includes(',')) {
    const afterComma = cleanQuery(rawTrimmed.split(',').slice(1).join(','));
    if (afterComma && afterComma.length > 3) {
      candidates.push(afterComma);
    }
  }

  const allResults: LocationResult[] = [];
  const primaryQuery = candidates[0];

  // 1. Photon (OSM POI/Business Autocomplete — much better for cafes, restaurants & venues!)
  const fetchPhoton = async (qStr: string): Promise<LocationResult[]> => {
    try {
      const biasParams =
        options?.lat && options?.lng
          ? `&lat=${options.lat}&lon=${options.lng}`
          : '';
      const res = await fetch(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(qStr)}&limit=8&lang=en${biasParams}`
      );
      if (!res.ok) return [];
      const data = await res.json();
      if (!Array.isArray(data?.features)) return [];

      return data.features
        .map((feat: any): LocationResult | null => {
          const coords = feat.geometry?.coordinates;
          if (!Array.isArray(coords) || coords.length < 2) return null;
          const p = feat.properties || {};
          const name = p.name || p.street || p.city || p.state || '';
          if (!name) return null;
          const cityPart = p.city || p.town || p.village || p.county || '';
          const statePart = p.state || '';
          const cityState =
            cityPart && statePart && cityPart !== statePart
              ? `${cityPart}, ${statePart}`
              : cityPart || statePart;
          const displayParts = [
            p.name,
            p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.street,
            cityPart,
            statePart,
            p.country,
          ].filter(Boolean);

          return {
            name,
            city: cityState,
            lat: Number(coords[1]),
            lng: Number(coords[0]),
            displayName: displayParts.join(', '),
            state: statePart,
          };
        })
        .filter((x: LocationResult | null): x is LocationResult => Boolean(x));
    } catch {
      return [];
    }
  };

  // 2. Nominatim (Great for exact street addresses & US ZIP codes)
  const fetchNominatim = async (qStr: string): Promise<LocationResult[]> => {
    try {
      const countryParam = stateHint ? '&countrycodes=us' : '';
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          qStr
        )}&addressdetails=1&limit=6${countryParam}`,
        { headers: { 'Accept-Language': 'en' } }
      );
      if (!res.ok) return [];
      const data = await res.json();
      if (!Array.isArray(data)) return [];

      return data.map((item: any) => {
        const addr = item.address || {};
        const city =
          addr.city ||
          addr.town ||
          addr.village ||
          addr.municipality ||
          addr.county ||
          addr.state ||
          '';
        const state = addr.state || '';
        const cityState = city && state && city !== state ? `${city}, ${state}` : city || state;
        const primaryName = item.name || item.display_name.split(',')[0];

        return {
          name: primaryName,
          city: cityState,
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          displayName: item.display_name,
          state,
        };
      });
    } catch {
      return [];
    }
  };

  // Run Photon & Nominatim in parallel on the primary candidate
  const [photonRes, nominatimRes] = await Promise.all([
    fetchPhoton(primaryQuery),
    fetchNominatim(primaryQuery),
  ]);
  allResults.push(...photonRes, ...nominatimRes);

  // Fallback to secondary cleaned candidates if needed
  if (allResults.length === 0 && candidates.length > 1) {
    for (const candidate of candidates.slice(1)) {
      const [p2, n2] = await Promise.all([fetchPhoton(candidate), fetchNominatim(candidate)]);
      allResults.push(...p2, ...n2);
      if (allResults.length > 0) break;
    }
  }

  // Deduplicate by ~100m proximity + similar name
  const deduped: LocationResult[] = [];
  for (const item of allResults) {
    const exists = deduped.some(
      (d) =>
        Math.abs(d.lat - item.lat) < 0.001 &&
        Math.abs(d.lng - item.lng) < 0.001 &&
        d.name.toLowerCase() === item.name.toLowerCase()
    );
    if (!exists) deduped.push(item);
  }

  // Prioritize results matching stateHint at the top!
  if (stateHint) {
    const inState = deduped.filter((item) => matchesState(item, stateHint));
    const other = deduped.filter((item) => !matchesState(item, stateHint));
    return [...inState, ...other].slice(0, 8);
  }

  return deduped.slice(0, 8);
}

export async function getCurrentCoordinates(): Promise<{ lat: number; lng: number } | null> {
  if (!('geolocation' in navigator)) return null;

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => {
        console.warn('Geolocation failed:', err);
        resolve(null);
      },
      { timeout: 8000 }
    );
  });
}

export async function reverseGeocode(lat: number, lng: number): Promise<LocationResult | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
      {
        headers: {
          'Accept-Language': 'en',
        },
      }
    );

    if (!res.ok) return null;
    const item = await res.json();
    const addr = item.address || {};
    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.municipality ||
      addr.county ||
      addr.state ||
      '';
    const state = addr.state || '';
    const cityState = city && state && city !== state ? `${city}, ${state}` : city || state;
    const primaryName = item.name || addr.road || addr.suburb || 'Date Location';

    return {
      name: primaryName,
      city: cityState,
      lat,
      lng,
      displayName: item.display_name,
    };
  } catch (err) {
    console.error('Reverse geocode error:', err);
    return null;
  }
}
