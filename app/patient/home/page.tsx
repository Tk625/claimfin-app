"use client";

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { AlertDialog } from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/toaster';
import { DOCUMENT_KEYS } from '@/lib/constants';
import { clearSession, getCases, getSession, getUploads, saveCase, saveSession, saveUpload, uploadFileToSupabase, type CaseItem, type SessionData, type UploadEntry } from '@/lib/storage';

const KYC_FIELDS_PATIENT = [
  { key: 'aadhaarPatient', label: 'Aadhaar Card of Patient' },
  { key: 'panPatient', label: 'PAN Card of Patient' },
];

const KYC_FIELDS_CONTACT = [
  { key: 'aadhaarPatient', label: 'Aadhaar Card of Patient' },
  { key: 'panPatient', label: 'PAN Card of Patient' },
  { key: 'aadhaarContact', label: 'Aadhaar Card of Caller/Contact Person' },
  { key: 'panContact', label: 'PAN Card of Caller/Contact Person' },
];

export default function PatientHomePage() {
  const router = useRouter();
  const [session, setSession] = useState<SessionData | null>(null);
  const [caseItem, setCaseItem] = useState<CaseItem | null>(null);
  const [uploads, setUploads] = useState<Record<string, UploadEntry>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const currentSession = getSession();
    if (!currentSession.patientCaseId || !currentSession.patientPhone) {
      router.replace('/patient/login');
      return;
    }

    const cases = getCases();
    const foundCase = cases[currentSession.patientCaseId];
    if (!foundCase) {
      router.replace('/patient/login');
      return;
    }

    setSession(currentSession);
    setCaseItem(foundCase);
    setUploads(getUploads(currentSession.patientCaseId));
  }, [router]);

  const requiredDocuments = useMemo(() => {
    if (!caseItem) return [];
    return DOCUMENT_KEYS.filter((doc) => caseItem.requiredDocuments[doc.key]);
  }, [caseItem]);

  const uploadedCount = requiredDocuments.filter((doc) => uploads[doc.key]).length;
  const totalRequired = requiredDocuments.length;
  const progressColor = uploadedCount === totalRequired ? 'bg-emerald-500' : 'bg-sky-500';

  const kycFields = useMemo(() => {
    if (!caseItem) return [];
    return caseItem.isPatientPolicyHolder ? KYC_FIELDS_PATIENT : KYC_FIELDS_CONTACT;
  }, [caseItem]);

  const handleLogout = () => {
    clearSession();
    router.push('/');
  };

  const setUpload = async (docKey: string, file?: File) => {
    if (!caseItem?.caseId || !file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast('Please upload files smaller than 10MB.', 'destructive');
      return;
    }

    console.log('[Supabase Upload] Home page upload handler triggered:', {
      caseId: caseItem.caseId,
      docKey,
      file: { name: file.name, size: file.size, type: file.type },
    });

    const fileDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Unable to read file'));
      reader.readAsDataURL(file);
    });

    saveUpload(caseItem.caseId, docKey, {
      fileName: file.name,
      uploadedAt: new Date().toISOString(),
      fileDataUrl,
    });

    setUploads(getUploads(caseItem.caseId));

    const supabaseUrl = await uploadFileToSupabase(caseItem.caseId, docKey, file);
    if (!supabaseUrl) {
      console.error('[Supabase Upload] Failed to upload file to Supabase from home page, falling back to localStorage only.', {
        caseId: caseItem.caseId,
        docKey,
        fileName: file.name,
      });
    }

    toast('Document uploaded successfully.', 'success');
  };

  const handleSaveProgress = () => {
    if (session) {
      saveSession(session);
      toast('Progress saved.', 'success');
    }
  };

  const handleSubmit = () => {
    if (!caseItem) return;
    setConfirmOpen(true);
  };

  const handleConfirmSubmit = () => {
    if (!caseItem) return;

    saveCase({ ...caseItem, status: 'submitted' });
    setCaseItem({ ...caseItem, status: 'submitted' });
    setConfirmOpen(false);
    toast('Case submitted successfully.', 'success');
  };

  if (!caseItem || !session) {
    return null;
  }

  const submitted = caseItem.status === 'submitted';

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/patient/home" className="rounded-full border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900">
              Home
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.open('https://wa.me/919217984650', '_blank')}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Help
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1.5fr_0.7fr]">
        <div className="space-y-6">
          <Card className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-soft">
            <CardHeader>
              <CardTitle>{submitted ? 'Submission Complete' : 'Upload Progress'}</CardTitle>
              <CardDescription>
                {submitted
                  ? 'Your documents have been submitted for review. We will contact you shortly.'
                  : 'Track the documents you’ve already uploaded.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-medium text-slate-700">{uploadedCount} of {totalRequired} documents uploaded</p>
                <Badge variant={uploadedCount === totalRequired ? 'success' : 'default'}>
                  {uploadedCount === totalRequired ? 'Complete' : 'In progress'}
                </Badge>
              </div>
              <Progress value={uploadedCount} max={totalRequired} indicatorClassName={progressColor} />
              {submitted ? (
                <div className="rounded-3xl bg-emerald-50 p-4 text-sm text-emerald-800">
                  Your case has been submitted. Our team will review it and reach out if anything is missing.
                </div>
              ) : null}
            </CardContent>
          </Card>
          {!submitted && uploadedCount === 0 ? (
            <Card className="rounded-[2rem] border-dashed border-slate-300 bg-slate-50 p-6 text-center shadow-soft">
              <CardTitle className="text-lg">Nothing uploaded yet</CardTitle>
              <CardDescription>
                Start the upload flow to share the documents your agent requested. You can save progress anytime.
              </CardDescription>
              <div className="mt-6">
                <Button onClick={() => router.push('/patient/upload/start')} className="bg-sky-600 text-white hover:bg-sky-700">
                  Start Uploading Documents
                </Button>
              </div>
            </Card>
          ) : null}

          <Card className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-soft">
            <CardHeader>
              <CardTitle>Required Documents</CardTitle>
              <CardDescription>Upload only the documents your agent has requested.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {requiredDocuments.map((doc) => {
                const uploaded = uploads[doc.key];
                return (
                  <div key={doc.key} className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-base font-semibold text-slate-950">{doc.label}</p>
                      {uploaded ? (
                        <p className="mt-1 text-sm text-slate-600">{uploaded.fileName}</p>
                      ) : (
                        <p className="mt-1 text-sm text-slate-600">Pending upload</p>
                      )}
                    </div>
                    <div className="flex flex-col items-start gap-3 sm:items-end">
                      <Badge variant={uploaded ? 'success' : 'warning'}>{uploaded ? 'Uploaded' : 'Pending'}</Badge>
                      {uploaded ? (
                        <div className="flex items-center gap-2 text-sm text-emerald-700">
                          <span>✓</span>
                          <span>{uploaded.fileName}</span>
                        </div>
                      ) : (
                        <label className="inline-flex cursor-pointer items-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 shadow-sm transition hover:bg-slate-50">
                          Upload
                          <input
                            type="file"
                            accept="image/png,image/jpeg,application/pdf"
                            className="sr-only"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              setUpload(doc.key, file ?? undefined);
                              event.target.value = '';
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-soft">
            <CardHeader>
              <CardTitle>KYC Documents</CardTitle>
              <CardDescription>
                Upload the required identity documents for the patient and caller if applicable.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {kycFields.map((field) => {
                const uploaded = uploads[field.key];
                return (
                  <div key={field.key} className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-base font-semibold text-slate-950">{field.label}</p>
                      {uploaded ? (
                        <p className="mt-1 text-sm text-slate-600">{uploaded.fileName}</p>
                      ) : (
                        <p className="mt-1 text-sm text-slate-600">Upload required identity document</p>
                      )}
                    </div>
                    <div className="flex flex-col items-start gap-3 sm:items-end">
                      {uploaded ? (
                        <Badge variant="success">Uploaded</Badge>
                      ) : (
                        <Badge variant="warning">Pending</Badge>
                      )}
                      {uploaded ? (
                        <div className="flex items-center gap-2 text-sm text-emerald-700">
                          <span>✓</span>
                          <span>{uploaded.fileName}</span>
                        </div>
                      ) : (
                        <label className="inline-flex cursor-pointer items-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 shadow-sm transition hover:bg-slate-50">
                          Upload
                          <input
                            type="file"
                            accept="image/png,image/jpeg,application/pdf"
                            className="sr-only"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              setUpload(field.key, file ?? undefined);
                              event.target.value = '';
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-soft sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-950">Ready to continue?</h2>
              <p className="mt-2 text-sm text-slate-600">Proceed to the uploading flow for final submission.</p>
            </div>
            <Button onClick={() => router.push('/patient/upload/start')} className="w-full sm:w-auto">
              Start Uploading Your Documents
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          <Card className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-soft">
            <CardHeader>
              <CardTitle>Case details</CardTitle>
              <CardDescription>Quick info about your policy and claim.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-slate-500">Case No</span>
                  <Badge variant="default">{caseItem.caseId}</Badge>
                </div>
                <div className="text-sm text-slate-700">Patient Name: <span className="font-medium text-slate-950">Patient</span></div>
                <div className="text-sm text-slate-700">Phone: <span className="font-medium text-slate-950">{session.patientPhone}</span></div>
              </div>
              <div className="grid gap-3">
                <Button onClick={handleSaveProgress} variant="secondary">
                  Save Progress
                </Button>
                <Button onClick={handleSubmit} className="bg-sky-600 text-white hover:bg-sky-700">
                  Submit
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <AlertDialog
        open={confirmOpen}
        title="Submit documents for review"
        description="Are you sure you want to submit all uploaded documents? Once submitted, our team will review them and get back to you."
        confirmText="Submit"
        cancelText="Cancel"
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSubmit}
      />
    </main>
  );
}
