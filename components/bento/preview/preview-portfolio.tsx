'use client';

import { Header } from './header';
import { PageData, Block } from '@/lib';
import { Settings } from '@/components/common';
import type { UploadState } from '@/hooks/use-block-editing';
import { BentoGrid } from '../grid';

interface PreviewPortfolioProps {
  page?: PageData | null;
  profilePicture?: string;
  isEditMode?: boolean;
  onChangePage?: (newPage: PageData) => void;
  onImageChange?: () => Promise<unknown> | void;
  username?: string;
  viewMode?: 'desktop' | 'mobile';
  uploads?: Record<string, UploadState>;
  fetchingIds?: string[];
  anchorRef?: React.MutableRefObject<
    (() => { row: number; desktop: boolean }) | null
  >;
  // An autosave is on its way, shown on the phone's Copy Link button.
  isSaving?: boolean;
}

export const PreviewPortfolio = ({
  page,
  profilePicture,
  isEditMode = false,
  onChangePage,
  onImageChange,
  username,
  viewMode = 'desktop',
  uploads,
  fetchingIds,
  anchorRef,
  isSaving = false,
}: PreviewPortfolioProps) => {
  if (!page) {
    return null;
  }

  const handleBlocksChange = (newBlocks: Block[]) => {
    onChangePage?.({ ...page, blocks: newBlocks });
  };

  return (
    <div
      className={`flex min-h-screen w-full flex-col ${viewMode === 'mobile' ? 'flex-col' : 'mx-auto max-w-[380px] xl:max-w-none xl:flex-row xl:gap-7'}`}
    >
      <section
        className={`top-0 w-full self-start bg-background pt-8 font-sans antialiased ${viewMode === 'mobile' ? 'w-full' : 'xl:sticky xl:w-[500px] xl:py-16'}`}
        aria-label="Preview Portfolio Header"
      >
        <Header
          header={{ name: page.name, headline: page.headline }}
          picture={profilePicture}
          isEditMode={isEditMode}
          username={username}
          viewMode={viewMode}
          isSaving={isSaving}
          onChangeHeader={
            isEditMode && onChangePage
              ? (newHeader) => {
                  onChangePage({
                    ...page,
                    name: newHeader.name,
                    headline: newHeader.headline,
                  });
                }
              : undefined
          }
          onImageChange={onImageChange}
        />
      </section>
      <section
        className={`relative flex w-full flex-1 flex-col bg-background pb-0 pt-1 font-sans antialiased ${viewMode === 'mobile' ? 'w-full' : 'xl:w-[860px] xl:px-4 xl:py-8'}`}
        aria-label="Preview Portfolio Content"
      >
        <div className="relative flex flex-1 flex-col gap-6 xl:pb-36">
          <div className="mt-10">
            <BentoGrid
              isEditMode={isEditMode}
              blocks={page.blocks || []}
              onBlocksChange={handleBlocksChange}
              forceMobile={viewMode === 'mobile'}
              uploads={uploads}
              fetchingIds={fetchingIds}
              anchorRef={anchorRef}
            />
          </div>

          {/* Mobile Header at bottom */}
          <Settings />
        </div>
      </section>
    </div>
  );
};
