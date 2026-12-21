import { describe, expect, it } from 'vitest';
import { vi } from 'vitest';
vi.mock('@/lib/server/db', () => ({ prisma: {} }));
import { groupVisits, parseVisitKey, visitKey } from '@/lib/server/visits';

const day = '2026-12-20';

describe('collected visits', () => {
  it('read back what was written, whatever the widget is called', () => {
    for (const blockId of [undefined, 'b1', 'view', 'a/b c']) {
      const visit = { pageId: 'p1', day, ...(blockId ? { blockId } : {}) };
      expect(parseVisitKey(visitKey(visit))).toEqual(visit);
    }
  });

  it('ignore files that are something else', () => {
    for (const key of [
      'block-images/a.png',
      'visits/p1/today/view/x',
      `visits/p1/${day}/view`,
      `visits/p1/${day}/other/x`,
    ]) {
      expect(parseVisitKey(key)).toBeNull();
    }
  });

  it('are added together per page, day and target', () => {
    const view = { pageId: 'p1', day };
    expect(groupVisits([view, view, { ...view, blockId: 'b1' }])).toEqual([
      { ...view, count: 2 },
      { ...view, blockId: 'b1', count: 1 },
    ]);
  });
});
