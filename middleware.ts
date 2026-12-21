import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isAllowedUsername } from './lib/routes';

// /username: anyone without a session gets the cached public page and never
// comes through here. A signed-in visitor is shown /self/username instead,
// rendered per request, where the owner gets the editor. The address in the
// browser stays put.
export function middleware(request: NextRequest) {
  const username = request.nextUrl.pathname.slice(1);
  return isAllowedUsername(username)
    ? NextResponse.rewrite(new URL(`/self/${username}`, request.url))
    : NextResponse.next();
}

// Runs only with a session cookie, under its development or its production
// name. (Next reads this at build time, so it has to be written out.)
export const config = {
  matcher: [
    {
      source: '/:username',
      has: [{ type: 'cookie', key: 'better-auth.session_token' }],
    },
    {
      source: '/:username',
      has: [{ type: 'cookie', key: '__Secure-better-auth.session_token' }],
    },
  ],
};
