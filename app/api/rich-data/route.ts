import { NextResponse } from 'next/server';
import { richSourceFor } from '@/lib/rich-data';
import { getRichData } from '@/lib/server/rich-data';
import { fail, publicApi } from '@/lib/server/api';
import { clientIp, rateLimit } from '@/lib/server/rate-limit';

// Live data for smart widgets. Public, since profile visitors load it; only
// links richSourceFor recognises are fetched, from their platform's own host.
export const GET = publicApi(async (request) => {
  rateLimit('rich-data', clientIp(request), { limit: 60, windowMs: 60_000 });
  const source = richSourceFor(request.nextUrl.searchParams.get('url') ?? '');
  if (!source) fail(400, 'Not a smart link');
  try {
    return NextResponse.json(await getRichData(source), {
      headers: {
        'cache-control': 'public, s-maxage=21600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    console.error('Rich data failed:', error);
    return fail(502, 'Unavailable');
  }
});
