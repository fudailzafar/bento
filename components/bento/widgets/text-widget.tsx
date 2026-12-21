import { dataOf } from '@/lib';
import { parseQuote, plainRich } from '@/lib/rich-text';
import { cn } from '@/lib/utils';
import { NoteEditor, RichText } from '../rich-text';
import { Linked } from './linked';
import type { WidgetProps } from './types';

// bento's rule: text is white on anything under brightness 190.
function isDark(hex?: string) {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return false;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 190;
}

export function TextWidget({ block, interactive, live }: WidgetProps) {
  const { content, href, color, align, valign } = dataOf<'TEXT'>(block);
  const dark = isDark(color);
  const tone = dark ? 'text-white' : 'text-black';
  // Quotes stay left and top aligned; a bar centres its text.
  const isQuoteNote = !!parseQuote(content ?? '');
  const bar = block.w === 2 && block.h === 1;
  const halign = align === 'center' && isQuoteNote ? 'left' : (align ?? 'left');
  const valignEff = bar ? 'middle' : isQuoteNote ? 'top' : valign;
  const alignClass =
    halign === 'center'
      ? 'text-center items-center'
      : halign === 'right'
        ? 'text-right items-end'
        : '';
  const valignClass =
    valignEff === 'middle'
      ? 'justify-center'
      : valignEff === 'bottom'
        ? 'justify-end'
        : '';
  const raw = content?.trim() ?? '';
  // Without the bold and italic marks.
  const text = plainRich(raw);
  const quote = parseQuote(content ?? '');
  // bento enlarges a lone emoji (48px) or symbol such as an arrow (64px).
  const lone = [...new Intl.Segmenter().segment(text.trim())].length === 1;
  const emojiOnly =
    /^(\p{Extended_Pictographic}|\p{Emoji_Component}|\u200d|\ufe0f){1,8}$/u.test(
      text
    );
  const size = quote
    ? 'text-[length:calc(20px*var(--ws,1))] leading-[calc(26px*var(--ws,1))]'
    : emojiOnly
      ? 'text-[48px] leading-[52px]'
      : lone
        ? 'text-[64px] leading-[56px]'
        : 'text-[length:calc(20px*var(--ws,1))] leading-[calc(26px*var(--ws,1))]';
  const pad =
    block.h <= 1
      ? 'px-[calc(24px*var(--ws,1))] justify-center'
      : 'p-[calc(24px*var(--ws,1))]';
  // bento's quote note: a big opening mark, italic text, and an author
  // line (a dash, then the name) set apart and softened.
  const quoteView = quote ? (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden ${pad} ${alignClass} ${valignClass} ${tone}`}
      style={{ background: color ?? '#FFFFFF' }}
    >
      <span
        className={
          'quote-symbol block text-[length:calc(60px*var(--ws,1))] font-bold not-italic leading-[calc(52px*var(--ws,1))]'
        }
        aria-hidden="true"
      >
        &ldquo;
      </span>
      <p
        className={
          'line-clamp-[8] whitespace-pre-wrap text-[20px] italic leading-[26px]'
        }
      >
        <RichText text={quote.body} />
      </p>
      {quote.cite && (
        <p
          className={
            'mt-[calc(22px*var(--ws,1))] text-[20px] italic leading-[26px] opacity-60'
          }
        >
          &mdash; {quote.cite}
        </p>
      )}
    </div>
  ) : null;
  if (live) {
    // The arrow badge shows while editing too; it ignores the pointer, so
    // typing is unaffected.
    return (
      <Linked href={href} interactive={false}>
        <NoteEditor
          content={content ?? ''}
          color={color}
          dark={dark}
          hoverRadius={
            bar || block.h <= 1 ? 8 : block.w >= 2 && block.h >= 4 ? 16 : 12
          }
          className={cn(pad, alignClass, valignClass, tone)}
          textClass={cn(
            size,
            tone,
            halign === 'center' && 'text-center',
            halign === 'right' && 'text-right'
          )}
          onChange={(value) => live.onPatch({ content: value })}
          preview={quoteView}
        />
      </Linked>
    );
  }
  if (quoteView) {
    return (
      <Linked href={href} interactive={interactive}>
        {quoteView}
      </Linked>
    );
  }
  return (
    <Linked href={href} interactive={interactive}>
      <div
        className={`flex h-full w-full flex-col overflow-hidden ${pad} ${alignClass} ${valignClass}`}
        style={{ background: color ?? '#FFFFFF' }}
      >
        <p
          className={
            raw
              ? `line-clamp-[10] whitespace-pre-wrap ${size} ${tone}`
              : `text-[length:calc(20px*var(--ws,1))] leading-[calc(26px*var(--ws,1))] ${dark ? 'text-white/50' : 'text-black/30'}`
          }
        >
          {raw ? <RichText text={raw} /> : 'Add note...'}
        </p>
      </div>
    </Linked>
  );
}
