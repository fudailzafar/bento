'use client';

import { cn } from '@/lib/utils';
import {
  findPlatform,
  handleFrom,
  hostOf,
  isProfileUrl,
} from '@/lib/platforms';
import { richSourceFor } from '@/lib/rich-data';
import { NO_DRAG } from '../editing/no-drag';
import {
  GithubGraph,
  SpotifyBody,
  YoutubeVideos,
  useRichData,
} from '../smart-widgets';
import { LinkIcon } from './link-icon';
import { LinkPreview, type LinkTileEditing } from './link-preview';
import { tileSize } from './tile-size';

// bento.me's link widget. Small: icon, title, handle, button stacked. Wide and
// large: button moves to the top-right and a preview fills the rest. Tall:
// preview under the text. Bar: one slim row. The preview is the page's Open
// Graph image (or one the owner uploaded); otherwise bento's empty states.
// Smart links (GitHub, YouTube, Spotify) show the platform's live data.

// The tile itself, tinted while its card is hovered or pressed.
const SURFACE =
  'h-full w-full overflow-hidden bg-[var(--tile-bg)] transition-colors duration-200 [transition-timing-function:cubic-bezier(.43,.01,.29,1)] group-hover/card:bg-[var(--tile-hover)] group-active/card:bg-[var(--tile-active)]';

function PlayIcon() {
  return (
    <svg
      width="10"
      height="12"
      viewBox="0 0 10 12"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M0 1.2v9.6c0 .9 1 1.5 1.8 1L9.4 7a1.2 1.2 0 0 0 0-2L1.8.2C1-.3 0 .3 0 1.2Z" />
    </svg>
  );
}

export function LinkTile({
  url,
  title,
  image,
  images,
  bio,
  w,
  h,
  favicon,
  fetching,
  edit,
}: {
  url: string;
  title?: string;
  image?: string;
  images?: string[];
  bio?: string;
  w: number;
  h: number;
  favicon?: string;
  // The link's details are being fetched: skeletons show meanwhile.
  fetching?: boolean;
  // In the editor: the title is typed into, the preview image can be set.
  edit?: LinkTileEditing;
}) {
  const platform = findPlatform(url);
  // One shot, post or video: a plain link with its one picture.
  const individual = !!platform && !isProfileUrl(url);
  const postsGrid = !!platform?.posts && !individual;
  const size = tileSize(w, h);
  const rich = useRichData(url);
  const name =
    title && title !== 'New link' && title !== 'Untitled link'
      ? title
      : (rich?.kind === 'youtube' && rich.channelName) ||
        (platform?.name ?? (hostOf(url) || 'New link'));
  const sub = platform
    ? individual
      ? hostOf(url)
      : platform.handle
        ? handleFrom(url, platform.handle)
        : undefined
    : hostOf(url);
  const button = individual ? undefined : platform?.button;
  // Previews: post thumbnails for post-based platforms, otherwise the og
  // image slot for plain links. Platforms with a button but no posts (Twitter,
  // GitHub, TikTok, Spotify) show no preview, as on bento.
  const github = rich?.kind === 'github' ? rich : null;
  const youtube = rich?.kind === 'youtube' && rich.videos.length ? rich : null;
  // A channel link shows four videos (grey boxes until they load); a link to
  // one video is an ordinary link with its thumbnail as the picture.
  const youtubeChannel = richSourceFor(url)?.kind === 'youtube';
  // The graph or videos in the preview slot, by tile size.
  const smart =
    github && size === 'wide' ? (
      <GithubGraph data={github} weeks={8} align="top" />
    ) : github && size === 'tall' ? (
      <div className="flex h-full items-end">
        <div className="h-[150px] w-full">
          <GithubGraph data={github} weeks={6} />
        </div>
      </div>
    ) : youtubeChannel && size !== 'small' && size !== 'bar' ? (
      <div
        className={cn(
          'flex h-full',
          size === 'large' ? 'items-end' : 'items-start'
        )}
      >
        <YoutubeVideos
          data={youtube}
          columns={2}
          rows={2}
          shape={
            size === 'tall' ? 'square' : size === 'wide' ? 'fill' : 'landscape'
          }
        />
      </div>
    ) : null;
  const preview =
    postsGrid ||
    !button ||
    !!image ||
    !!smart ||
    (!!edit && !!platform?.bio && !individual) ||
    (!!github && size === 'large');
  // Button sits top-right on large tiles, and on wide tiles without a preview.
  const topRight = size === 'large' || (size === 'wide' && !preview);

  const colors = {
    '--tile-bg': platform?.bg ?? '#ffffff',
    '--tile-hover': platform?.hover ?? '#FBFBFB',
    '--tile-active': platform?.active ?? '#EFEFEF',
  } as React.CSSProperties;

  const icon = (
    <LinkIcon
      url={url}
      favicon={favicon}
      loading={fetching}
      small={size === 'bar'}
    />
  );

  const picture = (
    <LinkPreview
      posts={postsGrid}
      portrait={platform?.portrait}
      landscape={platform?.id === 'figma'}
      size={size}
      images={images}
      image={image}
      loading={fetching}
      edit={edit}
      smart={smart}
    />
  );

  const cta = button && (
    <div
      role="button"
      onClick={(e) => {
        // The pill follows the same link as the tile.
        e.stopPropagation();
      }}
      className={cn(
        'flex items-center justify-center gap-1 whitespace-nowrap px-[11px] py-[7px] text-xs font-bold leading-4 [transition:transform_.1s,background-color_80ms]',
        size !== 'small' && size !== 'bar' && 'px-[14px]',
        button.className
      )}
    >
      {button.play && <PlayIcon />}
      {button.label}
      {youtube?.subscribers && (
        <span className="ml-1 font-medium text-white/80">
          {youtube.subscribers}
        </span>
      )}
    </div>
  );

  const titleText = edit ? (
    <input
      value={
        title === 'New link' || title === 'Untitled link' ? '' : (title ?? '')
      }
      placeholder={
        (rich?.kind === 'youtube' && rich.channelName) ||
        (platform?.name ?? (hostOf(url) || 'Title'))
      }
      onChange={(e) => edit.onTitle(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
      className={cn(
        NO_DRAG,
        'w-full border-0 bg-transparent p-0 text-sm leading-5 text-black outline-none placeholder:text-black focus:ring-0'
      )}
    />
  ) : (
    name
  );

  if (size === 'bar') {
    return (
      <div
        className={cn(
          SURFACE,
          'flex items-center gap-3 px-[var(--tile-pad,24px)] py-5'
        )}
        style={colors}
      >
        {icon}
        <div className="line-clamp-1 min-w-0 flex-1 text-sm leading-5 text-black">
          {titleText}
        </div>
        {cta}
      </div>
    );
  }

  if (rich?.kind === 'spotify') {
    return (
      <div
        className={cn(SURFACE, 'flex p-[var(--tile-pad,24px)]')}
        style={colors}
      >
        <SpotifyBody data={rich} size={size} icon={icon} title={titleText} />
      </div>
    );
  }

  const meta = (
    <div className="mt-3 flex w-full min-w-0 shrink-0 flex-col">
      <div className="line-clamp-2 text-sm leading-[1.2] text-black">
        {titleText}
      </div>
      {sub && (
        <div className="mt-1 line-clamp-1 text-xs leading-4 text-black/60">
          {sub}
        </div>
      )}
      {platform?.bio && size !== 'small' && (edit || bio) && (
        <div className="mt-2 text-xs leading-4 text-black/80">
          {edit ? (
            <textarea
              value={bio ?? ''}
              placeholder="Add your bio"
              rows={2}
              maxLength={280}
              onChange={(e) => edit.onBio(e.target.value)}
              className={cn(
                NO_DRAG,
                'w-full resize-none border-0 bg-transparent p-0 text-xs leading-4 outline-none placeholder:text-black/40 focus:ring-0'
              )}
            />
          ) : (
            <p className="line-clamp-3">{bio}</p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div
      className={cn(SURFACE, 'flex flex-col p-[var(--tile-pad,24px)]')}
      style={colors}
    >
      {topRight ? (
        <div className="flex w-full items-start">
          {icon}
          <div className="flex-1" />
          {cta}
        </div>
      ) : (
        icon
      )}

      {size === 'wide' && preview ? (
        // Text and button on the left, preview on the right.
        <div className="-mt-10 flex min-h-0 flex-1 gap-6">
          <div className="flex min-w-0 flex-1 flex-col pt-10">
            {meta}
            {cta && <div className="mt-3 flex">{cta}</div>}
          </div>
          {/* The preview is 1.4 wide for every height, so the text takes
              what is left, as on bento's phone grid. */}
          <div
            className={cn(
              'h-full shrink-0',
              postsGrid && platform?.id !== 'figma'
                ? 'aspect-square'
                : 'aspect-[1.4]'
            )}
          >
            {picture}
          </div>
        </div>
      ) : (
        <>
          {meta}
          {size === 'small' && cta && (
            <div className="mt-3 flex shrink-0">{cta}</div>
          )}
          {github && size === 'large' && (
            <div className="mt-auto w-full shrink-0 pt-8">
              <div className="h-[136px] w-full">
                <GithubGraph data={github} weeks={17} labels />
              </div>
              <p className="mt-4 text-xs leading-4 text-black/60">
                {github.total.toLocaleString('en')} contributions in the last
                year
              </p>
            </div>
          )}
          {(size === 'tall' || size === 'large') &&
            preview &&
            !(github && size === 'large') && (
              <div
                className={
                  size === 'large' && !postsGrid && !smart
                    ? 'mt-auto w-full shrink-0 pt-2'
                    : 'mt-4 min-h-0 flex-1'
                }
              >
                <div
                  className={
                    size === 'large' && !postsGrid && !smart
                      ? 'aspect-[1200/630] w-full'
                      : 'h-full w-full'
                  }
                >
                  {picture}
                </div>
              </div>
            )}
          {size === 'tall' && cta && (
            <div className="mt-auto flex pt-4">{cta}</div>
          )}
        </>
      )}
    </div>
  );
}
