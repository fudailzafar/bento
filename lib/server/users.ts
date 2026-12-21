import { prisma } from '@/lib/server/db';
import { invalidateProfile } from './profile-cache';

// The signed-up person behind a page: their name and picture.

export interface UserProfile {
  id: string;
  email: string;
  name?: string;
  image?: string;
}

export async function getUserProfile(
  userId: string
): Promise<UserProfile | undefined> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, image: true },
  });
  if (!user) return undefined;
  return {
    id: user.id,
    email: user.email,
    name: user.name || undefined,
    image: user.image || undefined,
  };
}

// Sets the profile picture, or removes it with null.
export async function setProfileImage(userId: string, image: string | null) {
  const { username } = await prisma.user.update({
    where: { id: userId },
    data: { image },
    select: { username: true },
  });
  invalidateProfile(username);
}

// The signed-in visitor's own name and picture, for the corner of a profile.
export async function getViewerCard(
  userId: string
): Promise<{ username: string; image: string | null } | null> {
  const row = await prisma.user.findUnique({
    where: { id: userId },
    select: { username: true, image: true },
  });
  return row?.username ? { username: row.username, image: row.image } : null;
}
