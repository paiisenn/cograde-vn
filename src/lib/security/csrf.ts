/**
 * Security Layer 4: CSRF Origin Verification
 * Ensures mutating API requests (POST, PUT, PATCH, DELETE) originate from the same host.
 */
export function verifyCsrfOrigin(headers: Pick<Headers, "get">): {
  ok: boolean;
  reason?: string;
} {
  const origin = headers.get("origin");
  const host = headers.get("x-forwarded-host") || headers.get("host");

  if (!host) {
    return { ok: false, reason: "MISSING_HOST" };
  }

  // Same-origin non-browser or server-side calls without Origin header are only
  // allowed when Sec-Fetch-Site is absent or same-origin.
  if (!origin) {
    const fetchSite = headers.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
      return { ok: false, reason: "CROSS_SITE_FETCH" };
    }
    return { ok: true };
  }

  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.host.toLowerCase() !== host.toLowerCase()) {
      return { ok: false, reason: "ORIGIN_MISMATCH" };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: "INVALID_ORIGIN" };
  }
}
