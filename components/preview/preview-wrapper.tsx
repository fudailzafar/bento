'use client';

import { ReactQueryClientProvider } from '@/components/utils';
import PreviewClient from '@/components/preview-edit/client';
import type { PageData } from '@/lib/server';

interface PreviewWrapperProps {
  // What the server already loaded, so the editor needn't fetch it again.
  initial?: { page: PageData | undefined; version: number; username: string };
}

export default function PreviewWrapper({ initial }: PreviewWrapperProps) {
  return (
    <ReactQueryClientProvider
      initialData={
        initial
          ? [
              [['page'], { page: initial.page, version: initial.version }],
              [['username'], { username: initial.username }],
            ]
          : []
      }
    >
      <section className="flex min-h-[calc(100vh-200px)] flex-1 flex-col">
        <PreviewClient />
      </section>
    </ReactQueryClientProvider>
  );
}
