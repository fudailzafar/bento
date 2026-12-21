import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAllowedUsername } from '@/lib/routes';
import { publicApi } from '@/lib/server/api';
import { getProfile } from '@/lib/server/profile';
import { clientIp, rateLimit } from '@/lib/server/rate-limit';
import { readJson } from '@/lib/server/request';
import { getCurrentUser } from '@/lib/server/session';
import { collectVisit } from '@/lib/server/visits';

const TrackSchema = z.object({
  username: z.string().min(1).max(64),
  blockId: z.string().min(1).max(64).optional(),
});

const BOT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless/i;

const done = () => new NextResponse(null, { status: 204 });

// Counts a profile visit, or a click on one of its blocks. Anyone may call it,
// so each address is limited, and the owner's own visits are not counted. It
// reads the cached profile and the visit is only collected here, so it needs
// no database.
export const POST = publicApi(
  async (request) => {
    if (BOT.test(request.headers.get('user-agent') ?? '')) return done();
    rateLimit('track', clientIp(request), { limit: 120, windowMs: 60_000 });

    const { username, blockId } = await readJson(request, TrackSchema, 2048);
    if (!isAllowedUsername(username)) return done();
    const profile = await getProfile(username);
    const pageId = profile.page_id;
    if (!pageId) return done();
    if (blockId && !profile.page.blocks.some((b) => b.id === blockId)) {
      return done();
    }

    const user = await getCurrentUser();
    if (user?.id === profile.user_id) return done();

    // The visitor isn't kept waiting for it.
    after(() =>
      collectVisit(pageId, blockId).catch((error) =>
        console.error('Collecting a visit failed:', error)
      )
    );
    return done();
  },
  { log: 'Tracking failed:' }
);
