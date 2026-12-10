import { createUsernameLookup, getUsernameById } from '@/lib/server';
import { MAX_USERNAME_LENGTH } from '@/lib';
import type { AuthSessionUser } from '@/lib/server/session';

const SALT_LENGTH = 6;
const createSalt = () =>
  Math.random()
    .toString(36)
    .substring(2, 2 + SALT_LENGTH);

/**
 * The user's username, creating one on their very first login: the name they
 * asked for if it is free, otherwise one made from their name plus a salt.
 * Resolves to undefined if none could be created.
 */
export async function ensureUsername(
  user: AuthSessionUser
): Promise<string | undefined> {
  const found = await getUsernameById(user.id);
  if (found) return found;

  const chosen = user.username;
  if (typeof chosen === 'string' && chosen) {
    if (await createUsernameLookup({ userId: user.id, username: chosen })) {
      return chosen;
    }
  }

  const baseName = user.name || user.email.split('@')[0] || 'user';
  const generated =
    (
      baseName
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, '-') + '-'
    ).slice(0, MAX_USERNAME_LENGTH - SALT_LENGTH) + createSalt();

  return (await createUsernameLookup({ userId: user.id, username: generated }))
    ? generated
    : undefined;
}
