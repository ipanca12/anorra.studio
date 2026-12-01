import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY belum diisi di .env.local"
  );
}

// Satu client untuk Server Component maupun Client Component.
// Keamanan data dijaga oleh Row Level Security (lihat schema.sql), bukan oleh key ini.
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
