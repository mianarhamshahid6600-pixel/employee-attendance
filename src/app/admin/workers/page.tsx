'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, doc, setDoc, query, orderBy, updateDoc, deleteDoc } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Plus, Search, Clock, Loader2, Key, Edit2, Trash2, MoreHorizontal, Calendar, Eye, EyeOff } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Link from 'next/link';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { format, parse } from 'date-fns';

const DAYS_OF_WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function WorkersManagement() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [loadingAction, setLoadingAction] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState<any>(null);
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});

  const workersQuery = useMemo(() => firestore ? query(collection(firestore, 'employees'), orderBy('createdAt', 'desc')) : null, [firestore]);
  const { data: workers, loading } = useCollection(workersQuery);

  const [newWorker, setNewWorker] = useState({
    name: '',
    email: '',
    password: '',
    salary: 45000,
    targetClockIn: '09:00',
    targetClockOut: '17:00',
    weeklyHoliday: 'Sunday'
  });

  const togglePasswordVisibility = (id: string) => {
    setShowPasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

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
        setNewWorker({ name: '', email: '', password: '', salary: 45000, targetClockIn: '09:00', targetClockOut: '17:00', weeklyHoliday: 'Sunday' });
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

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !selectedWorker) return;

    setLoadingAction(true);
    const workerRef = doc(firestore, 'employees', selectedWorker.id);
    const updateData = {
      name: selectedWorker.name,
      email: selectedWorker.email,
      password: selectedWorker.password,
      salary: Number(selectedWorker.salary),
      targetClockIn: selectedWorker.targetClockIn,
      targetClockOut: selectedWorker.targetClockOut,
      weeklyHoliday: selectedWorker.weeklyHoliday
    };

    updateDoc(workerRef, updateData)
      .then(() => {
        toast({ title: "Profile Updated", description: "Worker details have been saved." });
        setIsEditOpen(false);
      })
      .catch(async (err) => {
        const error = new FirestorePermissionError({
          path: workerRef.path,
          operation: 'update',
          requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', error);
      })
      .finally(() => setLoadingAction(false));
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!firestore || !selectedWorker) return;

    setLoadingAction(true);
    const workerRef = doc(firestore, 'employees', selectedWorker.id);
    
    deleteDoc(workerRef)
      .then(() => {
        toast({ title: "Employee Removed", description: "Record has been deleted from the directory." });
        setIsDeleteOpen(false);
        setSelectedWorker(null);
      })
      .catch(async (err) => {
        const error = new FirestorePermissionError({
          path: workerRef.path,
          operation: 'delete',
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
    <div className="p-4 md:p-8 space-y-6 md:space-y-8 font-body">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-headline uppercase tracking-tighter">Employee <span className="text-primary">Directory</span></h1>
          <p className="text-muted-foreground text-xs md:text-sm font-medium">Manage contracts, holidays and schedules.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto bg-primary text-white hover:bg-primary/90 rounded-lg text-sm"><Plus className="w-4 h-4 mr-2" /> Enroll Worker</Button>
          </DialogTrigger>
          <DialogContent className="glass-card sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="font-headline uppercase tracking-tighter">New Employee Enrollment</DialogTitle>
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
                  <Label className="text-xs">Weekly Holiday</Label>
                  <Select value={newWorker.weeklyHoliday} onValueChange={(val) => setNewWorker({...newWorker, weeklyHoliday: val})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select day" />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS_OF_WEEK.map(day => <SelectItem key={day} value={day}>{day}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Shift Start</Label>
                  <Input type="time" required value={newWorker.targetClockIn} onChange={e => setNewWorker({...newWorker, targetClockIn: e.target.value})} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Shift End</Label>
                  <Input type="time" required value={newWorker.targetClockOut} onChange={e => setNewWorker({...newWorker, targetClockOut: e.target.value})} />
                </div>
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
              onChange={e => setSearch(search)}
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
                    <TableHead>Portal Access</TableHead>
                    <TableHead>Salary</TableHead>
                    <TableHead>Holiday</TableHead>
                    <TableHead>Schedule</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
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
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono bg-secondary/50 px-2 py-1 rounded border border-white/5 min-w-[80px]">
                            {showPasswords[worker.id] ? worker.password : '••••••••'}
                          </span>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6" 
                            onClick={() => togglePasswordVisibility(worker.id)}
                          >
                            {showPasswords[worker.id] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-green-500 font-medium">
                          <span className="text-[10px] font-bold">PKR</span>
                          {worker.salary.toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-orange-500 text-xs font-bold uppercase tracking-tight">
                          <Calendar className="w-3.5 h-3.5" />
                          {worker.weeklyHoliday}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-muted-foreground text-xs">
                          <Clock className="w-3 h-3" />
                          {formatToAMPM(worker.targetClockIn)} - {formatToAMPM(worker.targetClockOut)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/admin/workers/${worker.id}`}>
                            <Button variant="ghost" size="sm" className="text-accent hover:text-accent hover:bg-accent/10 h-8 text-xs">Logs</Button>
                          </Link>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="glass-card">
                              <DropdownMenuItem 
                                className="cursor-pointer"
                                onClick={() => { setSelectedWorker(worker); setIsEditOpen(true); }}
                              >
                                <Edit2 className="w-4 h-4 mr-2" /> Edit Profile
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                className="text-destructive focus:text-destructive cursor-pointer"
                                onClick={() => { setSelectedWorker(worker); setIsDeleteOpen(true); }}
                              >
                                <Trash2 className="w-4 h-4 mr-2" /> Remove Worker
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          {!loading && (!filteredWorkers || filteredWorkers.length === 0) && (
            <div className="py-12 text-center text-muted-foreground text-sm">No workers found.</div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="glass-card sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="font-headline uppercase tracking-tighter">Edit Employee Profile</DialogTitle>
          </DialogHeader>
          {selectedWorker && (
            <form onSubmit={handleEdit} className="space-y-4">
              <div className="space-y-1">
                <Label className="text-xs">Full Name</Label>
                <Input 
                  required 
                  value={selectedWorker.name} 
                  onChange={e => setSelectedWorker({...selectedWorker, name: e.target.value})} 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Email</Label>
                  <Input 
                    type="email" 
                    required 
                    value={selectedWorker.email} 
                    onChange={e => setSelectedWorker({...selectedWorker, email: e.target.value})} 
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Portal Password</Label>
                  <Input 
                    required 
                    value={selectedWorker.password} 
                    onChange={e => setSelectedWorker({...selectedWorker, password: e.target.value})} 
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Salary (PKR)</Label>
                  <Input 
                    type="number" 
                    required 
                    value={selectedWorker.salary} 
                    onChange={e => setSelectedWorker({...selectedWorker, salary: e.target.value})} 
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Weekly Holiday</Label>
                  <Select value={selectedWorker.weeklyHoliday} onValueChange={(val) => setSelectedWorker({...selectedWorker, weeklyHoliday: val})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select day" />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS_OF_WEEK.map(day => <SelectItem key={day} value={day}>{day}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Shift Start</Label>
                  <Input 
                    type="time" 
                    required 
                    value={selectedWorker.targetClockIn} 
                    onChange={e => setSelectedWorker({...selectedWorker, targetClockIn: e.target.value})} 
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Shift End</Label>
                  <Input 
                    type="time" 
                    required 
                    value={selectedWorker.targetClockOut} 
                    onChange={e => setSelectedWorker({...selectedWorker, targetClockOut: e.target.value})} 
                  />
                </div>
              </div>
              <Button type="submit" className="w-full bg-primary font-bold mt-4" disabled={loadingAction}>
                {loadingAction ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Save Changes
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent className="glass-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-headline uppercase tracking-tighter">Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              This will permanently remove <strong>{selectedWorker?.name}</strong> from the database. Their attendance logs will remain, but they will no longer be able to log in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-lg text-sm" disabled={loadingAction}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete} 
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-lg text-sm"
              disabled={loadingAction}
            >
              {loadingAction ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Remove Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
