"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getCases, getSession } from '@/lib/storage';

export default function PatientUploadStartPage() {
  const router = useRouter();

  useEffect(() => {
    const session = getSession();
    if (!session.patientCaseId || !session.patientPhone) {
      router.replace('/patient/login');
      return;
    }

    const cases = getCases();
    if (!cases[session.patientCaseId]) {
      router.replace('/patient/login');
      return;
    }

    router.replace('/patient/upload/1');
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <div className="rounded-[2rem] border border-slate-200 bg-white p-10 shadow-soft">
        <p className="text-base font-medium text-slate-700">Preparing upload flow...</p>
      </div>
    </main>
  );
}
