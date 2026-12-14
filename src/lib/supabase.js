// One shared Supabase client for the whole app.
// The URL and anon key come from environment variables (see .env.example).
// The anon key is safe to ship in the browser: Row Level Security in
// supabase/schema.sql makes sure each user can only see their own rows.
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isConfigured = Boolean(url && anonKey)

export const supabase = isConfigured ? createClient(url, anonKey) : null
