'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { Responsive, Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import { dataOf, newBlock, type Block } from '@/lib';
import { MoveAbleIcon, PenIcon, TrashIcon } from '@/components/icons';
import { isVideoMedia } from '@/lib/media';
import { cn } from '@/lib/utils';
import { useDragAutoScroll } from '@/hooks/use-drag-auto-scroll';
import { useDragSwap } from '@/hooks/use-drag-swap';
import { useDragTilt } from '@/hooks/use-drag-tilt';
import { useBlockEditing, type UploadState } from '@/hooks/use-block-editing';
import { useGridSize } from '@/hooks/use-grid-size';
import {
  PHONE_COLUMNS,
  packInOrder,
  phonePlacements,
  readingOrder,
  withPhoneLayout,
} from '@/lib/layout';
import { widgetRadius } from './editing/widget-radius';
import { NO_DRAG } from './editing/no-drag';
import { PRESS, PRESS_WHITE } from './editing/press';
import { Suggestions } from './suggestions';
import { WidgetCard } from './widget-card';

// The editor's tools load only in the editor, so visitors never download them.
const loadCropEditor = () => import('./editing/crop-editor');
const CropEditor = dynamic(() => loadCropEditor().then((m) => m.CropEditor));
const WidgetToolbar = dynamic(() =>
  import('./editing/widget-toolbar').then((m) => m.WidgetToolbar)
);
const EditDrawer = dynamic(() =>
  import('./editing/edit-drawer').then((m) => m.EditDrawer)
);
const MobileBar = dynamic(() =>
  import('./editing/mobile-bar').then((m) => m.MobileBar)
);

type GridProps = React.ComponentProps<typeof Responsive>;

const MOBILE_GAP = 24;

interface BentoGridProps {
  isEditMode?: boolean;
  blocks?: Block[];
  onBlocksChange?: (newBlocks: Block[]) => void;
  // The editor's phone view: the phone layout whatever the window's width.
  forceMobile?: boolean;
  // Uploads started outside the grid (a new widget made from a chosen file).
  uploads?: Record<string, UploadState>;
  // Links whose details are being fetched (started outside the grid).
  fetchingIds?: string[];
  // Lets the editor ask which row of the grid is in view.
  anchorRef?: React.MutableRefObject<
    ((point?: { y: number }) => { row: number; desktop: boolean }) | null
  >;
}

export function BentoGrid({
  isEditMode = false,
  blocks = [],
  onBlocksChange,
  forceMobile = false,
  uploads,
  fetchingIds = [],
  anchorRef,
}: BentoGridProps) {
  const [mounted, setMounted] = useState(false);
  // The widget being edited in place: its toolbar stays open.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // The widget whose toolbar has an option panel open: it stays selected
  // until a click elsewhere, wherever the pointer goes.
  const [panelId, setPanelId] = useState<string | null>(null);
  const setPanelOpen = useCallback((id: string, open: boolean) => {
    setPanelId((current) => (open ? id : current === id ? null : current));
  }, []);
  const [croppingBlockId, setCroppingBlockId] = useState<string | null>(null);
  // On phones a widget is edited in a drawer, opened from its edit button.
  const [drawerId, setDrawerId] = useState<string | null>(null);
  // Cropping ends when the widget is no longer the one being edited.
  useEffect(() => {
    if (croppingBlockId && selectedId !== croppingBlockId) {
      setCroppingBlockId(null);
    }
  }, [selectedId, croppingBlockId]);
  const blocksRef = useRef(blocks);
  // The widgets there when the grid first shows: only they animate in.
  const loadedIds = useRef<Set<string> | null>(null);
  blocksRef.current = blocks;

  const { wrapper, isWide, width } = useGridSize(mounted);
  const tilt = useDragTilt();
  const swap = useDragSwap();
  const autoScroll = useDragAutoScroll();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetched ahead, so the first crop opens without a wait.
  useEffect(() => {
    if (isEditMode) loadCropEditor().catch(() => {});
  }, [isEditMode]);

  useEffect(() => {
    if (!selectedId) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Element | null;
      // Clicking another widget selects it instead (its own handler).
      // The phone toolbar and drawer belong to the selected widget.
      if (!target?.closest?.('[data-block-id],[data-keep-selection]'))
        setSelectedId(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedId(null);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [selectedId]);

  const desktop = isWide === null ? null : isWide && !forceMobile;
  // bento's phone editing: tap a widget to select it, edit it in a drawer,
  // and move it by its handle alone.
  const mobileEdit = isEditMode && desktop === false;

  const gridLayouts: Layout[] = blocks.map((block) => ({
    i: block.id,
    x: block.x,
    y: block.y === Infinity ? 9999 : block.y,
    w: block.w,
    h: block.h,
    minW: 1,
    minH: 1,
    maxW: 4,
    maxH: 4,
    isDraggable: isEditMode,
    isResizable: false,
  }));

  const handleGridLayoutChange = (currentLayout: Layout[]) => {
    if (!onBlocksChange) return;

    let hasChanges = false;
    const newBlocks = blocksRef.current.map((block) => {
      const match = currentLayout.find((l) => l.i === block.id);

      // ONLY sync x and y — w/h changes from react-grid-layout are auto-compaction
      // on smaller breakpoints, not real resizes, so they must be ignored here.
      if (match && (match.x !== block.x || match.y !== block.y)) {
        hasChanges = true;
        return { ...block, x: match.x, y: match.y };
      }
      return block;
    });

    if (hasChanges) {
      onBlocksChange(newBlocks);
    }
  };

  const updateBlockSize = (id: string, w: number, h: number) => {
    if (!onBlocksChange) return;
    if (desktop === false) {
      // A size set in the phone view is the phone layout's own.
      const resized = phonePlacements(blocksRef.current).map((p) =>
        p.id === id ? { ...p, w: Math.min(w, PHONE_COLUMNS), h } : p
      );
      onBlocksChange(
        withPhoneLayout(
          blocksRef.current,
          packInOrder(readingOrder(resized), PHONE_COLUMNS)
        )
      );
      return;
    }
    onBlocksChange(
      blocksRef.current.map((block) =>
        block.id === id ? { ...block, w, h } : block
      )
    );
  };

  const { patchBlock, editingFor } = useBlockEditing({
    blocks,
    blocksRef,
    isEditMode,
    inline: !mobileEdit,
    onBlocksChange,
    uploads,
    fetchingIds,
  });

  const deleteBlock = (id: string) => {
    if (!onBlocksChange) return;
    setSelectedId(null);
    setDrawerId(null);
    onBlocksChange(blocksRef.current.filter((block) => block.id !== id));
  };

  if (!mounted) return null;

  if (isEditMode && blocks.length === 0 && onBlocksChange) {
    return (
      <Suggestions onAdd={(type) => onBlocksChange([newBlock(type, 0)])} />
    );
  }

  // bento's two layouts, in the editor and on the public profile alike: 4
  // columns with 40px gaps from 1280px, otherwise 2 columns with 24px gaps
  // and tiles scaled to the width (a phone, a tablet and the editor's phone
  // view are the same layout). Tile height follows width, so squares stay
  // square.
  const publicMode = !isEditMode;
  if (desktop === null || width === 0) {
    return <div ref={wrapper} className="w-full" />;
  }
  const cols = desktop ? 4 : 2;
  const gap = desktop ? 40 : MOBILE_GAP;
  const colWidth = (width - gap * (cols - 1)) / cols;
  // A hair under half a tile, as bento's: on 175px columns a row is 67.5px,
  // and bento draws a one-row tile 67px tall, never 68 (the grid rounds half
  // up). Two rows still come to a full 175px square.
  const rowHeight = (colWidth - gap) / 2 - 0.01;
  if (anchorRef) {
    // The row a fifth of the way down the screen, or the one under a point
    // (a drop): where new widgets go.
    anchorRef.current = (point) => {
      const top = wrapper.current?.getBoundingClientRect().top ?? 0;
      const offset = (point?.y ?? window.innerHeight * 0.2) - top;
      const row = offset / (rowHeight + gap);
      return {
        row: Math.max(0, point ? Math.floor(row) : Math.round(row)),
        desktop: !!desktop,
      };
    };
  }
  // How much wider or narrower than bento's 175px tile this one is: notes
  // scale their text and padding by it.
  const scale = colWidth / 175;
  // The phone layout has its own positions and sizes (derived from the desktop
  // one until it is first edited).
  const phoneById = new Map(
    (desktop ? [] : phonePlacements(blocks)).map((p) => [p.id, p])
  );
  const publicLayout: Layout[] = desktop
    ? gridLayouts
    : blocks.map((b) => {
        const p = phoneById.get(b.id)!;
        return {
          i: b.id,
          x: p.x,
          y: p.y,
          w: p.w,
          h: p.h,
          minW: 1,
          minH: 1,
          maxW: PHONE_COLUMNS,
          maxH: 4,
          isDraggable: isEditMode,
          isResizable: false,
        };
      });
  // The blocks as the current layout sees them: their size there decides how
  // a widget draws.
  const viewBlocks = blocks.map((b) => {
    const p = phoneById.get(b.id);
    return p ? { ...b, x: p.x, y: p.y, w: p.w, h: p.h } : b;
  });
  const selectedBlock = viewBlocks.find((b) => b.id === selectedId);
  const gridProps: Partial<GridProps> = {
    layouts: { lg: publicLayout },
    breakpoints: { lg: 0 },
    width,
    cols: { lg: cols },
    rowHeight,
    margin: [gap, gap] as [number, number],
  };
  const Grid = Responsive as React.ComponentType<GridProps>;
  // Dropping a widget in the phone layout saves the phone layout; the desktop
  // one is left as it is.
  const commitPhoneLayout = (layout: Layout[]) => {
    if (!onBlocksChange) return;
    onBlocksChange(
      withPhoneLayout(
        blocksRef.current,
        layout.map((l) => ({ id: l.i, x: l.x, y: l.y, w: l.w, h: l.h }))
      )
    );
  };
  loadedIds.current ??= new Set(blocks.map((b) => b.id));
  // bento staggers each widget by its grid position: 0.15s per tile across
  // and down, after 0.2s (0.5s on phones).
  const entranceDelay = (id: string) => {
    const item = publicLayout.find((l) => l.i === id);
    if (!item) return 0;
    return 0.15 * item.x + 0.15 * (item.y / 2) + (desktop ? 0.2 : 0.5);
  };

  return (
    <div
      ref={wrapper}
      className={
        publicMode
          ? 'w-full'
          : cn(
              'mx-auto w-full',
              desktop ? 'max-w-[820px] pb-32' : 'max-w-[380px]'
            )
      }
    >
      <Grid
        // A fresh grid when the columns change (the window crosses 1280px).
        // Kept, react-grid-layout first squeezes the 4-column layout into the
        // old 2 columns and holds on to it, and that squeezed layout was then
        // saved as the desktop one: every widget stacked in one column.
        key={cols}
        className={cn(
          'layout',
          isEditMode && 'bento-spring',
          // The lift and the hidden buttons are for the desktop editor; on a
          // phone only the spring and the tilt apply.
          isEditMode && desktop && 'bento-lift'
        )}
        {...gridProps}
        containerPadding={[0, 0]}
        onLayoutChange={(layout) => {
          if (isEditMode && desktop) handleGridLayoutChange(layout);
        }}
        onDragStart={(...args) => {
          swap.onDragStart(...args);
          tilt.onDragStart(...args);
          autoScroll.onDragStart(...args);
        }}
        onDrag={(...args) => {
          swap.onDrag(...args);
          tilt.onDrag(...args);
        }}
        onDragStop={(layout, ...rest) => {
          swap.onDragStop(layout, ...rest);
          tilt.onDragStop(layout, ...rest);
          autoScroll.onDragStop(layout, ...rest);
          if (isEditMode && !desktop) commitPhoneLayout(layout);
        }}
        isDraggable={isEditMode}
        draggableCancel={`.${NO_DRAG}`}
        {...(mobileEdit ? { draggableHandle: '.bento-drag-handle' } : {})}
        isResizable={false}
        compactType="vertical"
        useCSSTransforms={true}
      >
        {viewBlocks.map((block) => {
          const label = block.type === 'SECTION_TITLE';
          const selected = isEditMode && selectedId === block.id;
          const card = (
            <WidgetCard
              block={block}
              edit={isEditMode ? editingFor(block) : undefined}
              selected={selected}
              desktop={desktop}
              scale={scale}
            />
          );
          return (
            <div
              key={block.id}
              data-block-id={block.id}
              // Desktop selects on press; a phone on tap, so scrolling past a
              // widget doesn't select it.
              onPointerDown={() => {
                if (isEditMode && !mobileEdit) setSelectedId(block.id);
              }}
              onClick={() => {
                if (mobileEdit) setSelectedId(block.id);
              }}
              // On desktop the widget's controls show while the pointer is on
              // it: pressing or dragging it doesn't keep them up once the
              // pointer leaves. Only a crop in progress keeps its widget.
              onMouseLeave={() => {
                if (mobileEdit || selectedId !== block.id) return;
                if (croppingBlockId === block.id || panelId === block.id)
                  return;
                setSelectedId(null);
              }}
              className={cn(
                'group relative overflow-visible',
                isEditMode && 'cursor-grab hover:z-50 active:cursor-grabbing',
                selectedId === block.id && 'z-[60] hover:z-[60]',
                // The other widgets blur away while one is being cropped.
                croppingBlockId &&
                  croppingBlockId !== block.id &&
                  'pointer-events-none opacity-60 blur-[8px] transition-[filter,opacity] duration-300'
              )}
            >
              {publicMode || loadedIds.current?.has(block.id) ? (
                // bento's entrance, on the public profile and in the editor:
                // fade in and rise 60px over 1s, slight overshoot. A widget
                // added in the editor just appears.
                <motion.div
                  className="h-full w-full"
                  initial={{ opacity: 0, y: 60 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    opacity: {
                      duration: 1,
                      ease: [0.42, 0, 0.25, 1],
                      delay: entranceDelay(block.id),
                    },
                    y: {
                      duration: 1,
                      ease: [0.2, 1.18, 0.47, 1],
                      delay: entranceDelay(block.id),
                    },
                  }}
                >
                  {card}
                </motion.div>
              ) : (
                // bento's add: the widget springs from nothing to full size
                // and the page scrolls it to the middle.
                <AddedWidget>{card}</AddedWidget>
              )}

              {isEditMode && (
                <>
                  <button
                    type="button"
                    aria-label="Delete"
                    data-controls
                    onClick={() => deleteBlock(block.id)}
                    className={cn(
                      NO_DRAG,
                      // The same delete button as the profile picture's.
                      PRESS,
                      PRESS_WHITE,
                      'absolute -left-3 -top-3 z-50 flex size-9 items-center justify-center rounded-full border border-neutral-300 bg-white opacity-0 shadow-lg backdrop-blur-sm [transition-property:opacity,transform,background-color] group-hover:opacity-100',
                      selectedId === block.id && 'opacity-100',
                      // On a phone: 32px, and only on the selected widget.
                      mobileEdit &&
                        'size-[38px] group-hover:pointer-events-none group-hover:opacity-0',
                      mobileEdit &&
                        selectedId === block.id &&
                        '!pointer-events-auto !opacity-100',
                      label && 'top-[calc(100%-72px)]'
                    )}
                  >
                    <TrashIcon className="size-4 text-black" />
                  </button>

                  {mobileEdit && selectedId === block.id && (
                    <>
                      <button
                        type="button"
                        aria-label="Edit"
                        data-controls
                        onClick={() => setDrawerId(block.id)}
                        className={cn(
                          NO_DRAG,
                          'absolute -right-3 -top-3 z-50 flex size-[38px] items-center justify-center rounded-full bg-black text-white shadow-[0_6px_14px_rgba(0,0,0,.2)]',
                          PRESS,
                          label && 'top-[calc(100%-72px)]'
                        )}
                      >
                        <PenIcon className="size-4" />
                      </button>
                      <div
                        aria-label="Move"
                        role="button"
                        className={cn(
                          'bento-drag-handle absolute -bottom-5 left-1/2 z-50 flex size-[38px] -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full bg-black text-white shadow-[0_6px_14px_rgba(0,0,0,.2)] active:cursor-grabbing',
                          label && 'bottom-[-14px]'
                        )}
                      >
                        <MoveAbleIcon className="size-4 text-white" />
                      </div>
                    </>
                  )}

                  {croppingBlockId === block.id && block.type === 'IMAGE' && (
                    <CropEditor
                      src={dataOf<'IMAGE'>(block).url!}
                      video={isVideoMedia(dataOf<'IMAGE'>(block))}
                      posX={dataOf<'IMAGE'>(block).posX ?? 0.5}
                      posY={dataOf<'IMAGE'>(block).posY ?? 0.5}
                      radius={widgetRadius(block)}
                      onCommit={(pos) => patchBlock(block.id, pos)}
                    />
                  )}

                  {block.type !== 'SECTION_TITLE' && !mobileEdit && (
                    <div
                      data-controls
                      className={cn(
                        'absolute -bottom-7 left-1/2 z-50 -translate-x-1/2 opacity-0 transition-opacity group-hover:opacity-100',
                        selectedId === block.id
                          ? 'opacity-100'
                          : 'pointer-events-none group-hover:pointer-events-auto'
                      )}
                    >
                      <WidgetToolbar
                        selected={selectedId === block.id}
                        onPanelChange={(open) => setPanelOpen(block.id, open)}
                        block={block}
                        onResize={(w, h) => updateBlockSize(block.id, w, h)}
                        onPatch={(patch) => patchBlock(block.id, patch)}
                        cropping={croppingBlockId === block.id}
                        onCrop={() =>
                          setCroppingBlockId((id) =>
                            id === block.id ? null : block.id
                          )
                        }
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </Grid>

      {mobileEdit && selectedBlock && (
        <MobileBar
          block={selectedBlock}
          onResize={(w, h) => updateBlockSize(selectedBlock.id, w, h)}
          onDone={() => {
            setDrawerId(null);
            setSelectedId(null);
          }}
        />
      )}
      {mobileEdit && (
        <EditDrawer
          block={viewBlocks.find((b) => b.id === drawerId) ?? null}
          edit={
            drawerId
              ? editingFor(viewBlocks.find((b) => b.id === drawerId)!)
              : null
          }
          onClose={() => setDrawerId(null)}
        />
      )}
    </div>
  );
}

function AddedWidget({ children }: { children: React.ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    el.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);
  return (
    <motion.div
      ref={el}
      className="h-full w-full"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 100, damping: 10, mass: 1 }}
    >
      {children}
    </motion.div>
  );
}
