'use server';

import { getCurrentUser } from '@/lib/server/session';
import {
  createUsernameLookup,
  getEditablePage,
  getUsernameById,
  savePage,
} from '@/lib/server';
import { redirect } from 'next/navigation';
import { MAX_USERNAME_LENGTH } from '@/lib';
import PreviewWrapper from './preview-wrapper';

async function InitializeAndPreview({ userId }: { userId: string }) {
  const user = await getCurrentUser();

  let editable = await getEditablePage(userId);

  // First visit — seed an empty page with no blocks, matching bento.me's onboarding
  if (!editable.page) {
    await savePage(userId, { name: user?.name || undefined, blocks: [] }, 0);
    editable = await getEditablePage(userId);
  }

  // Set a username the first time only, for a brand-new user
  let username = await getUsernameById(userId);

  if (!username) {
    const saltLength = 6;
    const createSalt = () =>
      Math.random()
        .toString(36)
        .substring(2, 2 + saltLength);

    const baseName = user?.name || user?.email?.split('@')[0] || 'user';

    const generated =
      (
        baseName
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, '')
          .replace(/\s+/g, '-') + '-'
      ).slice(0, MAX_USERNAME_LENGTH - saltLength) + createSalt();

    const creation = await createUsernameLookup({
      userId,
      username: generated,
    });

    if (!creation) redirect('/?error=usernameCreationFailed');
    username = generated;
  }

  return <PreviewWrapper initial={{ ...editable, username }} />;
}

export default async function SelfPortfolioLoader({
  userId,
}: {
  userId: string;
}) {
  return <InitializeAndPreview userId={userId} />;
}
