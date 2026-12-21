import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ensureUsername } from '@/lib/server';
import { fail, withUser } from '@/lib/server/api';
import { readJson } from '@/lib/server/request';

const EnsureRequest = z.object({ preferred: z.string().max(64).optional() });

// The user's username. A new user without one gets `preferred` (the name they
// picked before signing up) if it is free, else one made from their own name.
export const POST = withUser(
  async (user, request) => {
    const { preferred } = await readJson(request, EnsureRequest, 1024);
    const username = await ensureUsername(user, preferred);
    if (!username) fail(500, 'Could not set up your username');
    return NextResponse.json({ username });
  },
  { log: 'Setting up a username failed:' }
);
