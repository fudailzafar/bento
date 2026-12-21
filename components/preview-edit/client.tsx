'use client';

import { useEffect, useState, useRef } from 'react';
import { toast } from 'sonner';
import { usePageActions, useAutosave } from '@/hooks';
import { useDockLift } from '@/hooks/use-dock-lift';
import { SaveConflictError } from '@/lib/page-client';
import { apiFetch } from '@/lib/api-client';
import { newBlock, type BlockType, type PageData } from '@/lib';
import {
  asUrl,
  checkMediaFile,
  fetchLinkPatch,
  isVideoFile,
  uploadBlockMedia,
} from '@/lib/media';
import { isMapsUrl, unwrapEmbed } from '@/lib/maps';
import { appendBlock, insertBlock } from '@/lib/layout';
import { DockActionBar, ViewMode } from '@/components/preview';
import { PreviewPortfolio } from '@/components/bento';
import { MEDIA_FILES } from '@/components/bento/file-input';
import type { UploadState } from '@/hooks/use-block-editing';
import { EditorViewport } from './viewport';

// bento's wording when a save fails.
const SAVE_ERROR = "Couldn't save Bento. Try again, or refresh the page.";
const CONFLICT_ERROR =
  'Your Bento was changed somewhere else. Reload to see the latest.';

export default function PreviewClient() {
  const {
    pageQuery,
    usernameQuery,
    savePageMutation,
    savePageOnExit,
    userProfileQuery,
  } = usePageActions();
  const [localPage, setLocalPage] = useState<PageData>();
  const [viewMode, setViewMode] = useState<ViewMode>('desktop');
  // The latest page, for edits that land after an upload or fetch finishes.
  const pageRef = useRef<PageData | undefined>(undefined);
  pageRef.current = localPage;
  const [isDragging, setIsDragging] = useState(false);
  // Asks the grid which row is in view, so new widgets land there.
  const anchorRef = useRef<
    ((point?: { y: number }) => { row: number; desktop: boolean }) | null
  >(null);
  // On phones the dock rides up above the footer when the page ends.
  const dockLift = useDockLift(viewMode !== 'mobile');
  const [fetchingIds, setFetchingIds] = useState<string[]>([]);
  const [uploads, setUploads] = useState<Record<string, UploadState>>({});
  const fileInput = useRef<HTMLInputElement>(null);

  // The server's page seeds the editor once; after that the editor's own copy
  // is the truth, so a refetch can never overwrite what was just typed.
  const seeded = useRef(false);
  useEffect(() => {
    if (!seeded.current && pageQuery.data?.page) {
      seeded.current = true;
      setLocalPage(pageQuery.data.page);
    }
  }, [pageQuery.data?.page]);

  const profilePicture = userProfileQuery.data?.profile?.image;

  // Saved a second after the last edit, at the latest every 8 seconds of
  // continuous editing, and whenever the tab is hidden or closed.
  const scheduleSave = useAutosave<PageData>({
    save: async (page) => {
      try {
        await savePageMutation.mutateAsync(page);
      } catch (error) {
        // Retrying can't win a conflict; ask for a reload instead.
        if (error instanceof SaveConflictError) {
          toast.error(CONFLICT_ERROR, {
            id: 'save-conflict',
            duration: Infinity,
            action: { label: 'Reload', onClick: () => location.reload() },
          });
          return;
        }
        toast.error(SAVE_ERROR);
        throw error;
      }
    },
    saveOnExit: (page) => {
      savePageOnExit(page).catch(() => {});
    },
  });

  // Undo and redo: snapshots of the page before each edit. Edits within half
  // a second of each other (a drag, typing) count as one step.
  const undoStack = useRef<PageData[]>([]);
  const redoStack = useRef<PageData[]>([]);
  const lastEdit = useRef(0);

  // `silent` edits (an upload or preview finishing) are no step of their own.
  const handlePageChange = (newPage: PageData, silent = false) => {
    const previous = pageRef.current;
    if (!silent && previous && previous !== newPage) {
      const now = Date.now();
      if (now - lastEdit.current > 500) {
        undoStack.current = [...undoStack.current.slice(-99), previous];
      }
      lastEdit.current = now;
      redoStack.current = [];
    }
    pageRef.current = newPage;
    setLocalPage(newPage);
    scheduleSave(newPage);
  };

  const travel = (from: typeof undoStack, to: typeof undoStack) => {
    const target = from.current.at(-1);
    const current = pageRef.current;
    if (!target || !current) return;
    from.current = from.current.slice(0, -1);
    to.current = [...to.current, current];
    // The next edit starts a new step.
    lastEdit.current = 0;
    pageRef.current = target;
    setLocalPage(target);
    scheduleSave(target);
  };
  const undo = () => travel(undoStack, redoStack);
  const redo = () => travel(redoStack, undoStack);

  const handleAddBlock = (
    type: BlockType,
    data?: Record<string, unknown>,
    point?: { y: number },
    rowOffset = 0
  ) => {
    const page = pageRef.current;
    if (!page) return;

    // The new block goes where the user is looking, or where it was dropped.
    const found = anchorRef.current?.(point);
    const anchor = found && { ...found, row: found.row + rowOffset };
    const block = newBlock(type, 0, data);
    handlePageChange({
      ...page,
      blocks: anchor
        ? insertBlock(page.blocks || [], block, anchor)
        : appendBlock(page.blocks || [], block),
    });
    return block.id;
  };

  // Fills in a block's data. When it's the follow-up to an add (upload,
  // preview), earlier undo steps get it too, so none brings back a blank.
  const patchBlockData = (
    id: string,
    patch: Record<string, unknown>,
    silent = false
  ) => {
    const page = pageRef.current;
    if (!page) return;
    const apply = (p: PageData): PageData => ({
      ...p,
      blocks: (p.blocks || []).map((block) =>
        block.id === id
          ? { ...block, data: { ...block.data, ...patch } }
          : block
      ),
    });
    if (silent) {
      undoStack.current = undoStack.current.map(apply);
      redoStack.current = redoStack.current.map(apply);
    }
    handlePageChange(apply(page), silent);
  };

  // A pasted maps link (Google, Apple or OpenStreetMap, a share link or embed
  // code) becomes a map on that place. False when it can't be read, so it
  // can still be a plain link.
  const addMapFromLink = async (url: string) => {
    try {
      const place = await apiFetch<{
        location: string;
        lat: number;
        lng: number;
      }>(`/api/map-link?url=${encodeURIComponent(url)}`);
      handleAddBlock('MAP', place);
      return true;
    } catch {
      return false;
    }
  };

  // bento's quick add: paste a link anywhere to make a link widget, and its
  // preview fills in once fetched.
  const addLink = async (url: string) => {
    if (isMapsUrl(url) && (await addMapFromLink(url))) return;
    const id = handleAddBlock('LINK', { url, title: 'New link' });
    if (!id) return;
    setFetchingIds((ids) => [...ids, id]);
    const patch = await fetchLinkPatch(url);
    setFetchingIds((ids) => ids.filter((x) => x !== id));
    patchBlockData(id, patch, true);
  };

  // Chosen, pasted or dropped images and videos become media widgets at
  // once, showing the file with a progress ring while it uploads.
  const addMedia = async (files: File[], point?: { y: number }) => {
    // Several files dropped together stack down from the drop, in order.
    let rowOffset = 0;
    for (const file of files) {
      const invalid = checkMediaFile(file);
      if (invalid) {
        toast.error(invalid);
        continue;
      }
      const kind = isVideoFile(file) ? 'video' : 'image';
      const id = handleAddBlock('IMAGE', { kind }, point, rowOffset);
      if (!id) return;
      const added = pageRef.current?.blocks?.find((b) => b.id === id);
      if (added)
        rowOffset +=
          (anchorRef.current?.().desktop ?? true)
            ? added.h
            : (added.mh ?? added.h);
      const preview = URL.createObjectURL(file);
      setUploads((u) => ({ ...u, [id]: { preview, kind, progress: 0 } }));
      try {
        const url = await uploadBlockMedia(file, 'image.jpg', (progress) =>
          setUploads((u) =>
            u[id] ? { ...u, [id]: { ...u[id], progress } } : u
          )
        );
        patchBlockData(id, { url, kind }, true);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : 'Failed to upload file'
        );
        const page = pageRef.current;
        if (page) {
          // The failed add leaves no trace, undo steps included.
          const without = (p: PageData): PageData => ({
            ...p,
            blocks: (p.blocks || []).filter((block) => block.id !== id),
          });
          undoStack.current = undoStack.current.map(without);
          redoStack.current = redoStack.current.map(without);
          handlePageChange(without(page), true);
        }
      } finally {
        URL.revokeObjectURL(preview);
        setUploads((u) => {
          const rest = { ...u };
          delete rest[id];
          return rest;
        });
      }
    }
  };

  const addMediaRef = useRef(addMedia);
  addMediaRef.current = addMedia;
  const addLinkRef = useRef(addLink);
  addLinkRef.current = addLink;
  const undoRef = useRef({ undo, redo });
  undoRef.current = { undo, redo };

  useEffect(() => {
    const isTyping = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

    const onPaste = (event: ClipboardEvent) => {
      if (isTyping(event.target) || document.querySelector('[role="dialog"]'))
        return;
      const files = Array.from(event.clipboardData?.files ?? []);
      if (files.length) {
        event.preventDefault();
        addMediaRef.current(files);
        return;
      }
      const text = event.clipboardData?.getData('text') ?? '';
      // Google's embed code is a whole <iframe>; its src is the map.
      const url = asUrl(unwrapEmbed(text));
      if (url) {
        event.preventDefault();
        addLinkRef.current(url);
      }
    };

    const hasFiles = (event: DragEvent) =>
      event.dataTransfer?.types.includes('Files') ?? false;
    let depth = 0;
    const onDragEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth++;
      setIsDragging(true);
    };
    const onDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setIsDragging(false);
    };
    const onDragOver = (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault();
    };
    const onDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setIsDragging(false);
      if (document.querySelector('[role="dialog"]')) return;
      addMediaRef.current(Array.from(event.dataTransfer?.files ?? []), {
        y: event.clientY,
      });
    };

    // Cmd or Ctrl + Z undoes, + Shift + Z or Y redoes. Typing keeps its own.
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      if (isTyping(event.target) || document.querySelector('[role="dialog"]'))
        return;
      const key = event.key.toLowerCase();
      if (key === 'z' || key === 'y') {
        event.preventDefault();
        if (key === 'y' || event.shiftKey) undoRef.current.redo();
        else undoRef.current.undo();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  if (
    pageQuery.isLoading ||
    usernameQuery.isLoading ||
    !usernameQuery.data ||
    !localPage
  ) {
    return null;
  }

  return (
    <div className="flex min-h-screen w-full bg-background">
      {isDragging && (
        <div className="pointer-events-none fixed inset-4 z-[60] flex items-center justify-center rounded-[32px] border-2 border-dashed border-black/20 bg-white/70 backdrop-blur-sm">
          <p className="text-sm font-semibold text-black/60">
            Drop images or videos to add them here
          </p>
        </div>
      )}
      <input
        ref={fileInput}
        type="file"
        multiple
        accept={MEDIA_FILES}
        className="hidden"
        onChange={(e) => {
          addMedia(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />
      <div className="flex flex-1 flex-col">
        <EditorViewport viewMode={viewMode}>
          {(mode) => (
            <PreviewPortfolio
              page={localPage}
              profilePicture={profilePicture}
              isEditMode={true}
              onChangePage={handlePageChange}
              onImageChange={() => userProfileQuery.refetch()}
              username={usernameQuery.data?.username}
              viewMode={mode}
              uploads={uploads}
              fetchingIds={fetchingIds}
              anchorRef={anchorRef}
              isSaving={savePageMutation.isPending}
            />
          )}
        </EditorViewport>

        {/* Action Bar */}
        <div
          className="pointer-events-none fixed bottom-1 left-0 right-0 z-50 transition-transform duration-500 [transition-timing-function:cubic-bezier(.16,1,.3,1)] xl:bottom-10"
          style={{ transform: `translateY(${-dockLift}px)` }}
        >
          <div className="pointer-events-auto mx-auto flex w-full max-w-3xl justify-center px-4 md:px-0">
            <DockActionBar
              initialUsername={usernameQuery.data.username}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              isSaving={savePageMutation.isPending}
              onAddLink={(url) => addLink(url)}
              onAddImage={() => fileInput.current?.click()}
              onAddText={() => handleAddBlock('TEXT')}
              onAddMap={() => handleAddBlock('MAP')}
              onAddSectionTitle={() => handleAddBlock('SECTION_TITLE')}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
