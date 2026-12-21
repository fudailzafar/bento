import { redirect } from 'next/navigation';
import { ensureUsername, getEditablePage, savePage } from '@/lib/server';
import type { AuthSessionUser } from '@/lib/server/session';
import PreviewWrapper from '@/components/preview/preview-wrapper';

// The editor for the signed-in user's own page. Only ever give it the user of
// the current session.
export default async function OwnProfile({ user }: { user: AuthSessionUser }) {
  let editable = await getEditablePage(user.id);

  // First visit: seed an empty page, matching bento.me's onboarding.
  if (!editable.page) {
    await savePage(user.id, { name: user.name || undefined, blocks: [] }, 0);
    editable = await getEditablePage(user.id);
  }

  const username = await ensureUsername(user);
  if (!username) redirect('/?error=usernameCreationFailed');

  return <PreviewWrapper initial={{ ...editable, username }} />;
}
