"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/components/ui/toaster';
import { DOCUMENT_KEYS } from '@/lib/constants';
import { getCases, getSession, getUploads, saveSession, saveUpload, uploadFileToSupabase, type CaseItem, type SessionData, type UploadEntry } from '@/lib/storage';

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

type UploadStep = {
  key: string;
  label: string;
};

const ACCEPTED_TYPES = 'image/png,image/jpeg,application/pdf';

export default function PatientUploadStepPage() {
  const params = useParams();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [session, setSession] = useState<SessionData | null>(null);
  const [caseItem, setCaseItem] = useState<CaseItem | null>(null);
  const [uploads, setUploads] = useState<Record<string, UploadEntry>>({});
  const [ready, setReady] = useState(false);
  const { toast } = useToast();

  const stepParam = typeof params.step === 'string' ? Number(params.step) : NaN;

  const steps = useMemo<UploadStep[]>(() => {
    if (!caseItem) return [];
    const requiredDocs = DOCUMENT_KEYS.filter((doc) => caseItem.requiredDocuments[doc.key]).map((doc) => ({ key: doc.key, label: `Upload ${doc.label}` }));
    const kycFields = caseItem.isPatientPolicyHolder ? KYC_FIELDS_PATIENT : KYC_FIELDS_CONTACT;
    return [...requiredDocs, ...kycFields];
  }, [caseItem]);

  const totalSteps = steps.length;
  const stepIndex = Number.isInteger(stepParam) ? stepParam - 1 : -1;
  const currentStep = steps[stepIndex] ?? null;
  const uploadedCount = useMemo(() => {
    return Object.values(uploads).filter((upload) => upload.fileDataUrl).length;
  }, [uploads]);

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
    setReady(true);
  }, [router]);

  useEffect(() => {
    if (!ready || !caseItem) return;
    if (!Number.isInteger(stepParam) || stepParam < 1) {
      router.replace('/patient/upload/1');
      return;
    }
    if (stepParam > totalSteps + 1) {
      router.replace('/patient/upload/1');
    }
  }, [caseItem, ready, router, stepParam, totalSteps]);

  const currentUpload = currentStep ? uploads[currentStep.key] : undefined;
  const isUploaded = !!currentUpload?.fileDataUrl;
  const isSkipped = !!currentUpload && !currentUpload.fileDataUrl;
  const stepDone = isUploaded || isSkipped;
  const progressColor = uploadedCount === totalSteps ? 'bg-emerald-500' : 'bg-sky-500';

  const handleBack = () => {
    if (stepParam <= 1) {
      router.push('/patient/home');
      return;
    }
    router.push(`/patient/upload/${stepParam - 1}`);
  };

  const handleHome = () => {
    if (!session) return;
    const confirmed = window.confirm('Progress will be saved. Continue to Home?');
    if (!confirmed) return;
    saveSession(session);
    router.push('/patient/home');
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !currentStep || !caseItem) return;
    if (!['image/png', 'image/jpeg', 'application/pdf'].includes(file.type)) {
      toast('Only JPG, PNG, or PDF files are accepted.', 'destructive');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast('Please upload files smaller than 10MB.', 'destructive');
      return;
    }

    console.log('[Supabase Upload] Starting upload handler:', {
      caseId: caseItem.caseId,
      docKey: currentStep.key,
      file: { name: file.name, size: file.size, type: file.type },
    });

    const fileDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Unable to read file'));
      reader.readAsDataURL(file);
    });

    saveUpload(caseItem.caseId, currentStep.key, {
      fileName: file.name,
      uploadedAt: new Date().toISOString(),
      fileDataUrl,
    });

    const updated = getUploads(caseItem.caseId);
    setUploads(updated);
    
    const supabaseUrl = await uploadFileToSupabase(caseItem.caseId, currentStep.key, file);
    if (!supabaseUrl) {
      console.error('[Supabase Upload] Failed to upload file to Supabase, falling back to localStorage only.', {
        caseId: caseItem.caseId,
        docKey: currentStep.key,
        fileName: file.name,
      });
    }

    toast('File uploaded successfully.', 'success');
    event.target.value = '';
  };

  const handleSkip = () => {
    if (!currentStep || !caseItem) return;
    saveUpload(caseItem.caseId, currentStep.key, {
      fileName: 'SKIPPED',
      uploadedAt: new Date().toISOString(),
      fileDataUrl: '',
    });
    setUploads(getUploads(caseItem.caseId));
    const nextStep = Math.min(stepParam + 1, totalSteps + 1);
    router.push(`/patient/upload/${nextStep}`);
  };

  const handleNext = () => {
    if (!stepDone) return;
    const nextStep = Math.min(stepParam + 1, totalSteps + 1);
    router.push(`/patient/upload/${nextStep}`);
  };

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-10 shadow-soft">Loading...</div>
      </main>
    );
  }

  if (!caseItem) {
    return null;
  }

  if (stepParam === totalSteps + 1) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8">
        <div className="mx-auto w-full max-w-3xl rounded-[2rem] border border-slate-200 bg-white p-10 shadow-soft">
          <CardHeader>
            <CardTitle>All done!</CardTitle>
            <CardDescription>Review your uploads on the Home page.</CardDescription>
          </CardHeader>
          <CardContent className="mt-6 space-y-4">
            <p className="text-slate-600">You have completed the upload flow. Head back to your dashboard and verify your documents.</p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button onClick={() => router.push('/patient/home')} className="w-full sm:w-auto">
                Go to Home
              </Button>
              <Button variant="secondary" onClick={handleHome} className="w-full sm:w-auto">
                Save Progress and Home
              </Button>
            </div>
          </CardContent>
        </div>
      </main>
    );
  }

  if (!currentStep) {
    return null;
  }

  const isImage = currentUpload?.fileDataUrl?.startsWith('data:image/');

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => window.open('https://wa.me/919217984650', '_blank')}
              className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Help
            </button>
          </div>
          <Link
            href="/patient/home"
            onClick={(event) => {
              event.preventDefault();
              handleHome();
            }}
            className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Home
          </Link>
        </div>

        <Card className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
          <CardHeader>
            <CardTitle>Step {stepParam} of {totalSteps}</CardTitle>
            <CardDescription>Follow the steps to upload your documents.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-2">
              {[...Array(totalSteps)].map((_, index) => (
                <span
                  key={index}
                  className={`h-2.5 w-2.5 rounded-full ${index <= stepIndex ? 'bg-slate-900' : 'bg-slate-300'}`}
                />
              ))}
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-slate-950">{currentStep.label}</h2>
              <p className="mt-2 text-sm text-slate-600">Upload one file for this step. You can come back later and continue.</p>
            </div>
            <div className="rounded-[2rem] border-2 border-dashed border-slate-300 bg-slate-50 p-10 text-center">
              {currentUpload ? (
                <div className="space-y-4">
                  <div className="text-left">
                    <p className="text-sm text-slate-500">Selected file</p>
                    <p className="mt-2 text-lg font-medium text-slate-950">{currentUpload.fileName === 'SKIPPED' ? 'Skipped' : currentUpload.fileName}</p>
                  </div>
                  {isSkipped ? (
                    <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-3xl border border-slate-200 bg-white text-slate-600">
                      Skipped this step
                    </div>
                  ) : isImage ? (
                    <img src={currentUpload.fileDataUrl} alt={currentUpload.fileName} className="mx-auto max-h-64 rounded-3xl object-contain" />
                  ) : (
                    <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-3xl border border-slate-200 bg-white text-slate-600">
                      PDF file selected
                    </div>
                  )}
                  <div className="flex items-center justify-center gap-2">
                    {isSkipped ? (
                      <Badge variant="default">Skipped</Badge>
                    ) : (
                      <Badge variant="success">Uploaded ✓</Badge>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-500">
                    +
                  </div>
                  <p className="mt-4 text-sm text-slate-600">Drag & drop or choose a file to upload.</p>
                  <p className="mt-1 text-xs text-slate-400">Accepted: JPG, PNG, PDF</p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_TYPES}
                className="sr-only"
                onChange={handleFileChange}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr] lg:grid-cols-[1fr_1fr_1fr]">
              <Button variant="secondary" onClick={handleBack}>Back</Button>
              <Button variant="outline" onClick={handleSkip}>Skip</Button>
              <Button onClick={handleUploadClick} className="bg-amber-500 text-white hover:bg-amber-600">Upload</Button>
            </div>
            <div className="flex justify-end">
              <Button onClick={handleNext} disabled={!stepDone} className="bg-sky-600 text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300">
                Next
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
