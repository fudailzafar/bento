import { ApiRequestError, apiFetch } from './api-client';
import { PageDataSchema, type PageData } from './blocks';

// Loading and saving the signed-in user's page from the browser.

// The page, plus the version its next save must name (0: no page yet).
export type EditablePage = { page?: PageData; version: number };

// Thrown when another tab or device saved the page first.
export class SaveConflictError extends Error {}

export const fetchPage = () =>
  apiFetch<EditablePage>('/api/page', undefined, 'Failed to fetch page');

// Saves the page as edited from `version`; resolves to the new version.
// `keepalive` lets the request finish after the tab closes.
export async function postPage(
  page: PageData,
  version: number,
  keepalive = false
): Promise<number> {
  PageDataSchema.parse(page);
  try {
    const saved = await apiFetch<{ version: number }>(
      '/api/page',
      { method: 'POST', json: { page, version }, keepalive },
      'Failed to save'
    );
    return saved.version;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 409) {
      throw new SaveConflictError();
    }
    throw error;
  }
}
