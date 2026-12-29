import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  "https://cqcrrwnldhtxzemouasc.supabase.co";
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_dp2b5ROmwKpv2zF9F9NxpA_564rBeyd";

export const supabase: SupabaseClient = createClient(
  supabaseUrl,
  supabasePublishableKey,
);

