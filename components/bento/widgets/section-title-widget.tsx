import { useRef, useState } from 'react';
import { MarqueeText } from '@/components/common/marquee-text';
import { dataOf } from '@/lib';
import { cn } from '@/lib/utils';
import { NO_DRAG } from '../editing/no-drag';
import { FakeHover } from '../rich-text';
import type { WidgetProps } from './types';

// The section title, draggable from anywhere like any other widget. It becomes
// a text field only when clicked (not dragged), and goes back on blur.
function SectionTitleEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const down = useRef<{ x: number; y: number } | null>(null);
  const text = 'text-[18px] font-semibold leading-7 text-black';
  if (editing) {
    return (
      <input
        autoFocus
        value={value}
        placeholder="Add a title..."
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setEditing(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        className={cn(
          NO_DRAG,
          'w-full border-0 bg-transparent p-0 outline-none placeholder:text-current placeholder:opacity-40 focus:ring-0',
          text
        )}
      />
    );
  }
  return (
    <h2
      onMouseDown={(e) => (down.current = { x: e.clientX, y: e.clientY })}
      onClick={(e) => {
        const start = down.current;
        down.current = null;
        // A drag that ends over the title is not a click.
        if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4)
          return;
        setEditing(true);
      }}
      className={cn('w-full', text, !value && 'opacity-40')}
    >
      {value || 'Add a title...'}
    </h2>
  );
}

export function SectionTitleWidget({
  block,
  live,
  scrollTitle,
}: WidgetProps & { scrollTitle: boolean }) {
  const { title } = dataOf<'SECTION_TITLE'>(block);
  if (scrollTitle && !live) {
    return (
      <div className="h-full w-full py-4">
        <MarqueeText>
          <h2 className="text-[18px] font-semibold leading-7 text-black">
            {title}
          </h2>
        </MarqueeText>
      </div>
    );
  }
  return (
    // bento's section title: 16px padding and 8px more indent, so the
    // text starts 24px in and 16px down in its 60px box.
    <div
      className={cn(
        'flex h-full w-full items-start px-6 py-4',
        live && 'group/note relative'
      )}
    >
      {/* The same hover panel as a text bar: 12 units in, 8px corners. */}
      {live && <FakeHover dark={false} radius={8} />}
      {live ? (
        <SectionTitleEditor
          value={title ?? ''}
          onChange={(value) => live.onPatch({ title: value })}
        />
      ) : (
        <h2 className="text-[18px] font-semibold leading-7 text-black">
          {title}
        </h2>
      )}
    </div>
  );
}
