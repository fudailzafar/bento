import { NextResponse } from 'next/server';
import { isUsernameAvailable } from '@/lib/server';
import { fail, publicApi } from '@/lib/server/api';
import { clientIp, rateLimit } from '@/lib/server/rate-limit';

// Whether a username is free. Open to anyone (the sign-up form asks before an
// account exists), so it is limited per caller.
export const GET = publicApi(
  async (request) => {
    rateLimit('check-username', clientIp(request), {
      limit: 30,
      windowMs: 60_000,
    });
    const username = request.nextUrl.searchParams.get('username');
    if (!username) fail(400, 'Username parameter is required');
    return NextResponse.json({
      available: await isUsernameAvailable(username),
    });
  },
  { log: 'Error checking username availability:' }
);
