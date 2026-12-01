'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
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
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LayoutDashboard, FileText, LogOut, ChevronDown, Info, AlertTriangle, CalendarRange, MessageSquare, ShieldAlert, BookOpen, Wifi, WifiOff, CalendarDays, MessagesSquare } from 'lucide-react';
import { useDatabase, useObject, useList } from '@/firebase';
import { ref, serverTimestamp, update } from 'firebase/database';
import type { Student, SchoolSettings, ParentMessage } from '@/lib/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { format } from 'date-fns';
import { useStudentSession } from '@/hooks/use-student-session';
import { SplashScreen } from '@/components/splash-screen';
import { cn } from '@/lib/utils';

const translations = {
  sw: {
    dashboard: 'Dashboard',
    myCa: 'Matokeo Yangu',
    assignments: 'Assignments & Notes',
    annualReport: 'Ripoti ya Mwaka',
    joiningInstruction: 'Maelekezo ya Kujiunga',
    contactHeadmaster: 'Wasiliana na Mkuu',
    logout: 'Toka',
    restrictedTitle: 'Ufikiaji Umezuiliwa',
    restrictedMessage: 'Akaunti yako imezuiliwa na utawala wa shule kwa sasa.',
    contactHeadmasterAt: 'Tafadhali wasiliana na Mkuu wa Shule kwa namba:',
    signingOut: 'Welcome Again',
  },
  en: {
    dashboard: 'Dashboard',
    myCa: 'My CA',
    assignments: 'Assignments & Notes',
    annualReport: 'Annual Report',
    joiningInstruction: 'Joining Instruction',
    contactHeadmaster: 'Contact Headmaster',
    logout: 'Log out',
    restrictedTitle: 'Access Restricted',
    restrictedMessage: 'Your account has been restricted by the school administration.',
    contactHeadmasterAt: 'Please contact the Headmaster at:',
    signingOut: 'Welcome Again',
  }
};


export default function StudentDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, loading: sessionLoading } = useStudentSession();
  const database = useDatabase();
  const [currentDate, setCurrentDate] = React.useState('');
  const [isSigningOut, setIsSigningOut] = React.useState(false);
  const [isOnline, setIsOnline] = React.useState(true);

  const studentRef = React.useMemo(
      () => (database && session?.schoolId && session?.studentId ? ref(database, `schools/${session.schoolId}/students/${session.studentId}`) : null),
      [database, session?.schoolId, session?.studentId]
  );
  const { data: student, loading: studentLoading } = useObject<Student>(studentRef);

  const schoolDetailsRef = React.useMemo(
    () => (database && session?.schoolId ? ref(database, `schools/${session.schoolId}/details`) : null),
    [database, session?.schoolId]
  );
  const { data: schoolDetails, loading: schoolDetailsLoading } = useObject<{name: string; createdAt?: number}>(schoolDetailsRef);
  
  const settingsRef = React.useMemo(
    () => (database && session?.schoolId ? ref(database, `schools/${session.schoolId}/settings`) : null),
    [database, session?.schoolId]
  );
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);
  
  const parentMessagesRef = React.useMemo(
    () => (database && session?.schoolId ? ref(database, `schools/${session.schoolId}/parentMessages`) : null),
    [database, session?.schoolId]
  );
  const { data: parentMessages } = useList<ParentMessage>(parentMessagesRef);

  const globalVisibilityRef = React.useMemo(
    () => (database && session?.schoolId && session?.studentId ? ref(database, `schools/${session.schoolId}/globalVisibility/${session.studentId}`) : null),
    [database, session?.schoolId, session?.studentId]
  );
  const { data: globalVisibility, loading: visibilityLoading } = useObject<{ isHidden: boolean; reason?: string }>(globalVisibilityRef);

  const publicSchoolRef = React.useMemo(
    () => (database && session?.schoolId ? ref(database, `public-school-info/${session.schoolId}`) : null),
    [database, session?.schoolId]
  );
  const { data: publicSchoolInfo } = useObject<any>(publicSchoolRef);

  const unreadCount = React.useMemo(() => {
    if (!parentMessages || !session?.studentId) return 0;
    return parentMessages.filter(m => m.studentId === session.studentId && m.sender === 'admin' && m.parentRead === false).length;
  }, [parentMessages, session?.studentId]);

  const logoUrl = settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg';

  const lang = React.useMemo(() => {
    if (settings?.educationLevel === 'Primary') {
      return settings.language || 'sw';
    }
    return 'en';
  }, [settings?.educationLevel, settings?.language]);

  const t = React.useCallback((key: keyof typeof translations.sw) => {
    return translations[lang][key] || translations.en[key];
  }, [lang]);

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
    if (!database || !session?.schoolId || !session?.studentId || !student?.name || !schoolDetails?.name) return;

    const lastLoggedKey = `last_activity_logged_parent_${session.studentId}`;
    const lastLogged = localStorage.getItem(lastLoggedKey);
    const now = Date.now();

    if (!lastLogged || (now - parseInt(lastLogged)) > 3600000) {
        const today = format(new Date(), 'yyyy-MM-dd');
        const updates: { [key: string]: any } = {};

        updates[`/schools/${session.schoolId}/details/lastActive`] = serverTimestamp();
        updates[`/public-school-info/${session.schoolId}/lastActive`] = serverTimestamp();

        const activityData = {
            id: session.studentId,
            name: student.name,
            role: 'parent',
            schoolId: session.schoolId,
            schoolName: schoolDetails.name,
            phone: student.phone || 'N/A',
            lastSeen: serverTimestamp()
        };

        updates[`/userActivity/${session.studentId}`] = activityData;
        updates[`/usageStats/daily/${today}/${session.studentId}`] = {
            ...activityData,
            timestamp: serverTimestamp()
        };

        update(ref(database), updates)
            .then(() => localStorage.setItem(lastLoggedKey, now.toString()))
            .catch(console.error);
    }
  }, [database, session?.studentId, session?.schoolId, student?.name, schoolDetails?.name]);

  React.useEffect(() => {
    if (!sessionLoading && !session && !isSigningOut) {
      router.push('/student-login');
    }
  }, [session, sessionLoading, router, isSigningOut]);

  React.useEffect(() => {
    setCurrentDate(format(new Date(), 'EEEE, MMMM d, yyyy'));
  }, []);

  const handleLogout = async () => {
    setIsSigningOut(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    localStorage.removeItem('studentId');
    localStorage.removeItem('schoolId');
    router.push('/student-login');
  };
  
  const loading = sessionLoading || studentLoading || settingsLoading || schoolDetailsLoading || visibilityLoading;

  if (isSigningOut) {
    const schoolName = typeof window !== 'undefined' ? localStorage.getItem('last_school_name') : '';
    return <SplashScreen isVisible={true} message={`WELCOME AGAIN ${schoolName?.toUpperCase() || ''}`} />;
  }

  if (loading || !session) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="animate-pulse-bright">
          <Logo />
        </div>
      </div>
    );
  }

  if (globalVisibility?.isHidden) {
    const adminPhone = publicSchoolInfo?.adminPhone || '0785197452';
    return (
        <main className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white p-4">
            <Card className="w-full max-w-xl border-4 border-destructive bg-destructive/5 shadow-2xl rounded-[3rem] overflow-hidden text-center p-8 md:p-12 animate-in zoom-in duration-500">
                <div className="mx-auto w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-6">
                    <ShieldAlert className="h-12 w-12 text-destructive" />
                </div>
                <CardTitle className="text-3xl font-black uppercase text-destructive tracking-tight mb-4">
                    {t('restrictedTitle')}
                </CardTitle>
                <div className="space-y-6">
                    <p className="text-xl font-serif italic text-slate-900 leading-relaxed px-4">
                        "{globalVisibility.reason || t('restrictedMessage')}"
                    </p>
                    
                    <div className="p-6 bg-white/50 rounded-2xl border border-dashed border-destructive/20 space-y-2">
                        <p className="text-sm font-bold text-slate-600 uppercase tracking-widest">{t('contactHeadmasterAt')}</p>
                        <a href={`tel:${adminPhone}`} className="text-3xl font-mono font-black text-primary block hover:scale-105 transition-transform">{adminPhone}</a>
                    </div>
                </div>

                <div className="mt-10 pt-8 border-t border-dashed border-destructive/20 flex flex-col items-center gap-6">
                    <Button onClick={handleLogout} variant="outline" className="rounded-full h-12 px-10 font-bold uppercase tracking-widest border-2 border-destructive/20 text-destructive hover:bg-destructive hover:text-white">
                        <LogOut className="mr-2 h-4 w-4" /> {t('logout')}
                    </Button>
                    <div className="flex flex-col items-center gap-2">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Digital Authentication via MRS</p>
                        <Logo showText={false} className="h-10 w-10 grayscale opacity-20" />
                    </div>
                </div>
            </Card>
        </main>
    );
  }

  if (settings?.isSystemLocked) {
      return (
        <main className="flex min-h-screen w-full items-center justify-center gap-4 bg-background p-4 text-center">
            <AlertTriangle className="h-16 w-16 text-destructive" />
            <h1 className="text-3xl font-bold">Mfumo Umefungwa kwa Muda</h1>
            <p className="max-w-md text-lg text-muted-foreground">
              {settings.systemLockdownMessage || "Tafadhali wasiliana na utawala wa shule kwa taarifa zaidi. Asante."}
            </p>
             <Button onClick={handleLogout} className="necta-button rounded-full">
                <LogOut className="mr-2 h-4 w-4" />
                <span>{t('logout')}</span>
              </Button>
        </main>
      )
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <Logo logoUrl={logoUrl} schoolName={schoolDetails?.name} />
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === '/student-dashboard'} tooltip={t('dashboard')}>
                <Link href="/student-dashboard">
                  <LayoutDashboard />
                  <span>{t('dashboard')}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === '/student-dashboard/my-ca'} tooltip={t('myCa')}>
                <Link href="/student-dashboard/my-ca">
                  <FileText />
                  <span>{t('myCa')}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === '/student-dashboard/assignments'} tooltip={t('assignments')}>
                <Link href="/student-dashboard/assignments">
                  <BookOpen />
                  <span>{t('assignments')}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === '/student-dashboard/contact-headmaster'} tooltip={t('contactHeadmaster')}>
                <Link href="/student-dashboard/contact-headmaster">
                  <MessageSquare />
                  <span>{t('contactHeadmaster')}</span>
                </Link>
              </SidebarMenuButton>
              {unreadCount > 0 && <SidebarMenuBadge className="bg-red-600 text-white animate-in zoom-in">{unreadCount}</SidebarMenuBadge>}
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === '/student-dashboard/annual-report'} tooltip={t('annualReport')}>
                <Link href="/student-dashboard/annual-report">
                  <CalendarRange />
                  <span>{t('annualReport')}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === '/student-dashboard/joining-instruction'} tooltip={t('joiningInstruction')}>
                <Link href="/student-dashboard/joining-instruction">
                  <Info />
                  <span>{t('joiningInstruction')}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
            <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex w-full items-center justify-between p-2 text-left">
                <div className="flex items-center gap-2 overflow-hidden">
                  <Avatar className="h-8 w-8">
                    {student?.passportPhotoUrl && <AvatarImage src={student.passportPhotoUrl} alt={student.name} />}
                    <AvatarFallback>{student?.name?.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col">
                    <span className="truncate text-sm font-medium">{student?.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{student?.examId}</span>
                  </div>
                </div>
                <ChevronDown className="h-4 w-4 shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{student?.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">{schoolDetails?.name}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>{t('logout')}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
         <header className="sticky top-0 z-30 no-print">
            <div className="relative flex h-36 flex-col items-center justify-start overflow-hidden bg-primary p-2 text-primary-foreground shadow-md md:hidden">
              <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
                <svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="h-full w-full">
                  <path fill="currentColor" fillOpacity="0.3" d="M0,160L48,176C96,192,192,224,288,213.3C384,203,480,149,576,149.3C672,149,768,203,864,218.7C960,235,1056,213,1152,192C1248,171,1344,149,1392,138.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                </svg>
              </div>
              <div className="relative z-10 text-center px-4 w-full overflow-hidden flex flex-col items-center mt-2">
                <h2 className="text-[clamp(10px,4.5vw,22px)] font-black text-white drop-shadow-[2px_2px_4px_rgba(0,0,0,0.5)] uppercase tracking-tight whitespace-nowrap w-max max-w-full">
                  {schoolDetails?.name}
                </h2>
                <p className="text-[11px] font-black uppercase tracking-[0.2em] opacity-90 mt-2">{settings?.educationLevel}</p>
                <p className="text-[11px] font-bold opacity-100 mt-1 drop-shadow-sm">{currentDate}</p>
              </div>
              <div className="absolute left-4 bottom-4 z-20">
                <SidebarTrigger />
              </div>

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
        <div className="flex-1 animate-fade-in duration-300">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
