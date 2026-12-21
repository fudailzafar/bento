import { isDeepStrictEqual } from 'node:util';
import { after } from 'next/server';
import { z } from 'zod';
import type { Block as BlockRow, Page, Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/db';
import {
  PageDataSchema,
  parseBlockData,
  type Block,
  type PageData,
} from '@/lib/blocks';
import { dropClicksOfRemovedBlocks } from './analytics';
import { invalidateProfile } from './profile-cache';
import { getUsernameById } from './usernames';

export class PageConflictError extends Error {
  constructor() {
    super('The page was saved from somewhere else.');
  }
}

const toBlock = (row: BlockRow): Block => ({
  id: row.id,
  type: row.type,
  x: row.x,
  y: row.y,
  w: row.w,
  h: row.h,
  mx: row.mx,
  my: row.my,
  mw: row.mw,
  mh: row.mh,
  data: row.data as Record<string, unknown>,
});

export const toPageData = (page: Page & { blocks: BlockRow[] }): PageData => ({
  name: page.name,
  headline: page.headline,
  bio: page.bio,
  website: page.website,
  email: page.email,
  twitter: page.twitter,
  linkedin: page.linkedin,
  github: page.github,
  blocks: page.blocks.map(toBlock),
});

// The editor's copy: the page and the version its next save must name.
export async function getEditablePage(userId: string) {
  const page = await prisma.page.findUnique({
    where: { userId },
    include: { blocks: { orderBy: { y: 'asc' } } },
  });
  return {
    page: page ? toPageData(page) : undefined,
    version: page?.version ?? 0,
  };
}

// What a save has to change: the widgets to take out (deleted or edited) and
// the ones to put in (new or edited). Everything else is left untouched.
export function diffBlocks(stored: Block[], next: Block[]) {
  // JSON drops undefined values, as the database does.
  const plain = (block: Block): Block => ({
    ...block,
    mx: block.mx ?? null,
    my: block.my ?? null,
    mw: block.mw ?? null,
    mh: block.mh ?? null,
    data: JSON.parse(JSON.stringify(block.data)),
  });
  const before = new Map(stored.map((block) => [block.id, plain(block)]));
  const wanted = next.map(plain);
  const write = wanted.filter(
    (block) => !isDeepStrictEqual(before.get(block.id), block)
  );
  const keep = new Set(wanted.map((block) => block.id));
  const removed = stored.map((b) => b.id).filter((id) => !keep.has(id));
  const edited = write.map((b) => b.id).filter((id) => before.has(id));
  return { write, removed, clear: [...removed, ...edited] };
}

const isUniqueViolation = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  (error as { code?: string }).code === 'P2002';

// Saves the page, but only if it is still at `expectedVersion` (0: there is
// none yet); otherwise another tab or device saved first and this throws
// PageConflictError. Returns the new version.
export async function savePage(
  userId: string,
  pageData: PageData,
  expectedVersion: number
): Promise<number> {
  const { blocks, ...fields } = PageDataSchema.parse(pageData);
  for (const block of blocks) parseBlockData(block.type, block.data);
  const version = expectedVersion + 1;

  // Looked up alongside the save rather than after it, but only awaited once
  // the transaction is done: it needs a connection of its own, and waiting
  // for one while holding another could lock up a busy pool. If it fails the
  // page is still saved, and the public copy expires on its own.
  const username = getUsernameById(userId).catch(() => null);

  try {
    const { pageId, removed } = await prisma.$transaction(async (tx) => {
      let pageId: string;
      let stored: Block[] = [];
      if (expectedVersion === 0) {
        // No page yet: a second creator hits the unique userId.
        const page = await tx.page.create({
          data: { userId, ...fields, version },
          select: { id: true },
        });
        pageId = page.id;
      } else {
        // The version in the filter makes the check and the write one step.
        const [page] = await tx.page.updateManyAndReturn({
          where: { userId, version: expectedVersion },
          data: { ...fields, version },
          select: { id: true },
        });
        if (!page) throw new PageConflictError();
        pageId = page.id;
        stored = (await tx.block.findMany({ where: { pageId } })).map(toBlock);
      }

      const { write, removed, clear } = diffBlocks(stored, blocks);
      if (clear.length) {
        await tx.block.deleteMany({ where: { pageId, id: { in: clear } } });
      }
      if (write.length) {
        // The editor's ids are kept, so clicks follow a widget across saves.
        await tx.block.createMany({
          data: write.map((block) => ({
            ...block,
            pageId,
            data: block.data as Prisma.InputJsonValue,
          })),
        });
      }
      return { pageId, removed };
    });

    // The public sees the saved page from here on.
    invalidateProfile(await username);
    // Nobody waits for the clicks of deleted widgets to be forgotten.
    if (removed.length) {
      after(() =>
        dropClicksOfRemovedBlocks(pageId, removed).catch((error) =>
          console.error('Click cleanup failed:', error)
        )
      );
    }
    return version;
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof PageConflictError) {
      throw error;
    }
    // Creating a page twice at once: the second one lost the race.
    if (isUniqueViolation(error)) throw new PageConflictError();
    console.error('Error storing page:', error);
    throw new Error('Failed to store page');
  }
}
