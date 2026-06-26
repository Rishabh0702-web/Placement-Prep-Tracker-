import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// Guard: only create client if env vars are present
function isConfigured() {
  return supabaseUrl && supabaseUrl.startsWith('http') && supabaseAnonKey
}

export function createClient() {
  if (!isConfigured()) {
    // Return a mock client that throws helpful errors in dev
    if (typeof window !== 'undefined') {
      console.warn('Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local')
    }
    // Return a no-op proxy during build time
    return createNullClient()
  }
  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}

// Minimal null client to prevent crashes during SSG build
function createNullClient() {
  const noop = () => Promise.resolve({ data: null, error: new Error('Supabase not configured') })
  const noopObj = { then: () => noopObj, select: () => noopObj, insert: () => noopObj, update: () => noopObj, delete: () => noopObj, eq: () => noopObj, order: () => noopObj, limit: () => noopObj, single: () => noop(), upsert: () => noop() }
  return {
    auth: {
      getUser: () => Promise.resolve({ data: { user: null }, error: null }),
      signInWithPassword: noop,
      signUp: noop,
      signOut: noop,
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
    from: () => noopObj,
    channel: () => ({
      on: () => ({ on: () => ({ subscribe: () => {} }) }),
      subscribe: () => {},
    }),
    removeChannel: () => {},
  }
}

// Singleton for client components
let clientInstance = null
export function getSupabaseClient() {
  if (!clientInstance) {
    clientInstance = createClient()
  }
  return clientInstance
}
