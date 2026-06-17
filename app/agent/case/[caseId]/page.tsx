"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getCases, getSession, type CaseItem } from '@/lib/storage';

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

export default function AgentCaseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [caseItem, setCaseItem] = useState<CaseItem | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const session = getSession();
    if (!session.agentLoggedIn) {
      router.replace('/agent/login');
      return;
    }

    const caseId = params.caseId as string;
    const cases = getCases();
    setCaseItem(cases[caseId] ?? null);
    setReady(true);
  }, [params.caseId, router]);

  if (!ready) {
    return null;
  }

  if (!caseItem) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8">
        <div className="mx-auto max-w-3xl rounded-[2rem] border border-slate-200 bg-white p-10 text-center shadow-soft">
          <p className="text-xl font-semibold text-slate-950">Case not found</p>
          <p className="mt-3 text-slate-600">This case could not be loaded. It may have been removed.</p>
          <Link href="/agent/dashboard" className="mt-8 inline-flex rounded-full border border-slate-200 bg-slate-50 px-6 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100">
            Back to dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <Card className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
          <CardHeader>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Case details</CardTitle>
                <CardDescription>Review the selected insurance case.</CardDescription>
              </div>
              <Link href="/agent/dashboard">
                <Button variant="secondary">Back to dashboard</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm text-slate-500">Case ID</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">{caseItem.caseId}</p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm text-slate-500">Status</p>
                <Badge variant={caseItem.status === 'submitted' ? 'success' : 'warning'}>{caseItem.status}</Badge>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm text-slate-500">Patient phone</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">{caseItem.policyHolderPhone}</p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm text-slate-500">Created</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">{formatDate(caseItem.createdAt)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
