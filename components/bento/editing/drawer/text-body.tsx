'use client';

import { dataOf, type Block } from '@/lib';
import { isQuote } from '@/lib/rich-text';
import { cn } from '@/lib/utils';
import { BlockContent } from '../../block-content';
import type { BlockEditing } from '../../widgets/types';
import { NOTE_COLORS } from '../options';
import {
  AlignBottomIcon,
  AlignCenterIcon,
  AlignLeftIcon,
  AlignMiddleIcon,
  AlignRightIcon,
  AlignTopIcon,
} from '../toolbar-icons';
import { widgetRadius } from '../widget-radius';
import { Label, TextField } from './fields';

export function TextBody({
  block,
  edit,
}: {
  block: Block;
  edit: BlockEditing;
}) {
  const data = dataOf<'TEXT'>(block);
  const quote = isQuote(data.content ?? '');
  const bar = block.w === 2 && block.h === 1;
  const tileW = block.w >= 2 ? 390 : 175;
  const tileH = block.h >= 4 ? 390 : block.h <= 1 ? 67.5 : 175;
  const k = Math.min(1, 300 / tileW);
  const halign =
    quote && data.align === 'center' ? 'left' : (data.align ?? 'left');
  const valign = bar ? 'middle' : quote ? 'top' : (data.valign ?? 'top');

  const choice = (
    on: boolean,
    disabled: boolean,
    label: string,
    onClick: () => void,
    icon: React.ReactNode
  ) => (
    <button
      key={label}
      type="button"
      aria-label={label}
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex h-11 flex-1 items-center justify-center rounded-lg outline-none transition-transform active:scale-95 disabled:opacity-30',
        on ? 'bg-black text-white' : 'bg-[#f7f7f7] text-black'
      )}
    >
      {icon}
    </button>
  );

  return (
    <>
      <Label>Note</Label>
      <div className="flex justify-center rounded-[20px] bg-[#f7f7f7] px-4 py-6">
        {/* The real widget at full size, scaled down to fit the sheet. */}
        <div
          className="relative overflow-hidden shadow-[0_2px_4px_rgba(0,0,0,.08)]"
          style={{
            width: tileW * k,
            height: tileH * k,
            borderRadius: widgetRadius(block) * k,
          }}
        >
          <div
            className="origin-top-left"
            style={
              {
                width: tileW,
                height: tileH,
                transform: `scale(${k})`,
                '--ws': 1,
                '--tile-pad': '24px',
              } as React.CSSProperties
            }
          >
            <BlockContent block={block} edit={{ ...edit, inline: true }} />
          </div>
        </div>
      </div>

      <Label>Color</Label>
      <div className="grid grid-cols-8 gap-1.5">
        {NOTE_COLORS.map((c) => {
          const on = (data.color ?? '#FFFFFF').toUpperCase() === c;
          return (
            <button
              key={c}
              type="button"
              aria-label={c}
              aria-pressed={on}
              onClick={() => edit.onPatch({ color: c })}
              className={cn(
                'flex aspect-square items-center justify-center rounded-lg outline-none active:scale-95',
                on ? 'bg-black/[.08]' : ''
              )}
            >
              <span
                className="size-7 rounded-full border border-black/[.12]"
                style={{ background: c }}
              />
            </button>
          );
        })}
      </div>

      <Label>Alignment</Label>
      <div className="flex gap-1.5">
        {choice(
          halign === 'left',
          false,
          'Align left',
          () => edit.onPatch({ align: 'left' }),
          <AlignLeftIcon size={20} />
        )}
        {choice(
          halign === 'center',
          quote,
          'Align center',
          () => edit.onPatch({ align: 'center' }),
          <AlignCenterIcon size={20} />
        )}
        {choice(
          halign === 'right',
          false,
          'Align right',
          () => edit.onPatch({ align: 'right' }),
          <AlignRightIcon size={20} />
        )}
        <span className="mx-1 w-0.5 self-center rounded-full bg-black/10 py-2.5" />
        {choice(
          valign === 'top',
          bar,
          'Align top',
          () => edit.onPatch({ valign: 'top' }),
          <AlignTopIcon size={20} />
        )}
        {choice(
          valign === 'middle',
          quote && !bar,
          'Align middle',
          () => edit.onPatch({ valign: 'middle' }),
          <AlignMiddleIcon size={20} />
        )}
        {choice(
          valign === 'bottom',
          bar || quote,
          'Align bottom',
          () => edit.onPatch({ valign: 'bottom' }),
          <AlignBottomIcon size={20} />
        )}
      </div>

      <Label>Link</Label>
      <TextField
        value={data.href ?? ''}
        inputMode="url"
        onChange={(href) => edit.onPatch({ href })}
      />
    </>
  );
}
