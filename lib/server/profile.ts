import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { prisma } from './db';
import { toPageData } from './pages';
import { profileTag } from './profile-cache';

// How long a cached profile may be served without a save clearing it. Every
// change to a profile clears its copy, so this is only a safety net.
export const PROFILE_TTL_SECONDS = 24 * 60 * 60;

async function loadProfile(username: string) {
  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      name: true,
      image: true,
      page: { include: { blocks: { orderBy: { y: 'asc' } } } },
    },
  });
  if (!user) {
    return { user_id: undefined, page_id: undefined, page: undefined };
  }
  return {
    user_id: user.id,
    page_id: user.page?.id,
    // Somebody who has not opened their page yet has an empty one.
    page: user.page ? toPageData(user.page) : { name: user.name, blocks: [] },
    // The uploaded picture, else the sign-in provider's.
    image: user.image ?? undefined,
  };
}

// A profile by username, read from the data cache and, within one request,
// only once (the page and its metadata share it).
export const getProfile = cache((username: string) =>
  unstable_cache(() => loadProfile(username), ['profile-v2', username], {
    tags: [profileTag(username)],
    revalidate: PROFILE_TTL_SECONDS,
  })()
);
