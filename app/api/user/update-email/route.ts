import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withUser } from '@/lib/server/api';
import { changeEmail } from '@/lib/server/accounts';
import { rateLimit } from '@/lib/server/rate-limit';
import { readJson } from '@/lib/server/request';

const UpdateEmail = z.object({
  newEmail: z.string().trim().email('Invalid email address').max(320),
});

export const POST = withUser(
  async (user, request) => {
    rateLimit('update-email', user.id, { limit: 5, windowMs: 60 * 60_000 });
    const { newEmail } = await readJson(request, UpdateEmail, 2 * 1024);
    return NextResponse.json({ email: await changeEmail(user.id, newEmail) });
  },
  {
    fresh: true,
    failure: 'Failed to update email',
    log: 'Error updating email:',
  }
);
