'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useMemo, useEffect, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Key, Loader2, ShieldAlert, Phone, LogOut, LogIn } from 'lucide-react';
import Image from 'next/image';
import { useDatabase } from '@/firebase';
import { ref, get } from 'firebase/database';
import { useToast } from '@/hooks/use-toast';
import type { Student } from '@/lib/types';
import { useStudentSession } from '@/hooks/use-student-session';
import { Card, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Logo } from '@/components/logo';

function StudentLoginForm() {
  const [serialNumber, setSerialNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [blockedData, setBlockedData] = useState<{ isHidden: boolean; reason?: string; adminPhone?: string } | null>(null);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const database = useDatabase();
  const { toast } = useToast();
  const { session, loading: sessionLoading } = useStudentSession();

  const serialFromUrl = searchParams.get('serial');

  const resolveStudentLandingRoute = async (schoolId: string): Promise<string> => {
    if (!database || !schoolId) return '/student-dashboard/my-ca';
    try {
      const settingSnap = await get(ref(database, `schools/${schoolId}/settings/studentLandingOnDashboard`));
      if (settingSnap.exists()) {
        return settingSnap.val() === true ? '/student-dashboard' : '/student-dashboard/my-ca';
      }
      const publicSnap = await get(ref(database, `public-school-info/${schoolId}/studentLandingOnDashboard`));
      if (publicSnap.exists()) {
        return publicSnap.val() === true ? '/student-dashboard' : '/student-dashboard/my-ca';
      }
    } catch (err) {
      console.error('Failed to read studentLandingOnDashboard setting:', err);
    }
    return '/student-dashboard/my-ca';
  };

  // CORE LOGIN LOGIC
  const performLogin = async (serialToUse: string) => {
    if (!database || !serialToUse) return;
    setLoading(true);

    try {
        const indexRef = ref(database, `serialNumberIndex/${serialToUse.trim().toUpperCase()}`);
        const indexSnapshot = await get(indexRef);

        if (!indexSnapshot.exists()) {
            toast({ variant: 'destructive', title: 'Login Failed', description: 'Serial number not found.' });
            setLoading(false);
            return;
        }
        
        const { schoolId, studentId } = indexSnapshot.val();

        // Check for GLOBAL BLOCK
        const globalBlockRef = ref(database, `schools/${schoolId}/globalVisibility/${studentId}`);
        const globalBlockSnap = await get(globalBlockRef);
        
        if (globalBlockSnap.exists() && globalBlockSnap.val().isHidden) {
            const publicRef = ref(database, `public-school-info/${schoolId}`);
            const publicSnap = await get(publicRef);
            setBlockedData({
                isHidden: true,
                reason: globalBlockSnap.val().reason,
                adminPhone: publicSnap.exists() ? publicSnap.val().adminPhone : '0785197452'
            });
            localStorage.setItem('studentId', studentId);
            localStorage.setItem('schoolId', schoolId);
            setLoading(false);
            return;
        }

        const studentRef = ref(database, `schools/${schoolId}/students/${studentId}`);
        const studentSnapshot = await get(studentRef);

        const schoolDetailsRef = ref(database, `schools/${schoolId}/details`);
        const schoolSnap = await get(schoolDetailsRef);
        
        if (schoolSnap.exists()) {
            const schoolDetails = schoolSnap.val();
            if (schoolDetails.status === 'blocked' || schoolDetails.status === 'pending') {
                toast({ variant: 'destructive', title: 'Account Not Active', description: 'This school account is currently not active.' });
                setLoading(false);
                return;
            }
        }

        if (studentSnapshot.exists()) {
             const studentData = studentSnapshot.val();
             if (studentData.serialNumber.toUpperCase() === serialToUse.trim().toUpperCase()) {
                localStorage.setItem('studentId', studentId);
                localStorage.setItem('schoolId', schoolId);
                const landingRoute = await resolveStudentLandingRoute(schoolId);
                toast({ title: 'Login Successful', description: `Welcome, ${studentData.name}!`, variant: 'success' });
                router.push(landingRoute);
             } else {
                 toast({ variant: 'destructive', title: 'Login Failed', description: 'Incorrect serial number.' });
             }
        } else {
             toast({ variant: 'destructive', title: 'Login Failed', description: 'Student not found.' });
        }
    } catch (error) {
        console.error("Login error:", error);
        toast({ variant: 'destructive', title: 'An Error Occurred' });
    } finally {
        setLoading(false);
    }
  };

  // AUTO REDIRECT IF SESSION EXISTS
  useEffect(() => {
    let active = true;
    if (!sessionLoading && session && !blockedData && !serialFromUrl && database) {
        resolveStudentLandingRoute(session.schoolId).then((route) => {
          if (active) router.push(route);
        });
    }
    return () => {
      active = false;
    };
  }, [session, sessionLoading, router, blockedData, serialFromUrl, database]);

  // SMART AUTO-LOGIN FROM URL
  useEffect(() => {
      if (serialFromUrl && database && !loading) {
          setSerialNumber(serialFromUrl.toUpperCase());
          performLogin(serialFromUrl.toUpperCase());
      }
  }, [serialFromUrl, database]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(serialNumber);
  };

  const resetBlock = () => {
    localStorage.removeItem('studentId');
    localStorage.removeItem('schoolId');
    setBlockedData(null);
    setSerialNumber('');
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-background p-4">
       <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <Image
          src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwxfHxzY2hvb2wlMjBsaWJyYXJ5fGVufDB8fHx8MTc3MTM4MjAwNnww&ixlib=rb-4.1.0&q=80&w=1080"
          alt="School library background"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-primary/80" />
      </div>
      
      <div className="relative z-[100] w-full max-w-sm space-y-6 animate-in fade-in zoom-in duration-500">
        <div className="text-center text-white">
          <Image
            src="https://i.imgur.com/2zHHfrt.jpeg"
            alt="Malosha Results System Logo"
            width={100}
            height={100}
            className="mx-auto rounded-full shadow-2xl"
          />
          <h1 className="mt-4 text-3xl font-bold uppercase tracking-tight">Malosha (MRS)</h1>
           <p className="text-sm text-primary-foreground/80 font-medium">Ingiza Namba Siri kuona matokeo.</p>
        </div>

        <form
          onSubmit={handleLoginSubmit}
          className="relative z-[110] space-y-4 rounded-[2rem] bg-card p-8 shadow-2xl border border-white/20"
        >
          <div className="space-y-1.5">
            <label htmlFor="serial-number" className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Namba Siri (Serial Number)</label>
            <div className="relative">
              <Key className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="serial-number"
                type='text'
                placeholder="e.g. 4BXYU9"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                required
                className="pl-10 uppercase h-14 text-xl font-mono font-black necta-input bg-slate-50 border-2"
                disabled={loading}
              />
            </div>
          </div>
          
           <Button type="submit" className="w-full h-14 text-base font-black uppercase tracking-widest necta-button rounded-xl shadow-xl shadow-primary/20 active:scale-95 transition-transform" disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <LogIn className="mr-2 h-5 w-5" />}
            INGIA SASA
          </Button>
        </form>
         <Button asChild variant="outline" className="w-full h-12 bg-white/10 text-white border-white/40 hover:bg-white/20 rounded-xl font-bold" disabled={loading}>
            <Link href="/"><ArrowLeft className="mr-2 h-4 w-4" />Rudi Mwanzo</Link>
          </Button>
      </div>

      {blockedData && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-300">
            <Card className="w-full max-w-xl border-4 border-destructive bg-white shadow-[0_30px_100px_rgba(0,0,0,0.5)] rounded-[3rem] overflow-hidden text-center p-8 md:p-12 animate-in zoom-in duration-500">
                <div className="mx-auto w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-6"><ShieldAlert className="h-12 w-12 text-destructive" /></div>
                <CardTitle className="text-3xl font-black uppercase text-destructive tracking-tight mb-4">Ufikiaji Umezuiliwa</CardTitle>
                <div className="space-y-6">
                    <p className="text-xl font-serif italic text-slate-900 leading-relaxed px-4">"{blockedData.reason || 'Matokeo yako kwa mtihani huu yamezuiliwa na utawala wa shule kwa sasa.'}"</p>
                    <div className="p-6 bg-slate-50 rounded-2xl border border-dashed border-destructive/20 space-y-2">
                        <p className="text-sm font-bold text-slate-600 uppercase tracking-widest text-center">Wasiliana na Mkuu wa Shule kwa namba:</p>
                        <a href={`tel:${blockedData.adminPhone}`} className="text-3xl font-mono font-black text-primary block hover:scale-105 transition-transform text-center">{blockedData.adminPhone}</a>
                    </div>
                </div>
                <div className="mt-10 pt-8 border-t border-dashed border-destructive/20 flex flex-col items-center gap-6">
                    <Button onClick={resetBlock} variant="outline" className="rounded-full h-12 px-10 font-bold uppercase tracking-widest border-2 border-destructive/20 text-destructive hover:bg-destructive hover:text-white"><LogOut className="mr-2 h-4 w-4" /> Jaribu Namba Nyingine</Button>
                    <div className="flex flex-col items-center gap-1 opacity-20"><p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Digital Authentication via MRS</p><Logo showText={false} className="h-10 w-10 grayscale" /></div>
                </div>
            </Card>
        </div>
      )}
    </div>
  );
}

export default function StudentLoginPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-primary"><Loader2 className="animate-spin h-10 w-10 text-white"/></div>}>
            <StudentLoginForm />
        </Suspense>
    );
}
