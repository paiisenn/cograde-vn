/**
 * Supabase environment sanitization & configuration checks
 * Supports both modern `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (sb_publishable_...)
 * and legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
 */

const PLACEHOLDER_MARKERS = [
  "your-project-ref",
  "your-supabase",
  "placeholder",
  "example.com",
  "changeme",
];

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const normalized = value.trim().toLowerCase();
  if (normalized.length < 12) return true;
  return PLACEHOLDER_MARKERS.some((marker) => normalized.includes(marker));
}

export function getSanitizedSupabaseUrl(
  rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
): string {
  if (!rawUrl) return "";
  let cleaned = rawUrl.trim();
  cleaned = cleaned.replace(/\/rest\/v1\/?$/i, "");
  cleaned = cleaned.replace(/\/+$/, "");
  return cleaned;
}

export function getSupabasePublicKey(
  publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
): string {
  if (!isPlaceholder(publishableKey)) {
    return publishableKey!.trim();
  }
  if (!isPlaceholder(anonKey)) {
    return anonKey!.trim();
  }
  return "";
}

export function getSupabaseSecretKey(
  serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY,
  secretKey = process.env.SUPABASE_SECRET_KEY
): string {
  if (!isPlaceholder(secretKey)) {
    return secretKey!.trim();
  }
  if (!isPlaceholder(serviceRoleKey)) {
    return serviceRoleKey!.trim();
  }
  return "";
}

export function isSupabaseConfigured(
  rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL,
  publicKey?: string
): boolean {
  const url = getSanitizedSupabaseUrl(rawUrl);
  const resolvedKey =
    publicKey !== undefined
      ? isPlaceholder(publicKey)
        ? ""
        : publicKey.trim()
      : getSupabasePublicKey();

  if (isPlaceholder(url) || !resolvedKey) {
    return false;
  }

  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" ||
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1"
    );
  } catch {
    return false;
  }
}

export function isSupabaseAdminConfigured(
  rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL,
  serviceRoleKey?: string
): boolean {
  const url = getSanitizedSupabaseUrl(rawUrl);
  const resolvedKey =
    serviceRoleKey !== undefined
      ? isPlaceholder(serviceRoleKey)
        ? ""
        : serviceRoleKey.trim()
      : getSupabaseSecretKey();

  if (isPlaceholder(url) || !resolvedKey) {
    return false;
  }

  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" ||
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1"
    );
  } catch {
    return false;
  }
}
