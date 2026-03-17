/**
 * Location Service – Nominatim (OpenStreetMap) API
 *
 * Features:
 *  - 400 ms debounce before firing request
 *  - Cancels previous in-flight request when a new one starts
 *  - In-memory LRU cache of last 5 results
 *  - openInMaps helper using native Linking
 */

import axios, {CancelTokenSource} from 'axios';
import {Linking} from 'react-native';

export interface LocationResult {
  placeId: number;
  displayName: string;
  lat: string;
  lon: string;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const DEBOUNCE_MS = 400;
const CACHE_SIZE = 5;

// ─── In-memory LRU cache ─────────────────────────────────────
const lruCache: Map<string, LocationResult[]> = new Map();

function getCached(query: string): LocationResult[] | undefined {
  if (!lruCache.has(query)) {return undefined;}
  // Move to end (most recently used)
  const value = lruCache.get(query)!;
  lruCache.delete(query);
  lruCache.set(query, value);
  return value;
}

function setCached(query: string, results: LocationResult[]): void {
  if (lruCache.size >= CACHE_SIZE) {
    // Evict least recently used (first entry)
    lruCache.delete(lruCache.keys().next().value!);
  }
  lruCache.set(query, results);
}

// ─── Debounce + cancel state ─────────────────────────────────
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let cancelTokenSource: CancelTokenSource | null = null;

/**
 * Search for locations matching `query`.
 * Debounced to 400 ms; cancels any prior in-flight request.
 *
 * @returns Promise<LocationResult[]> once the debounce fires
 */
export function searchLocations(query: string): Promise<LocationResult[]> {
  return new Promise((resolve, reject) => {
    // Clear pending debounce
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    // Cancel previous in-flight request
    if (cancelTokenSource) {
      cancelTokenSource.cancel('Superseded by new query');
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      resolve([]);
      return;
    }

    debounceTimer = setTimeout(async () => {
      // Check cache first
      const cached = getCached(trimmed);
      if (cached) {
        resolve(cached);
        return;
      }

      cancelTokenSource = axios.CancelToken.source();

      try {
        const response = await axios.get<NominatimResult[]>(
          `${NOMINATIM_BASE}/search`,
          {
            params: {q: trimmed, format: 'json', limit: 5},
            headers: {'User-Agent': 'SplitTab/1.0'},
            cancelToken: cancelTokenSource.token,
          },
        );

        const results: LocationResult[] = response.data.map(r => ({
          placeId: r.place_id,
          displayName: r.display_name,
          lat: r.lat,
          lon: r.lon,
        }));

        setCached(trimmed, results);
        resolve(results);
      } catch (err) {
        if (axios.isCancel(err)) {
          // Silently ignore – superseded request
          resolve([]);
        } else {
          reject(err);
        }
      }
    }, DEBOUNCE_MS);
  });
}

/**
 * Opens the given coordinates in the native maps application.
 */
export function openInMaps(lat: string, lon: string, label: string): void {
  const encodedLabel = encodeURIComponent(label);
  const url =
    `geo:${lat},${lon}?q=${lat},${lon}(${encodedLabel})`;
  const appleMapsUrl =
    `maps:0,0?q=${encodedLabel}@${lat},${lon}`;

  // Try geo: URI (Android) first, fall back to Apple Maps (iOS)
  Linking.canOpenURL(url).then(supported => {
    if (supported) {
      Linking.openURL(url);
    } else {
      Linking.openURL(appleMapsUrl);
    }
  });
}
