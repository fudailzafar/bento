import { NextResponse } from 'next/server';
import { getUserProfile } from '@/lib/server';
import { withUser } from '@/lib/server/api';

export const GET = withUser(
  async (user) => NextResponse.json({ profile: await getUserProfile(user.id) }),
  { log: 'Error retrieving user profile:' }
);
