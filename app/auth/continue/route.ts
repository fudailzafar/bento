import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/server/session';
import { ensureUsername } from '@/lib/server/ensure-username';

// Where Google sends a user back to. Resolves their page on the server and
// redirects straight to it, so they never wait on the login page to load,
// fetch a session and then fetch a username before moving on.
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(`${origin}/login`);

  const username = await ensureUsername(user);
  if (!username)
    return NextResponse.redirect(`${origin}/?error=usernameCreationFailed`);
  return NextResponse.redirect(`${origin}/${username}`);
}
