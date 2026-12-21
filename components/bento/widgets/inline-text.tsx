import { cn } from '@/lib/utils';
import { NO_DRAG } from '../editing/no-drag';

// Text that is typed straight into the widget, styled exactly as it shows on
// the public profile.
function InlineText({
  value,
  placeholder,
  onChange,
  className,
  hug,
}: {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  className?: string;
  // The input hugs its text exactly, with no spare room after it.
  hug?: boolean;
}) {
  const input = (
    <input
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
      className={cn(
        NO_DRAG,
        'w-full border-0 bg-transparent p-0 outline-none placeholder:text-current placeholder:opacity-40 focus:ring-0',
        className,
        // Zero width, stretched to the grid column the hidden copy sets.
        hug && 'col-start-1 row-start-1 w-0 min-w-full max-w-none text-ellipsis'
      )}
    />
  );
  if (!hug) return input;
  // An invisible copy of the text sizes the input to fit it.
  return (
    <div className="inline-grid max-w-full grid-cols-[minmax(0,max-content)]">
      <span
        aria-hidden="true"
        className={cn(
          'invisible col-start-1 row-start-1 overflow-hidden whitespace-pre',
          className
        )}
      >
        {value || placeholder}
      </span>
      {input}
    </div>
  );
}

// bento's caption tag in a widget's bottom-left corner. In the editor it is
// typed into, and empty it shows on hover as a "Caption..." prompt. Long text
// ends in an ellipsis; hovering the tag opens it to show everything, so it
// can be read and selected.
export function CaptionPill({
  value,
  onChange,
}: {
  value: string;
  onChange?: (value: string) => void;
}) {
  const base =
    'absolute bottom-4 left-4 z-20 max-w-[calc(100%-32px)] rounded-[var(--caption-radius,8px)] bg-white px-2 py-1.5';
  if (onChange) {
    return (
      <div
        className={cn(
          base,
          !value && 'opacity-0 focus-within:opacity-100 group-hover:opacity-100'
        )}
      >
        <InlineText
          value={value}
          placeholder="Caption..."
          onChange={onChange}
          hug
          className="w-auto max-w-full text-sm leading-[21px] text-black"
        />
      </div>
    );
  }
  if (!value) return null;
  return (
    <span
      className={cn(
        base,
        'block truncate text-sm leading-[21px] text-black hover:overflow-visible hover:text-clip hover:whitespace-normal hover:break-words'
      )}
    >
      {value}
    </span>
  );
}
