"use client";

import { ReactNode, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getSession } from '@/lib/storage';

export default function AgentLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const session = getSession();
    if (pathname !== '/agent/login' && !session.agentLoggedIn) {
      router.replace('/agent/login');
      return;
    }

    if (pathname === '/agent/login' && session.agentLoggedIn) {
      router.replace('/agent/dashboard');
    }
  }, [pathname, router]);

  return <>{children}</>;
}
