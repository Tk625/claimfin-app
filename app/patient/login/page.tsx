"use client";

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getCaseByPhone, getCaseByPhoneFromSupabase, getSession, saveSession } from '@/lib/storage';

export default function PatientLoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const session = getSession();
    if (session.agentLoggedIn) {
      router.replace('/agent/dashboard');
    }
    if (session.patientCaseId && session.patientPhone) {
      router.replace('/patient/home');
    }
  }, [router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedPhone = phone.trim();
    if (!normalizedPhone) {
      setError('No case found for this number. Please contact your agent.');
      return;
    }

    // Check Supabase first
    let foundCase = await getCaseByPhoneFromSupabase(normalizedPhone);
    
    // Fall back to localStorage if Supabase has no result
    if (!foundCase) {
      foundCase = getCaseByPhone(normalizedPhone);
    }

    if (!foundCase) {
      setError('No case found for this number. Please contact your agent.');
      return;
    }

    saveSession({ agentLoggedIn: false, patientPhone: normalizedPhone, patientCaseId: foundCase.caseId });
    router.push('/patient/home');
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <Card className="w-full max-w-md rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
        <CardHeader>
          <CardTitle>Patient Portal</CardTitle>
          <CardDescription>Enter your policy holder phone number to continue.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <Label htmlFor="phone">Policy Holder Phone Number</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+91XXXXXXXXXX"
              />
            </div>
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <Button type="submit" className="w-full">Continue</Button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-600">
            Are you an agent?{' '}
            <Link href="/agent/login" className="font-medium text-blue-600 hover:text-blue-700">
              Click here
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
