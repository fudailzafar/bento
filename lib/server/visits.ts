import { prisma } from './db';
import { deleteManyFromR2, listR2Page, putMarker } from './r2';

// Visits and clicks are collected in storage first and added to the database
// in groups, so a busy profile costs the database nothing per visit. Each one
// is an empty file whose name says everything:
//
//   visits/<page>/<day>/<block, or "view">/<random>
//
// They are added up once a day (see vercel.json), and for one page whenever
// its owner opens their statistics.

const ROOT = 'visits/';
const VIEW = 'view';

export interface Visit {
  pageId: string;
  // YYYY-MM-DD, in UTC.
  day: string;
  // The widget that was clicked; unset for a visit to the page.
  blockId?: string;
}

export const visitKey = ({ pageId, day, blockId }: Visit) =>
  [
    ROOT.slice(0, -1),
    pageId,
    day,
    blockId ? `block-${encodeURIComponent(blockId)}` : VIEW,
    crypto.randomUUID(),
  ].join('/');

export function parseVisitKey(key: string): Visit | null {
  const [root, pageId, day, target, id, ...rest] = key.split('/');
  if (`${root}/` !== ROOT || !pageId || !id || rest.length) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  if (target === VIEW) return { pageId, day };
  if (!target.startsWith('block-')) return null;
  try {
    const blockId = decodeURIComponent(target.slice('block-'.length));
    return blockId ? { pageId, day, blockId } : null;
  } catch {
    return null;
  }
}

// Adds equal visits together: one entry per page, day and target.
export function groupVisits(visits: Visit[]): (Visit & { count: number })[] {
  const groups = new Map<string, Visit & { count: number }>();
  for (const visit of visits) {
    const key = JSON.stringify([visit.pageId, visit.day, visit.blockId]);
    const group = groups.get(key);
    if (group) group.count++;
    else groups.set(key, { ...visit, count: 1 });
  }
  return [...groups.values()];
}

export const collectVisit = (pageId: string, blockId?: string) =>
  putMarker(
    visitKey({ pageId, blockId, day: new Date().toISOString().slice(0, 10) })
  );

// Moves up to a thousand collected visits into the database; resolves to how
// many there were. The lock lets one run work at a time, so no visit is added
// twice. The files go before the counts are committed: if that last step
// fails a few visits are lost rather than counted again on every retry.
async function rollUpBatch(prefix: string): Promise<number> {
  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('visits'))`;
      const { keys } = await listR2Page(prefix);
      if (!keys.length) return 0;

      const groups = groupVisits(
        keys.map(parseVisitKey).filter((visit): visit is Visit => !!visit)
      );
      const views = groups.filter((group) => !group.blockId);
      const clicks = groups.filter((group) => group.blockId);
      // The join leaves out pages that have been deleted since.
      if (views.length) {
        await tx.$executeRaw`
          INSERT INTO "PageViewDaily" ("pageId", "day", "count")
          SELECT v.page, v.day, v.count
          FROM unnest(
            ${views.map((g) => g.pageId)}::text[],
            ${views.map((g) => g.day)}::date[],
            ${views.map((g) => g.count)}::int[]
          ) AS v(page, day, count)
          JOIN "Page" p ON p."id" = v.page
          ON CONFLICT ("pageId", "day")
          DO UPDATE SET "count" = "PageViewDaily"."count" + EXCLUDED."count"`;
      }
      if (clicks.length) {
        await tx.$executeRaw`
          INSERT INTO "BlockClickDaily" ("pageId", "blockId", "day", "count")
          SELECT v.page, v.block, v.day, v.count
          FROM unnest(
            ${clicks.map((g) => g.pageId)}::text[],
            ${clicks.map((g) => g.blockId!)}::text[],
            ${clicks.map((g) => g.day)}::date[],
            ${clicks.map((g) => g.count)}::int[]
          ) AS v(page, block, day, count)
          JOIN "Page" p ON p."id" = v.page
          ON CONFLICT ("pageId", "blockId", "day")
          DO UPDATE SET "count" = "BlockClickDaily"."count" + EXCLUDED."count"`;
      }
      await deleteManyFromR2(keys);
      return keys.length;
    },
    { maxWait: 10_000, timeout: 60_000 }
  );
}

// Adds up everything collected so far, for one page or for all of them.
export async function rollUpVisits(pageId?: string): Promise<number> {
  const prefix = pageId ? `${ROOT}${pageId}/` : ROOT;
  let total = 0;
  for (;;) {
    const moved = await rollUpBatch(prefix);
    total += moved;
    if (moved < 1000) return total;
  }
}
