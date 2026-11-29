'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { useUserProfile, useDatabase, useObject, useList } from '@/firebase';
import { ref, push, serverTimestamp, query, orderByChild, limitToLast, runTransaction, update as dbUpdate } from 'firebase/database';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableHead,
  TableHeader,
} from '@/components/ui/table';
import type { SchoolSettings, TeacherProfile, TransferLetter, SystemQuote, DirectorAnnouncement, UserProfile } from '@/lib/types';
import { 
    BookMarked, 
    Pencil, 
    FileOutput, 
    Loader2, 
    Check, 
    Sparkles, 
    Quote, 
    Lightbulb, 
    Download, 
    Share2, 
    GraduationCap, 
    ChevronRight,
    ArrowRight,
    UserCircle,
    CalendarDays,
    Video,
    VolumeX,
    Volume2,
    Megaphone,
    Eye,
    Clock,
    ShieldCheck
} from 'lucide-react';
import { SchoolDashboard, AnnouncementViewer } from './school-dashboard';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { EditAssignmentsView } from './edit-assignments-view';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { format, differenceInMonths, differenceInYears } from 'date-fns';
import { toast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import html2canvas from 'html2canvas';
import { Logo } from '@/components/logo';
import Image from 'next/image';
import { SchoolNoticePoster, isNoticeVisibleForRole } from '@/components/school-notice-poster';

const translations = {
  sw: {
    welcome: 'Karibu, Mwalimu {name}!',
    myAssignments: 'Majukumu Yangu ya Kufundisha',
    assignmentsDescription: 'Hii ni orodha ya madarasa na masomo unayofundisha kwa sasa.',
    class: 'Darasa',
    details: 'Mchanganuo (Mkondo & Somo)',
    noStream: 'Jumla (No Stream)',
    noAssignments: 'Huna majukumu yoyote ya kufundisha yaliyosajiliwa kwa sasa.',
    schoolOverview: 'Muhtasari wa Shule',
    editAssignments: 'Rekebisha Majukumu',
    assignmentsUpdatedDesc: 'Orodha yako ya masomo imebadilishwa.',
    saveChanges: 'Hifadhi Mabadiliko',
    cancel: 'Ghairi',
    success: 'Imefanikiwa',
    error: 'Hitilafu',
    transferLetter: 'Barua ya Kuhama',
    sendTransferLetter: 'Tuma Barua ya Kuhama',
    transferSent: 'Barua ya kuhama imetumwa kwa Mkuu wa Shule.',
    dailyMotivation: 'Neno la Motisha kwa Mwalimu',
    saveAsImage: 'Hifadhi (Picha)',
    shareAsImage: 'Share (Picha)',
    downloadPoster: 'Hifadhi Tangazo (HD)',
    downloadVideo: 'Pakua Clip ya Video',
    views: 'Views',
  },
  en: {
    welcome: 'Welcome, Teacher {name}!',
    myAssignments: 'My Teaching Assignments',
    assignmentsDescription: 'A list of your current classes and subjects assigned by the school.',
    class: 'Class',
    details: 'Details (Stream & Subjects)',
    noStream: 'General (No Stream)',
    noAssignments: 'You currently have no teaching assignments registered.',
    schoolOverview: 'School Overview',
    editAssignments: 'Edit Assignments',
    assignmentsUpdatedDesc: 'Your list of subjects has been changed.',
    saveChanges: 'Save Changes',
    cancel: 'Cancel',
    success: 'Success',
    error: 'Error',
    transferLetter: 'Transfer Letter',
    sendTransferLetter: 'Send Transfer Letter',
    transferSent: 'Transfer letter has been sent to the Headmaster.',
    dailyMotivation: 'Teacher\'s Daily Motivation',
    saveAsImage: 'Save as Image',
    shareAsImage: 'Share Image',
    downloadPoster: 'Save Announcement (HD)',
    downloadVideo: 'Download Video Clip',
    views: 'Views',
  },
};

function MotivationSection({ t, logoUrl }: { t: any, logoUrl: string }) {
    const database = useDatabase();
    const quoteRef = useRef<HTMLDivElement>(null);
    const [isExporting, setIsExporting] = useState(false);
    const [selectedQuote, setSelectedQuote] = useState<SystemQuote | null>(null);

    const { data: dbQuotes } = useList<SystemQuote>(ref(database, 'systemQuotes'));
    
    useEffect(() => {
        if (dbQuotes && dbQuotes.length > 0 && !selectedQuote) {
            const randomIndex = Math.floor(Math.random() * dbQuotes.length);
            setSelectedQuote(dbQuotes[randomIndex]);
        }
    }, [dbQuotes, selectedQuote]);

    const handleExport = async (action: 'download' | 'share') => {
        if (!quoteRef.current || !selectedQuote) return;
        setIsExporting(true);
        try {
            await new Promise(resolve => setTimeout(resolve, 200));
            const canvas = await html2canvas(quoteRef.current, {
                scale: 3,
                useCORS: true,
                backgroundColor: selectedQuote.type === 'edu' ? '#059669' : '#4f46e5',
                logging: false,
            });
            const dataUrl = canvas.toDataURL('image/png');
            if (action === 'share' && navigator.share) {
                const blob = await (await fetch(dataUrl)).blob();
                const file = new File([blob], 'MRS_Motivation.png', { type: 'image/png' });
                await navigator.share({ files: [file], title: 'Motivation - MRS' });
            } else {
                const link = document.createElement('a');
                link.download = `MRS_Motivation_${Date.now()}.png`;
                link.href = dataUrl;
                link.click();
            }
        } catch (err) { console.error(err); } finally { setIsExporting(false); }
    };

    if (!selectedQuote) return null;

    return (
        <div className="space-y-4 no-print">
            <Card ref={quoteRef} className={cn(
                "p-0 text-white rounded-[2.5rem] overflow-hidden shadow-2xl border-none animate-in fade-in slide-in-from-top-4 duration-1000 relative",
                selectedQuote.type === 'edu' ? "bg-emerald-600" : "bg-indigo-600"
            )}>
                <div className={cn("absolute inset-0 z-0", selectedQuote.type === 'edu' ? "bg-gradient-to-br from-emerald-600 to-teal-900" : "bg-gradient-to-br from-indigo-600 to-purple-900")}></div>
                <CardContent className="p-8 md:p-12 relative flex flex-col md:flex-row items-center gap-8">
                    <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                        {selectedQuote.type === 'edu' ? <Lightbulb className="h-40 w-40 rotate-12" /> : <Sparkles className="h-40 w-40 rotate-12" />}
                    </div>
                    <div className="absolute top-4 left-4 opacity-20 hidden md:block">
                        <img src={logoUrl} alt="Logo" className="h-10 w-10 rounded-full" crossOrigin="anonymous" />
                    </div>
                    <div className="shrink-0 relative group">
                        <div className="absolute inset-0 bg-white/20 rounded-full blur-2xl group-hover:scale-110 transition-transform"></div>
                        <div className="relative h-24 w-24 bg-white/10 rounded-full flex items-center justify-center border border-white/20 backdrop-blur-md shadow-inner">
                            {selectedQuote.type === 'edu' ? <Lightbulb className="h-10 w-10 text-yellow-300" /> : <Quote className="h-10 w-10 text-white" />}
                        </div>
                    </div>
                    <div className="flex-1 space-y-4 text-center md:text-left relative z-10">
                        <Badge className="bg-white/20 text-white border-none text-[10px] tracking-[0.2em] px-3 py-1 mb-2 uppercase font-black">{t('dailyMotivation')}</Badge>
                        <p className={cn("font-serif italic leading-tight text-white", selectedQuote.quote.length > 150 ? "text-lg md:text-xl" : "text-2xl md:text-3xl")}>"{selectedQuote.quote}"</p>
                        <div className="pt-2 flex items-center justify-center md:justify-start gap-2">
                            <div className="h-px w-8 bg-white/30"></div>
                            <p className="font-black text-xs uppercase tracking-widest text-indigo-200">{selectedQuote.author}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
            <div className="flex justify-center gap-3">
                <Button variant="outline" size="sm" onClick={() => handleExport('download')} disabled={isExporting} className="rounded-full h-9 bg-white/5 border-primary/20 text-primary hover:bg-primary hover:text-white font-bold text-xs shadow-lg">{isExporting ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-2"/> : <Download className="h-3.5 w-3.5 mr-2" />}{t('saveAsImage')}</Button>
                <Button variant="outline" size="sm" onClick={() => handleExport('share')} disabled={isExporting} className="rounded-full h-9 bg-green-500/10 border-green-500/20 text-green-600 hover:bg-green-600 hover:text-white font-bold text-xs shadow-lg"><Share2 className="h-3.5 w-3.5 mr-2" />{t('shareAsImage')}</Button>
            </div>
        </div>
    );
}

export function TeacherDashboard() {
  const { profile, loading: profileLoading } = useUserProfile();
  const database = useDatabase();
  const [isEditingAssignments, setIsEditingAssignments] = useState(false);
  const [isSendingTransfer, setIsSendingTransfer] = useState(false);
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);

  const settingsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null), [database, profile]);
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);
  
  const schoolDetailsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/details`) : null), [database, profile]);
  const { data: schoolDetails } = useObject<{name: string}>(schoolDetailsRef);

  const directorAnnouncementsRef = useMemo(() => (database ? query(ref(database, 'directorAnnouncements'), orderByChild('timestamp'), limitToLast(10)) : null), [database]);
  const { data: latestAnnouncements, loading: announcementLoading } = useList<DirectorAnnouncement>(directorAnnouncementsRef);
  
  const directorAnnouncement = useMemo(() => {
      if (settings?.hideDirectorAnnouncements || !latestAnnouncements) return null;
      const now = Date.now();
      const published = latestAnnouncements.filter(a => 
          a.isPublished === true && (now - a.timestamp < 86400000)
      );
      return (published.length > 0 ? published[published.length - 1] : null);
  }, [latestAnnouncements, settings?.hideDirectorAnnouncements]);

  const loading = profileLoading || settingsLoading || announcementLoading;

  const t = (key: keyof typeof translations.en) => {
    if (!settings || !profile) return translations.en[key] || key;
    const lang = settings.educationLevel === 'O-LEVEL' || settings.educationLevel === 'A-LEVEL' ? 'en' : (settings.language || 'sw');
    return translations[lang as 'sw' | 'en'][key as keyof typeof translations.sw] || translations.en[key] || key;
  };

  const logoUrl = settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg';

  const noticeBoardCard = useMemo(() => {
    if (settings?.hideSchoolNotice) return null;
    const notice = settings?.noticeBoard;
    if (!isNoticeVisibleForRole(notice, 'teacher')) return null;

    return (
      <SchoolNoticePoster
        notice={notice!}
        schoolId={profile?.schoolId}
        schoolName={schoolDetails?.name || profile?.schoolName || 'SHULE'}
        logoUrl={logoUrl}
        schoolStampUrl={settings?.schoolStampUrl}
        headteacherSignature={settings?.headteacherSignature}
        posterDomId="teacher-dashboard-notice-poster"
        canSeeViews={true}
        viewer={profile?.id ? { id: profile.id, name: profile.name || 'Mwalimu', role: 'teacher' } : undefined}
      />
    );
  }, [
    settings?.noticeBoard,
    settings?.hideSchoolNotice,
    settings?.schoolStampUrl,
    settings?.headteacherSignature,
    schoolDetails?.name,
    profile?.schoolId,
    profile?.id,
    profile?.name,
    profile?.schoolName,
    logoUrl,
  ]);

  const dashboardItems = useMemo(() => {
    if (loading || !settings) return [];
    
    const items = [
        { 
            id: 'director', 
            priority: settings?.priorityDirector ?? 1, 
            component: directorAnnouncement && <AnnouncementViewer announcement={directorAnnouncement} profile={profile} t={t as any} /> 
        },
        { 
            id: 'motivation', 
            priority: settings?.priorityMotivation ?? 2, 
            component: !settings?.hideMotivation && <MotivationSection t={t as any} logoUrl={logoUrl} /> 
        },
        { 
            id: 'notice', 
            priority: settings?.priorityNotice ?? 3, 
            component: noticeBoardCard 
        }
    ];

    return items
        .filter(item => !!item.component)
        .sort((a, b) => (a.priority || 0) - (b.priority || 0));
  }, [settings, directorAnnouncement, profile, t, loading, logoUrl, noticeBoardCard]);

  const groupedAssignments = useMemo(() => {
    if (!profile || profile.role !== 'teacher' || !profile.assignments) return [];
    
    const groups: Record<string, { className: string, details: { stream: string, subjects: string[] }[] }> = {};
    const teacherProfile = profile as TeacherProfile;

    Object.entries(teacherProfile.assignments).forEach(([className, streams]) => {
        if (!groups[className]) groups[className] = { className, details: [] };
        Object.entries(streams).forEach(([streamName, subjects]) => {
            const displayStream = streamName === '_general' ? t('noStream') : streamName;
            groups[className].details.push({ stream: displayStream, subjects });
        });
    });

    return Object.values(groups).sort((a, b) => a.className.localeCompare(b.className));
  }, [profile, t]);

  const teachingPeriod = useMemo(() => {
      if (!profile?.createdAt) return '0 months';
      const start = new Date(profile.createdAt);
      const now = new Date();
      const years = differenceInYears(now, start);
      const months = differenceInMonths(now, start) % 12;
      return `${years > 0 ? `${years} years, ` : ''}${months} months`;
  }, [profile]);

  const handleSendTransferLetter = async () => {
    if (!database || !profile) return;
    setIsSendingTransfer(true);
    const letter: Omit<TransferLetter, 'id'> = {
        teacherId: profile.id!,
        teacherName: profile.name,
        schoolId: profile.schoolId,
        schoolName: profile.schoolName,
        assignments: (profile as TeacherProfile).assignments,
        sentAt: Date.now(),
        status: 'pending',
        teachingPeriod: teachingPeriod
    };
    try {
        await push(ref(database, `schools/${profile.schoolId}/transfers`), letter);
        toast({ title: t('success'), description: t('transferSent'), variant: 'success' });
        setIsTransferDialogOpen(false);
    } catch (error) { toast({ variant: 'destructive', title: t('error') }); } finally { setIsSendingTransfer(false); }
  };

  if (loading) return <main className="flex flex-1 items-center justify-center p-8"><div className="animate-pulse-bright"><Logo /></div></main>;
  if (!profile || !settings) return null;

  if (isEditingAssignments) {
    return (
      <div className="flex flex-1 flex-col items-center p-4 md:p-8 animate-in fade-in duration-500" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
         <EditAssignmentsView onClose={() => setIsEditingAssignments(false)} profile={profile as TeacherProfile} settings={settings} t={t as any} />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center p-4 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
        <div className="w-full max-w-5xl space-y-10">
            
            {/* Dynamic Dashboard Content (Broadcasts, Motivation, Notice Poster) */}
            {dashboardItems.map(item => (
                <div key={item.id} className="w-full">{item.component}</div>
            ))}

            {/* Welcome Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in slide-in-from-left-4 duration-700">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary rounded-2xl text-white shadow-xl shadow-primary/20"><UserCircle className="h-8 w-8" /></div>
                    <div className="space-y-0.5">
                        <h1 className="text-2xl font-black tracking-tight md:text-3xl text-slate-900 uppercase">{t('welcome').replace('{name}', profile.name.split(' ')[0])}</h1>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.3em] flex items-center gap-2"><CalendarDays className="h-3 w-3" /> Teaching Status: Active</p>
                    </div>
                </div>
                <Badge variant="outline" className="w-fit h-7 px-4 border-primary/20 bg-primary/5 text-primary font-black uppercase text-[10px] tracking-widest">{settings.educationLevel} FACULTY</Badge>
            </div>

            <Card className="necta-results-container p-0 bg-white shadow-xl rounded-[2.5rem] overflow-hidden border-2 border-primary/5 animate-in slide-in-from-bottom-6 duration-1000">
                <CardHeader className="p-6 bg-muted/5 border-b">
                    <CardTitle className="necta-header !text-left !text-lg font-black flex items-center gap-2">
                        <BookMarked className="h-5 w-5 text-primary" /> {t('myAssignments')}
                    </CardTitle>
                    <CardDescription className="text-left text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-1">
                        {t('assignmentsDescription')}
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <Table className="necta-table mt-0">
                        <TableHeader>
                            <TableRow className="bg-muted/30">
                                <TableHead className="font-black uppercase text-[10px] text-center w-[120px]">{t('class')}</TableHead>
                                <TableHead className="font-black uppercase text-[10px] text-left">{t('details')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {groupedAssignments.length > 0 ? (
                                groupedAssignments.map((group) => (
                                    <TableRow key={group.className} className="hover:bg-muted/10 transition-colors">
                                        <TableCell className="text-center">
                                            <Badge className="bg-slate-900 text-white font-black text-sm h-8 min-w-[70px] justify-center rounded-lg shadow-md">{group.className}</Badge>
                                        </TableCell>
                                        <TableCell className="py-3">
                                            <div className="flex flex-col gap-2">
                                                {group.details.map((detail, dIdx) => (
                                                    <div key={dIdx} className="flex flex-wrap items-center gap-2">
                                                        <span className="text-[10px] font-black text-primary uppercase tracking-widest min-w-[100px] border-r pr-2">{detail.stream}:</span>
                                                        <div className="flex flex-wrap gap-1">
                                                            {detail.subjects.map(sub => (
                                                                <Badge key={sub} variant="secondary" className="bg-primary/5 text-slate-700 font-bold text-[9px] px-2 py-0.5 border-transparent">
                                                                    {sub}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={2} className="h-40 text-center opacity-30 italic font-bold uppercase">
                                        {t('noAssignments')}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="p-6 border-t bg-muted/5 flex flex-col sm:flex-row gap-4">
                    <Button onClick={() => setIsEditingAssignments(true)} className="flex-1 h-12 rounded-xl necta-button font-black uppercase tracking-widest text-xs shadow-xl shadow-primary/20">
                        <Pencil className="mr-2 h-4 w-4" /> {t('editAssignments')}
                    </Button>
                    
                    <Dialog open={isTransferDialogOpen} onOpenChange={setIsTransferDialogOpen}>
                        <DialogTrigger asChild>
                            <Button variant="outline" className="flex-1 h-12 rounded-xl border-2 border-red-200 text-red-600 hover:bg-red-50 font-black uppercase tracking-widest text-xs">
                                <FileOutput className="mr-2 h-4 w-4" /> {t('sendTransferLetter')}
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[2.5rem]">
                            <DialogHeader><DialogTitle className="font-black uppercase tracking-tight text-xl">{t('transferLetter')}</DialogTitle></DialogHeader>
                            <div className="p-8 border-2 border-slate-200 rounded-3xl bg-white font-serif text-slate-900 space-y-6 shadow-inner">
                                <div className="text-right space-y-1"><p className="font-bold">{profile.name}</p><p>{profile.schoolName}</p><p>{format(new Date(), 'dd MMMM yyyy')}</p></div>
                                <div className="space-y-1"><p className="font-bold">KWA MKUU WA SHULE,</p><p className="font-bold uppercase">{profile.schoolName},</p></div>
                                <p className="font-bold border-b-2 border-black pb-1 uppercase text-sm">YAH: TAARIFA RASMI YA KUHAMA NA KUKABIDHI MAJUKUMU YA KITAALUMA</p>
                                <p className="text-justify leading-relaxed text-sm">Husika na kichwa cha habari hapo juu. Mimi ni mwalimu wa somo katika shule hii ya <span className="font-bold">{profile.schoolName}</span> nimekuwa nikifundisha hapa kwa kipindi cha <span className="font-bold">{teachingPeriod}</span>.</p>
                                <p className="text-justify leading-relaxed text-sm">Ninapenda kutoa taarifa rasmi kuwa nahama kituo hiki cha kazi. Hivyo, kupitia mfumo huu wa MRS, ninakabidhi majukumu ya ufundishaji kwa ajili ya mchakato wa makabidhiano.</p>
                                <p className="text-justify leading-relaxed text-sm">Naomba kukabidhi majukumu haya ili mwalimu mwingine apangiwe kuendelea pale nilipoishia kwa ajili ya mustakabali wa maendeleo ya wanafunzi.</p>
                                <div className="pt-8"><p>Wako katika kazi,</p><p className="font-signature text-2xl py-2 text-primary">{profile.name}</p><p className="font-bold underline uppercase text-xs">{profile.name}</p></div>
                            </div>
                            <DialogFooter className="mt-6 gap-3">
                                <Button variant="ghost" onClick={() => setIsTransferDialogOpen(false)} className="rounded-full font-bold uppercase text-[10px]">{t('cancel')}</Button>
                                <Button className="bg-red-600 hover:bg-red-700 text-white rounded-full px-8 h-11 font-black uppercase text-xs shadow-lg" onClick={handleSendTransferLetter} disabled={isSendingTransfer}>
                                    {isSendingTransfer ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />} TUMA BARUA RASMI
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </CardFooter>
            </Card>

            {/* School Overview Section (Stats & Teachers) */}
            <div className="pt-2 space-y-6">
                <div className="flex items-center gap-3 no-print">
                    <div className="h-8 w-1 bg-primary rounded-full"></div>
                    <h3 className="font-black uppercase tracking-widest text-slate-800 text-sm">{t('schoolOverview')}</h3>
                </div>
                <SchoolDashboard hideMotivation={true} hideAnnouncement={true} hideNotice={true} hideHeader={true} />
            </div>
        </div>
    </div>
  );
}
