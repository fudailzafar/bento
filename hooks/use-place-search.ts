import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api-client';
import { useDebounce } from './use-debounce';

// Finding a place for a map: by name as it is typed, or where the user is.

export interface Place {
  name: string;
  lat: number;
  lng: number;
}

export const searchPlaces = (query: string): Promise<Place[]> =>
  apiFetch<Place[]>(`/api/geocode?q=${encodeURIComponent(query)}`).catch(
    () => []
  );

export function usePlaceSearch(query: string) {
  const settled = useDebounce(query.trim(), 350);
  const [places, setPlaces] = useState<Place[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (settled.length < 2) {
      setPlaces([]);
      setIsSearching(false);
      return;
    }
    let cancelled = false;
    setIsSearching(true);
    searchPlaces(settled).then((found) => {
      if (cancelled) return;
      setPlaces(found);
      setIsSearching(false);
    });
    return () => {
      cancelled = true;
    };
  }, [settled]);

  return { places, isSearching };
}

// Asks the browser where the user is; nothing happens if they refuse.
export function findMyLocation(onFound: (place: Place) => void) {
  navigator.geolocation?.getCurrentPosition(({ coords }) =>
    onFound({
      name: 'My location',
      lat: coords.latitude,
      lng: coords.longitude,
    })
  );
}
