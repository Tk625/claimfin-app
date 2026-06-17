"use client";

import { ReactNode } from 'react';
import { ThemeProvider } from 'next-themes';
import { ToasterProvider } from '@/components/ui/toaster';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <ToasterProvider>{children}</ToasterProvider>
    </ThemeProvider>
  );
}
