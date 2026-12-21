import { MapPin } from 'lucide-react';
import { dataOf } from '@/lib';
import { MapTiles } from '../map-tiles';
import { CaptionPill } from './inline-text';
import type { WidgetProps } from './types';

export function MapWidget({ block, interactive, live }: WidgetProps) {
  const { location, label, lat, lng } = dataOf<'MAP'>(block);
  if (typeof lat === 'number' && typeof lng === 'number') {
    // Zoomed out a little on large maps, as bento framed them.
    return (
      <div className="relative h-full w-full overflow-hidden">
        <MapTiles
          lat={lat}
          lng={lng}
          zoom={block.h >= 4 ? 10 : 11}
          interactive={interactive}
        />
        {/* The label is typed into like an image's caption. */}
        <CaptionPill
          value={label ?? location ?? ''}
          onChange={
            live ? (value) => live.onPatch({ label: value }) : undefined
          }
        />
      </div>
    );
  }
  return (
    <div
      className="relative h-full w-full overflow-hidden bg-muted"
      style={{
        backgroundImage: 'radial-gradient(currentColor 1px, transparent 1px)',
        backgroundSize: '16px 16px',
        color: 'hsl(var(--muted-foreground) / 0.35)',
      }}
    >
      <div className="absolute bottom-4 left-4 flex items-center gap-1.5 rounded-[10px] bg-white/90 px-3 py-1.5 text-sm text-black shadow-sm backdrop-blur-md">
        <MapPin className="size-4" />
        {location || label || 'Where I live'}
      </div>
    </div>
  );
}
