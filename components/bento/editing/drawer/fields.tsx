'use client';

import { useRef } from 'react';
import { LoaderCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FileInput } from '../../file-input';

// The parts every page of the phone's edit drawer is made of.

export const FIELD =
  'w-full rounded-xl bg-[#f7f7f7] px-4 py-3.5 text-base leading-5 text-black outline-none placeholder:text-black/35';
export const SQUARE =
  'flex size-[52px] shrink-0 items-center justify-center rounded-xl bg-white text-black shadow-[0_0_0_1px_rgba(0,0,0,.05),0_1px_3px_rgba(0,0,0,.1)] outline-none transition-transform active:scale-95';

export function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 ml-1.5 mt-7 text-base leading-5 text-black/60">
      {children}
    </p>
  );
}

export function Header({
  onDone,
  onCancel,
  doneLabel = 'Done',
}: {
  onDone: () => void;
  onCancel?: () => void;
  doneLabel?: string;
}) {
  return (
    <div className="flex items-center justify-between px-4 pb-1 pt-5">
      {onCancel ? (
        <button
          type="button"
          onClick={onCancel}
          className="h-11 rounded-xl bg-[#f7f7f7] px-6 text-base font-semibold text-black outline-none active:scale-[.97]"
        >
          Cancel
        </button>
      ) : (
        <span />
      )}
      <button
        type="button"
        onClick={onDone}
        className="h-11 min-w-[100px] rounded-xl bg-[#4ED975] px-6 text-base font-semibold text-white shadow-[0_3px_4px_rgba(0,0,0,.08)] outline-none transition-[transform,background-color] duration-100 active:scale-[.97] active:bg-[#32CA5C]"
      >
        {doneLabel}
      </button>
    </div>
  );
}

// The green upload button, with bento's size advice under it.
export function UploadButton({
  onFile,
  uploading,
  accept,
  hint = 'Best 1200×630',
}: {
  onFile: (file: File) => void;
  uploading?: boolean;
  accept: string;
  hint?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="flex h-[52px] flex-1 flex-col items-center justify-center rounded-xl bg-[#4ED975] text-white outline-none transition-transform active:scale-[.98]"
      >
        {uploading ? (
          <LoaderCircle className="size-5 animate-spin" />
        ) : (
          <>
            <span className="text-base font-semibold leading-5">
              Upload Image or Video
            </span>
            <span className="text-xs leading-4">{hint}</span>
          </>
        )}
      </button>
      <FileInput ref={input} accept={accept} onFile={onFile} />
    </>
  );
}

export function TextField({
  value,
  onChange,
  placeholder,
  right,
  autoFocus,
  inputMode,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  right?: React.ReactNode;
  autoFocus?: boolean;
  inputMode?: 'url' | 'text';
}) {
  return (
    <div className="relative">
      <input
        autoFocus={autoFocus}
        value={value}
        inputMode={inputMode}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn(FIELD, right && 'pr-14')}
      />
      {right && (
        <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>
      )}
    </div>
  );
}

// A clear (×) button inside a field.
export function ClearButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="Clear"
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-lg bg-white shadow-[0_1px_3px_rgba(0,0,0,.12)] active:scale-95"
    >
      <X className="size-5" />
    </button>
  );
}
