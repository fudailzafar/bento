import type { BlockType } from '@/lib';

const SUGGESTIONS: { type: BlockType; label: string }[] = [
  { type: 'LINK', label: 'Add Link' },
  { type: 'IMAGE', label: 'Add Photo' },
  { type: 'TEXT', label: 'Add Note' },
  { type: 'MAP', label: 'Add Map' },
];

// bento's widget suggestions: an empty editor shows dashed "Add …" tiles that
// drop in that kind of widget.
export function Suggestions({ onAdd }: { onAdd: (type: BlockType) => void }) {
  return (
    <div className="mx-auto grid w-full max-w-[820px] grid-cols-2 gap-6 pb-32 xl:grid-cols-4 xl:gap-10">
      {SUGGESTIONS.map(({ type, label }) => (
        <button
          key={type}
          type="button"
          onClick={() => onAdd(type)}
          className="relative flex aspect-square flex-col items-center justify-center gap-2 rounded-[24px] border-2 border-dashed border-black/[.08] text-xs font-semibold text-black transition-colors hover:border-black/20 hover:bg-black/[.02] active:scale-[.97]"
        >
          <span className="absolute right-3 top-2 text-lg font-normal leading-none text-black/20">
            +
          </span>
          {label}
        </button>
      ))}
    </div>
  );
}
