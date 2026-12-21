'use client';

import { useState } from 'react';
import { LoaderCircle, Navigation, X } from 'lucide-react';
import {
  findMyLocation,
  usePlaceSearch,
  type Place,
} from '@/hooks/use-place-search';
import { dataOf, type Block } from '@/lib';
import { cn } from '@/lib/utils';
import { MapTiles } from '../../map-tiles';
import type { BlockEditing } from '../../widgets/types';
import { FIELD, Header, Label, TextField } from './fields';

export function MapBody({
  block,
  edit,
  onClose,
}: {
  block: Block;
  edit: BlockEditing;
  onClose: () => void;
}) {
  const data = dataOf<'MAP'>(block);
  // Changes wait for Save; Cancel leaves the map as it was.
  const [place, setPlace] = useState({
    location: data.location ?? '',
    lat: data.lat,
    lng: data.lng,
  });
  const [label, setLabel] = useState(data.label ?? '');
  const [query, setQuery] = useState('');
  const { places, isSearching } = usePlaceSearch(query);

  const pick = (p: Place) => {
    setPlace({ location: p.name, lat: p.lat, lng: p.lng });
    setQuery('');
  };
  const hasMap = typeof place.lat === 'number' && typeof place.lng === 'number';

  return (
    <>
      <Header
        onCancel={onClose}
        doneLabel="Save"
        onDone={() => {
          edit.onPatch({
            location: place.location,
            lat: place.lat,
            lng: place.lng,
            label,
          });
          onClose();
        }}
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-10">
        <Label>Location</Label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              value={query}
              placeholder={place.location || 'Search...'}
              onChange={(e) => setQuery(e.target.value)}
              className={cn(FIELD, 'pr-14')}
            />
            <button
              type="button"
              aria-label="Use my location"
              onClick={() => findMyLocation(pick)}
              className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg bg-white shadow-[0_1px_3px_rgba(0,0,0,.12)] active:scale-95"
            >
              {isSearching ? (
                <LoaderCircle className="size-5 animate-spin" />
              ) : (
                <Navigation className="size-5" />
              )}
            </button>
          </div>
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery('')}
              className="flex size-[52px] shrink-0 items-center justify-center rounded-xl bg-[#f7f7f7] active:scale-95"
            >
              <X className="size-5" />
            </button>
          )}
        </div>

        {query && places.length > 0 ? (
          <div className="mt-4">
            {places.map((r) => (
              <button
                key={`${r.lat},${r.lng}`}
                type="button"
                onClick={() => pick(r)}
                className="block w-full px-4 py-3.5 text-left text-lg text-black active:bg-black/[.04]"
              >
                {r.name}
              </button>
            ))}
          </div>
        ) : (
          <>
            <Label>Map</Label>
            <div className="rounded-[20px] bg-[#f7f7f7] p-6">
              <div className="relative h-[190px] overflow-hidden rounded-2xl bg-white">
                {hasMap ? (
                  <MapTiles
                    key={`${place.lat},${place.lng}`}
                    lat={place.lat!}
                    lng={place.lng!}
                    zoom={11}
                  />
                ) : (
                  <p className="flex size-full items-center justify-center text-base text-black/50">
                    Search for a place
                  </p>
                )}
                <span className="pointer-events-none absolute bottom-3 left-3 line-clamp-1 max-w-[calc(100%-24px)] rounded-lg bg-white px-2 py-1 text-sm text-black">
                  {label || place.location}
                </span>
              </div>
            </div>

            <Label>Caption</Label>
            <TextField
              value={label}
              placeholder={place.location || 'Caption'}
              onChange={setLabel}
            />
          </>
        )}
      </div>
    </>
  );
}
