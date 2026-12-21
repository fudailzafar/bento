import { prisma } from '@/lib/server/db';
import { MAX_USERNAME_LENGTH } from '@/lib/config';
import { isAllowedUsername } from '@/lib/routes';
import { invalidateProfile } from './profile-cache';

// Everything about who owns which username: claiming, changing and
// looking one up. The rules a name must pass are in lib/routes.ts.

export async function getUsernameById(userId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { username: true },
  });
  return user?.username || null;
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  if (!isAllowedUsername(username)) return false;
  const owner = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });
  return !owner;
}

// Gives the user this name, replacing the one they have. False when the name
// is not allowed or somebody has it. The unique index decides a race.
export async function setUsername(
  userId: string,
  username: string
): Promise<boolean> {
  if (!(await isUsernameAvailable(username))) return false;
  try {
    const previous = await getUsernameById(userId);
    await prisma.user.update({ where: { id: userId }, data: { username } });
    invalidateProfile(previous, username);
    return true;
  } catch (error) {
    console.error('Setting the username failed:', error);
    return false;
  }
}

const SALT_LENGTH = 6;

// "Jane Doe" -> "jane-doe-x7k2p9": readable, and free almost surely.
export function generateUsername(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  const salt = crypto.randomUUID().replace(/-/g, '').slice(0, SALT_LENGTH);
  return `${`${base || 'user'}-`.slice(0, MAX_USERNAME_LENGTH - SALT_LENGTH)}${salt}`;
}

// The user's username, giving them one on their very first login: the name
// they asked for if it is free, otherwise one made from their own name.
// Resolves to undefined if none could be set.
export async function ensureUsername(
  user: { id: string; email?: string; name?: string | null },
  preferred?: string
): Promise<string | undefined> {
  const current = await getUsernameById(user.id);
  if (current) return current;

  if (preferred && (await setUsername(user.id, preferred))) return preferred;

  const generated = generateUsername(
    user.name || user.email?.split('@')[0] || ''
  );
  return (await setUsername(user.id, generated)) ? generated : undefined;
}
