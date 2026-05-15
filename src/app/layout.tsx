'use client';

import { Inter, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { Toaster } from '@/components/ui/toaster';
import { Progress } from '@/components/ui/progress';
import { useState, useEffect } from 'react';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk' });

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Persistent indicator for initial load
    const timer = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${spaceGrotesk.variable} font-body antialiased bg-background text-foreground`}>
        <FirebaseClientProvider>
          {loading && (
            <div className="fixed top-0 left-0 right-0 z-[500] h-1.5">
              <Progress 
                value={undefined} 
                className="h-full rounded-none bg-white/10" 
                indicatorClassName="bg-white"
              />
            </div>
          )}
          {children}
          <Toaster />
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
