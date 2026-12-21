'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import type { Block } from '@/lib';
import { BentoGrid } from '@/components/bento/grid';
import { SOCIALS, addFirstWidgets, isFilledIn } from '@/lib/onboarding';
import { fetchPage, postPage } from '@/lib/page-client';
import { cn } from '@/lib/utils';
import { goToOwnPage } from '../go-to-own-page';
import { MediaPreview, MediaStep, SLOTS, type Slots } from './media-step';
import { SocialStep } from './social-step';

// What bento asks right after sign-up: your social accounts, then a nudge to
// add photos, video, maps and notes, with "Your page" building up beside it.

export default function OnboardingContent({
  demo = false,
}: {
  // A walk-through that needs no account and saves nothing.
  demo?: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState<'social' | 'media'>('social');
  const [handles, setHandles] = useState<Record<string, string>>({});
  const [slots, setSlots] = useState<Slots>({});
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (demo) return setReady(true);
    fetchPage()
      .then(({ page }) => {
        // Someone who already has a page has been through this.
        if (page?.blocks.length) return goToOwnPage(router);
        setReady(true);
      })
      .catch(() => router.replace('/login'));
  }, [router, demo]);

  // The account widgets, which can be dragged, resized and deleted right
  // here in "Your page", like in the editor.
  const [blocks, setBlocks] = useState<Block[]>([]);
  // Each account's widget. The ids are random because a widget's id has to be
  // unique among everybody's, not just on this page.
  const [accountIds] = useState<Record<string, string>>(() =>
    Object.fromEntries(SOCIALS.map((s) => [s.id, crypto.randomUUID()]))
  );

  const addAccount = (socialId: string, handle: string) => {
    const social = SOCIALS.find((s) => s.id === socialId)!;
    const blockId = accountIds[socialId];
    setHandles((h) => ({ ...h, [socialId]: handle }));
    setBlocks((current) => {
      const data = { url: social.url(handle), title: social.name };
      if (current.some((b) => b.id === blockId)) {
        return current.map((b) => (b.id === blockId ? { ...b, data } : b));
      }
      const bottom = current.reduce((m, b) => Math.max(m, b.y + b.h), 0);
      return [
        ...current,
        {
          id: blockId,
          type: 'LINK',
          x: 0,
          y: bottom,
          w: 1,
          h: 2,
          data,
        } as Block,
      ];
    });
  };
  const removeAccount = (socialId: string) => {
    setHandles((h) => {
      const next = { ...h };
      delete next[socialId];
      return next;
    });
    setBlocks((current) =>
      current.filter((b) => b.id !== accountIds[socialId])
    );
  };
  // A widget deleted from the preview also clears its row.
  const changeBlocks = (next: Block[]) => {
    setBlocks(next);
    setHandles((h) =>
      Object.fromEntries(
        Object.entries(h).filter(([key]) =>
          next.some((b) => b.id === accountIds[key])
        )
      )
    );
  };

  const finish = async () => {
    setSaving(true);
    if (demo) {
      await new Promise((r) => setTimeout(r, 600));
      router.push('/');
      return;
    }
    try {
      const media = SLOTS.flatMap(({ id }) => slots[id] ?? []);
      if (blocks.length || media.some(isFilledIn)) {
        const { page, version } = await fetchPage();
        await postPage(addFirstWidgets(page, blocks, media), version);
      }
      await goToOwnPage(router);
    } catch (error) {
      console.error('Saving the first widgets failed:', error);
      toast.error("Couldn't save your page. Please try again.");
      setSaving(false);
    }
  };

  if (!ready) return null;

  return (
    <div className="min-h-screen w-full">
      <div className="mx-auto flex min-h-screen w-full max-w-[1728px] flex-col gap-12 px-7 py-12 sm:px-16 sm:py-16 lg:flex-row lg:gap-[110px]">
        <div className="w-full max-w-[450px] shrink-0 lg:pt-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.35, ease: [0.5, 1, 0.89, 1] }}
            >
              {step === 'social' ? (
                <SocialStep
                  handles={handles}
                  onCommit={addAccount}
                  onRemove={removeAccount}
                  onNext={() => setStep('media')}
                />
              ) : (
                <MediaStep
                  onBack={() => setStep('social')}
                  onFinish={finish}
                  loading={saving}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div
          className={cn(
            'min-w-0 flex-1 lg:pt-4',
            step === 'social' && 'hidden lg:block'
          )}
        >
          <div className="mb-10 flex items-center gap-6">
            <div className="h-px flex-1 bg-black/[.05]" />
            <span className="text-[22px] font-bold leading-7 text-black">
              Your page
            </span>
            <div className="h-px flex-1 bg-black/[.05]" />
          </div>
          {step === 'social' ? (
            <div className="max-w-[820px]">
              {/* Mounted once there is something to arrange: the editor's
                  grid would otherwise show its own empty state first. */}
              {blocks.length > 0 && (
                <BentoGrid
                  isEditMode
                  blocks={blocks}
                  onBlocksChange={changeBlocks}
                />
              )}
            </div>
          ) : (
            <div className="max-w-[820px]">
              {blocks.length > 0 && (
                <div className="mb-10 xl:-mb-20">
                  <BentoGrid
                    isEditMode
                    blocks={blocks}
                    onBlocksChange={changeBlocks}
                  />
                </div>
              )}
              <MediaPreview slots={slots} setSlots={setSlots} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
