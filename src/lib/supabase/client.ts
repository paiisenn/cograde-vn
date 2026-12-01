import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getSanitizedSupabaseUrl,
  getSupabasePublicKey,
  isSupabaseConfigured,
} from "@/lib/supabase/config-check";

let browserClient: SupabaseClient | null = null;

export function createClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!browserClient) {
    browserClient = createBrowserClient(
      getSanitizedSupabaseUrl(),
      getSupabasePublicKey()
    );
  }

  return browserClient;
}
