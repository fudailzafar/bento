import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, type AuthSessionUser } from './session';

// What every signed-in API route repeats, once: answer 401 when nobody is
// signed in, turn a thrown `fail(...)` into its status and message, and answer
// 500 (after logging) for anything unexpected.

// Throw this (through `fail`) to answer with a status and a message.
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

export function fail(status: number, message: string): never {
  throw new ApiError(status, message);
}

interface Options {
  // The 500 message: a fixed text, or one made from the error.
  failure?: string | ((error: unknown) => string);
  // The log line for an unexpected error.
  log?: string;
  // Answer some errors differently (a conflict, a validation failure).
  // Return nothing to leave an error to the default 500.
  onError?: (error: unknown) => Response | undefined;
}

type Handler = (
  user: AuthSessionUser,
  request: NextRequest
) => Promise<Response> | Response;

// Runs a handler and turns whatever it throws into an answer.
async function answer(
  run: () => Promise<Response> | Response,
  { failure = 'Internal server error', log, onError }: Options
): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    const custom = onError?.(error);
    if (custom) return custom;
    console.error(log ?? 'API error:', error);
    return NextResponse.json(
      { error: typeof failure === 'function' ? failure(error) : failure },
      { status: 500 }
    );
  }
}

// A route for signed-in users. `fresh` checks the session in the database
// rather than trusting the cookie's copy, for changes to the account itself.
export function withUser(
  handler: Handler,
  { fresh, ...options }: Options & { fresh?: boolean } = {}
) {
  return (request: NextRequest): Promise<Response> =>
    answer(async () => {
      const user = await getCurrentUser({ fresh });
      if (!user?.email) fail(401, 'Unauthorized');
      return handler(user, request);
    }, options);
}

// The same error handling for routes anyone may call (no sign-in).
export function publicApi(
  handler: (request: NextRequest) => Promise<Response> | Response,
  options: Options = {}
) {
  return (request: NextRequest): Promise<Response> =>
    answer(() => handler(request), options);
}

// For routes Vercel Cron calls: it sends CRON_SECRET as a bearer token.
export function cronJob(
  handler: (request: NextRequest) => Promise<unknown>,
  options: Options = {}
) {
  return publicApi(async (request) => {
    const secret = process.env.CRON_SECRET;
    if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`)
      fail(401, 'Unauthorized');
    return NextResponse.json(await handler(request));
  }, options);
}
