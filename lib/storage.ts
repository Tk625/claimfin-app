import { DOCUMENT_KEYS, type DocumentKey } from './constants';
import { supabase } from './supabase';

const CASES_KEY = 'claimfin_cases';
const UPLOADS_KEY = 'claimfin_uploads';
const SESSION_KEY = 'claimfin_session';

type CaseStatus = 'open' | 'submitted';

export interface CaseItem {
  caseId: string;
  policyHolderPhone: string;
  isPatientPolicyHolder: boolean;
  requiredDocuments: Record<DocumentKey, boolean>;
  createdAt: string;
  status: CaseStatus;
}

export interface UploadEntry {
  fileName: string;
  uploadedAt: string;
  fileDataUrl: string;
}

export type CaseUploads = Record<string, UploadEntry>;
export type UploadStore = Record<string, CaseUploads>;

export interface SessionData {
  agentLoggedIn: boolean;
  patientCaseId: string | null;
  patientPhone: string | null;
}

const defaultSession: SessionData = {
  agentLoggedIn: false,
  patientCaseId: null,
  patientPhone: null,
};

function isClient() {
  return typeof window !== 'undefined';
}

function readStorage<T>(key: string, fallback: T): T {
  if (!isClient()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  if (!isClient()) return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function generateCaseId(): string {
  return `CASE-${Date.now().toString().slice(-6)}`;
}

export function getCases(): Record<string, CaseItem> {
  return readStorage<Record<string, CaseItem>>(CASES_KEY, {});
}

export function saveCase(caseItem: CaseItem) {
  const cases = getCases();
  cases[caseItem.caseId] = caseItem;
  writeStorage(CASES_KEY, cases);
}

export function createCase(data: Omit<CaseItem, 'caseId' | 'createdAt' | 'status'>): CaseItem {
  const caseId = generateCaseId();
  return {
    ...data,
    caseId,
    createdAt: new Date().toISOString(),
    status: 'open',
  };
}

export function getCaseByPhone(phone: string): CaseItem | null {
  const cases = getCases();
  const normalized = phone.trim();
  const found = Object.values(cases).find(
    (caseItem) => caseItem.policyHolderPhone === normalized
  );
  return found ?? null;
}

export function getUploads(caseId: string): CaseUploads {
  const uploads = readStorage<UploadStore>(UPLOADS_KEY, {});
  return uploads[caseId] ?? {};
}

export function saveUpload(caseId: string, docKey: string, fileData: UploadEntry) {
  const uploads = readStorage<UploadStore>(UPLOADS_KEY, {});
  const caseUploads = uploads[caseId] ?? {};
  uploads[caseId] = {
    ...caseUploads,
    [docKey]: fileData,
  };
  writeStorage(UPLOADS_KEY, uploads);
}

export function getSession(): SessionData {
  return readStorage<SessionData>(SESSION_KEY, defaultSession);
}

export function saveSession(data: SessionData) {
  writeStorage(SESSION_KEY, data);
}

export function clearSession() {
  if (!isClient()) return;
  window.localStorage.removeItem(SESSION_KEY);
}

// ========================================
// SUPABASE FUNCTIONS
// ========================================

/**
 * Save a case to Supabase
 * Wrapped in try/catch - falls back gracefully if Supabase is unavailable
 */
export async function saveCaseToSupabase(caseItem: CaseItem): Promise<void> {
  if (!isClient()) return;
  try {
    const payload = {
      case_id: caseItem.caseId,
      policy_holder_phone: caseItem.policyHolderPhone,
      is_patient_policy_holder: caseItem.isPatientPolicyHolder,
      required_documents: caseItem.requiredDocuments,
      status: caseItem.status,
      created_at: caseItem.createdAt,
    };
    console.log('[Supabase] Inserting case with payload:', payload);
    
    const { data, error } = await supabase
      .from('cases')
      .insert([payload]);
    
    if (error) {
      console.error('[Supabase] Case insert ERROR:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
    } else {
      console.log('[Supabase] Case inserted successfully:', data);
    }
  } catch (err) {
    console.error('[Supabase] Case save exception:', err);
  }
}

/**
 * Get a case from Supabase by policy holder phone
 * Returns null if not found or Supabase is unavailable
 */
export async function getCaseByPhoneFromSupabase(phone: string): Promise<CaseItem | null> {
  if (!isClient()) return null;
  try {
    const normalized = phone.trim();
    console.log('[Supabase] Fetching case by phone:', normalized);
    
    const { data, error } = await supabase
      .from('cases')
      .select('*')
      .eq('policy_holder_phone', normalized)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        console.log('[Supabase] No case found for phone:', normalized);
        return null;
      }
      console.error('[Supabase] Case fetch ERROR:', {
        code: error.code,
        message: error.message,
        details: error.details,
      });
      return null;
    }

    if (data) {
      console.log('[Supabase] Case fetched successfully:', data);
      return {
        caseId: data.case_id,
        policyHolderPhone: data.policy_holder_phone,
        isPatientPolicyHolder: data.is_patient_policy_holder,
        requiredDocuments: data.required_documents,
        createdAt: data.created_at,
        status: data.status,
      };
    }
    return null;
  } catch (err) {
    console.error('[Supabase] Case fetch exception:', err);
    return null;
  }
}

/**
 * Upload a file to Supabase and save upload record
 * Returns the public file URL
 * Wrapped in try/catch - returns null if Supabase upload fails (localStorage still works)
 */
export async function uploadFileToSupabase(
  caseId: string,
  docKey: string,
  file: File
): Promise<string | null> {
  if (!isClient()) return null;
  try {
    // Generate unique file path: cases/{caseId}/{docKey}/{timestamp}-{filename}
    const timestamp = Date.now();
    const filePath = `cases/${caseId}/${docKey}/${timestamp}-${file.name}`;
    console.log('[Supabase Upload] Uploading file:', { filePath, fileSize: file.size, fileType: file.type });

    // Upload file to storage bucket
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('documents')
      .upload(filePath, file);

    if (uploadError) {
      console.error('[Supabase Upload] File upload ERROR:', {
        message: uploadError.message,
        statusCode: uploadError.statusCode,
      });
      return null;
    }

    console.log('[Supabase Upload] File uploaded successfully:', uploadData);

    // Get public URL for the uploaded file
    const { data: urlData, error: urlError } = supabase.storage
      .from('documents')
      .getPublicUrl(filePath);

    if (urlError) {
      console.error('[Supabase Upload] Public URL generation ERROR:', {
        code: urlError.code,
        message: urlError.message,
        details: urlError.details,
      });
    }

    const fileUrl = urlData?.publicUrl;
    console.log('[Supabase Upload] Generated public URL:', fileUrl);

    // Save upload record to database
    if (!fileUrl) {
      console.error('[Supabase Upload] No public URL returned for uploaded file:', {
        filePath,
        caseId,
        docKey,
      });
      return null;
    }

    const uploadPayload = {
      case_id: caseId,
      doc_key: docKey,
      file_name: file.name,
      file_url: fileUrl,
    };
    console.log('[Supabase Upload] Saving upload record:', uploadPayload);
    
    const { data: dbData, error: dbError } = await supabase
      .from('uploads')
      .insert([uploadPayload]);

    if (dbError) {
      console.error('[Supabase Upload] Upload record insert ERROR:', {
        code: dbError.code,
        message: dbError.message,
        details: dbError.details,
      });
      // Return URL even if record save failed - file is already uploaded
    } else {
      console.log('[Supabase Upload] Upload record saved successfully:', dbData);
    }

    return fileUrl || null;
  } catch (err) {
    console.error('[Supabase] File upload exception:', err);
    return null;
  }
}

/**
 * Get all uploads for a case from Supabase
 * Returns empty record if Supabase is unavailable
 */
export async function getUploadsFromSupabase(caseId: string): Promise<CaseUploads> {
  if (!isClient()) return {};
  try {
    console.log('[Supabase] Fetching uploads for case:', caseId);
    
    const { data, error } = await supabase
      .from('uploads')
      .select('*')
      .eq('case_id', caseId);

    if (error) {
      console.error('[Supabase] Uploads fetch ERROR:', {
        code: error.code,
        message: error.message,
        details: error.details,
      });
      return {};
    }

    console.log('[Supabase] Uploads fetched:', data);

    if (!data || data.length === 0) {
      console.log('[Supabase] No uploads found for case:', caseId);
      return {};
    }

    // Convert Supabase data to CaseUploads format
    const result: CaseUploads = {};
    data.forEach((upload) => {
      result[upload.doc_key] = {
        fileName: upload.file_name,
        uploadedAt: upload.uploaded_at,
        fileDataUrl: upload.file_url || '', // Store URL in fileDataUrl for now
      };
    });

    return result;
  } catch (err) {
    console.error('[Supabase] Uploads fetch exception:', err);
    return {};
  }
}
