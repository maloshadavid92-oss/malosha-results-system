'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth, useUserProfile, useDatabase, useObject, useList } from '@/firebase';
import { signOut } from 'firebase/auth';
import { ref, update, serverTimestamp, onValue } from 'firebase/database';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
  SidebarTrigger,
  SidebarMenuBadge,
} from '@/components/ui/sidebar';
import { Logo } from '@/components/logo';
import {
  LayoutDashboard,
  FileText,
  Settings,
  LogOut,
  ChevronDown,
  UserPlus,
  Users,
  Award,
  BarChart3,
  FileBarChart,
  MessageSquare,
  BookUser,
  HelpCircle,
  Inbox,
  AlertTriangle,
  Building,
  ShieldAlert,
  Wrench,
  BarChart2,
  ArrowLeftRight,
  Info,
  Mail,
  GraduationCap,
  CreditCard,
  Loader2,
  UserCog,
  ShieldX,
  LogIn,
  Hourglass,
  FileSpreadsheet,
  Eye,
  Smartphone,
  BookOpen,
  AlertCircle,
  Wifi,
  WifiOff,
  MessagesSquare,
  CalendarRange,
  MessageCircle,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { SchoolSettings, UserProfile, DirectorMessage, PublicSchoolInfo, LandingMessage, SystemConfig, ParentMessage } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { SplashScreen } from '@/components/splash-screen';

const translations = {
  sw: {
    dashboard: 'Dashboard',
    studentRegistration: 'Sajili Wanafunzi',
    studentList: 'Orodha ya Wanafunzi',
    enterResults: 'Ingiza Matokeo',
    schoolResults: 'Matokeo ya Shule',
    analysis: 'Uchambuzi',
    reports: 'Ripoti',
    parentMessaging: 'Ujumbe kwa Wazazi',
    settings: 'Mipangilio',
    academicOffice: 'Ofisi ya Taaluma',
    parentMessages: 'Ujumbe kutoka kwa mzazi',
    helpAndGuide: 'Msaada & Mwongozo',
    directorChat: 'Wasiliana na Mkurugenzi',
    resultsCabinet: 'Benki ya Matokeo',
    scoreSheet: 'Score Sheet',
    resultsVisibility: 'Uonekano wa Matokeo',
    takeHomeAssignments: 'Take Home Assignments',
    dataManagement: 'Usimamizi wa Data',
    statistics: 'Takwimu',
    messagesFromSchools: 'Ujumbe Kutoka Shuleni',
    landingMessages: 'Maoni ya Wavuti',
    landingMessagesFull: 'Maoni ya Wavuti',
    manageTeachers: 'Usimamizi wa Walimu',
    modificationPeriodExpiredTitle: 'MUDA WA MAREKEBISHO YA BURE UMEISHA',
    modificationPeriodExpiredDesc: 'Miezi mitatu ya mwanzo tangi shule kuanza kutumia mfumo imeisha.',
    freeModificationCountdownTitle: 'MUDA WA MAREKEBISHO YA BURE',
    freeModificationCountdownDesc: 'Imesalia siku {days} kabla ya muda wa marekekebisho kukamilika.',
    mySubjectPortal: 'My Subject Portal',
    logout: 'Toka',
    accountBlocked: 'Akaunti Imefungiwa',
    accountBlockedDesc: 'Akaunti yako imezuiliwa na uongozi. Tafadhali wasiliana na Mkurugenzi au Mkuu wa Shule.',
    accountPending: 'Usajili Unasubiri Uthibitisho',
    accountPendingDesc: 'Maombi yako ya kujiunga yamepokelewa na sasa yanasubiri kuthibitishwa na Mkuu wa Shule kupitia ofisi ya taaluma.',
    backToLogin: 'Rudi Kwenye Kuingia',
    signingOut: 'Welcome Again',
    billingInstructions: 'Maelekezo ya Malipo:',
    lifetimeExplanation: 'Malipo ya Mara Moja, Matumizi ya Maisha Yote. Ukishalipia mfumo huu, hakuna malipo ya mwezi wala ya mwaka. Ukimiliki umemiliki milele kwa ajili ya shule yako.',
    paymentProcedure: 'MUHIMU: Baada ya kulipia, tuma picha ya muamala WhatsApp 0785 197 452 ili akaunti yako iwashwe haraka.'
  },
  en: {
    dashboard: 'Dashboard',
    studentRegistration: 'Student Registration',
    studentList: 'Student List',
    enterResults: 'Enter Results',
    schoolResults: 'School Results',
    analysis: 'Analysis',
    reports: 'Reports',
    parentMessaging: 'Parent Messaging',
    settings: 'Settings',
    academicOffice: 'Academic Office',
    parentMessages: 'Messages from Parents',
    helpAndGuide: 'Help & Guide',
    directorChat: 'Chat with Director',
    resultsCabinet: 'Bank of Results',
    scoreSheet: 'Score Sheet',
    resultsVisibility: 'Students Results Visibility',
    takeHomeAssignments: 'Take Home Assignments',
    dataManagement: 'Data Management',
    statistics: 'Statistics',
    messagesFromSchools: 'Messages from Schools',
    landingMessages: 'Landing Page Messages',
    landingMessagesFull: 'Landing Page Messages',
    manageTeachers: 'Manage Teachers',
    modificationPeriodExpiredTitle: 'FREE MODIFICATION PERIOD EXPIRED',
    modificationPeriodExpiredDesc: 'The initial 3 months of free modifications have expired.',
    freeModificationCountdownTitle: 'FREE MODIFICATION PERIOD',
    freeModificationCountdownDesc: 'There are {days} days remaining in your free modification period.',
    mySubjectPortal: 'My Subject Portal',
    logout: 'Log out',
    accountBlocked: 'Account Blocked',
    accountBlockedDesc: 'Your account has been restricted. Please contact the Director or School Head.',
    accountPending: 'Registration Pending Approval',
    accountPendingDesc: 'Your registration request has been received and is currently waiting for approval from the Headmaster via the academic office.',
    backToLogin: 'Back to Login',
    signingOut: 'Welcome Again',
    billingInstructions: 'Payment Instructions:',
    lifetimeExplanation: 'One-time Payment, Lifetime Usage. Once paid, there are no monthly or yearly fees. You own it forever for your school.',
    paymentProcedure: 'IMPORTANT: After payment, send transaction screenshot to WhatsApp 0785 197 452 for instant activation.'
  }
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, loading: profileLoading } = useUserProfile();
  const auth = useAuth();
  const database = useDatabase();
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = React.useState('');
  const [isSigningOut, setIsSigningOut] = React.useState(false);
  const [isOnline, setIsOnline] = React.useState(true);
  
  const isDirector = profile?.role === 'director';
  const isTeacher = profile?.role === 'teacher';
  const isAdmin = profile?.role === 'admin';

  const settingsRef = React.useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null),
    [database, profile?.schoolId]
  );
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);
  
  const schoolDetailsRef = React.useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/details`) : null),
    [database, profile?.schoolId]
  );
  const { data: schoolDetails } = useObject<{ status: 'pending' | 'active' | 'blocked'; createdAt?: number }>(schoolDetailsRef);

  const configRef = React.useMemo(
    () => (database ? ref(database, 'systemConfig') : null),
    [database]
  );
  const { data: systemConfig } = useObject<SystemConfig>(configRef);

  const allMessagesRef = React.useMemo(() => (database && isDirector && !profile?.isImpersonating ? ref(database, 'directorMessages') : null), [database, isDirector, profile?.isImpersonating]);
  const { data: allMessagesData } = useList<any>(allMessagesRef);

  const landingMessagesRef = React.useMemo(() => (database && isDirector && !profile?.isImpersonating ? ref(database, 'landingMessages') : null), [database, isDirector, profile?.isImpersonating]);
  const { data: landingMessages } = useList<LandingMessage>(landingMessagesRef);

  const schoolsNotifyRef = React.useMemo(() => (database && isDirector && !profile?.isImpersonating ? ref(database, 'public-school-info') : null), [database, isDirector, profile?.isImpersonating]);
  const { data: schoolsForNotification } = useList<PublicSchoolInfo>(schoolsNotifyRef);

  const schoolMessagesRef = React.useMemo(() => (database && profile?.schoolId ? ref(database, `directorMessages/${profile.schoolId}/messages`) : null), [database, profile?.schoolId]);
  const { data: schoolMessagesData } = useList<DirectorMessage>(schoolMessagesRef);

  const pMessagesRef = React.useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/parentMessages`) : null), [database, profile?.schoolId]);
  const { data: parentMessages } = useList<ParentMessage>(pMessagesRef);

  const unreadMessagesCount = React.useMemo(() => {
    if (!allMessagesData) return 0;
    let count = 0;
    allMessagesData.forEach(schoolConvo => {
      if (schoolConvo.messages) {
        Object.values(schoolConvo.messages).forEach((msg: any) => {
          if (msg.sender === 'school' && !msg.read) count++;
        });
      }
    });
    return count;
  }, [allMessagesData]);

  const unreadLandingCount = React.useMemo(() => {
    if (!landingMessages) return 0;
    return landingMessages.filter(m => m.read === false).length;
  }, [landingMessages]);

  const pendingSchoolsCount = React.useMemo(() => {
    if (!schoolsForNotification) return 0;
    return schoolsForNotification.filter(s => s.status === 'pending').length;
  }, [schoolsForNotification]);

  const schoolUnreadCount = React.useMemo(() => {
    if (!schoolMessagesData) return 0;
    return schoolMessagesData.filter(msg => msg.sender === 'director' && !msg.read).length;
  }, [schoolMessagesData]);

  const unreadParentCount = React.useMemo(() => {
    if (!parentMessages) return 0;
    return parentMessages.filter(m => !m.read).length;
  }, [parentMessages]);

  const logoUrl = settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg';

  const t = React.useCallback((key: keyof typeof translations.en) => {
    const forceEnglish = settings?.educationLevel === 'O-LEVEL' || settings?.educationLevel === 'A-LEVEL';
    if (forceEnglish) return translations.en[key] || key;
    const lang = settings?.language || 'sw';
    return lang === 'sw' ? (translations.sw[key as keyof typeof translations.sw] || translations.en[key] || key) : (translations.en[key] || key);
  }, [settings?.educationLevel, settings?.language]);

  React.useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  React.useEffect(() => {
    if (!database || !profile?.id || !profile.schoolId || profile.isImpersonating) return;
    
    if (profile.schoolName) {
      localStorage.setItem('last_school_name', profile.schoolName);
    }

    const lastLoggedKey = `last_activity_logged_${profile.id}`;
    const lastLogged = localStorage.getItem(lastLoggedKey);
    const now = Date.now();
    
    if (!lastLogged || (now - parseInt(lastLogged)) > 3600000) {
        const today = format(new Date(), 'yyyy-MM-dd');
        const updates: { [key: string]: any } = {};
        
        updates[`/schools/${profile.schoolId}/details/lastActive`] = serverTimestamp();
        updates[`/public-school-info/${profile.schoolId}/lastActive`] = serverTimestamp();
        updates[`/userActivity/${profile.id}`] = {
            id: profile.id,
            name: profile.name,
            role: profile.role,
            schoolId: profile.schoolId,
            schoolName: profile.schoolName,
            phone: profile.phone || 'N/A',
            lastSeen: serverTimestamp()
        };
        updates[`/usageStats/daily/${today}/${profile.id}`] = {
            role: profile.role,
            schoolId: profile.schoolId,
            name: profile.name,
            schoolName: profile.schoolName,
            phone: profile.phone || 'N/A',
            timestamp: serverTimestamp()
        };
        
        update(ref(database), updates)
          .then(() => localStorage.setItem(lastLoggedKey, now.toString()))
          .catch(console.error);
    }
  }, [database, profile?.id, profile?.schoolId, profile?.isImpersonating, profile?.schoolName]);

  React.useEffect(() => {
    if (!profileLoading && !user && !isSigningOut) {
      router.push('/login');
    }
  }, [user, profileLoading, router, isSigningOut]);

  React.useEffect(() => {
    setCurrentDate(format(new Date(), 'EEEE, MMMM d, yyyy'));
  }, []);

  const handleLogout = async () => {
    if (auth) {
      setIsSigningOut(true);
      await new Promise(resolve => setTimeout(resolve, 1200));
      localStorage.removeItem('impersonatedSchoolId');
      localStorage.removeItem('impersonatedSchoolName');
      await signOut(auth);
      window.location.href = '/login';
    }
  };

  const handleExitImpersonation = () => {
    localStorage.removeItem('impersonatedSchoolId');
    localStorage.removeItem('impersonatedSchoolName');
    window.location.href = '/dashboard';
  };

  const handleSpecialSwitch = () => {
    if (profile?.isImpersonating) {
      handleExitImpersonation();
      return;
    }

    if (profile?.linkedSchoolId) {
        localStorage.setItem('impersonatedSchoolId', profile.linkedSchoolId);
        localStorage.setItem('impersonatedSchoolName', profile.linkedSchoolName || "Linked School");
        window.location.href = '/dashboard';
    }
  };

  if (isSigningOut) {
    const schoolName = typeof window !== 'undefined' ? localStorage.getItem('last_school_name') : '';
    return <SplashScreen isVisible={true} message={`WELCOME AGAIN ${schoolName?.toUpperCase() || ''}`} />;
  }

  if (profileLoading && !profile) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background z-[2000]">
        <div className="animate-pulse-bright">
          <Logo showText={false} />
        </div>
      </div>
    );
  }

  if (!user || !profile) return null;

  const isTeacherBlocked = isTeacher && (profile as any).status === 'blocked';
  if (isTeacherBlocked) {
    return (
        <main className="fixed inset-0 z-[3000] flex flex-col items-center justify-center bg-background p-4">
            <Card className="w-full max-w-lg shadow-2xl border-destructive/20 animate-in zoom-in duration-500 text-center">
                <CardHeader>
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600 mb-4">
                        <ShieldX className="h-8 w-8" />
                    </div>
                    <CardTitle className="text-2xl font-black uppercase text-destructive tracking-tight">{t('accountBlocked')}</CardTitle>
                    <CardDescription>{t('accountBlockedDesc')}</CardDescription>
                </CardHeader>
                <CardFooter className="flex flex-col gap-3">
                    <Button className="w-full h-12 font-bold bg-destructive hover:bg-destructive/90" onClick={handleLogout}>
                        <LogIn className="mr-2 h-4 w-4" />
                        {t('backToLogin')}
                    </Button>
                </CardFooter>
            </Card>
        </main>
    );
  }

  const isTeacherPending = isTeacher && (profile as any).status === 'pending';
  if (isTeacherPending) {
    return (
        <main className="fixed inset-0 z-[3000] flex flex-col items-center justify-center bg-background p-4">
            <Card className="w-full max-w-lg shadow-2xl border-primary/20 animate-in zoom-in duration-500 text-center">
                <CardHeader>
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100 text-yellow-600 mb-4 animate-pulse">
                        <Hourglass className="h-8 w-8" />
                    </div>
                    <CardTitle className="text-2xl font-black uppercase tracking-tight">{t('accountPending')}</CardTitle>
                    <CardDescription>{t('accountPendingDesc')}</CardDescription>
                </CardHeader>
                <CardFooter className="flex flex-col gap-3">
                    <Button className="w-full h-12 font-bold necta-button" onClick={handleLogout}>
                        <LogOut className="mr-2 h-4 w-4" />
                        {t('logout')}
                    </Button>
                </CardFooter>
            </Card>
        </main>
    );
  }

  const isPending = !isDirector && !profile.isImpersonating && schoolDetails?.status === 'pending';
  if (isPending) {
      return (
        <main className="fixed inset-0 z-[3000] flex flex-col items-center justify-start sm:justify-center bg-background p-4 overflow-y-auto">
            <Card className="w-full max-w-lg shadow-2xl border-primary/20 animate-in zoom-in duration-500 rounded-[2.5rem] my-auto">
                <CardHeader className="text-center bg-primary/5 pb-8 rounded-t-[2.5rem]">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100 text-yellow-600">
                        <CreditCard className="h-6 w-6" />
                    </div>
                    <CardTitle className="mt-4 text-2xl font-bold uppercase tracking-tight">Uthibitisho Unasubiriwa</CardTitle>
                    <CardDescription>Ili kuwezesha akaunti yako ya shule, tafadhali kamilisha malipo hapa chini.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 pt-8 px-8">
                    <div className="text-center bg-primary/5 p-6 rounded-2xl border-2 border-dashed border-primary/20">
                        <p className="text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-1">KIASI CHA KULIPA</p>
                        <p className="text-5xl font-black text-slate-900 tracking-tighter">TSh {systemConfig?.price?.toLocaleString() || '30,000'}/=</p>
                        <p className="text-[11px] font-bold text-slate-600 uppercase mt-4 leading-relaxed bg-white/50 p-3 rounded-xl border border-primary/10">
                            {t('lifetimeExplanation')}
                        </p>
                    </div>

                    <div className="space-y-4">
                        <h3 className="font-black uppercase text-xs text-muted-foreground tracking-widest flex items-center gap-2">
                             <Info className="h-3 w-3" /> {t('billingInstructions')}
                        </h3>
                        <div className="grid grid-cols-1 gap-3">
                            <div className="p-4 bg-slate-50 rounded-3xl border-2 border-slate-100 flex items-center gap-4 transition-colors hover:border-indigo-100">
                                <div className="p-3 bg-white rounded-xl shadow-sm text-primary">
                                    <Smartphone className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">Simu (M-Pesa/Tigo/Halotel)</p>
                                    <p className="text-xl font-mono font-black text-primary">0785 197 452</p>
                                    <p className="text-[9px] font-bold uppercase text-slate-600">Jina: DAVID MALOSHA</p>
                                </div>
                            </div>
                            <div className="p-4 bg-slate-50 rounded-3xl border-2 border-slate-100 flex items-center gap-4 transition-colors hover:border-indigo-100">
                                <div className="p-3 bg-white rounded-xl shadow-sm text-indigo-600">
                                    <Building className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">Benki (NBC Account)</p>
                                    <p className="text-xl font-mono font-black text-slate-800">028216015475</p>
                                    <p className="text-[9px] font-bold uppercase text-slate-600">Jina: DAVID MALOSHA AMOSI</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-4 bg-amber-50 border-2 border-amber-100 rounded-2xl">
                        <p className="text-xs font-bold text-amber-900 leading-relaxed uppercase">
                            {t('paymentProcedure')}
                        </p>
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-3 p-8 bg-muted/5 border-t rounded-b-[2.5rem]">
                    <Button className="w-full h-12 font-black text-base necta-button rounded-xl shadow-xl shadow-primary/20" onClick={() => router.push('/login')}>
                        Nimeishalipa, Ingia Angalia Hali
                    </Button>
                    <Button variant="ghost" className="w-full text-slate-500 font-bold" onClick={handleLogout}>
                        <LogOut className="mr-2 h-4 w-4" />
                        Toka na Urudi Baadaye
                    </Button>
                </CardFooter>
            </Card>
        </main>
      );
  }

  if (settings?.isSystemLocked && !isDirector && !profile?.isImpersonating) {
    return (
      <main className="fixed inset-0 z-[3000] flex flex-col items-center justify-center gap-4 bg-background p-4 text-center">
          <AlertTriangle className="h-16 w-16 text-destructive" />
          <h1 className="text-3xl font-bold">Mfumo Umefungwa kwa Muda</h1>
          <p className="max-w-md text-lg text-muted-foreground">{settings.systemLockdownMessage || "Tafadhali wasiliana na utawala wa shule kwa taarifa zaidi. Asante."}</p>
           <Button onClick={handleLogout} className="necta-button h-11 px-8 rounded-full font-bold uppercase tracking-widest shadow-xl">
             <LogOut className="mr-2 h-4 w-4" />
             <span>{t('logout')}</span>
           </Button>
      </main>
    );
  }

  const canSwitch = !!profile?.linkedSchoolId || profile?.isImpersonating;

  const whatsappMessage = `Karibu ${profile?.name || 'Mwalimu'}, unachangamoto gani unayotaka tukusaidie au kuboresha kwenye mfumo wa mrs? Toa maoni yako.`;
  const whatsappUrl = `https://wa.me/255623715858?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <Logo logoUrl={logoUrl} schoolName={isDirector && !profile.isImpersonating ? "Director Panel" : profile?.schoolName} />
          {canSwitch && (
            <div className="px-3 py-2">
              <Button 
                size="sm" 
                className={cn(
                  "w-full font-black text-[10px] uppercase shadow-lg border-2 tracking-widest transition-all hover:scale-105 active:scale-95 h-10",
                  profile?.isImpersonating 
                    ? "bg-yellow-50 hover:bg-yellow-600 border-yellow-700 text-black" 
                    : "bg-green-600 hover:bg-green-700 border-green-800 text-white"
                )}
                variant="default"
                onClick={handleSpecialSwitch}
              >
                <ArrowLeftRight className="mr-2 h-4 w-4" />
                {profile?.isImpersonating ? `RUDI ${profile.originalSchoolName?.split(' ')[0] || 'KUU'}` : `HAMIA ${profile.linkedSchoolName?.split(' ')[0] || 'LENGWA'}`}
              </Button>
            </div>
          )}
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {isDirector && !profile.isImpersonating ? (
              <>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === '/dashboard/schools'} tooltip="Manage Schools">
                    <Link href="/dashboard/schools">
                      <Building />
                      <span>Manage Schools</span>
                    </Link>
                  </SidebarMenuButton>
                  {pendingSchoolsCount > 0 && <SidebarMenuBadge className="bg-red-500 text-white">{pendingSchoolsCount}</SidebarMenuBadge>}
                </SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/director'} tooltip={t('dashboard')}><Link href="/dashboard/director"><LayoutDashboard /><span>{t('dashboard')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === '/dashboard/school-messages'} tooltip={t('messagesFromSchools')}>
                    <Link href="/dashboard/school-messages">
                      <MessageSquare />
                      <span>{t('messagesFromSchools')}</span>
                    </Link>
                  </SidebarMenuButton>
                  {unreadMessagesCount > 0 && <SidebarMenuBadge className="bg-red-600 text-white animate-in zoom-in">{unreadMessagesCount}</SidebarMenuBadge>}
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === '/dashboard/landing-messages'} tooltip={t('landingMessages')}>
                    <Link href="/dashboard/landing-messages">
                      <Mail />
                      <span>{t('landingMessages')}</span>
                    </Link>
                  </SidebarMenuButton>
                  {unreadLandingCount > 0 && <SidebarMenuBadge className="bg-red-600 text-white animate-in zoom-in">{unreadLandingCount}</SidebarMenuBadge>}
                </SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/data-management'} tooltip={t('dataManagement')}><Link href="/dashboard/data-management"><Wrench /><span>{t('dataManagement')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/usage-monitoring'} tooltip={t('statistics')}><Link href="/dashboard/usage-monitoring"><BarChart2 /><span>{t('statistics')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === '/dashboard/manage-teachers'} tooltip={t('manageTeachers')}>
                    <Link href="/dashboard/manage-teachers">
                      <UserCog />
                      <span>{t('manageTeachers')}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </>
            ) : isTeacher ? (
               <>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard'} tooltip={t('dashboard')}><Link href="/dashboard"><LayoutDashboard /><span>{t('dashboard')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/results'} tooltip={t('enterResults')}><Link href="/dashboard/results"><FileText /><span>{t('enterResults')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/school-results'} tooltip={t('schoolResults')}><Link href="/dashboard/school-results"><Award /><span>{t('schoolResults')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/analysis'} tooltip={t('analysis')}><Link href="/dashboard/analysis"><BarChart3 /><span>{t('analysis')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === '/dashboard/my-subject-portal'} tooltip={t('mySubjectPortal')}>
                    <Link href="/dashboard/my-subject-portal">
                      <GraduationCap />
                      <span>{t('mySubjectPortal')}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === '/dashboard/take-home-assignments'} tooltip={t('takeHomeAssignments')}>
                    <Link href="/dashboard/take-home-assignments">
                      <BookOpen />
                      <span>{t('takeHomeAssignments')}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === '/dashboard/director-chat'} tooltip={t('directorChat')}>
                    <Link href="/dashboard/director-chat">
                      <MessageSquare />
                      <span>{t('directorChat')}</span>
                    </Link>
                  </SidebarMenuButton>
                  {schoolUnreadCount > 0 && <SidebarMenuBadge className="bg-red-600 text-white animate-in zoom-in">{schoolUnreadCount}</SidebarMenuBadge>}
                </SidebarMenuItem>
              </>
            ) : (
              <>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard'} tooltip={t('dashboard')}><Link href="/dashboard"><LayoutDashboard /><span>{t('dashboard')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/student-registration'} tooltip={t('studentRegistration')}><Link href="/dashboard/student-registration"><UserPlus /><span>{t('studentRegistration')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/students'} tooltip={t('studentList')}><Link href="/dashboard/students"><Users /><span>{t('studentList')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/results'} tooltip={t('enterResults')}><Link href="/dashboard/results"><FileText /><span>{t('enterResults')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/school-results'} tooltip={t('schoolResults')}><Link href="/dashboard/school-results"><Award /><span>{t('schoolResults')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/analysis'} tooltip={t('analysis')}><Link href="/dashboard/analysis"><BarChart3 /><span>{t('analysis')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/reports'} tooltip={t('reports')}><Link href="/dashboard/reports"><FileBarChart /><span>{t('reports')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/messaging'} tooltip={t('parentMessaging')}><Link href="/dashboard/messaging"><MessageSquare /><span>{t('parentMessaging')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                {!settings?.hideSettingsMenuItem && <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/settings'} tooltip={t('settings')}><Link href="/dashboard/settings"><Settings /><span>{t('settings')}</span></Link></SidebarMenuButton></SidebarMenuItem>}
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/academic-office'} tooltip={t('academicOffice')}><Link href="/dashboard/academic-office"><BookUser /><span>{t('academicOffice')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === '/dashboard/parent-messages'} tooltip={t('parentMessages')}>
                    <Link href="/dashboard/parent-messages">
                      <Mail />
                      <span>{t('parentMessages')}</span>
                    </Link>
                  </SidebarMenuButton>
                  {unreadParentCount > 0 && <SidebarMenuBadge className="bg-red-600 text-white animate-in zoom-in">{unreadParentCount}</SidebarMenuBadge>}
                </SidebarMenuItem>
                 <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === '/dashboard/director-chat'} tooltip={t('directorChat')}>
                    <Link href="/dashboard/director-chat">
                      <MessageSquare />
                      <span>{t('directorChat')}</span>
                    </Link>
                  </SidebarMenuButton>
                  {schoolUnreadCount > 0 && <SidebarMenuBadge className="bg-red-600 text-white animate-in zoom-in">{schoolUnreadCount}</SidebarMenuBadge>}
                </SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/results-cabinet'} tooltip={t('resultsCabinet')}><Link href="/dashboard/results-cabinet"><Inbox /><span>{t('resultsCabinet')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/score-sheet'} tooltip={t('scoreSheet')}><Link href="/dashboard/score-sheet"><FileSpreadsheet /><span>{t('scoreSheet')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/results-visibility'} tooltip={t('resultsVisibility')}><Link href="/dashboard/results-visibility"><Eye /><span>{t('resultsVisibility')}</span></Link></SidebarMenuButton></SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === '/dashboard/take-home-assignments'} tooltip={t('takeHomeAssignments')}>
                    <Link href="/dashboard/take-home-assignments">
                      <BookOpen />
                      <span>{t('takeHomeAssignments')}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname === '/dashboard/help'} tooltip={t('helpAndGuide')}><Link href="/dashboard/help"><HelpCircle /><span>{t('helpAndGuide')}</span></Link></SidebarMenuButton></SidebarMenuItem>
              </>
            )}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex w-full items-center justify-between p-2 text-left">
                <div className="flex items-center gap-2 overflow-hidden">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={profile?.photoUrl || logoUrl} alt="Avatar" />
                    <AvatarFallback>{profile?.name?.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col">
                    <span className="truncate text-sm font-medium">{profile?.name || 'School Admin'}</span>
                    <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                  </div>
                </div>
                <ChevronDown className="h-4 w-4 shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{profile?.name || 'School Admin'}</p>
                  <p className="text-xs leading-none text-muted-foreground">{profile?.schoolName}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings?tab=account" className="flex w-full items-center">
                    <UserCog className="mr-2 h-4 w-4" />
                    <span>My Account</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
         {(profile?.isImpersonating || isDirector) && profile?.isImpersonating && (
            <div className="relative z-40 flex items-center justify-center gap-4 bg-yellow-400 p-2 text-sm font-semibold text-black shadow-inner no-print">
                <ShieldAlert className="h-5 w-5" />
                <span>Viewing as <strong>{profile.schoolName}</strong>.</span>
                <Button size="sm" variant="ghost" className="h-auto p-1 text-black underline hover:bg-yellow-500" onClick={handleExitImpersonation}>
                    Return to Panel
                </Button>
            </div>
          )}
        <header className="sticky top-0 z-30 no-print">
            <div className="relative flex h-36 flex-col items-center justify-start overflow-hidden bg-primary p-2 text-primary-foreground shadow-md md:hidden">
              <div aria-hidden="true" className="absolute inset-0 overflow-hidden"><svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="h-full w-full"><path fill="currentColor" fillOpacity="0.3" d="M0,160L48,176C96,192,192,224,288,213.3C384,203,480,149,576,149.3C672,149,768,203,864,218.7C960,235,1056,213,1152,192C1248,171,1344,149,1392,138.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path></svg></div>
              <div className="relative z-10 text-center px-4 w-full overflow-hidden flex flex-col items-center mt-2">
                <h2 className="text-[clamp(10px,4.5vw,22px)] font-black text-white drop-shadow-[2px_2px_4px_rgba(0,0,0,0.5)] uppercase tracking-tight whitespace-nowrap w-max max-w-full">
                  {profile?.schoolName}
                </h2>
                <p className="text-[11px] font-black uppercase tracking-[0.2em] opacity-90 mt-2">{settings?.educationLevel}</p>
                <p className="text-[11px] font-bold opacity-100 mt-1 drop-shadow-sm">{currentDate}</p>
              </div>
              <div className="absolute left-4 bottom-4 z-20"><SidebarTrigger /></div>

              {/* Online/Offline Indicator */}
              <div className="absolute bottom-8 right-4 z-40 flex items-center gap-1.5 px-3 py-1.5">
                  {isOnline ? (
                  <Wifi className="h-3 w-3 text-green-400 animate-pulse" />
                  ) : (
                  <WifiOff className="h-3 w-3 text-red-400" />
                  )}
                  <span className={cn("text-[9px] font-bold", isOnline ? "text-green-400" : "text-red-400")}>
                  {isOnline ? "online" : "offline"}
                  </span>
              </div>
            </div>
        </header>

        {/* WhatsApp Support FAB for Admin/Teacher */}
        {(isAdmin || isTeacher) && (
          <a 
            href={whatsappUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="fixed bottom-6 right-6 z-[100] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-2xl transition-all hover:scale-110 active:scale-95 animate-bounce no-print border-4 border-white"
            title="Wasiliana na MRS Support"
          >
            <MessageCircle className="h-8 w-8" fill="currentColor" />
          </a>
        )}

        <div className="flex-1 animate-fade-in duration-300">
            {profile && !isDirector && !profile.isImpersonating && !settingsLoading && settings?.showModificationMessage && (
                <div className="px-4 pt-4 no-print">
                   <Card className="border-2 border-primary bg-primary/5 rounded-2xl overflow-hidden shadow-lg animate-in fade-in slide-in-from-top-4 duration-1000">
                        <CardContent className="p-4 flex items-center gap-4">
                            <div className="p-3 bg-primary rounded-xl text-white shrink-0 shadow-lg">
                                <AlertCircle className="h-6 w-6" />
                            </div>
                            <div className="space-y-0.5">
                                <h4 className="text-sm font-black uppercase text-primary tracking-tight">Modification Alert</h4>
                                <p className="text-xs font-bold text-slate-800 leading-tight">
                                    {settings?.customModificationMessage || "Your modification period is active. Ensure all student records are accurate before finalization."}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
            {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
