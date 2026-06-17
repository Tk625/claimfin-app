"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { DOCUMENT_KEYS, type DocumentKey } from '@/lib/constants';
import { getSession, generateCaseId, saveCase, saveCaseToSupabase, type CaseItem } from '@/lib/storage';

export default function AgentCreateCasePage() {
  const router = useRouter();
  const [caseId] = useState(() => generateCaseId());
  const [phone, setPhone] = useState('');
  const [isPatientPolicyHolder, setIsPatientPolicyHolder] = useState<boolean | null>(null);
  const [requiredDocs, setRequiredDocs] = useState<Record<DocumentKey, boolean>>(
    DOCUMENT_KEYS.reduce((acc, item) => ({ ...acc, [item.key]: true }), {} as Record<DocumentKey, boolean>)
  );
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const session = getSession();
    if (!session.agentLoggedIn) {
      router.replace('/agent/login');
      return;
    }
    setReady(true);
  }, [router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!phone.trim()) {
      setError('Policy holder phone number is required.');
      return;
    }
    if (isPatientPolicyHolder === null) {
      setError('Please select whether the patient is the policy holder.');
      return;
    }

    const caseItem: CaseItem = {
      caseId,
      policyHolderPhone: phone.trim(),
      isPatientPolicyHolder,
      requiredDocuments: requiredDocs,
      createdAt: new Date().toISOString(),
      status: 'open',
    };

    saveCase(caseItem);
    // Also save to Supabase (falls back gracefully if unavailable)
    await saveCaseToSupabase(caseItem);
    toast('Case created successfully.', 'success');

    window.setTimeout(() => {
      router.push('/agent/dashboard');
    }, 1200);
  };

  if (!ready) {
    return null;
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.36em] text-slate-500">Agent Portal</p>
              <CardTitle className="mt-2 text-3xl">Create New Case</CardTitle>
            </div>
            <Link href="/agent/dashboard">
              <Button variant="secondary">Back to Dashboard</Button>
            </Link>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-sm text-slate-500">Case ID</span>
            <Badge className="text-base font-semibold">{caseId}</Badge>
          </div>
        </div>

        <form className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft" onSubmit={handleSubmit}>
          <div>
            <Label htmlFor="policy-phone">Policy Holder Phone Number</Label>
            <Input
              id="policy-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+91XXXXXXXXXX"
            />
          </div>

          <div className="space-y-3">
            <Label>Is the patient the policy holder?</Label>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { value: true, label: 'Yes' },
                { value: false, label: 'No' },
              ].map((option) => (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => setIsPatientPolicyHolder(option.value)}
                  className={cn(
                    'rounded-2xl border px-4 py-3 text-sm font-medium transition',
                    isPatientPolicyHolder === option.value
                      ? 'border-amber-500 bg-amber-100 text-amber-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-lg font-semibold text-slate-950">Select documents required from patient</p>
                <p className="text-sm text-slate-600">Uncheck documents that are NOT required</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {DOCUMENT_KEYS.map((doc) => (
                <label key={doc.key} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <Checkbox
                    checked={requiredDocs[doc.key]}
                    onChange={(event) =>
                      setRequiredDocs((prev) => ({ ...prev, [doc.key]: event.target.checked }))
                    }
                  />
                  <span className="text-sm text-slate-700">{doc.label}</span>
                </label>
              ))}
            </div>
          </div>

          {error ? <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</div> : null}

          <Button type="submit" className="w-full bg-amber-500 text-white hover:bg-amber-600">
            Update on Patient Side
          </Button>
        </form>
      </div>
    </main>
  );
}
