'use client';

import { useRef } from 'react';
import { Drawer as DrawerPrimitive } from 'vaul';
import type { Block } from '@/lib';
import type { BlockEditing } from '../widgets/types';
import { Header } from './drawer/fields';
import { ImageBody } from './drawer/image-body';
import { LinkBody } from './drawer/link-body';
import { MapBody } from './drawer/map-body';
import { SectionBody } from './drawer/section-body';
import { TextBody } from './drawer/text-body';

// bento's phone editor: a white sheet that rises from the bottom, one layout
// per kind of widget, with a green Done at the top right.

export function EditDrawer({
  block,
  edit,
  onClose,
}: {
  block: Block | null;
  edit: BlockEditing | null;
  onClose: () => void;
}) {
  // Keep the last widget while the sheet slides away.
  const last = useRef<{ block: Block; edit: BlockEditing } | null>(null);
  if (block && edit) last.current = { block, edit };
  const shown = block && edit ? { block, edit } : last.current;

  return (
    <DrawerPrimitive.Root
      open={!!block}
      onOpenChange={(open) => !open && onClose()}
      shouldScaleBackground={false}
    >
      <DrawerPrimitive.Portal>
        <DrawerPrimitive.Overlay
          data-keep-selection
          className="fixed inset-0 z-[80] bg-black/20"
        />
        <DrawerPrimitive.Content
          data-keep-selection
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[90] mx-auto flex max-h-[92dvh] max-w-[640px] flex-col rounded-t-[32px] bg-white outline-none"
        >
          <DrawerPrimitive.Title className="sr-only">
            Edit widget
          </DrawerPrimitive.Title>
          {shown &&
            (shown.block.type === 'MAP' ? (
              <MapBody
                key={shown.block.id}
                block={shown.block}
                edit={shown.edit}
                onClose={onClose}
              />
            ) : (
              <>
                <Header onDone={onClose} />
                <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-10">
                  {shown.block.type === 'LINK' && (
                    <LinkBody block={shown.block} edit={shown.edit} />
                  )}
                  {shown.block.type === 'IMAGE' && (
                    <ImageBody
                      key={shown.block.id}
                      block={shown.block}
                      edit={shown.edit}
                    />
                  )}
                  {shown.block.type === 'TEXT' && (
                    <TextBody block={shown.block} edit={shown.edit} />
                  )}
                  {shown.block.type === 'SECTION_TITLE' && (
                    <SectionBody block={shown.block} edit={shown.edit} />
                  )}
                </div>
              </>
            ))}
        </DrawerPrimitive.Content>
      </DrawerPrimitive.Portal>
    </DrawerPrimitive.Root>
  );
}
