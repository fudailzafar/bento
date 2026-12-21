import { useState } from 'react';
import { dataOf } from '@/lib';
import { embedFor, youtubeVideoId } from '@/lib/embeds';
import { asUrl } from '@/lib/media';
import { cn } from '@/lib/utils';
import { NO_DRAG } from '../editing/no-drag';
import { LinkTile } from './link-tile';
import { WidgetAnchor } from './linked';
import type { WidgetProps } from './types';

// An empty link widget asks for its address in place.
function LinkUrlInput({ onSetUrl }: { onSetUrl: (url: string) => void }) {
  const [value, setValue] = useState('');
  const submit = () => {
    const url = asUrl(value);
    if (url) onSetUrl(url);
  };
  return (
    <div className="flex h-full w-full flex-col justify-center gap-2 p-[var(--tile-pad,24px)]">
      <span className="text-sm font-semibold text-black">Add a link</span>
      <input
        autoFocus
        value={value}
        placeholder="Paste a link..."
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
        }}
        onBlur={submit}
        className={cn(
          NO_DRAG,
          'w-full rounded-lg bg-black/[.04] px-3 py-2 text-sm text-black outline-none placeholder:text-black/40 focus:bg-black/[.06]'
        )}
      />
    </div>
  );
}

export function LinkWidget({ block, interactive, edit, live }: WidgetProps) {
  const {
    url,
    title,
    image: websiteImage,
    customImage,
    favicon,
    images,
    bio,
  } = dataOf<'LINK'>(block);
  if (live && !url) return <LinkUrlInput onSetUrl={live.onSetUrl} />;
  // The owner's picture wins over the website's; '' means none at all.
  // A YouTube video's own thumbnail stands in when the page gave none.
  const videoId = url ? youtubeVideoId(url) : null;
  const thumbnail = videoId
    ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
    : undefined;
  const image =
    edit?.preview?.url ??
    ((customImage !== undefined ? customImage : websiteImage || thumbnail) ||
      undefined);
  // Videos and players play inside wide and tall tiles, as on bento.
  const embed =
    url && (block.w >= 2 || block.h >= 4) && block.h > 1 ? embedFor(url) : null;
  // YouTube videos show their thumbnail as the link's one picture; the
  // other players (Vimeo, SoundCloud) still play inline.
  const playable = embed && embed.provider !== 'youtube' ? embed : null;
  if (playable) {
    return (
      <div className="relative h-full w-full bg-black/[.04]">
        <iframe
          src={playable.src}
          title={title || playable.provider}
          className="h-full w-full border-0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          allowFullScreen
        />
        {/* In the editor the tile stays draggable. */}
        {!interactive && <div className="absolute inset-0" />}
      </div>
    );
  }
  const tile = (
    <LinkTile
      url={url ?? ''}
      title={title}
      image={image}
      images={images}
      bio={bio}
      w={block.w}
      h={block.h}
      favicon={favicon || undefined}
      fetching={edit?.fetching}
      edit={
        live && {
          onTitle: (value) => live.onPatch({ title: value }),
          onBio: (value) => live.onPatch({ bio: value }),
          onImage: (file) => live.onUpload(file, 'customImage'),
          onGallery: (file) => live.onUpload(file, 'gallery'),
          onRemoveGallery: (index) =>
            live.onPatch({
              images: (images ?? []).filter((_, i) => i !== index),
            }),
          onResetImage: () => live.onPatch({ customImage: undefined }),
          onDeleteImage: () => live.onPatch({ customImage: '' }),
          hasWebsiteImage: !!websiteImage,
          hasCustomImage: customImage !== undefined,
          uploading: live.uploading,
          progress: live.progress,
        }
      }
    />
  );
  if (interactive && url) {
    return (
      <WidgetAnchor url={url} className="block h-full w-full">
        {tile}
      </WidgetAnchor>
    );
  }
  return tile;
}
