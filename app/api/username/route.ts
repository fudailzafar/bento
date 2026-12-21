import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getUsernameById, setUsername } from '@/lib/server';
import { fail, withUser } from '@/lib/server/api';
import { readJson } from '@/lib/server/request';

const UsernameRequest = z.object({ username: z.string().min(1).max(64) });

export const GET = withUser(
  async (user) =>
    NextResponse.json({ username: await getUsernameById(user.id) }),
  { log: 'Error retrieving username:' }
);

export const POST = withUser(
  async (user, request) => {
    const { username } = await readJson(request, UsernameRequest, 1024);
    if (!(await setUsername(user.id, username))) {
      fail(400, 'Username already taken');
    }
    return NextResponse.json({ success: true });
  },
  { log: 'Error updating username:' }
);
