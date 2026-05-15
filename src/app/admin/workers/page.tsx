'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, doc, setDoc, query, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Search, Wallet, Clock, Loader2, Key } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { format, parse } from 'date-fns';

export default function WorkersManagement() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [loadingAction, setLoadingAction] = useState(false);

  const workersQuery = useMemo(() => firestore ? query(collection(firestore, 'employees'), orderBy('createdAt', 'desc')) : null, [firestore]);
  const { data: workers, loading } = useCollection(workersQuery);

  const [newWorker, setNewWorker] = useState({
    name: '',
    email: '',
    password: '',
    salary: 45000,
    targetClockIn: '09:00',
    targetClockOut: '17:00'
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore) return;
    
    setLoadingAction(true);
    const workerId = Math.random().toString(36).substr(2, 9);
    const workerRef = doc(firestore, 'employees', workerId);
    const data = {
      ...newWorker,
      id: workerId,
      salary: Number(newWorker.salary),
      createdAt: new Date().toISOString()
    };

    setDoc(workerRef, data)
      .then(() => {
        toast({ title: "Employee Enrolled", description: `${newWorker.name} can now log in.` });
        setIsAddOpen(false);
        setNewWorker({ name: '', email: '', password: '', salary: 45000, targetClockIn: '09:00', targetClockOut: '17:00' });
      })
      .catch(async (err) => {
        const error = new FirestorePermissionError({
          path: workerRef.path,
          operation: 'create',
          requestResourceData: data,
        });
        errorEmitter.emit('permission-error', error);
      })
      .finally(() => setLoadingAction(false));
  };

  const formatToAMPM = (timeStr: string) => {
    if (!timeStr) return '--:--';
    try {
      return format(parse(timeStr, 'HH:mm', new Date()), 'hh:mm a');
    } catch (e) {
      return timeStr;
    }
  };

  const filteredWorkers = workers?.filter(w => w.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-8 space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold font-headline uppercase italic tracking-tighter">Employee <span className="text-primary">Directory</span></h1>
          <p className="text-muted-foreground text-sm font-medium">Manage contracts, access, and schedules.</p>
        </div>
        <div className="flex gap-4">
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-white hover:bg-primary/90 rounded-lg"><Plus className="w-4 h-4 mr-2" /> Enroll Worker</Button>
            </DialogTrigger>
            <DialogContent className="glass-card sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle className="font-headline italic uppercase tracking-tighter">New Employee Enrollment</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAdd} className="space-y-4">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input required value={newWorker.name} onChange={e => setNewWorker({...newWorker, name: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Email (Login Username)</Label>
                  <Input type="email" required value={newWorker.email} onChange={e => setNewWorker({...newWorker, email: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Portal Password</Label>
                  <div className="relative">
                    <Key className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                    <Input className="pl-9" required value={newWorker.password} onChange={e => setNewWorker({...newWorker, password: e.target.value})} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Monthly Salary (PKR)</Label>
                    <Input type="number" required value={newWorker.salary} onChange={e => setNewWorker({...newWorker, salary: Number(e.target.value)})} />
                  </div>
                  <div className="space-y-2">
                    <Label>Shift Start</Label>
                    <Input type="time" required value={newWorker.targetClockIn} onChange={e => setNewWorker({...newWorker, targetClockIn: e.target.value})} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Shift End</Label>
                  <Input type="time" required value={newWorker.targetClockOut} onChange={e => setNewWorker({...newWorker, targetClockOut: e.target.value})} />
                </div>
                <Button type="submit" className="w-full bg-primary font-bold" disabled={loadingAction}>
                  {loadingAction ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Create Employee Record
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <Card className="glass-card">
        <CardHeader>
          <div className="flex items-center gap-4 bg-background/50 p-2 rounded-lg border border-white/5">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input 
              placeholder="Search by name..." 
              className="bg-transparent border-none outline-none text-sm w-full"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-20 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-white/5 bg-secondary/20">
                  <TableHead>Employee</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Salary</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredWorkers?.map(worker => (
                  <TableRow key={worker.id} className="border-white/5 hover:bg-white/[0.02]">
                    <TableCell className="font-bold">{worker.name}</TableCell>
                    <TableCell className="text-muted-foreground">{worker.email}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-green-500 font-medium">
                        <span className="text-[10px] font-bold">PKR</span>
                        {worker.salary.toLocaleString()}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-muted-foreground text-xs">
                        <Clock className="w-3 h-3" />
                        {formatToAMPM(worker.targetClockIn)} - {formatToAMPM(worker.targetClockOut)}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/admin/workers/${worker.id}`}>
                        <Button variant="ghost" size="sm" className="text-accent hover:text-accent hover:bg-accent/10">View Details</Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {!loading && (!filteredWorkers || filteredWorkers.length === 0) && (
            <div className="py-20 text-center text-muted-foreground italic">No workers found.</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
