'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, LoaderCircle, Navigation, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import type { Block } from '@/lib';
import { defaultBlockData } from '@/lib/blocks';
import {
  BlockContent,
  type BlockEditing,
} from '@/components/bento/block-content';
import {
  FileInput,
  IMAGE_FILES,
  VIDEO_FILES,
} from '@/components/bento/file-input';
import {
  findMyLocation,
  usePlaceSearch,
  type Place,
} from '@/hooks/use-place-search';
import { LinkIcon } from '@/components/icons';
import { PLATFORM_ICONS } from '@/lib/platform-icons';
import {
  checkMediaFile,
  fetchLinkPatch,
  isVideoFile,
  uploadBlockMedia,
} from '@/lib/media';
import { BUTTON_GRADIENT } from '@/components/preview/section-action-bar';
import { Actions, TITLE } from './step-ui';

// The second step: empty tiles to fill with photos, video, maps and notes.

type SlotId = 'music' | 'note' | 'map' | 'video' | 'link' | 'photo';

export type Slots = Partial<Record<SlotId, Block>>;

export const SLOTS: {
  id: SlotId;
  label: string;
  // Place on bento's 4-column grid, in tiles.
  col: number;
  row: number;
  cols: number;
  rows: number;
  // The widget's size in the editor's grid units.
  w: number;
  h: number;
}[] = [
  {
    id: 'music',
    label: 'Add Music',
    col: 1,
    row: 1,
    cols: 1,
    rows: 1,
    w: 1,
    h: 2,
  },
  {
    id: 'note',
    label: 'Add Note',
    col: 1,
    row: 2,
    cols: 1,
    rows: 1,
    w: 1,
    h: 2,
  },
  { id: 'map', label: 'Add Map', col: 2, row: 1, cols: 1, rows: 2, w: 1, h: 4 },
  {
    id: 'video',
    label: 'Add Video',
    col: 3,
    row: 1,
    cols: 1,
    rows: 2,
    w: 1,
    h: 4,
  },
  {
    id: 'link',
    label: 'Add Link',
    col: 4,
    row: 1,
    cols: 1,
    rows: 2,
    w: 1,
    h: 4,
  },
  {
    id: 'photo',
    label: 'Add Photo',
    col: 2,
    row: 3,
    cols: 2,
    rows: 1,
    w: 2,
    h: 2,
  },
];

// bento's suggestion icons: a rounded tile with a soft gloss and a hairline
// border, like the dock's add buttons.
function Gloss({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-white shadow-[0_.6px_2px_rgba(0,0,0,.06)]">
      {children}
      <span
        className="pointer-events-none absolute inset-0 rounded-[10px]"
        style={{ background: BUTTON_GRADIENT }}
      />
      <span className="pointer-events-none absolute inset-0 rounded-[10px] border border-black/[.12]" />
    </span>
  );
}

function SlotIcon({ id: slot }: { id: SlotId }) {
  if (slot === 'music') {
    return (
      <Gloss>
        <span
          className="size-full"
          dangerouslySetInnerHTML={{ __html: PLATFORM_ICONS.spotify }}
        />
      </Gloss>
    );
  }
  if (slot === 'link') {
    return (
      <Gloss>
        <LinkIcon className="size-4 text-black" />
      </Gloss>
    );
  }
  const src =
    slot === 'note'
      ? '/text.png'
      : slot === 'map'
        ? '/map.png'
        : '/image_copy.png';
  return (
    <Gloss>
      <Image
        src={src}
        alt=""
        width={36}
        height={36}
        className="size-full object-cover"
      />
    </Gloss>
  );
}

// A place search that sets the map, shown inside the map's tile.
function MapPicker({ onPick }: { onPick: (place: Place) => void }) {
  const [query, setQuery] = useState('');
  const { places, isSearching } = usePlaceSearch(query);
  return (
    <div className="flex size-full flex-col gap-2 p-3 pt-11">
      <div className="flex items-center rounded-lg bg-[#f7f7f7] pr-1.5">
        <input
          autoFocus
          value={query}
          placeholder="Search location"
          onChange={(e) => setQuery(e.target.value)}
          className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-black/30"
        />
        <button
          type="button"
          aria-label="Use my location"
          onClick={() => findMyLocation(onPick)}
          className="p-1"
        >
          {isSearching ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Navigation className="size-4" />
          )}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {places.map((r) => (
          <button
            key={`${r.lat},${r.lng}`}
            type="button"
            onClick={() => onPick(r)}
            className="block w-full truncate rounded-lg px-2 py-2 text-left text-sm hover:bg-black/[.04]"
          >
            {r.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function Slot({
  def,
  block,
  scale,
  onSet,
  onUpdate,
  onClear,
}: {
  def: (typeof SLOTS)[number];
  block: Block | null;
  scale: number;
  onSet: (block: Block) => void;
  onUpdate: (update: (block: Block) => Block) => void;
  onClear: () => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const base = { id: crypto.randomUUID(), x: 0, y: 0, w: def.w, h: def.h };

  const upload = async (picked: File) => {
    const invalid = checkMediaFile(picked);
    if (invalid) return toast.error(invalid);
    setBusy(true);
    try {
      const url = await uploadBlockMedia(picked);
      onSet({
        ...base,
        type: 'IMAGE',
        data: { url, kind: isVideoFile(picked) ? 'video' : 'image' },
      } as Block);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to upload file'
      );
    } finally {
      setBusy(false);
    }
  };

  const open = () => {
    if (def.id === 'photo' || def.id === 'video') return file.current?.click();
    if (def.id === 'note')
      return onSet({
        ...base,
        type: 'TEXT',
        data: { content: '', color: '#FFFFFF' },
      } as Block);
    if (def.id === 'map')
      return onSet({
        ...base,
        type: 'MAP',
        data: defaultBlockData('MAP'),
      } as Block);
    onSet({ ...base, type: 'LINK', data: { url: '', title: '' } } as Block);
  };

  const edit: BlockEditing = {
    onPatch: (patch) =>
      onUpdate((b) => ({ ...b, data: { ...b.data, ...patch } })),
    onSetUrl: async (url) => {
      onUpdate((b) => ({ ...b, data: { ...b.data, url, title: 'New link' } }));
      const patch = await fetchLinkPatch(url);
      onUpdate((b) => ({ ...b, data: { ...b.data, ...patch } }));
    },
    onUpload: () => {},
  };

  const place: React.CSSProperties = {
    gridColumn: `${def.col} / span ${def.cols}`,
    gridRow: `${def.row} / span ${def.rows}`,
  };

  if (!block) {
    return (
      <button
        type="button"
        onClick={open}
        style={{ ...place, borderRadius: 24 * scale }}
        className="group relative flex flex-col items-center justify-center gap-3 border-2 border-dashed border-black/[.06] bg-[#fcfcfc] text-black transition-[background-color,transform] hover:bg-[#f8f8f8] active:scale-[.98]"
      >
        <Plus className="absolute right-4 top-4 size-5 text-black/25" />
        {busy ? (
          <LoaderCircle className="size-6 animate-spin" />
        ) : (
          <SlotIcon id={def.id} />
        )}
        <span
          className="text-base font-semibold"
          style={{ fontSize: Math.max(13, 17 * scale) }}
        >
          {def.label}
        </span>
        <FileInput
          ref={file}
          accept={def.id === 'photo' ? IMAGE_FILES : VIDEO_FILES}
          onFile={upload}
        />
      </button>
    );
  }

  const mapReady =
    block.type !== 'MAP' ||
    typeof (block.data as { lat?: number }).lat === 'number';
  return (
    <div
      style={
        {
          ...place,
          borderRadius: 24 * scale,
          '--widget-radius': `${24 * scale}px`,
          '--ws': scale,
          '--tile-pad': `${24 * scale}px`,
        } as React.CSSProperties
      }
      className="group relative overflow-hidden bg-card shadow-[0_2px_4px_rgba(0,0,0,.04),0_0_0_1px_rgba(0,0,0,.06)]"
    >
      {mapReady ? (
        <BlockContent block={block} edit={edit} />
      ) : (
        <MapPicker
          onPick={(p) =>
            onUpdate((b) => ({
              ...b,
              data: { ...b.data, location: p.name, lat: p.lat, lng: p.lng },
            }))
          }
        />
      )}
      <button
        type="button"
        aria-label="Remove"
        onClick={onClear}
        className="absolute right-2 top-2 z-30 flex size-7 items-center justify-center rounded-full bg-black/80 text-white opacity-0 transition-opacity group-hover:opacity-100"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

export function MediaPreview({
  slots,
  setSlots,
}: {
  slots: Slots;
  setSlots: React.Dispatch<React.SetStateAction<Slots>>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(820);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const scale = Math.max(width, 1) / 820;
  return (
    <div ref={box} className="w-full">
      <div
        className="grid"
        style={{
          gridTemplateColumns: `repeat(4, ${175 * scale}px)`,
          gridAutoRows: `${175 * scale}px`,
          gap: 40 * scale,
        }}
      >
        {SLOTS.map((def) => (
          <Slot
            key={def.id}
            def={def}
            block={slots[def.id] ?? null}
            scale={scale}
            onSet={(block) => setSlots((s) => ({ ...s, [def.id]: block }))}
            onUpdate={(update) =>
              setSlots((s) =>
                s[def.id] ? { ...s, [def.id]: update(s[def.id]!) } : s
              )
            }
            onClear={() =>
              setSlots((s) => {
                const next = { ...s };
                delete next[def.id];
                return next;
              })
            }
          />
        ))}
      </div>
    </div>
  );
}

export function MediaStep({
  onBack,
  onFinish,
  loading,
}: {
  onBack: () => void;
  onFinish: () => void;
  loading: boolean;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="mb-14 active:scale-90"
        aria-label="Back"
      >
        <ArrowLeft className="size-6" />
      </button>
      <h1 className={TITLE}>
        You can also add photos, video, maps, and notes.
      </h1>
      <div className="mt-8 flex items-center">
        {(['photo', 'note', 'map', 'music'] as SlotId[]).map((s) => (
          <span key={s} className="-mr-1 scale-[.8]">
            <SlotIcon id={s} />
          </span>
        ))}
      </div>
      <Actions onNext={onFinish} onSkip={onFinish} loading={loading} />
    </>
  );
}
