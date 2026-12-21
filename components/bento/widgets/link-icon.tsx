'use client';

import { useEffect, useState } from 'react';
import { Mail, Phone } from 'lucide-react';
import { contactLink } from '@/lib/contact-link';
import { findPlatform } from '@/lib/platforms';
import { PLATFORM_ICONS } from '@/lib/platform-icons';
import { cn } from '@/lib/utils';
import { LinkIcon as LinkGlyph } from '../editing/toolbar-icons';
import { Skeleton } from '../skeleton';

// The rounded icon of a link: the platform's, else the site's own.
export function LinkIcon({
  url,
  small,
  large,
  favicon,
  loading,
}: {
  url: string;
  // bento's bar links use a 28px icon with 7px corners.
  small?: boolean;
  // The editor drawer shows it bigger.
  large?: boolean;
  // The site's icon; unset or failing to load, bento's link icon shows.
  favicon?: string;
  // The link's details are still being fetched.
  loading?: boolean;
}) {
  const platform = findPlatform(url);
  const src = platform?.iconSrc;
  const svg = platform?.icon ? PLATFORM_ICONS[platform.icon] : undefined;
  // An email or phone link shows a mail or phone glyph in place of the link icon.
  const kind = contactLink(url)?.kind;
  const Glyph = kind === 'mailto' ? Mail : kind === 'tel' ? Phone : LinkGlyph;
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => setState('loading'), [favicon]);
  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,.1)]',
        small
          ? 'h-7 w-7 min-w-7 rounded-[7px]'
          : large
            ? 'h-16 w-16 min-w-16 rounded-[14px]'
            : 'h-10 w-10 min-w-10 rounded-[10px]'
      )}
    >
      {svg ? (
        <div
          className="h-full w-full"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full" />
      ) : favicon ? (
        <div
          className={cn(
            'flex h-full w-full items-center justify-center bg-white',
            // bento pads a favicon, but not its link icon fallback.
            state !== 'failed' && (small ? 'p-1' : 'p-2')
          )}
        >
          {state !== 'failed' && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={favicon}
              alt=""
              referrerPolicy="no-referrer"
              onLoad={() => setState('ready')}
              onError={() => setState('failed')}
              className={cn(
                'h-full w-full object-contain',
                small ? 'rounded-[6px]' : 'rounded-[4px]',
                state !== 'ready' && 'opacity-0'
              )}
            />
          )}
          {state === 'loading' && (
            <Skeleton className="absolute inset-0 rounded-[inherit]" />
          )}
          {state === 'failed' && (
            <Glyph size={18} className="h-full w-full p-2.5 text-black" />
          )}
        </div>
      ) : loading ? (
        <Skeleton className="h-full w-full rounded-[inherit]" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-white">
          <Glyph size={18} className="h-full w-full p-2.5 text-black" />
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgba(0,0,0,.06)]" />
    </div>
  );
}
