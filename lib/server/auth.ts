import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { APIError } from 'better-auth/api';
import { nextCookies } from 'better-auth/next-js';
import { MIN_PASSWORD_LENGTH } from '@/lib/config';
import { prisma } from '@/lib/server/db';
import { authEnv } from '@/lib/server/env';
import { savePage } from './pages';
import { isUsernameAvailable } from './usernames';

const env = authEnv();

// How long a signed-in browser is remembered before the database is asked
// again. Signing out other devices can take this long to reach them.
const SESSION_CACHE_SECONDS = 5 * 60;

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  session: {
    cookieCache: { enabled: true, maxAge: SESSION_CACHE_SECONDS },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
  },
  socialProviders: {
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {}),
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ['google'],
      // Left at its default (true): Google's verified email only links to an
      // existing account whose own email is verified, so nobody can pre-register
      // a victim's address with a password and inherit their Google sign-in.
    },
  },
  user: {
    additionalFields: {
      username: {
        type: 'string',
        required: false,
        input: true,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Sign-up sends the chosen username along: the same rules apply to
        // it as anywhere else.
        before: async (user) => {
          const { username } = user as { username?: string | null };
          if (username && !(await isUsernameAvailable(username))) {
            throw new APIError('BAD_REQUEST', {
              message: 'Username is not available',
            });
          }
        },
        // Every account starts with an empty page. Saving it also clears the
        // name's cached "Available!" page. Should it fail, the editor makes
        // the page on the first visit.
        after: async (user) => {
          await savePage(user.id, { name: user.name, blocks: [] }, 0).catch(
            (error) => console.error('Creating the first page failed:', error)
          );
        },
      },
      update: {
        // Names are changed through /api/username, which checks them.
        before: async (user) => {
          if ((user as { username?: string | null }).username !== undefined) {
            throw new APIError('BAD_REQUEST', {
              message: 'Change your username in the settings',
            });
          }
        },
      },
    },
  },
  secret: env.BETTER_AUTH_SECRET,
  baseURL:
    env.BETTER_AUTH_URL || env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  // Last, so cookies set by auth.api calls in our own routes reach the browser.
  plugins: [nextCookies()],
});
