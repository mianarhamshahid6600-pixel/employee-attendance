'use client';

import { Poppins } from 'next/font/google';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { Toaster } from '@/components/ui/toaster';
import { Progress } from '@/components/ui/progress';
import { useState, useEffect } from 'react';

const poppins = Poppins({ 
  subsets: ['latin'], 
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  variable: '--font-poppins' 
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check local storage for theme preference
    const theme = localStorage.getItem('theme') || 'dark';
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    
    const timer = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <html lang="en">
      <body className={`${poppins.variable} font-body antialiased bg-background text-foreground`}>
        <FirebaseClientProvider>
          {loading && (
            <div className="fixed top-0 left-0 right-0 z-[500] h-1.5">
              <Progress 
                value={undefined} 
                className="h-full rounded-none bg-white/10" 
                indicatorClassName="bg-primary"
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
