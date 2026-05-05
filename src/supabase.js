import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://zzkdsnrqhvcnntgtrpbk.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp6a2RzbnJxaHZjbm50Z3RycGJrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc5NjU1MDAsImV4cCI6MjA5MzU0MTUwMH0.midCyGmfK8HSimGjzZbwqE5OJFJ0pNVDtUmvpKvUuTs'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
