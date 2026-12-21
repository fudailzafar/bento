import { NextResponse } from 'next/server';
import { z } from 'zod';
import { MIN_PASSWORD_LENGTH } from '@/lib/config';
import { withUser } from '@/lib/server/api';
import { changePassword } from '@/lib/server/accounts';
import { rateLimit } from '@/lib/server/rate-limit';
import { readJson } from '@/lib/server/request';

const UpdatePassword = z.object({
  currentPassword: z.string().min(1, 'Enter your current password').max(128),
  newPassword: z
    .string()
    .min(
      MIN_PASSWORD_LENGTH,
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
    )
    .max(128),
});

export const POST = withUser(
  async (user, request) => {
    // Also slows down guessing the current password.
    rateLimit('update-password', user.id, { limit: 10, windowMs: 60 * 60_000 });
    const { currentPassword, newPassword } = await readJson(
      request,
      UpdatePassword,
      2 * 1024
    );
    await changePassword(currentPassword, newPassword);
    return NextResponse.json({ success: true });
  },
  {
    fresh: true,
    failure: 'Failed to update password',
    log: 'Error updating password:',
  }
);
