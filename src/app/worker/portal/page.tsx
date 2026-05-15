
'use client';

import { useCollection, useFirestore } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Users, Clock } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

export default function WorkerPortal() {
  const firestore = useFirestore();
  const workersQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'employees'), orderBy('name', 'asc'));
  }, [firestore]);

  const { data: workers, loading } = useCollection(workersQuery);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-4xl font-bold font-headline">Worker Portal</h1>
            <p className="text-muted-foreground">Select your profile to clock in or out.</p>
          </div>
          <Link href="/">
            <Button variant="ghost">Back to Home</Button>
          </Link>
        </header>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 rounded-2xl bg-secondary/50 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {workers?.map(worker => (
              <Link key={worker.id} href={`/worker/clock/${worker.id}`}>
                <Card className="glass-card hover:border-accent transition-all cursor-pointer group">
                  <CardContent className="p-4 flex items-center gap-4">
                    <Avatar className="w-12 h-12 bg-accent/10 border border-accent/20">
                      <AvatarFallback className="text-accent font-bold">
                        {worker.name.split(' ').map((n: string) => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold truncate">{worker.name}</p>
                      <p className="text-xs text-muted-foreground">Tap to clock</p>
                    </div>
                    <Clock className="w-5 h-5 text-muted-foreground group-hover:text-accent transition-colors" />
                  </CardContent>
                </Card>
              </Link>
            ))}

            {workers?.length === 0 && (
              <div className="col-span-full py-20 text-center space-y-4">
                <Users className="w-12 h-12 text-muted-foreground mx-auto" />
                <p className="text-muted-foreground italic">No employees found. Ask admin to add you.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
