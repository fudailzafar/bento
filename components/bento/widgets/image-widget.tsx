import { useRef } from 'react';
import { ImagePlus, LoaderCircle } from 'lucide-react';
import { dataOf } from '@/lib';
import { isVideoMedia } from '@/lib/media';
import { cn } from '@/lib/utils';
import { NO_DRAG } from '../editing/no-drag';
import { FileInput, MEDIA_FILES } from '../file-input';
import { UploadRing } from '../upload-ring';
import { CaptionPill } from './inline-text';
import { Linked } from './linked';
import type { WidgetProps } from './types';

function FilePicker({
  accept,
  onFile,
  children,
  className,
}: {
  accept: string;
  onFile: (file: File) => void;
  children: React.ReactNode;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <button
      type="button"
      onClick={() => input.current?.click()}
      className={cn(NO_DRAG, className)}
    >
      {children}
      <FileInput ref={input} accept={accept} onFile={onFile} />
    </button>
  );
}

export function ImageWidget({ block, interactive, edit, live }: WidgetProps) {
  const stored = dataOf<'IMAGE'>(block);
  const { alt, href, caption } = stored;
  // While uploading, the chosen file shows in place of the saved one.
  const url = edit?.preview?.url ?? stored.url;
  const kind = edit?.preview?.kind ?? stored.kind;
  if (!url) {
    const empty = (
      <>
        {edit?.uploading ? (
          <LoaderCircle className="size-6 animate-spin" />
        ) : (
          <ImagePlus className="size-6" />
        )}
        <span className="text-xs font-medium">
          {edit?.uploading ? 'Uploading...' : 'Add an image or video'}
        </span>
      </>
    );
    const emptyClass =
      'flex h-full w-full flex-col items-center justify-center gap-2 bg-black/[.03] text-black/40';
    return live ? (
      <FilePicker
        accept={MEDIA_FILES}
        onFile={(file) => live.onUpload(file, 'url')}
        className={cn(emptyClass, 'transition-colors hover:bg-black/[.05]')}
      >
        {empty}
      </FilePicker>
    ) : (
      <div className={emptyClass}>{empty}</div>
    );
  }
  // The part of it the frame shows (bento's crop).
  const objectPosition = `${(stored.posX ?? 0.5) * 100}% ${(stored.posY ?? 0.5) * 100}%`;
  return (
    <Linked href={href} interactive={interactive}>
      <div className="relative h-full w-full overflow-hidden bg-muted">
        {isVideoMedia({ url, kind }) ? (
          // bento's video widget: muted, looping, no controls.
          <video
            src={url}
            aria-label={caption || alt || undefined}
            className="h-full w-full object-cover"
            style={{ objectPosition }}
            autoPlay
            muted
            loop
            playsInline
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={caption || alt || ''}
            className="h-full w-full object-cover"
            style={{ objectPosition }}
          />
        )}
        {edit?.preview && (
          <>
            <div className="absolute inset-0 bg-black/25" />
            <UploadRing progress={edit.progress} />
          </>
        )}
        <CaptionPill
          value={caption ?? ''}
          onChange={
            live ? (value) => live.onPatch({ caption: value }) : undefined
          }
        />
      </div>
    </Linked>
  );
}
