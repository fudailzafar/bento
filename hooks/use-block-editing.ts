import { useEffect, useRef, useState, type RefObject } from 'react';
import { toast } from 'sonner';
import { dataOf, type Block, type BlockData, type BlockType } from '@/lib';
import type { BlockEditing } from '@/components/bento/widgets/types';
import {
  fetchLinkPatch,
  fetchLinkPreview,
  isVideoFile,
  uploadBlockMedia,
} from '@/lib/media';
import { findPlatform } from '@/lib/platforms';

// A file on its way up: its picture, and how far along it is (0–1).
export interface UploadState {
  preview?: string;
  kind: 'image' | 'video';
  progress: number;
}

// Changing what is inside the grid's widgets: typing, uploading a file into
// one, and giving a link its address and preview.
export function useBlockEditing({
  blocks,
  blocksRef,
  isEditMode,
  inline,
  onBlocksChange,
  uploads: externalUploads,
  fetchingIds = [],
}: {
  blocks: Block[];
  // The latest widgets, for work that finishes after a render.
  blocksRef: RefObject<Block[]>;
  isEditMode: boolean;
  inline: boolean;
  onBlocksChange?: (blocks: Block[]) => void;
  // Uploads and fetches started outside the grid.
  uploads?: Record<string, UploadState>;
  fetchingIds?: string[];
}) {
  // Files being uploaded: the picture shows straight away, with a progress ring.
  const [ownUploads, setUploads] = useState<Record<string, UploadState>>({});
  const uploads = { ...ownUploads, ...externalUploads };
  const [ownFetching, setOwnFetching] = useState<string[]>([]);
  const fetchingAll = [...ownFetching, ...fetchingIds];

  const updateBlockData = (id: string, data: Record<string, unknown>) => {
    if (!onBlocksChange) return;
    onBlocksChange(
      blocksRef.current.map((block) =>
        block.id === id ? { ...block, data } : block
      )
    );
  };

  const patchBlock = (id: string, patch: Record<string, unknown>) => {
    const block = blocksRef.current.find((b) => b.id === id);
    if (block) updateBlockData(id, { ...block.data, ...patch });
  };

  // As it is now, not as it was when an upload or a fetch started.
  const dataFor = <T extends BlockType>(id: string): BlockData<T> => {
    const block = blocksRef.current.find((b) => b.id === id);
    return block ? dataOf<T>(block) : {};
  };

  const uploadInto = async (
    id: string,
    file: File,
    field: 'url' | 'customImage' | 'gallery'
  ) => {
    const preview = field === 'gallery' ? undefined : URL.createObjectURL(file);
    setUploads((u) => ({
      ...u,
      [id]: {
        preview,
        kind: isVideoFile(file) ? 'video' : 'image',
        progress: 0,
      },
    }));
    try {
      const url = await uploadBlockMedia(file, 'image.jpg', (progress) =>
        setUploads((u) => (u[id] ? { ...u, [id]: { ...u[id], progress } } : u))
      );
      patchBlock(
        id,
        field === 'url'
          ? {
              url,
              kind: isVideoFile(file) ? 'video' : 'image',
            }
          : field === 'gallery'
            ? {
                images: [...(dataFor<'LINK'>(id).images ?? []), url].slice(
                  0,
                  6
                ),
              }
            : { customImage: url }
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to upload file'
      );
    } finally {
      setUploads(({ [id]: done, ...rest }) => {
        if (done?.preview) URL.revokeObjectURL(done.preview);
        return rest;
      });
    }
  };

  // A link's address is set in place; its preview (and title, for plain
  // sites) fills in once fetched.
  const setLinkUrl = async (id: string, url: string) => {
    patchBlock(id, {
      url,
      image: undefined,
      description: undefined,
      favicon: undefined,
    });
    setOwnFetching((ids) => [...ids, id]);
    const { title: fetched, ...patch } = await fetchLinkPatch(url);
    setOwnFetching((ids) => ids.filter((x) => x !== id));
    const { title } = dataFor<'LINK'>(id);
    const untitled =
      !title || title === 'New link' || title === 'Untitled link';
    patchBlock(id, {
      ...patch,
      ...(untitled && fetched ? { title: fetched } : {}),
    });
  };

  // Links saved before icons were kept get theirs once, in the editor: the
  // result (an empty string when the site has none) is stored, so nothing is
  // ever fetched twice.
  const backfilled = useRef(new Set<string>());
  useEffect(() => {
    if (!isEditMode) return;
    const todo = blocks.filter((b) => {
      const data = dataOf<'LINK'>(b);
      return (
        b.type === 'LINK' &&
        !!data.url &&
        data.favicon === undefined &&
        !findPlatform(data.url) &&
        !backfilled.current.has(b.id)
      );
    });
    if (!todo.length) return;
    todo.forEach((b) => backfilled.current.add(b.id));
    setOwnFetching((ids) => [...ids, ...todo.map((b) => b.id)]);
    todo.forEach(async (b) => {
      const preview = await fetchLinkPreview(dataOf<'LINK'>(b).url!);
      setOwnFetching((ids) => ids.filter((x) => x !== b.id));
      patchBlock(b.id, { favicon: preview.icon ?? '' });
    });
    // patchBlock reads the latest blocks from a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks, isEditMode]);

  const editingFor = (block: Block): BlockEditing => ({
    onPatch: (patch) => patchBlock(block.id, patch),
    onSetUrl: (url) => setLinkUrl(block.id, url),
    onUpload: (file, field) => uploadInto(block.id, file, field),
    inline,
    uploading: block.id in uploads,
    fetching: fetchingAll.includes(block.id),
    preview: uploads[block.id]?.preview
      ? { url: uploads[block.id].preview!, kind: uploads[block.id].kind }
      : undefined,
    progress: uploads[block.id]?.progress,
  });

  return { patchBlock, editingFor };
}
