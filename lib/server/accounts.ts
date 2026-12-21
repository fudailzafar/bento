import { APIError } from 'better-auth/api';
import { headers } from 'next/headers';
import { auth } from './auth';
import { fail } from './api';
import { prisma } from './db';

// How a user signs in, and changes to that.

export async function getAuthInfo(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { email: true, accounts: { select: { providerId: true } } },
  });
  const hasPassword = user.accounts.some((a) => a.providerId === 'credential');
  return {
    email: user.email,
    provider: hasPassword ? 'credentials' : 'google',
  } as const;
}

// The new address is not confirmed by mail, so the account is marked as
// unverified until it is: an unverified address is never trusted to link a
// sign-in from another provider.
export async function changeEmail(userId: string, newEmail: string) {
  const email = newEmail.trim().toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing && existing.id !== userId) fail(400, 'Email already in use');
  await prisma.user.update({
    where: { id: userId },
    data: { email, emailVerified: false },
  });
  return email;
}

// Needs the current password. Other devices are signed out; this one gets a
// new session in the answer's cookies.
export async function changePassword(
  currentPassword: string,
  newPassword: string
) {
  try {
    await auth.api.changePassword({
      headers: await headers(),
      body: { currentPassword, newPassword, revokeOtherSessions: true },
    });
  } catch (error) {
    if (!(error instanceof APIError)) throw error;
    fail(
      400,
      error.body?.code === 'INVALID_PASSWORD'
        ? 'Your current password is incorrect'
        : error.message || 'Failed to update password'
    );
  }
}
