import { auth } from '@/lib/server/auth';
import { headers } from 'next/headers';

export interface AuthSessionUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  username?: string | null;
}

// Who is signed in. Usually read from the signed cookie, which is at most a
// few minutes old: trust its `id`, and read anything the user can change (the
// name, picture, username, email) from the database. `fresh` skips the copy.
export async function getCurrentUser({
  fresh = false,
}: { fresh?: boolean } = {}): Promise<AuthSessionUser | null> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
      query: { disableCookieCache: fresh },
    });
    return session?.user ?? null;
  } catch (error) {
    console.error('Error fetching current session user:', error);
    return null;
  }
}
