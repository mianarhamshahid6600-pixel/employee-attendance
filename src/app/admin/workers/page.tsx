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
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Plus, Search, Clock, Loader2, Key } from 'lucide-react';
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
    <div className="p-4 md:p-8 space-y-6 md:space-y-8">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-headline uppercase italic tracking-tighter">Employee <span className="text-primary">Directory</span></h1>
          <p className="text-muted-foreground text-xs md:text-sm font-medium">Manage contracts and schedules.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto bg-primary text-white hover:bg-primary/90 rounded-lg"><Plus className="w-4 h-4 mr-2" /> Enroll Worker</Button>
          </DialogTrigger>
          <DialogContent className="glass-card sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="font-headline italic uppercase tracking-tighter">New Employee Enrollment</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-1">
                <Label className="text-xs">Full Name</Label>
                <Input required value={newWorker.name} onChange={e => setNewWorker({...newWorker, name: e.target.value})} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Email (Login Username)</Label>
                <Input type="email" required value={newWorker.email} onChange={e => setNewWorker({...newWorker, email: e.target.value})} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Portal Password</Label>
                <div className="relative">
                  <Key className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-9" required value={newWorker.password} onChange={e => setNewWorker({...newWorker, password: e.target.value})} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Salary (PKR)</Label>
                  <Input type="number" required value={newWorker.salary} onChange={e => setNewWorker({...newWorker, salary: Number(e.target.value)})} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Shift Start</Label>
                  <Input type="time" required value={newWorker.targetClockIn} onChange={e => setNewWorker({...newWorker, targetClockIn: e.target.value})} />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Shift End</Label>
                <Input type="time" required value={newWorker.targetClockOut} onChange={e => setNewWorker({...newWorker, targetClockOut: e.target.value})} />
              </div>
              <Button type="submit" className="w-full bg-primary font-bold mt-4" disabled={loadingAction}>
                {loadingAction ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Enroll Employee
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </header>

      <Card className="glass-card overflow-hidden">
        <CardHeader className="p-4">
          <div className="flex items-center gap-3 bg-background/50 p-2 rounded-lg border border-white/5">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input 
              placeholder="Search by name..." 
              className="bg-transparent border-none outline-none text-sm w-full"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="w-full whitespace-nowrap">
            {loading ? (
              <div className="py-20 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-white/5 bg-secondary/20">
                    <TableHead>Employee</TableHead>
                    <TableHead>Salary</TableHead>
                    <TableHead>Schedule</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWorkers?.map(worker => (
                    <TableRow key={worker.id} className="border-white/5 hover:bg-white/[0.02]">
                      <TableCell className="font-bold py-4">
                        <div className="flex flex-col">
                          <span>{worker.name}</span>
                          <span className="text-[10px] text-muted-foreground font-normal">{worker.email}</span>
                        </div>
                      </TableCell>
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
                          <Button variant="ghost" size="sm" className="text-accent hover:text-accent hover:bg-accent/10">Details</Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          {!loading && (!filteredWorkers || filteredWorkers.length === 0) && (
            <div className="py-12 text-center text-muted-foreground italic text-sm">No workers found.</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}