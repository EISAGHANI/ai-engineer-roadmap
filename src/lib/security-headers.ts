/**
 * HTTP security headers for every response (applied in next.config.ts).
 *
 * About the Content Security Policy: the site is statically generated, and Next.js puts its
 * hydration data in inline <script> tags. A nonce-based policy would need middleware to
 * render every page per request and give up static generation, so scripts allow
 * 'unsafe-inline'. What the policy still guarantees:
 * - no scripts, styles, fonts, frames or connections to any other origin,
 * - no plugins (object-src), no <base> hijacking, forms only post to this site,
 * - the site cannot be framed (clickjacking), and HTTP requests are upgraded.
 */

export interface Header {
  key: string;
  value: string;
}

/** Hosts allowed for images (match images.remotePatterns in next.config.ts). */
export const IMAGE_HOSTS = ["https://avatars.githubusercontent.com", "https://opengraph.githubassets.com"];

export function contentSecurityPolicy(dev: boolean): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Dev mode's React Refresh needs eval; production never does.
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : [])],
    // Inline style attributes are used by Motion animations, Shiki output and demos.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ...IMAGE_HOSTS],
    // next/font serves the fonts from this origin.
    "font-src": ["'self'", "data:"],
    // All API calls go to this site; dev mode also uses a websocket for hot reload.
    "connect-src": ["'self'", ...(dev ? ["ws:", "wss:"] : [])],
    "frame-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const parts = Object.entries(directives).map(([name, values]) => `${name} ${values.join(" ")}`);
  if (!dev) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

export function securityHeaders(dev: boolean): Header[] {
  const headers: Header[] = [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(dev) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Older browsers ignore frame-ancestors; this covers them.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
  // HSTS only in production: on localhost it would pin http://localhost to HTTPS in the browser.
  if (!dev) headers.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" });
  return headers;
}
