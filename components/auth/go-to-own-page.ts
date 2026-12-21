import type { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api-client';

// The username picked before leaving for Google's sign-in, kept until the
// user is back.
const PENDING = 'bento_pending_handle';

export const rememberHandle = (handle: string) =>
  localStorage.setItem(PENDING, handle);

// The signed-in user's username. A new user gets the one they picked, or one
// made from their name.
export async function setUpUsername(): Promise<string> {
  const preferred = localStorage.getItem(PENDING) || undefined;
  const { username } = await apiFetch<{ username: string }>(
    '/api/username/ensure',
    { method: 'POST', json: { preferred } },
    'Could not set up your page'
  );
  localStorage.removeItem(PENDING);
  return username;
}

// Sends a signed-in user to their own bento page.
export async function goToOwnPage(router: ReturnType<typeof useRouter>) {
  router.push(`/${await setUpUsername()}`);
}
