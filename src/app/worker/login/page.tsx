
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Users, Loader2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function WorkerLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore) return;
    
    setLoading(true);
    try {
      const q = query(
        collection(firestore, 'employees'),
        where('email', '==', email.toLowerCase()),
        where('password', '==', password),
        limit(1)
      );
      
      const snap = await getDocs(q);
      
      if (!snap.empty) {
        const worker = snap.docs[0].data();
        toast({ title: `Welcome, ${worker.name}`, description: "Login successful." });
        router.push(`/worker/clock/${snap.docs[0].id}`);
      } else {
        toast({ 
          variant: "destructive", 
          title: "Login failed", 
          description: "Invalid email or password. Please check with your administrator." 
        });
      }
    } catch (error: any) {
      console.error("Auth Error:", error);
      toast({ 
        variant: "destructive", 
        title: "Error", 
        description: "Something went wrong during login."
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md mb-8">
        <Link href="/">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
          </Button>
        </Link>
      </div>

      <Card className="max-w-md w-full glass-card border-accent/20">
        <CardHeader className="text-center">
          <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent mx-auto mb-4">
            <Users className="w-6 h-6" />
          </div>
          <CardTitle className="text-2xl font-headline font-bold text-accent uppercase tracking-tighter">Worker Portal</CardTitle>
          <p className="text-sm text-muted-foreground">Sign in to track your attendance.</p>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Work Email</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="email@company.com"
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                type="password" 
                placeholder="••••••••"
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required
                disabled={loading}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full bg-accent hover:bg-accent/80 text-accent-foreground font-bold" disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {loading ? "Authenticating..." : "Access My Clock"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
