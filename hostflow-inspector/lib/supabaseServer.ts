import { createClient } from '@supabase/supabase-js';

export function supabaseServer(serviceRole = false) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = serviceRole
    ? process.env.SUPABASE_SERVICE_ROLE_KEY!
    : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
