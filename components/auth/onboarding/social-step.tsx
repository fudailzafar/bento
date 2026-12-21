'use client';

import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { findPlatform } from '@/lib/platforms';
import { PLATFORM_ICONS } from '@/lib/platform-icons';
import { SOCIALS, cleanHandle } from '@/lib/onboarding';
import { Actions, TITLE } from './step-ui';

// The first step: a row per social account.

function PlatformBadge({ socialId }: { socialId: string }) {
  const social = SOCIALS.find((s) => s.id === socialId)!;
  const platform = findPlatform(social.url('x'));
  const svg = platform?.icon ? PLATFORM_ICONS[platform.icon] : undefined;
  return (
    <div className="relative size-[45px] shrink-0 overflow-hidden rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.1)]">
      {svg ? (
        <div className="size-full" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={platform?.iconSrc} alt={social.name} className="size-full" />
      )}
    </div>
  );
}

function SocialRow({
  socialId,
  value,
  onCommit,
  onRemove,
}: {
  socialId: string;
  value?: string;
  onCommit: (handle: string) => void;
  onRemove: () => void;
}) {
  const [draft, setDraft] = useState('');
  const commit = () => {
    const handle = cleanHandle(draft);
    if (!handle) return;
    onCommit(handle);
    setDraft('');
  };
  const paste = async () => {
    try {
      setDraft(cleanHandle(await navigator.clipboard.readText()));
    } catch {
      // Clipboard access was refused: typing still works.
    }
  };

  return (
    <div className="flex items-center gap-3">
      <PlatformBadge socialId={socialId} />
      {value ? (
        <div className="flex h-[45px] min-w-0 flex-1 items-center gap-2 rounded-xl bg-black px-3.5 text-[15px] text-white">
          <Check className="size-4 shrink-0" strokeWidth={3} />
          <span className="truncate">@{value}</span>
          <button
            type="button"
            aria-label="Remove"
            onClick={onRemove}
            className="ml-auto flex size-6 shrink-0 items-center justify-center rounded-md hover:bg-white/15"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <div className="group flex h-[45px] min-w-0 flex-1 items-center rounded-xl bg-[#f7f7f7] pl-3.5 pr-2 text-[15px] transition-colors focus-within:bg-[#f0f0f0]">
          <span className="text-black">@</span>
          <input
            aria-label={`${socialId} username`}
            value={draft}
            placeholder="username"
            autoCapitalize="none"
            autoCorrect="off"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commit();
              }
            }}
            className="min-w-0 flex-1 bg-transparent px-0.5 text-black outline-none placeholder:text-black/25"
          />
          {draft.trim() ? (
            <button
              type="button"
              onClick={commit}
              className="h-8 shrink-0 rounded-lg bg-[#4ED975] px-3 text-sm font-semibold text-white active:scale-95"
            >
              Add
            </button>
          ) : (
            <button
              type="button"
              onClick={paste}
              className="hidden h-8 shrink-0 rounded-lg bg-white px-3 text-sm font-semibold text-black shadow-[0_0_0_1px_rgba(0,0,0,.05),0_1px_2px_rgba(0,0,0,.08)] active:scale-95 group-focus-within:block group-hover:block"
            >
              Paste
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function SocialStep({
  handles,
  onCommit,
  onRemove,
  onNext,
}: {
  handles: Record<string, string>;
  onCommit: (socialId: string, handle: string) => void;
  onRemove: (socialId: string) => void;
  onNext: () => void;
}) {
  return (
    <>
      <h1 className={TITLE}>
        Now, let&apos;s add your social media accounts to your page.
      </h1>
      <div className="mt-10 flex flex-col gap-3">
        {SOCIALS.map((s) => (
          <SocialRow
            key={s.id}
            socialId={s.id}
            value={handles[s.id]}
            onCommit={(handle) => onCommit(s.id, handle)}
            onRemove={() => onRemove(s.id)}
          />
        ))}
      </div>
      <Actions onNext={onNext} onSkip={onNext} />
    </>
  );
}
