import { NextResponse } from 'next/server';
import { withUser } from '@/lib/server/api';
import { getAuthInfo } from '@/lib/server/accounts';

// How the user signs in, for the settings menu.
export const GET = withUser(
  async (user) => NextResponse.json(await getAuthInfo(user.id)),
  { failure: 'Failed to get auth info', log: 'Error getting auth info:' }
);
