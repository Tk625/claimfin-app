-- ========================================
-- SUPABASE SQL SETUP INSTRUCTIONS
-- ========================================
-- Run this SQL in your Supabase SQL Editor
-- ========================================

-- 1. CREATE CASES TABLE
CREATE TABLE cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id TEXT UNIQUE NOT NULL,
  policy_holder_phone TEXT NOT NULL,
  is_patient_policy_holder BOOLEAN,
  required_documents JSONB,
  status TEXT DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create index for faster lookups by case_id
CREATE INDEX idx_cases_case_id ON cases(case_id);
-- Create index for faster lookups by phone
CREATE INDEX idx_cases_phone ON cases(policy_holder_phone);

-- 2. CREATE UPLOADS TABLE
CREATE TABLE uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id TEXT NOT NULL,
  doc_key TEXT NOT NULL,
  file_name TEXT,
  file_url TEXT,
  uploaded_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT fk_case_id FOREIGN KEY (case_id) REFERENCES cases(case_id) ON DELETE CASCADE
);

-- Create index for faster lookups by case_id
CREATE INDEX idx_uploads_case_id ON uploads(case_id);

-- 3. CREATE STORAGE BUCKET FOR DOCUMENTS
-- Note: This must be done via the Supabase Dashboard:
-- 1. Go to Storage in the left sidebar
-- 2. Click "New Bucket"
-- 3. Name it: "documents"
-- 4. Uncheck "Private bucket" to make it public (for MVP)
-- 5. Click "Create bucket"
-- 6. After creation, click on the bucket and verify Public access is enabled

-- 4. ENABLE ROW LEVEL SECURITY (Optional - for production)
-- For MVP with public read access, you can leave this as is.
-- In production, implement RLS policies to restrict access:
/*
ALTER TABLE cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE uploads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cases are readable by policy holder phone" ON cases
  FOR SELECT USING (true);

CREATE POLICY "Uploads are readable by case_id" ON uploads
  FOR SELECT USING (true);
*/

-- ========================================
-- After running SQL above and creating bucket:
-- ========================================
-- 1. Copy your SUPABASE_URL from Settings > API
-- 2. Copy your SUPABASE_ANON_KEY from Settings > API
-- 3. Update lib/supabase.ts with these credentials
-- 4. All Supabase operations are now ready to use
-- ========================================
