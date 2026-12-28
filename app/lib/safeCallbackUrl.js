// Returns a path on this site, or '/' when the value points anywhere else
export function safeCallbackUrl(value) {
  if (!value) return '/';
  const origin =
    typeof window === 'undefined' ? 'http://local.invalid' : window.location.origin;
  try {
    const url = new URL(value, origin);
    const path = url.pathname + url.search + url.hash;
    return url.origin === origin && !path.startsWith('//') ? path : '/';
  } catch {
    return '/';
  }
}
