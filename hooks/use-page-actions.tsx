import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PageData } from '@/lib';
import type { UserProfile } from '@/lib/server';
import { apiFetch } from '@/lib/api-client';
import { fetchPage, postPage, type EditablePage } from '@/lib/page-client';

export function usePageActions() {
  const queryClient = useQueryClient();

  const pageQuery = useQuery({
    queryKey: ['page'],
    queryFn: fetchPage,
    // Loaded once: the editor owns the page from then on.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // Only this app changes the next two, and it refreshes them when it does.
  const usernameQuery = useQuery({
    queryKey: ['username'],
    staleTime: Infinity,
    queryFn: () =>
      apiFetch<{ username: string }>(
        '/api/username',
        undefined,
        'Failed to fetch username'
      ),
  });

  const userProfileQuery = useQuery({
    queryKey: ['userProfile'],
    staleTime: Infinity,
    queryFn: () =>
      apiFetch<{ profile?: UserProfile }>(
        '/api/user/profile',
        undefined,
        'Failed to fetch user profile'
      ),
  });

  const updateUsernameMutation = useMutation({
    mutationFn: (username: string) =>
      apiFetch('/api/username', { method: 'POST', json: { username } }),
    onSuccess: (_, newUsername) => {
      queryClient.invalidateQueries({ queryKey: ['username'] });
      window.history.replaceState(null, '', `/${newUsername}`);
    },
    throwOnError: false,
  });

  const checkUsernameMutation = useMutation({
    mutationFn: (username: string) =>
      apiFetch<{ available: boolean }>(
        `/api/check-username?username=${encodeURIComponent(username)}`,
        undefined,
        'Failed to check username availability'
      ),
  });

  // Every save, the tab-closing one included, goes out from the version the
  // last one returned. The editor keeps its own copy while editing; only the
  // cache is updated, so no refetch ever replaces what is being typed.
  const savePage = async (page: PageData, keepalive = false) => {
    const current = queryClient.getQueryData<EditablePage>(['page']);
    const version = await postPage(page, current?.version ?? 0, keepalive);
    queryClient.setQueryData<EditablePage>(['page'], { page, version });
  };

  const savePageMutation = useMutation({
    mutationFn: (page: PageData) => savePage(page),
  });

  return {
    pageQuery,
    usernameQuery,
    updateUsernameMutation,
    checkUsernameMutation,
    savePageMutation,
    savePageOnExit: (page: PageData) => savePage(page, true),
    userProfileQuery,
  };
}
