"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/storage';
import { ThemeToggle } from '@/components/theme-toggle';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const session = getSession();
    if (session.agentLoggedIn) {
      router.replace('/agent/dashboard');
      return;
    }
    if (session.patientCaseId && session.patientPhone) {
      router.replace('/patient/home');
    }
  }, [router]);

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-8 flex flex-col transition-colors">
      <header className="w-full bg-white dark:bg-slate-900 transition-colors">
        <div className="mx-auto max-w-6xl px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => window.open('https://wa.me/919217984650', '_blank')}
              aria-label="WhatsApp"
              className="inline-flex items-center justify-center rounded-md p-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-5 w-5 text-emerald-600" fill="currentColor">
                <path d="M20.52 3.48A11.94 11.94 0 0012 0C5.373 0 .094 5.28.094 11.906c0 2.095.55 4.143 1.59 5.95L0 24l6.393-1.62A11.88 11.88 0 0012 23.812c6.627 0 11.906-5.28 11.906-11.906 0-3.183-1.24-6.177-3.386-8.436zM12 21.75c-1.2 0-2.377-.31-3.41-.9l-.244-.13-3.79.96.99-3.695-.158-.254A8.718 8.718 0 013.28 11.91C3.28 7.07 7.163 3.188 12 3.188c2.212 0 4.314.86 5.887 2.42A8.292 8.292 0 0120.188 11.9c0 4.837-3.884 8.85-8.188 8.85z"/>
                <path d="M17.08 14.08c-.27-.13-1.6-.79-1.85-.88-.25-.1-.43-.13-.62.13-.18.26-.72.88-.88 1.06-.16.18-.32.2-.6.07-.27-.13-1.13-.42-2.15-1.32-.8-.7-1.34-1.56-1.5-1.83-.16-.27-.02-.41.12-.54.12-.11.26-.3.38-.45.13-.15.17-.26.27-.43.09-.18.04-.33-.02-.46-.07-.13-.62-1.5-.85-2.05-.22-.54-.45-.47-.62-.48l-.53-.01c-.18 0-.47.07-.72.33-.25.27-.97.95-.97 2.32 0 1.37.99 2.7 1.12 2.89.13.18 1.95 3.02 4.73 4.24 1.64.71 2.33.77 3.17.64.51-.08 1.6-.65 1.83-1.28.23-.63.23-1.17.16-1.29-.07-.12-.25-.18-.52-.31z"/>
              </svg>
            </button>

            <button
              type="button"
              onClick={() => window.open('https://www.aldun.com/', '_blank')}
              className="text-sm text-slate-700 dark:text-slate-300 hover:underline px-2 py-2 transition-colors"
            >
              About us
            </button>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => {
                const href = '/agent/login';
                window.location.href = href;
              }}
              className="inline-flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 hover:shadow-sm dark:hover:bg-slate-700 transition-colors"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-blue-500 text-white">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <div className="text-left leading-tight">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">Agent</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">For insurance agents managing cases.</div>
              </div>
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl mt-12 rounded-[2rem] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-10 shadow-soft dark:shadow-none sm:px-10 sm:py-14 transition-colors">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-slate-950 dark:text-slate-100 sm:text-5xl transition-colors">
            Welcome to Aldun
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-400 transition-colors">
            Kindly login to start uploading your documents.
          </p>
        </div>

        <div className="mt-12 flex justify-center">
          <Link href="/patient/login" className="group rounded-[1.5rem] border-2 border-teal-500 bg-slate-50 dark:bg-slate-800 p-8 transition hover:-translate-y-1 hover:bg-white dark:hover:bg-slate-700 hover:shadow-lg">
            <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-teal-500 text-white shadow-sm">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Z" />
                <path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" />
              </svg>
            </div>
            <div className="mt-6">
              <h2 className="text-2xl font-semibold text-slate-950 dark:text-slate-100 transition-colors">Patient</h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400 transition-colors">For patients uploading documents.</p>
            </div>
            <div className="mt-8 text-sm font-medium text-teal-700 dark:text-teal-400 transition-colors">Continue as Patient</div>
          </Link>
        </div>
      </div>

      <div className="mt-8 w-full text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400 transition-colors">Powered by <a href="https://www.aldun.com/" target="_blank" rel="noopener noreferrer" className="underline text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">Aldun</a></p>
      </div>
    </main>
  );
}
