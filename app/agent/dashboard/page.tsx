"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { clearSession, getCases, getSession, type CaseItem } from '@/lib/storage';

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

export default function AgentDashboardPage() {
  const router = useRouter();
  const [cases, setCases] = useState<Record<string, CaseItem>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const session = getSession();
    if (!session.agentLoggedIn) {
      router.replace('/agent/login');
      return;
    }

    setCases(getCases());
    setReady(true);
  }, [router]);

  const handleLogout = () => {
    clearSession();
    router.push('/');
  };

  if (!ready) {
    return null;
  }

  const caseList = Object.values(cases).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6">
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <div className="sticky top-4 z-20 rounded-[2rem] border border-slate-200 bg-white px-5 py-5 shadow-soft">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.36em] text-slate-500">Agent Portal</p>
              <h1 className="mt-3 text-3xl font-semibold text-slate-950">Dashboard</h1>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" onClick={handleLogout}>Logout</Button>
              <Link href="/agent/case/new">
                <Button>+ Create New Case</Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {caseList.length === 0 ? (
            <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white p-16 text-center shadow-soft">
              <p className="text-xl font-semibold text-slate-950">No cases yet</p>
              <p className="mt-3 text-slate-600">Start by creating a new insurance case for a patient.</p>
              <div className="mt-8">
                <Link href="/agent/case/new">
                  <Button className="px-8 py-4">+ Create New Case</Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4">
              {caseList.map((caseItem) => (
                <div
                  key={caseItem.caseId}
                  role="button"
                  tabIndex={0}
                  onClick={() => router.push(`/agent/case/${caseItem.caseId}`)}
                  className="cursor-pointer rounded-[1.75rem] border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                        <span className="rounded-full bg-slate-100 px-3 py-1">{caseItem.caseId}</span>
                        <Badge variant={caseItem.status === 'submitted' ? 'success' : 'warning'}>{caseItem.status}</Badge>
                      </div>
                      <p className="text-xl font-semibold text-slate-950">{caseItem.policyHolderPhone}</p>
                      <p className="text-sm text-slate-600">Patient is policy holder: {caseItem.isPatientPolicyHolder ? 'Yes' : 'No'}</p>
                    </div>
                    <div className="space-y-2 text-sm text-slate-600">
                      <div>Created {formatDate(caseItem.createdAt)}</div>
                      <div className="text-slate-700">Tap to view case details</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
