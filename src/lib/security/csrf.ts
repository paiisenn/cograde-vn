/**
 * Security Layer 4: CSRF Origin Verification
 * Ensures mutating API requests (POST, PUT, PATCH, DELETE) originate from the same host.
 */
export function verifyCsrfOrigin(headers: Pick<Headers, "get">): {
  ok: boolean;
  reason?: string;
} {
  const origin = headers.get("origin");
  const host = headers.get("host") || headers.get("x-forwarded-host");

  if (!host) {
    return { ok: false, reason: "MISSING_HOST" };
  }

  // When Origin is omitted, verify Sec-Fetch-Site and (if authenticated via Cookie) Referer.
  if (!origin) {
    const fetchSite = headers.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
      return { ok: false, reason: "CROSS_SITE_FETCH" };
    }
    const hasCookie = Boolean(headers.get("cookie"));
    const referer = headers.get("referer");
    if (hasCookie && !fetchSite) {
      if (!referer) {
        return { ok: false, reason: "MISSING_ORIGIN_AND_REFERER" };
      }
      try {
        const parsedReferer = new URL(referer);
        if (parsedReferer.host.toLowerCase() !== host.toLowerCase()) {
          return { ok: false, reason: "REFERER_MISMATCH" };
        }
      } catch {
        return { ok: false, reason: "INVALID_REFERER" };
      }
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
