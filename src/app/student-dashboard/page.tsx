'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useDatabase, useObject, useList } from '@/firebase';
import { ref, update, query, orderByChild, limitToLast, runTransaction, child, serverTimestamp } from 'firebase/database';
import { Users, User, BookOpen, Calendar, KeySquare, Quote, Phone, Contact, Download, Loader2, ShieldCheck, Sparkles, Lightbulb, Share2, X, Camera, Menu, Info, Megaphone, Clock, BookMarked } from 'lucide-react';
import type { Student, SchoolSettings, TeacherProfile, UserProfile, SystemQuote, DirectorAnnouncement } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { Logo } from '@/components/logo';
import { useStudentSession } from '@/hooks/use-student-session';
import Image from 'next/image';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import html2canvas from 'html2canvas';
import { Label } from '@/components/ui/label';
import { AnnouncementViewer } from '../dashboard/components/school-dashboard';
import { SchoolNoticePoster, isNoticeVisibleForRole } from '@/components/school-notice-poster';
import { ModernStudentIdCard } from '@/components/modern-student-id-card';
import { StudentPhotoCropperDialog } from '@/components/student-photo-cropper-dialog';

const translations = {
  sw: {
    welcome: 'Karibu, {name}!',
    studentsInClass: 'Wanafunzi wa {class}',
    male: 'Wa kiume',
    female: 'Wa kike',
    subjects: 'Masomo',
    totalSubjectsThisYear: 'Jumla ya masomo mwaka huu',
    closingDate: 'Tarehe ya Kufunga',
    openingDate: 'Tarehe ya Kufungua',
    dailyMotivation: 'Neno la Motisha',
    yourCredentials: 'Taarifa Zako za Kuingia',
    examNumber: 'Namba ya Mtihani',
    serialNumber: 'Namba Siri',
    notSet: 'Haijawekwa',
    yourTeachers: 'Walimu Wako',
    couldNotLoad: 'Imeshindikana kupakia data ya mwanafunzi.',
    headmaster: 'Mkuu wa Shule',
    teacher: 'Mwalimu wa Somo',
    studentIdCard: 'Kitambulisho cha Mwanafunzi',
    downloadId: 'Hifadhi Kitambulisho',
    studentIdDesc: 'Hiki ni kitambulisho chako rasmi cha kidijitali.',
    front: 'Mbele',
    back: 'Nyuma',
    saveAsImage: 'Hifadhi (Picha)',
    shareAsImage: 'Share (Picha)',
    guideTitle: 'MWONGOZO WA MENYU',
    guideMessage: 'Tafadhali tumia mistari mitatu (Menu) upande wa kushoto juu ili kuona vipengele vingine kama Matokeo, Notes, na Mawasiliano.',
    noticeBoard: 'Mbao ya Matangazo',
    noAnnouncements: 'Hakuna Matangazo kwa sasa.',
  },
  en: {
    welcome: 'Welcome, {name}!',
    studentsInClass: 'Students in {class}',
    male: 'Male',
    female: 'Female',
    subjects: 'Subjects',
    totalSubjectsThisYear: 'Total subjects this year',
    closingDate: 'Closing Date',
    openingDate: 'Opening Date',
    dailyMotivation: 'Daily Motivation',
    yourCredentials: 'Your Credentials',
    examNumber: 'Exam Number',
    serialNumber: 'Serial Number',
    notSet: 'Not Set',
    yourTeachers: 'Your Teachers',
    couldNotLoad: 'Could not load student data.',
    headmaster: 'Headmaster',
    teacher: 'Subject Teacher',
    studentIdCard: 'Student ID Card',
    downloadId: 'Save ID Card',
    studentIdDesc: 'This is your official digital student ID.',
    front: 'Front',
    back: 'Back',
    saveAsImage: 'Save as Image',
    shareAsImage: 'Share Image',
    guideTitle: 'MENU GUIDE',
    guideMessage: 'Please use the three horizontal lines (Menu) at the top left to access other features like Results, Notes, and Communication.',
    noticeBoard: 'Notice Board',
    noAnnouncements: 'No announcements at the moment.',
  }
};

function MotivationSection({ t, logoUrl }: { t: (key: string) => string, logoUrl: string }) {
    const database = useDatabase();
    const quoteRef = useRef<HTMLDivElement>(null);
    const [isExporting, setIsExporting] = useState(false);
    const [selectedQuote, setSelectedQuote] = useState<SystemQuote | null>(null);

    const { data: dbQuotes } = useList<SystemQuote>(database ? ref(database, 'systemQuotes') : null);
    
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
                await navigator.share({
                    files: [file],
                    title: 'Neno la Motisha - MRS',
                });
            } else {
                const link = document.createElement('a');
                link.download = `MRS_Motivation_${Date.now()}.png`;
                link.href = dataUrl;
                link.click();
            }
        } catch (err) {
            console.error('Motivation export error:', err);
        } finally {
            setIsExporting(false);
        }
    };

    if (!selectedQuote) return null;

    return (
        <div className="space-y-4 no-print">
            <Card id="motivation-card" ref={quoteRef} className={cn(
                "p-0 text-white rounded-[2.5rem] overflow-hidden shadow-2xl border-none animate-in fade-in duration-700 relative",
                selectedQuote.type === 'edu' ? "bg-emerald-600" : "bg-indigo-600"
            )}>
                <div className={cn(
                    "absolute inset-0 z-0",
                    selectedQuote.type === 'edu' ? "bg-gradient-to-br from-emerald-600 to-teal-900" : "bg-gradient-to-br from-indigo-600 to-purple-900"
                )}></div>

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
                        <Badge className="bg-white/20 text-white border-none hover:bg-white/30 text-[10px] tracking-[0.2em] px-3 py-1 mb-2 uppercase font-black">
                            {selectedQuote.type === 'edu' ? "MRS SYSTEM INSIGHT" : t('dailyMotivation')}
                        </Badge>
                        <p className={cn(
                            "font-serif italic leading-tight text-white",
                            selectedQuote.quote.length > 150 ? "text-lg md:text-xl" : "text-2xl md:text-3xl"
                        )}>
                            "{selectedQuote.quote}"
                        </p>
                        <div className="pt-2 flex items-center justify-center md:justify-start gap-2">
                            <div className="h-px w-8 bg-white/30"></div>
                            <p className="font-black text-xs uppercase tracking-widest text-indigo-200">
                                {selectedQuote.author}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
            
            <div className="flex justify-center gap-3">
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleExport('download')}
                    disabled={isExporting}
                    className="rounded-full h-9 bg-white/5 border-primary/20 text-primary hover:bg-primary hover:text-white font-bold text-xs shadow-lg"
                >
                    {isExporting ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-2"/> : <Download className="h-3.5 w-3.5 mr-2" />}
                    {t('saveAsImage')}
                </Button>
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleExport('share')}
                    disabled={isExporting}
                    className="rounded-full h-9 bg-green-500/10 border-green-500/20 text-green-600 hover:bg-green-600 hover:text-white font-bold text-xs shadow-lg"
                >
                    <Share2 className="h-3.5 w-3.5 mr-2" />
                    {t('shareAsImage')}
                </Button>
            </div>
        </div>
    );
}

export default function StudentDashboardPage() {
    const { session } = useStudentSession();
    const database = useDatabase();
    const { toast } = useToast();

    const studentRef = useMemo(() => (database && session ? ref(database, `schools/${session.schoolId}/students/${session.studentId}`) : null), [database, session]);
    const { data: student, loading: studentLoading } = useObject<Student>(studentRef);

    const schoolRef = useMemo(() => (database && session ? ref(database, `schools/${session.schoolId}/details`) : null), [database, session]);
    const { data: schoolDetails, loading: schoolLoading } = useObject<{name: string}>(schoolRef);
    
    const settingsRef = useMemo(() => (database && session ? ref(database, `schools/${session.schoolId}/settings`) : null), [database, session]);
    const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);
    
    const allStudentsQuery = useMemo(() => (database && session ? ref(database, `schools/${session.schoolId}/students`) : null), [database, session]);
    const { data: allStudents, loading: allStudentsLoading } = useList<Student>(allStudentsQuery);
    
    const allTeachersQuery = useMemo(() => (database ? ref(database, 'teachers') : null), [database]);
    const { data: allTeachers, loading: allTeachersLoading } = useList<TeacherProfile>(allTeachersQuery);
    
    const allUsersQuery = useMemo(() => (database ? ref(database, 'users') : null), [database]);
    const { data: allUsers, loading: allUsersLoading } = useList<UserProfile>(allUsersQuery);

    const directorAnnouncementsRef = useMemo(() => (database ? query(ref(database, 'directorAnnouncements'), orderByChild('timestamp'), limitToLast(10)) : null), [database]);
    const { data: latestAnnouncements, loading: announcementLoading } = useList<DirectorAnnouncement>(directorAnnouncementsRef);

    const loading = studentLoading || schoolLoading || settingsLoading || allStudentsLoading || allTeachersLoading || allUsersLoading || announcementLoading;
    const logoUrl = settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg';

    const lang = useMemo(() => {
        if (settings?.educationLevel === 'Primary') {
            return settings.language || 'sw';
        }
        return 'en';
    }, [settings]);

    const t = useCallback((key: string) => {
        const keyTyped = key as keyof typeof translations.sw;
        return translations[lang as 'sw' | 'en'][keyTyped] || translations.en[keyTyped] || key;
    }, [lang]);

    const [cropSrc, setCropSrc] = useState<string | null>(null);
    const [cropDialogOpen, setCropDialogOpen] = useState(false);

    const handleSaveCroppedPhoto = useCallback(async (croppedDataUrl: string) => {
        if (!database || !session) return;
        const studentRef = ref(database, `schools/${session.schoolId}/students/${session.studentId}`);
        try {
            await update(studentRef, { passportPhotoUrl: croppedDataUrl });
            toast({ variant: 'success', title: 'Imefanikiwa', description: 'Picha yako imepangwa na kuhifadhiwa.' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Hitilafu', description: 'Imeshindikana kuhifadhi picha.' });
            throw error;
        }
    }, [database, session, toast]);

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !database || !session) return;
        if (file.size > 5 * 1024 * 1024) {
            toast({ variant: 'destructive', title: 'Picha ni kubwa mno', description: 'Tafadhali chagua picha isiyozidi 5MB.' });
            return;
        }
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const base64 = reader.result as string;
            setCropSrc(base64);
            setCropDialogOpen(true);
        };
        e.target.value = '';
    };

    const schoolAdmin = useMemo(() => {
        if (!allUsers || !session) return null;
        return allUsers.find(user => user.schoolId === session.schoolId && (user as any).role === 'admin');
    }, [allUsers, session]);

    const schoolTeachers = useMemo(() => {
        if (!allTeachers || !session) return [];
        return allTeachers.filter(t => t.schoolId === session.schoolId && t.status === 'active');
    }, [allTeachers, session]);

    const classStats = useMemo(() => {
        if (!student || !allStudents) return { total: 0, male: 0, female: 0 };
        const studentsInClass = allStudents.filter(s => s.class === student.class && s.year === student.year);
        return {
            total: studentsInClass.length,
            male: studentsInClass.filter(s => s.gender === 'Male').length,
            female: studentsInClass.filter(s => s.gender === 'Female').length,
        };
    }, [student, allStudents]);

    const subjectsInClass = useMemo(() => {
        if (!student || !settings) return 0;
        const classSettings = settings.classSettings?.[student.class];
        const allBaseSubjects = (classSettings?.subjects || settings.subjects || []).map(s => typeof s === 'string' ? s : s.name);
        
        const assigned = allBaseSubjects.filter(subName => {
            const sanitized = subName.replace(/[.#$\[\]/]/g, '_');
            return student.assignedSubjects?.[sanitized] ?? true;
        });

        return assigned.length;
    }, [student, settings]);

    const directorAnnouncement = useMemo(() => {
        if (settings?.hideDirectorAnnouncements || !latestAnnouncements) return null;
        const now = Date.now();
        const published = latestAnnouncements.filter(a => a.isPublished === true && (now - a.timestamp < 86400000));
        return (published.length > 0 ? published[published.length - 1] : null);
    }, [latestAnnouncements, settings?.hideDirectorAnnouncements]);

    const noticeBoardCard = useMemo(() => {
        if (settings?.hideSchoolNotice) return null;
        const notice = settings?.noticeBoard;
        if (!isNoticeVisibleForRole(notice, 'student')) return null;

        return (
            <SchoolNoticePoster
                notice={notice!}
                schoolId={session?.schoolId}
                schoolName={schoolDetails?.name || 'SHULE'}
                logoUrl={logoUrl}
                schoolStampUrl={settings?.schoolStampUrl}
                headteacherSignature={settings?.headteacherSignature}
                posterDomId="student-dashboard-notice-poster"
                canSeeViews={false}
                viewer={
                    session?.studentId && student
                        ? {
                              id: session.studentId,
                              name: student.name,
                              role: 'student',
                              className: student.class,
                          }
                        : undefined
                }
            />
        );
    }, [
        settings?.noticeBoard,
        settings?.hideSchoolNotice,
        settings?.schoolStampUrl,
        settings?.headteacherSignature,
        schoolDetails?.name,
        session?.schoolId,
        session?.studentId,
        student,
        logoUrl,
    ]);

    const dashboardItems = useMemo(() => {
        if (loading || !settings) return [];
        const items = [
            { 
                id: 'director', 
                priority: settings?.priorityDirector ?? 1, 
                component: directorAnnouncement && <AnnouncementViewer announcement={directorAnnouncement} profile={{id: session?.studentId, ...student}} t={t as any} /> 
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
    }, [settings, directorAnnouncement, student, session, t, loading, noticeBoardCard, logoUrl]);

    if (loading || !session) {
        return <main className="flex flex-1 items-center justify-center"><div className="animate-pulse-bright"><Logo /></div></main>;
    }

    if (!student) return <main className="flex flex-1 items-center justify-center"><p>{t('couldNotLoad')}</p></main>;

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
          <div className="w-full max-w-7xl mx-auto pb-20 space-y-8">
            <div className="flex items-center no-print">
                <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
                    {t('welcome').replace('{name}', student.name.split(' ')[0])}
                </h1>
            </div>

            {/* Guiding Message Card */}
            <Card className="border-2 border-primary bg-primary/5 rounded-[2rem] overflow-hidden shadow-lg animate-in fade-in slide-in-from-top-4 duration-1000 no-print">
                <CardContent className="p-6 flex items-center gap-4">
                    <div className="p-3 bg-primary rounded-2xl text-white shrink-0 shadow-lg">
                        <Menu className="h-8 w-8" />
                    </div>
                    <div className="space-y-1">
                        <h4 className="text-lg font-black uppercase text-primary tracking-tight">{t('guideTitle')}</h4>
                        <p className="text-sm font-bold text-slate-800 leading-tight">
                            {t('guideMessage')}
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* Dynamic Dashboard Content (Broadcasts, Motivation, Notice) */}
            {dashboardItems.map(item => (
                <div key={item.id} className="w-full">{item.component}</div>
            ))}

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
                <StatCard label={t('studentsInClass').replace('{class}', student.class)} value={classStats.total} sub={`${classStats.male} ${t('male')}, ${classStats.female} ${t('female')}`} icon={<Users className="h-4 w-4" />} />
                <StatCard label={t('subjects')} value={subjectsInClass} sub={t('totalSubjectsThisYear')} icon={<BookOpen className="h-4 w-4" />} />
                <Card className="necta-results-container p-0">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('closingDate')}</CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent><div className="text-xl font-bold">{settings?.schoolClosingDate ? format(new Date(settings.schoolClosingDate), 'dd MMM yyyy') : 'N/A'}</div></CardContent>
                </Card>
                <Card className="necta-results-container p-0">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('openingDate')}</CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent><div className="text-xl font-bold">{settings?.schoolOpeningDate ? format(new Date(settings.schoolOpeningDate), 'dd MMM yyyy') : 'N/A'}</div></CardContent>
                </Card>
            </div>
            
            <div className="grid grid-cols-1 gap-6">
                <div className="space-y-6 no-print">
                    <Card className="necta-results-container p-0 bg-white shadow-xl border-2 border-primary/10 overflow-hidden rounded-[2rem]">
                        <CardHeader className="bg-primary/5 p-5 sm:p-6 border-b">
                            <CardTitle className="necta-header !text-base flex items-center justify-center gap-2 font-black uppercase"><Contact className="h-5 w-5" /> {t('studentIdCard')}</CardTitle>
                            <CardDescription className="text-center text-xs">{t('studentIdDesc')}</CardDescription>
                        </CardHeader>
                        <CardContent className="p-4 sm:p-8 flex justify-center">
                            <ModernStudentIdCard
                                student={student}
                                schoolName={schoolDetails?.name || 'MRS SCHOOL'}
                                settings={settings}
                                lang={lang as 'sw' | 'en'}
                                onUpdatePhoto={handleSaveCroppedPhoto}
                            />
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="necta-results-container p-0 animate-fade-in no-print bg-white shadow-xl rounded-[2.5rem] overflow-hidden border-2 border-primary/5">
                        <CardHeader className="bg-primary/5 p-6 border-b">
                            <CardTitle className="necta-header flex items-center justify-center gap-2 font-black uppercase text-sm"><KeySquare className="h-5 w-5"/> {t('yourCredentials')}</CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 space-y-6">
                            <div className="space-y-1">
                                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{t('examNumber')}</p>
                                <p className="font-mono text-xl font-black p-3 bg-slate-900 text-primary rounded-2xl text-center shadow-inner tracking-tighter">{student.examId || t('notSet')}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{t('serialNumber')}</p>
                                <p className="font-mono text-xl font-black p-3 bg-primary text-white rounded-2xl text-center shadow-lg tracking-tighter">{student.serialNumber || t('notSet')}</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="necta-results-container p-0 animate-fade-in no-print bg-white shadow-xl rounded-[2.5rem] overflow-hidden border-2 border-primary/5">
                        <CardHeader className="bg-primary/5 p-6 border-b">
                            <CardTitle className="necta-header flex items-center justify-center gap-2 font-black uppercase text-sm"><Camera className="h-5 w-5"/> PASSPORT PHOTO</CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 flex flex-col items-center">
                            {student.passportPhotoUrl ? (
                                <div className="relative w-[130px] h-[165px] rounded-2xl overflow-hidden border-4 border-white shadow-2xl bg-white">
                                    <Image src={student.passportPhotoUrl} alt="Passport" fill className="object-contain" />
                                </div>
                            ) : (
                                <div className="w-[130px] h-[165px] rounded-2xl bg-muted/30 flex items-center justify-center border-4 border-dashed border-muted">
                                    <User className="h-16 w-16 text-muted-foreground opacity-20" />
                                </div>
                            )}
                            <Input type="file" accept="image/*" onChange={handlePhotoUpload} className="necta-input mt-4 text-[10px] h-9" />
                            {student.passportPhotoUrl && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setCropSrc(student.passportPhotoUrl || null);
                                        setCropDialogOpen(true);
                                    }}
                                    className="mt-2 h-8 text-[11px] font-bold"
                                >
                                    <Camera className="h-3.5 w-3.5 mr-1.5" />
                                    {lang === 'sw' ? 'Panga / Resize Picha' : 'Resize / Crop Photo'}
                                </Button>
                            )}
                            <p className="text-[9px] font-bold text-muted-foreground text-center mt-2 uppercase">Pakia picha mpya kisha panga ukubwa wa uso kabla ya kuhifadhi.</p>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <Card className="necta-results-container p-0 mt-8 bg-white shadow-xl rounded-[2.5rem] overflow-hidden border-2 border-primary/5 no-print">
                <CardHeader className="bg-muted/5 p-6 border-b">
                    <CardTitle className="necta-header flex items-center justify-center gap-2 font-black uppercase text-sm"><ShieldCheck className="h-5 w-5" /> {t('yourTeachers')}</CardTitle>
                </CardHeader>
                <CardContent className="p-8 space-y-4">
                    {schoolAdmin && (
                        <div className="flex items-center p-4 bg-primary/5 rounded-2xl border border-primary/10">
                            <Avatar className="h-12 w-12 border-2 border-white shadow-sm"><AvatarFallback className="bg-primary text-white font-black">{schoolAdmin.name.charAt(0)}</AvatarFallback></Avatar>
                            <div className="ml-4 space-y-0.5">
                                <p className="text-sm font-black uppercase text-slate-800">{schoolAdmin.name}</p>
                                <p className="text-[10px] font-black text-primary uppercase tracking-widest">{t('headmaster')}</p>
                            </div>
                            <div className="ml-auto"><a href={`tel:${schoolAdmin.phone}`} className="h-10 w-10 flex items-center justify-center rounded-xl bg-primary text-white shadow-lg shadow-primary/20"><Phone className="h-5 w-5" /></a></div>
                        </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {schoolTeachers.map((teacher) => (
                            <div key={teacher.id} className="flex items-center p-4 bg-muted/5 rounded-2xl hover:bg-white border border-transparent hover:border-primary/10 transition-all">
                                <Avatar className="h-10 w-10"><AvatarFallback className="bg-slate-100 text-slate-600 font-bold">{teacher.name.charAt(0)}</AvatarFallback></Avatar>
                                <div className="ml-4 space-y-0.5">
                                    <p className="text-xs font-black uppercase text-slate-700">{teacher.name}</p>
                                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{t('teacher')}</p>
                                </div>
                                <div className="ml-auto"><a href={`tel:${teacher.phone}`} className="h-8 w-8 flex items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-emerald-500 hover:text-white transition-all"><Phone className="h-4 w-4" /></a></div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
          </div>
          <StudentPhotoCropperDialog
              open={cropDialogOpen}
              onOpenChange={setCropDialogOpen}
              initialSrc={cropSrc}
              studentName={student.name}
              onSave={handleSaveCroppedPhoto}
              lang={lang as 'sw' | 'en'}
          />
        </main>
    );
}

function StatCard({ label, value, sub, icon }: { label: string, value: number, sub: string, icon: React.ReactNode }) {
    return (
        <Card className="necta-results-container p-6 bg-white shadow-lg rounded-3xl border-2 border-primary/5 transition-transform hover:scale-[1.02]">
            <div className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">{label}</CardTitle>
                <div className="p-2 bg-primary/5 rounded-xl text-primary">{icon}</div>
            </div>
            <div className="text-3xl font-black text-slate-900 leading-none">{value.toLocaleString()}</div>
            <p className="text-[9px] font-bold text-muted-foreground mt-2 uppercase tracking-tighter">{sub}</p>
        </Card>
    );
}
