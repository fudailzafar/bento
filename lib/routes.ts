// Handles nobody can claim: the app's own pages, plus names kept back on
// purpose. Visiting one shows bento's red "Unavailable" claim page. To keep
// another name unavailable, add it here (lowercase).
export const RESERVED_USERNAMES = [
  'api',
  'preview',
  'login',
  'signup',
  'explore',
  'jointheteam',
  'changelog',
  'reset-password',
  'set-password',
  'privacy-policy',
  'terms-of-service',
  'auth',
  'home',
  'admin',
  'settings',
  'help',
  'support',
  'about',
  'blog',
  'pricing',
  'status',
  'bento',
  'sitemap.xml',
  'robots.txt',
  'manifest.webmanifest',
  'favicon.ico',
  'i',
  'og',
  'onboarding',
  'onboarding-demo',
  // Where the middleware sends a signed-in visitor's /username.
  'self',
];

// Same rule as the sign-up form: 3+ characters, letters, numbers, - and _.
export const isValidUsername = (username: string) =>
  /^[a-zA-Z0-9_-]{3,}$/.test(username);

export const isReservedUsername = (username: string) =>
  RESERVED_USERNAMES.includes(username.toLowerCase());

// Whether a name can belong to somebody: well formed and not one of ours.
export const isAllowedUsername = (username: string) =>
  isValidUsername(username) && !isReservedUsername(username);
