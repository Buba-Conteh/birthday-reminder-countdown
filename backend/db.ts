import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabase: SupabaseClient | null = null;

function checkEnvVars() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  
  if (!url || !key) {
    const missing = [];
    if (!url) missing.push('EXPO_PUBLIC_SUPABASE_URL');
    if (!key) missing.push('EXPO_PUBLIC_SUPABASE_ANON_KEY');
    
    const message = `Supabase configuration missing: ${missing.join(', ')}. Please ensure these are set in your environment variables.`;
    console.error(message);
    throw new Error(message);
  }
  return { url, key };
}

export function getSupabase(): SupabaseClient {
  if (supabase) return supabase;

  const { url, key } = checkEnvVars();

  supabase = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return supabase;
}

export async function initDatabase() {
  try {
    const supabase = getSupabase();
    // Simple check to verify connection and table existence
    const { error } = await supabase.from('users').select('id').limit(1);
    
    if (error) {
      console.warn('[Supabase] Warning: Could not query "users" table. Check if tables exist and RLS policies are set.', error.message);
    } else {
      console.log('[Supabase] Database connection verified');
    }
  } catch (error: any) {
    console.error('[Supabase] Failed to initialize:', error.message);
  }
}
