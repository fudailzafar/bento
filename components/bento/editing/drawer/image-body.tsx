'use client';

import { useState } from 'react';
import { dataOf, type Block } from '@/lib';
import { isVideoMedia } from '@/lib/media';
import { cn } from '@/lib/utils';
import { MEDIA_FILES } from '../../file-input';
import { UploadRing } from '../../upload-ring';
import { tileAspect } from '../../widgets/tile-size';
import type { BlockEditing } from '../../widgets/types';
import { CropEditor } from '../crop-editor';
import { useMediaAspect } from '../options';
import { CropIcon } from '../toolbar-icons';
import { widgetRadius } from '../widget-radius';
import { ClearButton, Label, SQUARE, TextField, UploadButton } from './fields';

export function ImageBody({
  block,
  edit,
}: {
  block: Block;
  edit: BlockEditing;
}) {
  const data = dataOf<'IMAGE'>(block);
  const [cropping, setCropping] = useState(false);
  const url = edit.preview?.url ?? data.url;
  const video = edit.preview
    ? edit.preview.kind === 'video'
    : isVideoMedia(data);
  const aspect = tileAspect(block.w, block.h);
  const natural = useMediaAspect(data.url, isVideoMedia(data));
  const fits = natural !== null && Math.abs(natural - aspect) <= 0.05;
  const radius = widgetRadius(block);
  const objectPosition = `${(data.posX ?? 0.5) * 100}% ${(data.posY ?? 0.5) * 100}%`;

  return (
    <>
      <Label>Preview Image</Label>
      <div className="flex justify-center overflow-hidden rounded-[20px] bg-[#f7f7f7] px-6 py-10">
        <div
          className="relative"
          style={{
            aspectRatio: String(aspect),
            width: `min(100%, ${Math.round(250 * aspect)}px)`,
          }}
        >
          {cropping && data.url ? (
            <CropEditor
              src={data.url}
              video={isVideoMedia(data)}
              posX={data.posX ?? 0.5}
              posY={data.posY ?? 0.5}
              radius={radius}
              onCommit={(pos) => edit.onPatch(pos)}
            />
          ) : (
            <div
              className="relative size-full overflow-hidden bg-white shadow-[0_2px_4px_rgba(0,0,0,.08)]"
              style={{ borderRadius: radius }}
            >
              {url &&
                (video ? (
                  <video
                    src={url}
                    className="size-full object-cover"
                    autoPlay
                    muted
                    loop
                    playsInline
                    style={{ objectPosition }}
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={url}
                    alt=""
                    className="size-full object-cover"
                    style={{ objectPosition }}
                  />
                ))}
              {data.caption && (
                <span className="absolute bottom-3 left-3 line-clamp-2 max-w-[calc(100%-24px)] rounded-lg bg-white px-2 py-1 text-xs leading-4 text-black">
                  {data.caption}
                </span>
              )}
              {edit.preview && (
                <>
                  <div className="absolute inset-0 bg-black/25" />
                  <UploadRing progress={edit.progress} />
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <UploadButton
          accept={MEDIA_FILES}
          uploading={edit.uploading}
          onFile={(file) => {
            setCropping(false);
            edit.onUpload(file, 'url');
          }}
        />
        {!!data.url && (
          <button
            type="button"
            aria-label="Crop"
            aria-pressed={cropping}
            disabled={fits}
            onClick={() => setCropping((c) => !c)}
            className={cn(
              SQUARE,
              cropping && 'bg-[#4ED975] text-white',
              fits && 'opacity-40'
            )}
          >
            <CropIcon size={22} />
          </button>
        )}
      </div>

      <Label>Caption</Label>
      <TextField
        value={data.caption ?? ''}
        placeholder="Caption"
        onChange={(caption) => edit.onPatch({ caption })}
        right={
          data.caption ? (
            <ClearButton onClick={() => edit.onPatch({ caption: '' })} />
          ) : null
        }
      />

      <Label>Link</Label>
      <TextField
        value={data.href ?? ''}
        inputMode="url"
        onChange={(href) => edit.onPatch({ href })}
      />
    </>
  );
}
