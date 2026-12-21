import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { NextRequest } from 'next/server';
import type { PrismaClient } from '@prisma/client';
import type { Block, PageData } from '@/lib/blocks';
import { addFirstWidgets } from '@/lib/onboarding';
import { startDatabase, startStorage } from './helpers/services';

// The server's code end to end: real sign-ups, saves and counting, against a
// throwaway database and storage.

const next = vi.hoisted(() => ({
  headers: new Headers(),
  cleared: [] as string[],
}));
vi.mock('next/cache', () => ({
  unstable_cache: (load: unknown) => load,
  revalidateTag: (tag: string) => next.cleared.push(tag),
}));
// Better Auth asks for this one by its file name.
vi.mock('next/headers.js', () => import('next/headers'));
vi.mock('next/headers', () => ({
  headers: async () => next.headers,
  cookies: async () => ({
    set: (name: string, value: string) => setCookie(name, value),
  }),
}));
vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (work: () => unknown) => work(),
}));

// The browser's cookies, kept between calls like a browser does.
function setCookie(name: string, value: string) {
  const jar = new Map(
    (next.headers.get('cookie') ?? '')
      .split('; ')
      .filter(Boolean)
      .map((pair) => {
        const at = pair.indexOf('=');
        return [pair.slice(0, at), pair.slice(at + 1)] as [string, string];
      })
  );
  if (value) jar.set(name, encodeURIComponent(value));
  else jar.delete(name);
  next.headers = new Headers({
    cookie: [...jar].map((pair) => pair.join('=')).join('; '),
  });
}
const forgetCookies = () => (next.headers = new Headers());

let stops: (() => Promise<void>)[] = [];
let storage: Awaited<ReturnType<typeof startStorage>>;
let prisma: PrismaClient;
let auth: (typeof import('@/lib/server/auth'))['auth'];
let server: typeof import('@/lib/server');
let visits: typeof import('@/lib/server/visits');

beforeAll(async () => {
  const database = await startDatabase();
  storage = await startStorage();
  stops = [database.stop, storage.stop];
  Object.assign(process.env, {
    DATABASE_URL: database.url,
    BETTER_AUTH_SECRET: 'a-secret-only-these-tests-use-0123456789',
    BETTER_AUTH_URL: 'http://localhost:3000',
    R2_ENDPOINT: storage.url,
    R2_ACCOUNT_ID: 'test',
    R2_ACCESS_KEY_ID: 'test',
    R2_SECRET_ACCESS_KEY: 'test',
    NEXT_PUBLIC_R2_PUBLIC_URL: 'https://files.test',
    CRON_SECRET: 'cron',
  });
  ({ prisma } = await import('@/lib/server/db'));
  ({ auth } = await import('@/lib/server/auth'));
  server = await import('@/lib/server');
  visits = await import('@/lib/server/visits');
}, 60_000);

afterAll(async () => {
  await prisma?.$disconnect();
  for (const stop of stops) await stop();
});

beforeEach(() => {
  forgetCookies();
  next.cleared.length = 0;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

let people = 0;
// Signs somebody new up and leaves them signed in.
async function signUp(
  username = `person-${++people}`,
  password = 'password-1'
) {
  const { user } = await auth.api.signUpEmail({
    body: { email: `${username}@test.dev`, password, name: username, username },
  });
  return user;
}

const request = (
  path: string,
  init: { method?: string; json?: unknown } = {}
) =>
  new NextRequest(`http://localhost:3000${path}`, {
    method: init.method ?? 'GET',
    body: init.json === undefined ? undefined : JSON.stringify(init.json),
  });

const note = (id: string, content = 'hi', y = 0): Block => ({
  id,
  type: 'TEXT',
  x: 0,
  y,
  w: 1,
  h: 2,
  data: { content },
});

describe('signing up', () => {
  it('starts with an empty page and clears the cached "Available!" page', async () => {
    const user = await signUp('fresh-face');
    const { page, version } = await server.getEditablePage(user.id);
    expect(page).toMatchObject({ name: 'fresh-face', blocks: [] });
    expect(version).toBe(1);
    expect(next.cleared).toContain('profile:fresh-face');
  });

  it.each(['api', 'login', 'two words', 'semi;colon'])(
    'refuses the username "%s"',
    async (username) => {
      await expect(
        auth.api.signUpEmail({
          body: {
            email: `${people++}@test.dev`,
            password: 'password-1',
            name: 'x',
            username,
          },
        })
      ).rejects.toThrow('Username is not available');
    }
  );

  it('cannot change a username around the rules', async () => {
    const user = await signUp();
    await expect(
      auth.api.updateUser({
        headers: next.headers,
        body: { username: 'login' } as never,
      })
    ).rejects.toThrow();
    expect(await server.getUsernameById(user.id)).toBe(user.name);
  });

  it('gives a Google user the name they picked, or one of their own', async () => {
    const create = (id: string) =>
      prisma.user.create({
        data: { id, email: `${id}@g.dev`, name: 'Jane Doe' },
      });
    const first = await create('g1');
    expect(await server.ensureUsername(first, 'jane')).toBe('jane');
    // Taken by now.
    const second = await create('g2');
    expect(await server.ensureUsername(second, 'jane')).toMatch(/^jane-doe-/);
  });
});

describe('onboarding', () => {
  it('saves the first widgets, for two people with the same accounts', async () => {
    const { GET, POST } = await import('@/app/api/page/route');
    for (let i = 0; i < 2; i++) {
      forgetCookies();
      const user = await signUp();
      const { page, version } = await (await GET(request('/api/page'))).json();
      const twitter: Block = {
        ...note(crypto.randomUUID()),
        type: 'LINK',
        data: { url: 'https://twitter.com/jane', title: 'Twitter' },
      };
      const json = {
        page: addFirstWidgets(
          page,
          [twitter],
          [note(crypto.randomUUID()), note('empty', ' ')]
        ),
        version,
      };
      const saved = await POST(request('/api/page', { method: 'POST', json }));
      expect(saved.status).toBe(200);
      const after = await server.getEditablePage(user.id);
      expect(after.page?.blocks.map((b) => [b.type, b.y])).toEqual([
        ['LINK', 0],
        ['TEXT', 2],
      ]);
      expect(after.page?.name).toBe(user.name);
    }
  });
});

describe('the account', () => {
  it('changes the password only with the current one, and stays signed in', async () => {
    const user = await signUp();
    const { POST } = await import('@/app/api/user/update-password/route');
    const change = async (json: unknown) => {
      const answer = await POST(
        request('/api/user/update-password', { method: 'POST', json })
      );
      return { status: answer.status, ...(await answer.json()) };
    };
    expect(
      await change({ currentPassword: 'wrong-one', newPassword: 'password-2' })
    ).toEqual({ status: 400, error: 'Your current password is incorrect' });
    expect(
      await change({ currentPassword: 'password-1', newPassword: 'short' })
    ).toMatchObject({ status: 400 });
    expect(
      await change({ currentPassword: 'password-1', newPassword: 'password-2' })
    ).toEqual({ status: 200, success: true });

    const { getCurrentUser } = await import('@/lib/server/session');
    expect((await getCurrentUser({ fresh: true }))?.id).toBe(user.id);
    forgetCookies();
    const signIn = (password: string) =>
      auth.api.signInEmail({ body: { email: user.email, password } });
    await expect(signIn('password-1')).rejects.toThrow();
    expect((await signIn('password-2')).user.id).toBe(user.id);
  });

  it('removes the profile picture for good', async () => {
    const user = await signUp();
    await server.setProfileImage(user.id, 'https://files.test/a.png');
    next.cleared.length = 0;
    const { DELETE } = await import('@/app/api/profile-image/delete/route');
    const answer = await DELETE(
      request('/api/profile-image/delete', { method: 'DELETE' })
    );
    expect(answer.status).toBe(200);
    expect((await server.getUserProfile(user.id))?.image).toBeUndefined();
    expect(next.cleared).toEqual([`profile:${user.name}`]);
  });

  it('changes the email, but not to somebody else’s', async () => {
    const other = await signUp();
    forgetCookies();
    const user = await signUp();
    const { POST } = await import('@/app/api/user/update-email/route');
    const change = (newEmail: string) =>
      POST(
        request('/api/user/update-email', {
          method: 'POST',
          json: { newEmail },
        })
      );
    expect((await change(other.email)).status).toBe(400);
    expect((await change('New@Test.dev')).status).toBe(200);
    expect((await server.getUserProfile(user.id))?.email).toBe('new@test.dev');
  });

  it('asks for a sign-in', async () => {
    const { GET } = await import('@/app/api/page/route');
    expect((await GET(request('/api/page'))).status).toBe(401);
  });
});

describe('saving a page', () => {
  it('writes only the widgets that changed', async () => {
    const { id } = await signUp();
    const start: PageData = {
      blocks: [note('s1', 'one'), note('s2', 'two', 2), note('s3', 'three', 4)],
    };
    await server.savePage(id, start, 1);
    const times = async () =>
      new Map(
        (await prisma.block.findMany({ where: { page: { userId: id } } })).map(
          (row) => [row.id, row.createdAt.getTime()]
        )
      );
    const before = await times();
    await new Promise((done) => setTimeout(done, 5));

    // s1 stays, s2 is edited, s3 goes, s4 is new.
    const version = await server.savePage(
      id,
      {
        blocks: [
          note('s1', 'one'),
          note('s2', 'TWO', 2),
          note('s4', 'four', 4),
        ],
      },
      2
    );
    expect(version).toBe(3);
    const after = await times();
    expect([...after.keys()].sort()).toEqual(['s1', 's2', 's4']);
    expect(after.get('s1')).toBe(before.get('s1'));
    expect(after.get('s2')).not.toBe(before.get('s2'));
    const { page } = await server.getEditablePage(id);
    expect(page?.blocks[1].data).toEqual({ content: 'TWO' });
  });

  it('refuses a save made from an old version, and changes nothing', async () => {
    const { id } = await signUp();
    await server.savePage(id, { blocks: [note('c1')] }, 1);
    await expect(server.savePage(id, { blocks: [] }, 1)).rejects.toBeInstanceOf(
      server.PageConflictError
    );
    expect((await server.getEditablePage(id)).page?.blocks).toHaveLength(1);
  });
});

describe('counting visits', () => {
  it('adds up what was collected, once, even when two runs meet', async () => {
    const { id } = await signUp();
    await server.savePage(id, { blocks: [note('v1')] }, 1);
    const page = await prisma.page.findUniqueOrThrow({ where: { userId: id } });
    for (let i = 0; i < 3; i++) await visits.collectVisit(page.id);
    await visits.collectVisit(page.id, 'v1');
    await visits.collectVisit('a-deleted-page');

    await Promise.all([visits.rollUpVisits(), visits.rollUpVisits()]);
    const { getAnalytics } = await import('@/lib/server/analytics');
    expect(await getAnalytics(id)).toMatchObject({
      views: 3,
      clicks: { v1: 1 },
    });

    // One more shows as soon as the owner looks.
    await visits.collectVisit(page.id);
    expect((await getAnalytics(id)).views).toBe(4);
    expect(storage.files.size).toBe(0);
  });

  it('forgets the clicks of a deleted widget', async () => {
    const { id } = await signUp();
    await server.savePage(id, { blocks: [note('d1')] }, 1);
    const page = await prisma.page.findUniqueOrThrow({ where: { userId: id } });
    await visits.collectVisit(page.id, 'd1');
    await visits.rollUpVisits();
    await server.savePage(id, { blocks: [] }, 2);
    await vi.waitFor(async () =>
      expect(
        await prisma.blockClickDaily.count({ where: { pageId: page.id } })
      ).toBe(0)
    );
  });

  it('runs daily only for the scheduler', async () => {
    const { GET } = await import('@/app/api/cron/visits/route');
    expect((await GET(request('/api/cron/visits'))).status).toBe(401);
    const asCron = request('/api/cron/visits');
    asCron.headers.set('authorization', 'Bearer cron');
    expect(await (await GET(asCron)).json()).toEqual({ visits: 0 });
  });
});

describe('the media cleanup', () => {
  it('deletes only old uploads nothing points at', async () => {
    const { id } = await signUp();
    const old = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const put = (key: string, at = old) =>
      storage.files.set(key, { body: Buffer.alloc(1), at });
    put('block-images/used.png');
    put('block-images/unused.png');
    put('block-images/new.png', new Date());
    put('profile-images/face.png');
    await server.savePage(
      id,
      {
        blocks: [
          {
            ...note('m1'),
            type: 'IMAGE',
            data: { url: 'https://files.test/block-images/used.png' },
          },
        ],
      },
      1
    );
    await server.setProfileImage(
      id,
      'https://files.test/profile-images/face.png'
    );
    const { cleanupOrphanedMedia } = await import('@/lib/server/media-cleanup');
    await cleanupOrphanedMedia();
    expect([...storage.files.keys()].sort()).toEqual([
      'block-images/new.png',
      'block-images/used.png',
      'profile-images/face.png',
    ]);
  });
});
