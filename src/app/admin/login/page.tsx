
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ShieldCheck, Loader2 } from 'lucide-react';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('salifyofficial@gmail.com');
  const [password, setPassword] = useState('0000');
  const [loading, setLoading] = useState(false);
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      toast({ variant: "destructive", title: "Error", description: "Auth service not initialized." });
      return;
    }
    
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast({ title: "Welcome back, Admin", description: "Login successful." });
      router.push('/admin/dashboard');
    } catch (error: any) {
      console.error("Auth Error:", error);
      let message = "Invalid credentials.";
      if (error.code === 'auth/configuration-not-found') {
        message = "Firebase Auth is not enabled in your console. Please enable Email/Password provider.";
      } else {
        message = error.message || message;
      }
      
      toast({ 
        variant: "destructive", 
        title: "Login failed", 
        description: message
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <Card className="max-w-md w-full glass-card border-primary/20">
        <CardHeader className="text-center">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mx-auto mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <CardTitle className="text-2xl font-headline font-bold">Admin Portal</CardTitle>
          <p className="text-sm text-muted-foreground">Log in with your administrator credentials.</p>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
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
              <p className="text-[10px] text-muted-foreground italic">Default admin: salifyofficial@gmail.com / 0000</p>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {loading ? "Authenticating..." : "Login to Dashboard"}
            </Button>
            <p className="text-[10px] text-center text-muted-foreground">
              Note: Ensure "Email/Password" is enabled in Firebase Console.
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
