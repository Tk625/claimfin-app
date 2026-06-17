import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://gvwwlzjgxrucnyxwxlqx.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2d3dsempneHJ1Y255eHd4bHF4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzUyNzA0MjcsImV4cCI6MjA1MDg0NjQyN30.OEwPK11NZiz9OCCNX67oew_6_v3R0X_wvDtYoY1-xQ0'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
