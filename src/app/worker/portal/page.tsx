'use client';

import { useCollection, useFirestore } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Users, Clock, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function WorkerPortal() {
  const firestore = useFirestore();
  const workersQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'employees'), orderBy('name', 'asc'));
  }, [firestore]);

  const { data: workers, loading } = useCollection(workersQuery);

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 font-body">
      <div className="max-w-4xl mx-auto space-y-6 md:space-y-8">
        <header className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Worker Portal</h1>
            <p className="text-muted-foreground text-[10px] md:text-sm font-medium">Select your profile to clock your shift.</p>
          </div>
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <Link href="/">
              <Button 
                variant="ghost" 
                size="sm"
                className="h-7 px-1.5 text-[9px] md:h-9 md:px-3 md:text-xs font-semibold uppercase tracking-wider"
              >
                <ArrowLeft className="w-3 h-3 mr-1 md:w-3.5 md:h-3.5 md:mr-1.5" />
                Home
              </Button>
            </Link>
          </div>
        </header>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 rounded-xl bg-secondary/50 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
            {workers?.map(worker => (
              <Link key={worker.id} href={`/worker/clock/${worker.id}`}>
                <Card className="glass-card hover:border-primary transition-all cursor-pointer group">
                  <CardContent className="p-4 flex items-center gap-3">
                    <Avatar className="w-10 h-10 bg-primary/10 border border-primary/20">
                      <AvatarFallback className="text-primary font-bold text-sm">
                        {worker.name.split(' ').map((n: string) => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm truncate">{worker.name}</p>
                      <p className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wider">Tap to clock</p>
                    </div>
                    <Clock className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </CardContent>
                </Card>
              </Link>
            ))}

            {workers?.length === 0 && (
              <div className="col-span-full py-20 text-center space-y-4">
                <Users className="w-10 h-10 text-muted-foreground mx-auto" />
                <p className="text-muted-foreground text-sm font-medium">No employees found.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
