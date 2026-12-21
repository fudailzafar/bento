import { cronJob } from '@/lib/server/api';
import { cleanupOrphanedMedia } from '@/lib/server/media-cleanup';

// Run daily (see vercel.json). `?dry=1` lists what would go without deleting.
export const GET = cronJob(
  (request) =>
    cleanupOrphanedMedia({
      dry: request.nextUrl.searchParams.get('dry') === '1',
    }),
  { failure: 'Cleanup failed', log: 'Media cleanup failed:' }
);
