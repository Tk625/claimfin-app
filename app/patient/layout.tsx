"use client";

import { ReactNode, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getSession } from '@/lib/storage';

export default function PatientLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const session = getSession();
    if (pathname !== '/patient/login' && !session.patientCaseId) {
      router.replace('/patient/login');
      return;
    }

    if (pathname === '/patient/login' && session.patientCaseId) {
      router.replace('/patient/home');
    }
  }, [pathname, router]);

  return <>{children}</>;
}
