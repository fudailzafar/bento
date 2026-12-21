import type { Block } from '@/lib';

// What the editor passes in so a widget can be edited where it sits.
export interface BlockEditing {
  onPatch: (patch: Record<string, unknown>) => void;
  // Sets a link widget's address and fetches its preview.
  onSetUrl: (url: string) => void;
  // Uploads a file into a data field ("url" for media, "image" for a
  // link's preview).
  onUpload: (file: File, field: 'url' | 'customImage' | 'gallery') => void;
  uploading?: boolean;
  // The link's details are being fetched.
  fetching?: boolean;
  // The chosen file, shown while it uploads, and how far along it is (0–1).
  preview?: { url: string; kind: 'image' | 'video' };
  progress?: number;
  // false on phones: the widget shows as it will look, and is edited in a
  // drawer instead of in place.
  inline?: boolean;
}

// What every kind of widget is drawn from.
export interface WidgetProps {
  block: Block;
  // On the public profile: links open, maps move.
  interactive: boolean;
  edit?: BlockEditing;
  // `edit`, when the widget is edited in place (the desktop editor).
  live?: BlockEditing;
}
