import type { Block } from '@/lib';
import { cn } from '@/lib/utils';
import { BlockContent } from './block-content';
import { widgetRadius } from './editing/widget-radius';
import type { BlockEditing } from './widgets/types';

// The card a widget sits on: its corners, outline, shadow and how it answers
// to being pressed, selected or dragged.
export function WidgetCard({
  block,
  edit,
  selected,
  desktop,
  scale,
}: {
  block: Block;
  // Set in the editor.
  edit?: BlockEditing;
  selected: boolean;
  desktop: boolean;
  // How this tile compares to bento's 175px one.
  scale: number;
}) {
  const data = block.data as { url?: string; href?: string };
  // Any widget with a link tints and presses down, as on bento.
  const clickable = !edit && !!(block.type === 'LINK' ? data.url : data.href);
  // Section titles are bento's plain labels above a group, not cards.
  const label = block.type === 'SECTION_TITLE';
  const mobileEdit = !!edit && !desktop;

  return (
    // The widget sits in two layers, as on gumbee.dev: a dragged tile
    // lifts on the outer one and tilts on the inner one.
    <div data-scale className="relative h-full w-full">
      <div data-rotation className="relative h-full w-full">
        {/* bento's widget: corners by size, 8% black hairline with a
            faint white top highlight, 0 2px 4px shadow. Linked widgets
            tint on hover (inside the tile) and press down to 97%. A
            selected widget looks like any other: only its toolbar
            shows. */}
        <div
          data-widget
          style={
            {
              '--widget-radius': `${widgetRadius(block)}px`,
              // Notes scale with the tile; link tiles pad 24px, or 20px
              // on phones.
              '--ws': scale,
              '--tile-pad': desktop ? '24px' : '20px',
              // bento's caption tag: 10px on the large square, else 8px.
              '--caption-radius': block.w >= 2 && block.h >= 4 ? '10px' : '8px',
            } as React.CSSProperties
          }
          className={cn(
            'rounded-[var(--widget-radius)] [transition:box-shadow_.2s_ease-in-out,transform_.24s_cubic-bezier(.43,.01,.29,1),background_.2s_cubic-bezier(.43,.01,.29,1)]',
            // bento's section title is 60px tall, sitting on the bottom
            // of its row so it stays 40px above what it introduces.
            label
              ? 'absolute inset-x-0 bottom-0 h-[60px]'
              : 'relative h-full w-full',
            !label && 'bg-card shadow-[0_2px_4px_rgba(0,0,0,.04)]',
            label && selected && 'bg-card',
            // On a phone the selected widget lifts, as bento's does.
            selected &&
              mobileEdit &&
              !label &&
              '-translate-y-1 shadow-[0_25px_31px_rgba(0,0,0,.06),0_16.2px_18.16px_rgba(0,0,0,.046),0_9.63px_9.87px_rgba(0,0,0,.036),0_5px_5.04px_rgba(0,0,0,.03),0_2.04px_2.53px_rgba(0,0,0,.024),0_.46px_1.22px_rgba(0,0,0,.014)]',
            clickable &&
              'group/card cursor-pointer active:scale-[.97] active:shadow-none'
          )}
        >
          <div className="h-full w-full overflow-hidden rounded-[inherit]">
            <BlockContent
              block={block}
              interactive={!edit}
              edit={edit}
              scrollTitle={!desktop}
            />
          </div>
          {label && edit && (
            // The title shows its outline while editing: a hairline on
            // hover, 2px black when selected.
            <div
              className={cn(
                'pointer-events-none absolute inset-0 rounded-[inherit] border transition-[border,opacity] duration-200 ease-in-out',
                selected
                  ? 'border-2 border-black'
                  : 'border-black/[.08] opacity-0 group-hover:opacity-100'
              )}
            />
          )}
          {!label && (
            <>
              <div className="pointer-events-none absolute inset-px rounded-[calc(var(--widget-radius)-1px)] border border-white/[.22] [mask-image:linear-gradient(0deg,transparent,#000)]" />
              <div
                className={cn(
                  'pointer-events-none absolute inset-0 rounded-[inherit] border transition-[border,opacity] duration-200 ease-in-out',
                  selected && mobileEdit
                    ? 'border-2 border-black'
                    : 'border-black/[.08]'
                )}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
