import type { Ref } from 'react';

export const IMAGE_FILES = 'image/*';
export const VIDEO_FILES = 'video/mp4,video/webm,video/quicktime';
export const MEDIA_FILES = `${IMAGE_FILES},${VIDEO_FILES}`;

// The hidden input behind every upload button: click it through `ref`. The
// same file can be chosen twice in a row.
export function FileInput({
  ref,
  accept = IMAGE_FILES,
  onFile,
}: {
  ref?: Ref<HTMLInputElement>;
  accept?: string;
  onFile: (file: File) => void;
}) {
  return (
    <input
      ref={ref}
      type="file"
      accept={accept}
      className="hidden"
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) onFile(file);
        e.target.value = '';
      }}
    />
  );
}
