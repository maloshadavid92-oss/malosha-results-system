'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  UserPlus,
  LogIn,
  Users,
  CheckCircle,
  MessageSquare,
  Loader2,
  School,
  BookOpenText,
  Download,
  Building,
  Phone,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  Send,
  Lock,
  Eye,
  Unlock,
  QrCode,
  ShieldCheck,
  CreditCard,
  Banknote,
  X,
  LogOut,
  Sparkles,
  Megaphone,
  History,
  Timer,
  CalendarCheck,
  ChevronRight,
  Quote,
  Bell,
  List,
  Activity,
  UserCheck,
  Clock,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { useAuth, useDatabase, useObject, useList, useUserProfile } from '@/firebase';
import { ref, push, serverTimestamp, get } from 'firebase/database';
import { useToast } from '@/hooks/use-toast';
import { useState, useMemo, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useRouter } from 'next/navigation';
import {
  signInWithEmailAndPassword,
  signOut,
  setPersistence,
  browserSessionPersistence,
} from 'firebase/auth';
import type { TeacherProfile, SystemConfig, PublicSchoolInfo, Student, StudentResult } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useStudentSession } from '@/hooks/use-student-session';
import { Logo } from '@/components/logo';
import { DirectorAnnouncementManager } from './dashboard/components/director-announcement-manager';
import { MotivationManager } from './dashboard/components/motivation-manager';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';

const WHATSAPP_NUMBER = '255623715858';

function WhatsAppFab() {
    const message = "Habari MRS, Nahitaji maelezo zaidi kuhusu mfumo wa matokeo.";
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    
    return (
        <a 
            href={url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="fixed bottom-6 right-6 z-[100] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-2xl transition-transform hover:scale-110 active:scale-95 animate-bounce"
            title="Chat on WhatsApp"
        >
            <MessageCircle className="h-8 w-8" fill="currentColor" />
        </a>
    );
}

function SystemInfoBadge() {
    const [mounted, setMounted] = useState(false);
    const launchDate = new Date(2026, 1, 22);
    const today = new Date();

    const stats = useMemo(() => {
        const diff = today.getTime() - launchDate.getTime();
        if (diff < 0) return { years: 0, months: 0, days: 0 };
        
        const totalDays = Math.floor(diff / (1000 * 60 * 60 * 24));
        const totalMonths = Math.floor(totalDays / 30.44); 
        const totalYears = Math.floor(totalDays / 365.25);
        return { years: totalYears, months: totalMonths, days: totalDays };
    }, []);

    useEffect(() => setMounted(true), []);
    if (!mounted) return null;

    return (
        <div className="w-full flex justify-center pb-12 px-4 no-print">
            <div className="relative group overflow-hidden bg-[#0f172a] border border-white/10 rounded-3xl p-4 flex flex-col sm:flex-row items-center gap-6 shadow-2xl max-w-2xl w-full animate-in fade-in slide-in-from-bottom-4 duration-1000">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/50 via-slate-900 to-purple-900/50 animate-gradient bg-[length:200%_200%] opacity-50"></div>
                <div className="relative z-10 flex items-center gap-4 shrink-0 group-hover:scale-105 transition-transform duration-500">
                    <div className="relative h-12 w-12 rounded-full overflow-hidden border-2 border-primary shadow-lg ring-4 ring-primary/10">
                        <img src="https://i.imgur.com/MG6XV19.jpeg" alt="David Malosha Amosi" className="w-full h-full object-cover" crossOrigin="anonymous" />
                    </div>
                    <div className="text-left">
                        <p className="text-[9px] font-black text-primary uppercase tracking-[0.3em] leading-none mb-1">Mzinduzi</p>
                        <p className="text-xs font-black text-white uppercase leading-none truncate">David Malosha Amosi</p>
                        <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">Uzinduzi: 22 Feb 2026</p>
                    </div>
                </div>
                <div className="relative z-10 hidden sm:block h-8 w-px bg-white/10"></div>
                <div className="relative z-10 flex flex-1 justify-around w-full gap-4">
                    <div className="text-center group/item hover:scale-110 transition-transform">
                        <p className="text-xl font-black text-white tracking-tighter leading-none group-hover/item:text-primary transition-colors">{stats.days}</p>
                        <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-1">Siku</p>
                    </div>
                    <div className="text-center group/item hover:scale-110 transition-transform">
                        <p className="text-xl font-black text-white tracking-tighter leading-none group-hover/item:text-primary transition-colors">{stats.months}</p>
                        <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-1">Miezi</p>
                    </div>
                    <div className="text-center group/item hover:scale-110 transition-transform">
                        <p className="text-xl font-black text-white tracking-tighter leading-none group-hover/item:text-primary transition-colors">{stats.years}</p>
                        <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-1">Miaka</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

function ContactForm() {
  const database = useDatabase();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !message || !database) {
      toast({
        variant: 'destructive',
        title: 'Tafadhali Jaza Fomu Nzima',
        description: 'Hakikisha umejaza jina, namba ya simu, na ujumbe wako.',
      });
      return;
    }
    setIsSending(true);

    const messagesRef = ref(database, 'landingMessages');
    try {
      await push(messagesRef, {
        name,
        phone,
        message,
        timestamp: serverTimestamp(),
        read: false,
      });
      toast({
        variant: 'success',
        title: 'Ujumbe Umetumwa!',
        description: 'Asante kwa maoni yako. Ujumbe wako umepokelewa.',
      });
      setName('');
      setPhone('');
      setMessage('');
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Imeshindikana Kutuma',
        description: 'Tafadhali jaribu tena baada ya muda mifupi.',
      });
    } finally {
      setIsSending(false);
    }
  };

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Habari MRS, Nahitaji msaada wa mfumo.")}`;

  return (
    <section className="w-full py-12 md:py-24">
      <div className="container px-4 md:px-6">
        <Card className="max-w-4xl mx-auto overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
          <div className="grid grid-cols-1 md:grid-cols-5">
              <div className="md:col-span-2 bg-[#4a148c] p-8 text-white flex flex-col justify-between">
                  <div className="space-y-6">
                      <h3 className="text-2xl font-black uppercase tracking-tight">Wasiliana Nasi</h3>
                      <p className="text-sm opacity-80 font-medium">Una swali, maoni, au unahitaji mfumo kwa ajili ya shule yako? Tunapatikana saa 24.</p>
                      <div className="space-y-4 pt-4">
                          <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center"><Phone className="h-4 w-4"/></div>
                              <span className="text-sm font-bold">0785 197 452</span>
                          </div>
                          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-green-400 transition-colors">
                              <div className="h-8 w-8 rounded-full bg-green-500/20 flex items-center justify-center"><MessageCircle className="h-4 w-4"/></div>
                              <span className="text-sm font-bold">WhatsApp: 0623 715 858</span>
                          </a>
                      </div>
                  </div>
                  <div className="pt-10">
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40">Mifumo Bora Tanzania</p>
                  </div>
              </div>
              <div className="md:col-span-3 p-8 bg-white">
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      <Input
                        placeholder="Jina lako"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="h-12 rounded-xl"
                      />
                      <Input
                        type="tel"
                        placeholder="Namba yako ya simu"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        className="h-12 rounded-xl"
                      />
                    </div>
                    <Textarea
                      placeholder="Andika ujumbe wako hapa..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                      className="min-h-[150px] rounded-xl"
                    />
                    <Button type="submit" className="w-full h-12 rounded-xl necta-button text-base font-black shadow-lg" disabled={isSending}>
                      {isSending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <MessageSquare className="mr-2 h-5 w-5" />}
                      TUMA UJUMBE SASA
                    </Button>
                  </form>
              </div>
          </div>
        </Card>
      </div>
    </section>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const auth = useAuth();
  const database = useDatabase();
  const { toast } = useToast();
  
  const { profile, loading: profileLoading } = useUserProfile();
  const { session, loading: sessionLoading } = useStudentSession();

  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [isPendingUnlocked, setIsPendingUnlocked] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');

  const configRef = useMemo(() => (database ? ref(database, 'systemConfig') : null), [database]);
  const { data: systemConfig } = useObject<SystemConfig>(configRef);

  const publicSchoolsQuery = useMemo(() => (database ? ref(database, 'public-school-info') : null), [database]);
  const { data: publicSchools, loading: schoolsLoading } = useList<PublicSchoolInfo>(publicSchoolsQuery);

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const dailyStatsRef = useMemo(() => (database ? ref(database, `usageStats/daily/${todayStr}`) : null), [database]);
  const { data: dailyActivity } = useList<any>(dailyStatsRef);

  const pendingSchools = useMemo(() => {
    return (publicSchools?.filter(s => s.status === 'pending') || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [publicSchools]);

  const allRegisteredSchools = useMemo(() => {
    if (!publicSchools) return [];
    return [...publicSchools].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [publicSchools]);

  const activityStats = useMemo(() => {
      if (!dailyActivity) return { admins: [], teachers: [], parents: [] };
      return {
          admins: dailyActivity.filter(u => u.role === 'admin').sort((a,b) => b.timestamp - a.timestamp),
          teachers: dailyActivity.filter(u => u.role === 'teacher').sort((a,b) => b.timestamp - a.timestamp),
          parents: dailyActivity.filter(u => u.role === 'parent').sort((a,b) => b.timestamp - a.timestamp),
      };
  }, [dailyActivity]);

  useEffect(() => {
    if (!profileLoading && profile) {
        router.push('/dashboard');
    }
  }, [profile, profileLoading, router]);

  useEffect(() => {
    if (!sessionLoading && session) {
        router.push('/student-dashboard');
    }
  }, [session, sessionLoading, router]);

  const performDemoLogin = async () => {
    const loginEmail = 'maloshadavid66@gmail.com';
    const loginPassword = '@maloshadavid1340';

    if (!auth || !database) return;
    setIsDemoLoading(true);
    try {
      await setPersistence(auth, browserSessionPersistence);
      await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
      router.push('/dashboard');
    } catch (error: any) {
    } finally {
      setIsDemoLoading(false);
    }
  };

  const isNew = (createdAt: number) => {
    const threeDaysInMs = 3 * 24 * 60 * 60 * 1000;
    return (Date.now() - (createdAt || 0)) < threeDaysInMs;
  };

  const handleUnlockPending = () => {
      if (unlockPassword.toLowerCase() === 'ivanna') {
          setIsPendingUnlocked(true);
          toast({ title: 'Panel Unlocked', variant: 'success' });
          setUnlockPassword('');
      } else {
          toast({ title: 'Nenosiri si sahihi', variant: 'destructive' });
      }
  };

  const handleLockPanel = () => {
      setIsPendingUnlocked(false);
      toast({ title: 'Panel Locked', variant: 'default' });
  };

  const sendJoiningMessage = (schoolName: string, phone: string) => {
      const cleanPhone = phone.replace(/\D/g, '');
      const price = systemConfig?.price?.toLocaleString() || '30,000';
      const message = `Habari, tumepokea ombi la usajili wa shule ya ${schoolName.toUpperCase()} kwenye mfumo wa MRS. Karibuni sana!\n\nIli kuwasha mfumo wenu, kamilisha malipo ya TSh ${price}/= (Malipo ya mara moja, Matumizi ya maisha yote).\n\nMAALIPO:\n1. Mobile: 0785197452 (DAVID MALOSHA)\n2. Bank (NBC): 028216015475 (DAVID MALOSHA AMOSI)\n\nUkishalipa, tuma picha ya muamala WhatsApp 0785197452.\nLink: https://malosha-results-system-mrs.web.app/`;
      window.location.href = `sms:${cleanPhone}?body=${encodeURIComponent(message)}`;
  };

  const paymentDataUri = useMemo(() => {
    const price = systemConfig?.price?.toLocaleString() || '30,000';
    const text = `MRS PAYMENT INFO\nName: DAVID MALOSHA\nMobile: 0785197452\nBank (NBC): 028216015475\nAmount: TSh ${price}\nSend screenshot to 0785197452.`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(text)}`;
  }, [systemConfig?.price]);

  if (profileLoading || sessionLoading) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-background">
              <div className="animate-pulse-bright">
                  <Logo showText={false} />
              </div>
          </div>
      );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <WhatsAppFab />
      <header className="px-4 lg:px-6 h-14 flex items-center bg-background/80 backdrop-blur-sm border-b z-30 sticky top-0">
        <Link href="#" className="flex items-center justify-center">
          <img src="https://i.imgur.com/2zHHfrt.jpeg" alt="Logo" className="w-8 h-8 rounded-full object-cover" crossOrigin="anonymous" />
          <span className="ml-3 text-lg font-semibold">Malosha Results System</span>
        </Link>
        <nav className="ml-auto flex gap-2 sm:gap-4">
          <Button asChild variant="ghost"><Link href="/login">Login</Link></Button>
          <Button asChild><Link href="/register">Register</Link></Button>
        </nav>
      </header>
      <main className="flex-1">
        <section className="relative w-full py-12 md:py-20">
           <div className="absolute inset-0 w-full h-full">
              <img src="https://i.imgur.com/LI7USWw.jpeg" alt="Hero" className="w-full h-full object-cover" />
           </div>
          <div className="relative z-20 container px-4 md:px-6 text-center text-primary-foreground space-y-4">
            <div className="flex flex-col items-center gap-2">
                <img src="https://i.imgur.com/2zHHfrt.jpeg" alt="Logo" className="w-32 h-32 rounded-full animate-fade-in border-4 border-white shadow-2xl object-cover" crossOrigin="anonymous" />
                <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl text-white uppercase animate-blink-color" style={{ textShadow: '2px 2px 8px rgba(0, 0, 0, 0.7)' }}>MALOSHA RESULTS SYSTEM</h1>
                <p className="text-2xl font-bold text-white/90 animate-pulse-bright tracking-widest" style={{ textShadow: '2px 2px 8px rgba(0, 0, 0, 0.5)' }}>MRS</p>
                <p className="max-w-[700px] mx-auto text-yellow-400 italic text-xl md:text-2xl pt-2" style={{ textShadow: '2px 2px 8px rgba(0, 0, 0, 0.7)' }}>Karibu! Chagua jukumu lako ili kuendelea.</p>
                <div className="pt-8">
                    <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90 font-black px-8 py-6 rounded-full shadow-2xl transition-transform hover:scale-105 active:scale-95">
                        <Link href="/guide"><BookOpenText className="mr-2 h-6 w-6" />Soma Mwongozo wa Mfumo (Guide Book)</Link>
                    </Button>
                </div>
            </div>
          </div>
        </section>
        
        <section className="w-full py-12 md:py-16">
            <div className="container px-4 md:px-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-16 max-w-6xl mx-auto items-start">
                    <div className="space-y-10 flex flex-col items-center">
                        <div className="flex flex-col items-center text-center group">
                            <div className="flex items-center gap-3 mb-2">
                                <UserPlus className="h-10 w-10 text-amber-500 animate-pulse" />
                                <h2 className="text-4xl font-black uppercase tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-amber-500 to-orange-600 leading-none">Usajili</h2>
                            </div>
                            <div className="h-1.5 w-1/2 bg-amber-500 rounded-full transform group-hover:w-full transition-all duration-500"></div>
                        </div>
                        <div className="grid grid-cols-1 gap-6 w-full max-w-sm">
                            <Button asChild className="relative h-20 w-full rounded-3xl bg-gradient-to-br from-amber-400 to-amber-600 hover:from-amber-500 hover:to-amber-700 text-slate-950 font-black text-lg shadow-[0_20px_50px_-12px_rgba(245,158,11,0.5)] transition-all duration-300 hover:-translate-y-1.5 active:scale-95 border-b-4 border-amber-800 overflow-hidden group">
                                <Link href="/register" className="flex items-center justify-start px-6 gap-4"><div className="p-3 bg-white/30 rounded-2xl group-hover:rotate-12 transition-transform shadow-inner"><Building className="h-6 w-6" /></div><span>SAJILI SHULE MPYA</span></Link>
                            </Button>
                            <Button asChild className="relative h-20 w-full rounded-3xl bg-white border-2 border-slate-200 text-slate-800 font-black text-lg shadow-[0_15px_30px_-5px_rgba(0,0,0,0.1)] transition-all duration-300 hover:-translate-y-1.5 active:scale-95 hover:border-amber-500/50 overflow-hidden group">
                                <Link href="/register-teacher" className="flex items-center justify-start px-6 gap-4"><div className="p-3 bg-amber-50 rounded-2xl group-hover:rotate-12 transition-transform shadow-sm"><UserPlus className="h-6 w-6 text-amber-600" /></div><span>SAJILI SOMO LAKO</span></Link>
                            </Button>
                        </div>
                    </div>

                    <div className="space-y-10 flex flex-col items-center">
                        <div className="flex flex-col items-center text-center group">
                            <div className="flex items-center gap-3 mb-2">
                                <LogIn className="h-10 w-10 text-blue-600 animate-pulse" />
                                <h2 className="text-4xl font-black uppercase tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-700 leading-none">Kuingia</h2>
                            </div>
                            <div className="h-1.5 w-1/2 bg-blue-600 rounded-full transform group-hover:w-full transition-all duration-500"></div>
                        </div>
                        <div className="grid grid-cols-1 gap-6 w-full max-w-sm">
                            <Button onClick={performDemoLogin} disabled={isDemoLoading} className="relative h-20 w-full rounded-3xl bg-gradient-to-br from-blue-400 to-blue-600 text-white font-black text-lg shadow-[0_20px_50px_-12px_rgba(37,99,235,0.4)] transition-all duration-300 hover:-translate-y-1.5 active:scale-95 border-b-4 border-blue-800 overflow-hidden group">
                                <div className="flex items-center justify-start px-6 gap-4 w-full"><div className="p-3 bg-white/20 rounded-2xl group-hover:scale-110 transition-transform">{isDemoLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : <School className="h-6 w-6" />}</div><span className="truncate uppercase">Shule ya mfano</span></div>
                            </Button>
                            <Button asChild className="relative h-20 w-full rounded-3xl bg-[#4a148c] text-white font-black text-lg shadow-[0_20px_50px_-12px_rgba(74,20,140,0.5)] transition-all duration-300 hover:-translate-y-1.5 active:scale-95 border-b-4 border-indigo-950 overflow-hidden group">
                                <Link href="/login" className="flex items-center justify-start px-6 gap-4"><div className="p-3 bg-white/20 rounded-2xl group-hover:translate-x-1 transition-transform"><LogIn className="h-6 w-6" /></div><span>INGIA KWENYE MFUMO</span></Link>
                            </Button>
                            <Button asChild className="relative h-20 w-full rounded-3xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white font-black text-lg shadow-[0_20px_50px_-12px_rgba(16,185,129,0.4)] transition-all duration-300 hover:-translate-y-1.5 active:scale-95 border-b-4 border-emerald-900 overflow-hidden group">
                                <Link href="/student-login" className="flex items-center justify-start px-6 gap-4"><div className="p-3 bg-white/20 rounded-2xl group-hover:scale-110 transition-transform"><Users className="h-6 w-6" /></div><span>MZAZI/MWANAFUNZI</span></Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
        
        <section className="w-full py-12 md:py-24 lg:py-32 bg-muted/40">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2"><h2 className="text-3xl font-black tracking-tighter sm:text-5xl uppercase">Mfumo wa Kisasa wa Shule</h2><p className="max-w-[900px] text-muted-foreground md:text-xl font-medium">Pata zana zote unazohitaji ili kurahisisha usimamizi wa matokeo, uchambuzi, na mawasiliano katika eneo moja.</p></div>
            </div>
            <div className="mx-auto mt-12 max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                <Card className="w-full border-primary border-4 shadow-2xl rounded-[3rem] overflow-hidden">
                   <CardHeader className="text-center bg-primary/5 py-10"><p className="text-xs font-black text-primary uppercase tracking-[0.3em] mb-2">GHARAMA YA MFUMO</p><p className="text-6xl font-black text-slate-900 tracking-tighter">TSh {systemConfig?.price?.toLocaleString() || '30,000'}/=</p><p className="font-bold text-slate-500 mt-2 uppercase text-xs">Malipo ya Mara Moja, Matumizi ya Maisha</p></CardHeader>
                   <CardContent className="space-y-6 p-10 bg-white"><h3 className="font-black text-center text-xl uppercase tracking-tight border-b pb-4">Kwa Nini MRS?</h3><ul className="space-y-4"><li className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100"><CheckCircle className="h-6 w-6 text-green-500 mt-1 shrink-0" /><p className="text-sm font-medium leading-relaxed"><strong className="text-slate-900 block font-black uppercase text-xs mb-1">Lifetime Ownership</strong>Hakuna ada ya mwaka wala mwezi. Shule inamiliki mfumo milele kwa malipo ya mara moja tu.</p></li><li className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100"><CheckCircle className="h-6 w-6 text-green-500 mt-1 shrink-0" /><p className="text-sm font-medium leading-relaxed"><strong className="text-slate-900 block font-black uppercase text-xs mb-1">Simplicity</strong>Umeandaliwa kwa Kiswahili na Kiingereza ili kila mwalimu na mzazi aweze kuutumia bila mafunzo magumu.</p></li></ul></CardContent>
                </Card>
                <Card className="w-full border-indigo-600 border-4 shadow-2xl rounded-[3rem] overflow-hidden bg-white p-8">
                    <CardHeader className="p-0 mb-6 text-center"><div className="flex items-center justify-center gap-2 text-indigo-600 mb-2"><QrCode className="h-6 w-6" /><CardTitle className="text-xl font-black uppercase tracking-tight">Scan kufanya malipo</CardTitle></div><CardDescription className="text-xs font-bold uppercase text-slate-500">Scan QR Code hii kuona taarifa za malipo</CardDescription></CardHeader>
                    <CardContent className="flex flex-col items-center gap-6 p-0"><div className="relative group p-6 bg-slate-50 rounded-[2rem] border-2 border-dashed border-indigo-200 transition-all hover:bg-white hover:border-indigo-400"><div className="absolute -top-3 -right-3 bg-indigo-600 text-white p-2 rounded-xl shadow-lg z-10 animate-bounce"><ShieldCheck className="h-5 w-5" /></div><img src={paymentDataUri} alt="QR" width={200} height={200} className="rounded-2xl shadow-inner mix-blend-multiply" /></div><div className="w-full space-y-4 pt-4 border-t border-dashed border-slate-200"><div className="flex items-center gap-4 p-3 bg-indigo-50 rounded-2xl border border-indigo-100"><div className="h-10 w-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center shrink-0"><Phone className="h-5 w-5" /></div><div><p className="text-[10px] font-black text-indigo-900/50 uppercase tracking-widest leading-none mb-1">Mobile Money</p><p className="text-lg font-black text-indigo-900 leading-none">0785 197 452</p><p className="text-[10px] font-bold text-indigo-600 uppercase">David Malosha</p></div></div><div className="flex items-center gap-4 p-3 bg-emerald-50 rounded-2xl border border-emerald-100"><div className="h-10 w-10 bg-emerald-600 text-white rounded-xl flex items-center justify-center shrink-0"><Building className="h-5 w-5" /></div><div className="min-w-0"><p className="text-[10px] font-black text-emerald-900/50 uppercase tracking-widest leading-none mb-1">Bank Account</p><p className="text-lg font-black text-emerald-900 leading-none truncate">028216015475</p><p className="text-[10px] font-bold text-emerald-600 uppercase truncate">David Malosha Amosi</p></div></div></div><p className="text-[10px] text-center text-slate-400 font-medium italic mt-2">"Ukishalipa, tuma picha ya muamala WhatsApp namba 0785 197 452."</p></CardContent>
                </Card>
            </div>
          </div>
        </section>

        <section className="w-full py-12 md:py-24 border-t border-dashed border-primary/10">
            <div className="container px-4 md:px-6 space-y-16">
                <div className="space-y-6">
                    <div className="flex flex-col items-center text-center space-y-2"><Badge variant="outline" className="text-yellow-600 border-yellow-200 bg-yellow-50 px-4 py-1 uppercase font-black tracking-widest cursor-help">System Owner Control</Badge><h2 className="text-3xl font-black uppercase tracking-tighter">UDHIBITI WA MFUMO</h2><p className="text-muted-foreground text-sm max-w-2xl font-medium">Sehemu hii ni ya msimamizi mkuu kwa ajili ya kutoa matangazo ya kitaifa na kufuatilia shule.</p></div>
                    {!isPendingUnlocked ? (
                        <div className="max-w-md mx-auto p-8 border-2 border-dashed border-primary/20 rounded-[2rem] bg-white shadow-xl text-center space-y-6 animate-in fade-in zoom-in"><div className="relative mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center"><Lock className="h-8 w-8 text-primary" />{pendingSchools.length > 0 && (<span className="absolute -top-3 -right-3 flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-xs text-white font-black animate-pulse shadow-xl ring-4 ring-white">{pendingSchools.length}</span>)}</div><div><h4 className="font-black uppercase text-slate-800">Sehemu Imefungwa</h4><p className="text-xs font-bold text-muted-foreground uppercase mt-1">Ingiza neno la siri kuona udhibiti mkuu</p>{pendingSchools.length > 0 && (<div className="mt-4 flex items-center justify-center gap-2 text-red-600 font-black text-[10px] uppercase tracking-widest bg-red-50 py-2 rounded-xl animate-pulse"><Bell className="h-3 w-3" /><span>Mashule Mapya: {pendingSchools.length} yanasubiri</span></div>)}</div><div className="flex gap-2"><Input type="password" placeholder="Neno la siri..." className="necta-input h-11" value={unlockPassword} onChange={(e) => setUnlockPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleUnlockPending()} /><Button onClick={handleUnlockPending} className="necta-button h-11"><Unlock className="h-4 w-4" /></Button></div></div>
                    ) : (
                        <div className="space-y-12">
                            <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900 p-6 rounded-[2rem] border border-white/10 shadow-2xl"><div className="flex items-center gap-4"><div className="p-3 bg-primary/20 rounded-2xl"><Sparkles className="h-6 w-6 text-primary" /></div><div><h4 className="text-white font-black uppercase text-lg tracking-tight leading-none">Management Panel</h4><p className="text-primary text-[10px] font-bold uppercase tracking-widest mt-1">Status: Authenticated</p></div></div><Button variant="outline" size="sm" onClick={handleLockPanel} className="bg-red-50 text-red-600 border-red-100 hover:bg-red-100 rounded-full h-11 px-8 font-black uppercase tracking-widest shadow-lg"><LogOut className="mr-2 h-4 w-4" /> LOCK & LOGOUT</Button></div>
                            
                            <Tabs defaultValue="activity" className="w-full">
                                <TabsList className="grid w-full grid-cols-4 h-16 bg-muted/20 p-1 rounded-2xl mb-8">
                                    <TabsTrigger value="activity" className="h-full font-black text-xs uppercase gap-2">
                                        <Activity className="h-4 w-4" /> Activity (Leo)
                                        {dailyActivity?.length > 0 && <Badge className="bg-red-600 h-5 px-1.5 ml-1">{dailyActivity.length}</Badge>}
                                    </TabsTrigger>
                                    <TabsTrigger value="broadcasts" className="h-full font-black text-xs uppercase gap-2"><Megaphone className="h-4 w-4" /> Broadcasts</TabsTrigger>
                                    <TabsTrigger value="schools" className="h-full font-black text-xs uppercase gap-2">
                                        <Building className="h-4 w-4" /> Schools
                                        {pendingSchools.length > 0 && <Badge className="bg-red-600 h-5 px-1.5 ml-1">{pendingSchools.length}</Badge>}
                                    </TabsTrigger>
                                    <TabsTrigger value="motivation" className="h-full font-black text-xs uppercase gap-2"><Sparkles className="h-4 w-4" /> Motivation</TabsTrigger>
                                </TabsList>

                                <TabsContent value="activity" className="animate-in fade-in duration-500">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <Card className="bg-white border-2 border-blue-100 rounded-[2rem] overflow-hidden shadow-xl">
                                            <CardHeader className="bg-blue-600 text-white p-4">
                                                <CardTitle className="text-sm font-black uppercase flex items-center justify-between">
                                                    <span>Wakuu wa Shule</span>
                                                    <Badge className="bg-white text-blue-600 h-5 px-2">{activityStats.admins.length}</Badge>
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent className="p-0">
                                                <ScrollArea className="h-[400px]">
                                                    <div className="divide-y">
                                                        {activityStats.admins.map((u, i) => (
                                                            <div key={i} className="p-4 flex items-center justify-between hover:bg-blue-50 transition-colors">
                                                                <div className="min-w-0 flex-1">
                                                                    <p className="font-black text-xs uppercase truncate text-slate-800">{u.name}</p>
                                                                    <p className="text-[9px] font-bold text-muted-foreground truncate uppercase">{u.schoolName}</p>
                                                                </div>
                                                                <div className="flex items-center gap-1.5 text-[9px] font-mono text-slate-400">
                                                                    <Clock className="h-3 w-3" /> {format(new Date(u.timestamp), 'HH:mm')}
                                                                </div>
                                                            </div>
                                                        ))}
                                                        {activityStats.admins.length === 0 && <div className="py-20 text-center opacity-30 italic text-xs">Hakuna aliyepo.</div>}
                                                    </div>
                                                </ScrollArea>
                                            </CardContent>
                                        </Card>

                                        <Card className="bg-white border-2 border-emerald-100 rounded-[2rem] overflow-hidden shadow-xl">
                                            <CardHeader className="bg-emerald-600 text-white p-4">
                                                <CardTitle className="text-sm font-black uppercase flex items-center justify-between">
                                                    <span>Walimu wa Masomo</span>
                                                    <Badge className="bg-white text-emerald-600 h-5 px-2">{activityStats.teachers.length}</Badge>
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent className="p-0">
                                                <ScrollArea className="h-[400px]">
                                                    <div className="divide-y">
                                                        {activityStats.teachers.map((u, i) => (
                                                            <div key={i} className="p-4 flex items-center justify-between hover:bg-emerald-50 transition-colors">
                                                                <div className="min-w-0 flex-1">
                                                                    <p className="font-black text-xs uppercase truncate text-slate-800">{u.name}</p>
                                                                    <p className="text-[9px] font-bold text-muted-foreground truncate uppercase">{u.schoolName}</p>
                                                                </div>
                                                                <div className="flex items-center gap-1.5 text-[9px] font-mono text-slate-400">
                                                                    <Clock className="h-3 w-3" /> {format(new Date(u.timestamp), 'HH:mm')}
                                                                </div>
                                                            </div>
                                                        ))}
                                                        {activityStats.teachers.length === 0 && <div className="py-20 text-center opacity-30 italic text-xs">Hakuna aliyepo.</div>}
                                                    </div>
                                                </ScrollArea>
                                            </CardContent>
                                        </Card>

                                        <Card className="bg-white border-2 border-orange-100 rounded-[2rem] overflow-hidden shadow-xl">
                                            <CardHeader className="bg-orange-600 text-white p-4">
                                                <CardTitle className="text-sm font-black uppercase flex items-center justify-between">
                                                    <span>Wazazi / Wanafunzi</span>
                                                    <Badge className="bg-white text-orange-600 h-5 px-2">{activityStats.parents.length}</Badge>
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent className="p-0">
                                                <ScrollArea className="h-[400px]">
                                                    <div className="divide-y">
                                                        {activityStats.parents.map((u, i) => (
                                                            <div key={i} className="p-4 flex items-center justify-between hover:bg-orange-50 transition-colors">
                                                                <div className="min-w-0 flex-1">
                                                                    <p className="font-black text-xs uppercase truncate text-slate-800">{u.name}</p>
                                                                    <p className="text-[9px] font-bold text-muted-foreground truncate uppercase">{u.schoolName}</p>
                                                                </div>
                                                                <div className="flex items-center gap-1.5 text-[9px] font-mono text-slate-400">
                                                                    <Clock className="h-3 w-3" /> {format(new Date(u.timestamp), 'HH:mm')}
                                                                </div>
                                                            </div>
                                                        ))}
                                                        {activityStats.parents.length === 0 && <div className="py-20 text-center opacity-30 italic text-xs">Hakuna aliyepo.</div>}
                                                    </div>
                                                </ScrollArea>
                                            </CardContent>
                                        </Card>
                                    </div>
                                </TabsContent>

                                <TabsContent value="broadcasts" className="animate-in fade-in duration-500">
                                    <DirectorAnnouncementManager />
                                </TabsContent>

                                <TabsContent value="schools" className="animate-in fade-in duration-500 space-y-8">
                                    <Card className="border-2 border-slate-200 rounded-[2rem] overflow-hidden bg-white shadow-xl">
                                        <div className="p-6 bg-muted/20 border-b flex items-center justify-between">
                                            <h3 className="font-black text-xs uppercase tracking-widest">Maombi Mapya (Pending Approval)</h3>
                                            <Badge className="bg-red-600 px-3 h-6 font-black">{pendingSchools.length}</Badge>
                                        </div>
                                        <div className="overflow-x-auto">
                                            <Table className="necta-table mt-0">
                                                <TableHeader>
                                                    <TableRow className="bg-muted/50">
                                                        <TableHead className="w-[50px] font-black text-center">#</TableHead>
                                                        <TableHead className="text-left font-black uppercase text-[10px]">Shule</TableHead>
                                                        <TableHead className="text-center font-black uppercase text-[10px]">ID</TableHead>
                                                        <TableHead className="text-center font-black uppercase text-[10px]">Mawasiliano</TableHead>
                                                        <TableHead className="text-right font-black uppercase text-[10px]">Action</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {pendingSchools.map((s, idx) => (
                                                        <TableRow key={idx} className="hover:bg-yellow-50/50 group transition-colors">
                                                            <TableCell className="text-center font-bold opacity-30">{idx + 1}</TableCell>
                                                            <TableCell className="py-4"><div className="flex items-center gap-3"><span className="font-black text-xs uppercase text-slate-800">{s.name}</span>{isNew(s.createdAt) && (<Badge className="bg-red-600 text-white text-[8px] h-4 font-black animate-pulse">NEW</Badge>)}</div></TableCell>
                                                            <TableCell className="text-center"><Badge variant="secondary" className="text-[10px] font-mono font-black">{s.id}</Badge></TableCell>
                                                            <TableCell className="text-center"><a href={`tel:${s.adminPhone}`} className="text-[10px] font-mono font-bold text-primary hover:underline">{s.adminPhone}</a></TableCell>
                                                            <TableCell className="text-right"><Button variant="ghost" size="sm" className="h-9 w-9 p-0 text-primary border" onClick={() => sendJoiningMessage(s.name, s.adminPhone)}><Send className="h-4 w-4" /></Button></TableCell>
                                                        </TableRow>
                                                    ))}
                                                    {pendingSchools.length === 0 && <TableRow><TableCell colSpan={5} className="py-12 text-center opacity-30 italic">Hakuna maombi mapya.</TableCell></TableRow>}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </Card>

                                    <Card className="border-2 border-slate-200 rounded-[2rem] overflow-hidden bg-white shadow-xl">
                                        <div className="p-6 bg-slate-900 text-white border-b flex items-center justify-between">
                                            <h3 className="font-black text-xs uppercase tracking-widest">Shule Zilizosajiliwa (All Registered)</h3>
                                            <Badge className="bg-primary px-3 h-6 font-black">{allRegisteredSchools.length}</Badge>
                                        </div>
                                        <ScrollArea className="h-[500px]">
                                            <Table className="necta-table mt-0">
                                                <TableHeader>
                                                    <TableRow className="bg-muted/50">
                                                        <TableHead className="w-[50px] font-black text-center">#</TableHead>
                                                        <TableHead className="text-left font-black uppercase text-[10px]">Shule</TableHead>
                                                        <TableHead className="text-center font-black uppercase text-[10px]">School ID</TableHead>
                                                        <TableHead className="text-left font-black uppercase text-[10px]">Mkuu wa Shule</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {allRegisteredSchools.map((s, idx) => (
                                                        <TableRow key={s.id} className="hover:bg-muted/30 transition-colors">
                                                            <TableCell className="text-center font-bold opacity-30">{idx + 1}</TableCell>
                                                            <TableCell className="font-black text-xs uppercase text-slate-800 py-4">
                                                                <div className="flex items-center gap-2">{s.name}{s.status === 'pending' && <Badge variant="secondary" className="text-[7px] h-3 bg-yellow-400 text-yellow-900">PENDING</Badge>}</div>
                                                            </TableCell>
                                                            <TableCell className="text-center font-mono font-bold text-xs text-primary">{s.id}</TableCell>
                                                            <TableCell className="font-bold text-xs uppercase text-slate-600">{s.adminName || 'N/A'}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </ScrollArea>
                                    </Card>
                                </TabsContent>

                                <TabsContent value="motivation" className="animate-in fade-in duration-500">
                                    <MotivationManager />
                                </TabsContent>
                            </Tabs>
                        </div>
                    )}
                </div>
            </div>
        </section>
        <ContactForm /><SystemInfoBadge />
      </main>
      <footer className="bg-[#020617] text-white"><div className="container py-16 px-4 md:px-6"><div className="grid grid-cols-1 md:grid-cols-3 gap-12"><div className="space-y-6"><Link href="#" className="flex items-center space-x-3"><img src="https://i.imgur.com/2zHHfrt.jpeg" alt="Logo" className="w-12 h-12 rounded-full border-2 border-white/10" crossOrigin="anonymous" /><span className="text-2xl font-black uppercase tracking-tighter">MRS SYSTEM</span></Link><p className="text-sm text-slate-400 font-medium leading-relaxed">Mfumo bora na rahisi zaidi kwa usimamizi wa matokeo ya kitaaluma (O-Level, A-Level & Primary) nchini Tanzania. Umekidhi vigezo vyote vya NECTA.</p><div className="flex gap-4"><a href={`https://wa.me/${WHATSAPP_NUMBER}`} className="h-10 w-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-green-500 transition-colors"><MessageCircle className="h-5 w-5"/></a></div></div><div className="space-y-6"><h4 className="text-sm font-black uppercase tracking-widest text-slate-500">Quick Links</h4><ul className="space-y-3 text-sm font-bold text-slate-300"><li><Link href="/login" className="hover:text-primary transition-colors">Ingia Kwenye Mfumo</Link></li><li><Link href="/register" className="hover:text-primary transition-colors">Sajili Shule Yako</Link></li><li><Link href="/guide" className="hover:text-primary transition-colors">Mwongozo wa Mfumo</Link></li><li><Link href="/student-login" className="hover:text-primary transition-colors">Tazama Matokeo</Link></li></ul></div><div className="space-y-6"><h4 className="text-sm font-black uppercase tracking-widest text-slate-500">Legal & Support</h4><p className="text-xs text-slate-400 leading-relaxed font-medium">Haki zote za kiakili na kisheria za mfumo huu zinamilikiwa na <strong>David Malosha Amosi</strong>. Hairuhusiwi kunakili wala kusambaza bila idhini ya mmiliki.</p></div></div><div className="mt-16 border-t border-white/5 pt-8 text-center"><p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">© {new Date().getFullYear()} Malosha Results System. Imetengenezwa na David Malosha Amosi, Mkurugenzi Mkuu wa Mifumo Bora Tanzania.</p></div></div></footer>
    </div>
  );
}
