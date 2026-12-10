import { ensureUsername } from '@/lib/server/ensure-username';
import { fail, withUser } from '@/lib/server/api';
import { NextResponse } from 'next/server';

export const POST = withUser(
  async (user) => {
    const username = await ensureUsername(user);
    if (!username) fail(500, 'Failed to generate username');
    return NextResponse.json({ success: true, username });
  },
  { log: 'Generate username error:' }
);
