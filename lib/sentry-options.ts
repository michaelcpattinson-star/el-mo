/** Collect nothing personal: no user info, cookies, headers, bodies (emails live there) or query strings. */
export const SENTRY_DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
} as const;
