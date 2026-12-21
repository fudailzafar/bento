import { prisma } from './db';
import { rollUpVisits } from './visits';

// Profile statistics. Visits and clicks are counted per day (UTC), one row per
// page and day, so a busy profile adds one row a day, not one per visit.

export interface Analytics {
  viewsYesterday: number;
  views: number;
  clicks: Record<string, number>;
}

export async function getAnalytics(userId: string): Promise<Analytics> {
  const page = await prisma.page.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!page) return { viewsYesterday: 0, views: 0, clicks: {} };

  // Count what came in since the last daily run. If storage is down the
  // numbers are a little behind, not missing.
  await rollUpVisits(page.id).catch((error) =>
    console.error('Adding up visits failed:', error)
  );

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);

  const [total, last, clicks] = await Promise.all([
    prisma.pageViewDaily.aggregate({
      where: { pageId: page.id },
      _sum: { count: true },
    }),
    prisma.pageViewDaily.findUnique({
      where: { pageId_day: { pageId: page.id, day: yesterday } },
      select: { count: true },
    }),
    prisma.blockClickDaily.groupBy({
      by: ['blockId'],
      where: { pageId: page.id },
      _sum: { count: true },
    }),
  ]);

  return {
    viewsYesterday: last?.count ?? 0,
    views: total._sum.count ?? 0,
    clicks: Object.fromEntries(
      clicks.map((row) => [row.blockId, row._sum.count ?? 0])
    ),
  };
}

// Forgets the clicks of widgets that were deleted.
export async function dropClicksOfRemovedBlocks(
  pageId: string,
  blockIds: string[]
) {
  await prisma.blockClickDaily.deleteMany({
    where: { pageId, blockId: { in: blockIds } },
  });
}
