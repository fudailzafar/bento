'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { ImageIcon } from '@/components/icons';
import { BentoTooltip } from '@/components/common/bento-tooltip';
import { cn } from '@/lib/utils';
import { NO_DRAG } from '../editing/no-drag';
import { PRESS } from '../editing/press';
import {
  DeletePictureIcon,
  UploadPictureIcon,
  WebsitePictureIcon,
} from '../editing/toolbar-icons';
import { FileInput } from '../file-input';
import { Skeleton } from '../skeleton';
import { UploadRing } from '../upload-ring';
import type { TileSize } from './tile-size';

// The picture part of a link tile: the page's image, a grid of recent posts,
// or live content from the platform.

export interface LinkTileEditing {
  onTitle: (title: string) => void;
  onBio: (bio: string) => void;
  onImage: (file: File) => void;
  onGallery: (file: File) => void;
  onRemoveGallery: (index: number) => void;
  // Back to the website's own picture, or no picture at all.
  onResetImage: () => void;
  onDeleteImage: () => void;
  hasWebsiteImage: boolean;
  hasCustomImage: boolean;
  uploading?: boolean;
  progress?: number;
}

// bento's preview controls, on the preview's top-left corner while hovered:
// upload your own picture, go back to the website's, or delete the picture.
function PreviewControls({
  edit,
  hasImage,
}: {
  edit: LinkTileEditing;
  hasImage: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  // Going back to the website's picture applies once another is set.
  const canReset = edit.hasCustomImage;
  const withReset = canReset || !hasImage;
  const button = `flex size-6 items-center justify-center rounded-[4px] hover:bg-white/20 ${PRESS}`;
  return (
    <div
      className={cn(
        NO_DRAG,
        'absolute -left-2.5 -top-2.5 z-10 flex items-center gap-1.5 rounded-[10px] bg-black p-1.5 text-white opacity-0 shadow-[0_9px_13px_rgba(0,0,0,.05),0_5.83px_7.61px_rgba(0,0,0,.038),0_3.47px_4.14px_rgba(0,0,0,.03),0_1.8px_2.11px_rgba(0,0,0,.025),0_.73px_1.06px_rgba(0,0,0,.02),0_.17px_.51px_rgba(0,0,0,.012)] transition-opacity duration-200 group-hover/preview:opacity-100'
      )}
    >
      <BentoTooltip
        tooltip={
          <>
            Upload Custom Picture
            <br />
            (Best 1200x630)
          </>
        }
        bodyClassName="max-w-none whitespace-nowrap"
      >
        <button
          type="button"
          aria-label="Upload custom picture"
          onClick={() => input.current?.click()}
          className={button}
        >
          <UploadPictureIcon size={18} />
        </button>
      </BentoTooltip>
      {withReset && (
        <BentoTooltip
          tooltip={canReset ? 'Use Website Picture' : 'No website image'}
        >
          <button
            type="button"
            aria-label="Use website picture"
            onClick={() => canReset && edit.onResetImage()}
            className={cn(button, !canReset && 'opacity-20')}
          >
            <WebsitePictureIcon size={18} />
          </button>
        </BentoTooltip>
      )}
      {hasImage && (
        <>
          <div className="h-3 w-0.5 rounded-full bg-white/[.18]" />
          <BentoTooltip
            tooltip={<span className="text-[#ff2222]">Delete Picture</span>}
          >
            <button
              type="button"
              aria-label="Delete picture"
              onClick={edit.onDeleteImage}
              className={button}
            >
              <DeletePictureIcon size={18} />
            </button>
          </BentoTooltip>
        </>
      )}
      <FileInput ref={input} onFile={edit.onImage} />
    </div>
  );
}

export function LinkPreview(props: {
  posts?: boolean;
  portrait?: boolean;
  landscape?: boolean;
  images?: string[];
  size: TileSize;
  image?: string;
  loading?: boolean;
  edit?: LinkTileEditing;
  // Live platform content, in place of the image.
  smart?: React.ReactNode;
}) {
  if (props.smart) return <div className="h-full w-full">{props.smart}</div>;
  return (
    <div className="group/preview relative h-full w-full">
      <PreviewArea {...props} />
      {props.edit?.uploading && props.image && (
        <UploadRing progress={props.edit.progress} />
      )}
      {props.edit && !props.posts && (
        <PreviewControls edit={props.edit} hasImage={!!props.image} />
      )}
    </div>
  );
}

// bento's grid of recent posts. Platforms without a public data source show
// the owner's own pictures; in the editor each empty cell takes an upload.
function PostCell({
  src,
  index,
  shape,
  edit,
}: {
  src?: string;
  index: number;
  // The cell's shape, as a class: a square, a video's 163:106, a portrait.
  shape: string;
  edit?: LinkTileEditing;
}) {
  const input = useRef<HTMLInputElement>(null);
  if (src) {
    return (
      <div
        className={cn(
          'group/post relative overflow-hidden rounded-[8px] bg-black/[.04]',
          shape
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]" />
        {edit && (
          <button
            type="button"
            aria-label="Remove picture"
            onClick={() => edit.onRemoveGallery(index)}
            className={cn(
              NO_DRAG,
              'absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition-opacity group-hover/post:opacity-100'
            )}
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    );
  }
  const cell = cn(
    'flex items-center justify-center rounded-[8px] bg-black/[.04] text-black/50 shadow-[inset_0_0_0_1px_rgba(0,0,0,.04)]',
    shape
  );
  // Visitors see grey boxes where pictures aren't yet.
  if (!edit) return <div className={cell} />;
  return (
    <button
      type="button"
      aria-label="Add picture"
      onClick={() => input.current?.click()}
      className={cn(NO_DRAG, cell, 'transition-colors hover:bg-black/[.07]')}
    >
      <ImageIcon />
      <FileInput ref={input} onFile={edit.onGallery} />
    </button>
  );
}

function PostsGrid({
  size,
  portrait,
  landscape,
  images,
  edit,
}: {
  size: TileSize;
  portrait?: boolean;
  // Figma's cells are shaped like videos (163:106) instead of squares.
  landscape?: boolean;
  images?: string[];
  edit?: LinkTileEditing;
}) {
  const large = size === 'large';
  // Squares: 2x2 on tall and wide tiles, 3x2 on large ones. Figma and
  // TikTok keep their own shapes.
  const full = portrait ? (large ? 3 : 2) : landscape ? 4 : large ? 6 : 4;
  const columns = portrait ? full : landscape ? 2 : large ? 3 : 2;
  const fill = landscape && size === 'wide';
  const shape = portrait
    ? 'aspect-[9/16]'
    : landscape
      ? large
        ? 'aspect-[163/106]'
        : fill
          ? 'h-full'
          : 'aspect-square'
      : 'aspect-square';
  return (
    <div
      className={cn(
        'grid w-full',
        large ? 'content-end' : 'content-start',
        landscape && size !== 'tall' ? 'gap-4' : 'gap-2',
        (large || fill) && 'h-full',
        !large && !fill && 'h-full'
      )}
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        ...(fill ? { gridTemplateRows: 'repeat(2, minmax(0, 1fr))' } : {}),
      }}
    >
      {Array.from({ length: full }).map((_, i) => (
        <PostCell
          key={i}
          index={i}
          src={images?.[i]}
          shape={shape}
          edit={edit}
        />
      ))}
    </div>
  );
}

function PreviewArea({
  posts,
  portrait,
  landscape,
  images,
  size,
  image,
  loading,
  edit,
}: {
  posts?: boolean;
  portrait?: boolean;
  landscape?: boolean;
  images?: string[];
  size: TileSize;
  image?: string;
  loading?: boolean;
  edit?: LinkTileEditing;
}) {
  // Post-based profiles show their grid, not the page's one picture.
  if (posts) {
    return (
      <PostsGrid
        size={size}
        portrait={portrait}
        landscape={landscape}
        images={images}
        edit={edit}
      />
    );
  }
  // The page's Open Graph image, fetched when the link was added.
  if (image) return <PreviewImage src={image} />;
  // Still fetching: a skeleton the size of the preview.
  if (loading) return <Skeleton className="h-full w-full rounded-[10px]" />;
  // Visitors see nothing where there is no picture; the owner is told.
  if (!edit) return null;
  return (
    <div className="flex h-full w-full items-center justify-center rounded-[10px] border border-black/[.08] bg-black/[.04] px-4 py-6 text-center text-xs text-black/60">
      Seems like there&apos;s no preview image.
    </div>
  );
}

// The picture, under a skeleton until it has loaded. A picture that fails
// to load leaves the card blank.
function PreviewImage({ src }: { src: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => setState('loading'), [src]);
  if (state === 'failed') return null;
  return (
    <div className="relative h-full w-full overflow-hidden rounded-[10px] bg-black/[.04]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        className="h-full w-full object-cover"
        referrerPolicy="no-referrer"
        onLoad={() => setState('ready')}
        onError={() => setState('failed')}
      />
      {state === 'loading' && (
        <Skeleton className="absolute inset-0 rounded-[inherit]" />
      )}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgba(0,0,0,.06)]" />
    </div>
  );
}
