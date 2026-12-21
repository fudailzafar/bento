'use client';

import { LoaderCircle, Plus, X } from 'lucide-react';
import { dataOf, type Block } from '@/lib';
import { findPlatform } from '@/lib/platforms';
import { cn } from '@/lib/utils';
import { FileInput, IMAGE_FILES } from '../../file-input';
import { UploadRing } from '../../upload-ring';
import { LinkIcon } from '../../widgets/link-icon';
import type { BlockEditing } from '../../widgets/types';
import { DeletePictureIcon, WebsitePictureIcon } from '../toolbar-icons';
import { FIELD, Label, SQUARE, TextField, UploadButton } from './fields';

export function LinkBody({
  block,
  edit,
}: {
  block: Block;
  edit: BlockEditing;
}) {
  const data = dataOf<'LINK'>(block);
  const url = data.url ?? '';
  const platform = findPlatform(url);
  const effective =
    data.customImage !== undefined ? data.customImage : data.image;
  const shown = edit.preview?.url ?? (effective || undefined);
  const gallery = data.images ?? [];

  return (
    <>
      <div className="mt-6">
        <LinkIcon
          large
          url={url}
          favicon={data.favicon || undefined}
          loading={edit.fetching}
        />
      </div>

      {platform?.posts ? (
        <>
          <Label>Preview Pictures</Label>
          <div className="grid grid-cols-3 gap-2">
            {gallery.map((src, i) => (
              <div
                key={src}
                className="relative aspect-square overflow-hidden rounded-xl bg-[#f7f7f7]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="size-full object-cover" />
                <button
                  type="button"
                  aria-label="Remove picture"
                  onClick={() =>
                    edit.onPatch({ images: gallery.filter((_, j) => j !== i) })
                  }
                  className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-white shadow"
                >
                  <X className="size-4" />
                </button>
              </div>
            ))}
            {gallery.length < 6 && (
              <label className="flex aspect-square cursor-pointer items-center justify-center rounded-xl bg-[#f7f7f7] text-black/50 active:scale-95">
                {edit.uploading ? (
                  <LoaderCircle className="size-6 animate-spin" />
                ) : (
                  <Plus className="size-6" />
                )}
                <FileInput onFile={(file) => edit.onUpload(file, 'gallery')} />
              </label>
            )}
          </div>
          {platform.bio && (
            <>
              <Label>Bio</Label>
              <textarea
                value={data.bio ?? ''}
                maxLength={280}
                rows={3}
                onChange={(e) => edit.onPatch({ bio: e.target.value })}
                className={cn(FIELD, 'resize-none')}
              />
            </>
          )}
        </>
      ) : (
        <>
          <Label>Preview Image</Label>
          <div className="relative flex min-h-[176px] items-center justify-center overflow-hidden rounded-xl border border-black/[.08] bg-[#f4f4f4]">
            {shown ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={shown}
                alt=""
                referrerPolicy="no-referrer"
                className="max-h-[260px] w-full object-cover"
              />
            ) : edit.fetching ? (
              <div className="bento-skeleton absolute inset-0" />
            ) : (
              <p className="px-6 text-center text-base text-black/60">
                Seems like there’s no preview image.
              </p>
            )}
            {edit.preview && (
              <>
                <div className="absolute inset-0 bg-black/25" />
                <UploadRing progress={edit.progress} />
              </>
            )}
          </div>
          <div className="mt-3 flex gap-2">
            <UploadButton
              accept={IMAGE_FILES}
              uploading={edit.uploading}
              onFile={(file) => edit.onUpload(file, 'customImage')}
            />
            {data.customImage !== undefined && (
              <button
                type="button"
                aria-label="Use website picture"
                onClick={() => edit.onPatch({ customImage: undefined })}
                className={SQUARE}
              >
                <WebsitePictureIcon size={22} />
              </button>
            )}
            {!!shown && (
              <button
                type="button"
                aria-label="Delete picture"
                onClick={() => edit.onPatch({ customImage: '' })}
                className={cn(SQUARE, 'text-[#ff2222]')}
              >
                <DeletePictureIcon size={22} />
              </button>
            )}
          </div>
        </>
      )}

      <Label>Title</Label>
      <TextField
        value={data.title ?? ''}
        placeholder="Title"
        onChange={(title) => edit.onPatch({ title })}
      />
    </>
  );
}
