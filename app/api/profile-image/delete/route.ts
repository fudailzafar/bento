import { NextResponse } from 'next/server';
import { setProfileImage } from '@/lib/server';
import { withUser } from '@/lib/server/api';

// The file itself is deleted by the daily media cleanup.
export const DELETE = withUser(
  async (user) => {
    await setProfileImage(user.id, null);
    return NextResponse.json({ success: true });
  },
  { failure: 'Failed to delete image', log: 'Error deleting profile image:' }
);
