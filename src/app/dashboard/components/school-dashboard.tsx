'use client';

import { useDatabase, useList, useObject, useUserProfile } from '@/firebase';
import { ref, query, orderByChild, limitToLast, runTransaction, update, child, serverTimestamp } from 'firebase/database';
import { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import type { SchoolSettings, Student, TeacherProfile, DirectorAnnouncement, SchoolLeader, UserProfile, SystemQuote } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableHead,
  TableHeader,
} from '@/components/ui/table';
import { 
    Users, 
    User, 
    BookOpen, 
    Mail, 
    Phone, 
    Megaphone, 
    School, 
    ShieldCheck, 
    CalendarDays, 
    Quote, 
    Sparkles, 
    UserCheck, 
    Type, 
    Download, 
    Loader2, 
    Play, 
    Volume2, 
    VolumeX, 
    Video, 
    Eye,
    Pencil,
    Save,
    X,
    Camera,
    Share2,
    Info,
    Lightbulb,
    ExternalLink,
    Lock,
    Globe,
    Clock,
    BookMarked,
    ClipboardCopy,
    Link as LinkIcon,
    ArrowRight
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import html2canvas from 'html2canvas';
import { SchoolNoticePoster, isNoticeVisibleForRole } from '@/components/school-notice-poster';

const translations = {
  sw: {
    totalStudents: 'Jumla ya Wanafunzi',
    maleStudents: 'Wanafunzi wa Kiume',
    femaleStudents: 'Wanafunzi wa Kike',
    totalSubjects: 'Jumla ya Masomo',
    schoolDashboard: 'Dashboard ya Shule',
    noticeBoard: 'Mbao ya Matangazo',
    announcementDate: 'Tangazo la Tarehe: {date}',
    noAnnouncements: 'Hakuna Matangazo',
    noAnnouncementsDesc: 'Mipangilio ya matangazo inaweza kubadilishwa kwenye Academic Office.',
    classPopulation: 'Idadi ya Wanafunzi kwa Darasa',
    studentsStatistics: 'Takwimu za Wanafunzi',
    class: 'Darasa',
    count: 'Idadi',
    total: 'Jumla',
    teachersAndPhones: 'Walimu na Namba za Simu',
    headmaster: 'Mkuu wa Shule',
    teacher: 'Mwalimu wa Somo',
    schoolLeadership: 'Uongozi wa Shule',
    currentYear: 'Mwaka wa Masomo',
    downloadPoster: 'Hifadhi Tangazo (HD)',
    downloadVideo: 'Pakua Clip ya Video',
    views: 'Views',
    dailyMotivation: 'Neno la Motisha kwa Msomi',
    editProfile: 'Hariri Profaili',
    saveProfile: 'Hifadhi Profaili',
    cancel: 'Ghairi',
    adminName: 'Jina la Mkuu',
    adminPhone: 'Simu ya Mkuu',
    success: 'Imefanikiwa',
    saveAsImage: 'Hifadhi (Picha)',
    shareAsImage: 'Share (Picha)',
    totalSubjectsThisYear: 'Jumla ya masomo mwaka huu',
    openLink: 'FUNGUA LINK HAPA',
    male: 'Wavulana',
    female: 'Wasichana',
    copyDemoLink: 'Nakili Link ya Shule ya Mfano',
    demoLinkShared: 'Link ya Shule ya Mfano imenakiliwa!',
    registerMySchool: 'SAJILI SHULE YAKO SASA',
    demoTypeInfo: 'Hii ni shule ya mfano ya ngazi ya O-Level. Ukihitaji ngazi ya PRIMARY au A-LEVEL, tafadhali sajili shule yako sasa kupata mfumo kulingana na mahitaji yako.',
    demoSubtitle: 'Shule ya Mfano (Sample School - O-LEVEL)',
  },
  en: {
    totalStudents: 'Total Students',
    maleStudents: 'Male Students',
    femaleStudents: 'Female Students',
    totalSubjects: 'Total Subjects',
    schoolDashboard: 'School Dashboard',
    noticeBoard: 'Notice Board',
    announcementDate: 'Announcement Date: {date}',
    noAnnouncements: 'No Announcements',
    noAnnouncementsDesc: 'Announcement settings can be changed in the Academic Office.',
    classPopulation: 'Student Population by Class',
    studentsStatistics: 'Students Statistics',
    class: 'Class',
    count: 'Count',
    total: 'Total',
    teachersAndPhones: 'Teachers and Phone Numbers',
    headmaster: 'Headmaster',
    teacher: 'Teacher',
    schoolLeadership: 'School Leadership',
    currentYear: 'Academic Year',
    downloadPoster: 'Save Announcement (HD)',
    downloadVideo: 'Download Video Clip',
    views: 'Views',
    dailyMotivation: 'Academic Motivational Word',
    editProfile: 'Edit Profile',
    saveProfile: 'Save Profile',
    cancel: 'Cancel',
    adminName: "Headmaster's Name",
    adminPhone: "Headmaster's Phone",
    success: 'Success',
    saveAsImage: 'Save as Image',
    shareAsImage: 'Share Image',
    totalSubjectsThisYear: 'Total subjects this year',
    openLink: 'OPEN LINK HERE',
    male: 'Male',
    female: 'Female',
    copyDemoLink: 'Copy Sample School Link',
    demoLinkShared: 'Sample School link copied!',
    registerMySchool: 'REGISTER YOUR SCHOOL NOW',
    demoTypeInfo: 'This is a sample school for O-Level. If you need PRIMARY or A-LEVEL settings, please register your school now to get a system tailored to your specific needs.',
    demoSubtitle: 'Sample School (O-LEVEL)',
  },
};

export function AdminProfileEditor({ profile, t, database }: { profile: UserProfile, t: any, database: any }) {
    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState(profile.name || '');
    const [phone, setPhone] = useState(profile.phone || '');
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async () => {
        if (!database || !profile.id) return;
        setIsSaving(true);
        try {
            await update(ref(database, `users/${profile.id}`), {
                name: name.trim(),
                phone: phone.trim()
            });
            toast({ title: t('success'), variant: 'success' });
            setIsEditing(false);
        } catch (e: any) {
            toast({ variant: 'destructive', title: 'Error', description: e.message });
        } finally {
            setIsSaving(false);
        }
    };

    if (!isEditing) {
        return (
            <div className="flex items-center p-4 bg-primary/5 rounded-2xl border border-primary/10 mb-4">
                <Avatar className="h-12 w-12 border-2 border-white shadow-sm">
                    <AvatarFallback className="bg-primary text-white font-black">{profile.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="ml-4 space-y-0.5">
                    <p className="text-sm font-black uppercase text-slate-800">{profile.name}</p>
                    <p className="text-[10px] font-black text-primary uppercase tracking-widest">{t('headmaster')}</p>
                </div>
                <div className="ml-auto flex gap-2">
                    <a href={`tel:${profile.phone}`} className="h-10 w-10 flex items-center justify-center rounded-xl bg-primary text-white shadow-lg shadow-primary/20"><Phone className="h-5 w-5" /></a>
                    <Button variant="ghost" size="icon" onClick={() => setIsEditing(true)} className="h-10 w-10 rounded-xl hover:bg-primary/10 text-primary"><Pencil className="h-5 w-5" /></Button>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 bg-slate-50 rounded-3xl border-2 border-primary/20 mb-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase text-primary tracking-widest">{t('editProfile')}</h4>
                <Button variant="ghost" size="icon" onClick={() => setIsEditing(false)} className="h-8 w-8 rounded-full"><X className="h-4 w-4"/></Button>
            </div>
            <div className="space-y-3">
                <div className="space-y-1">
                    <Label className="text-[10px] font-bold uppercase ml-1">{t('adminName')}</Label>
                    <Input value={name} onChange={e => setName(e.target.value)} className="necta-input h-10 bg-white" />
                </div>
                <div className="space-y-1">
                    <Label className="text-[10px] font-bold uppercase ml-1">{t('adminPhone')}</Label>
                    <Input value={phone} onChange={e => setPhone(e.target.value)} className="necta-input h-10 bg-white" />
                </div>
            </div>
            <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setIsEditing(false)} className="flex-1 h-10 rounded-xl font-bold uppercase text-[10px]">{t('cancel')}</Button>
                <Button onClick={handleSave} disabled={isSaving} className="flex-1 h-10 rounded-xl necta-button font-black uppercase text-[10px]">
                    {isSaving ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <Save className="mr-2 h-4 w-4" />}
                    {t('saveProfile')}
                </Button>
            </div>
        </div>
    );
}

export function MotivationSection({ t, logoUrl }: { t: any, logoUrl: string }) {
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
                        {selectedQuote.type === 'edu' ? <Lightbulb className="h-40 w-40 rotate-12" /> : <Quote className="h-40 w-40 rotate-12" />}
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

export function AnnouncementViewer({ announcement, profile, t }: { announcement: DirectorAnnouncement, profile: UserProfile | any, t: (key: string) => string }) {
    const database = useDatabase();
    const [isDownloading, setIsDownloading] = useState(false);
    const [isMuted, setIsMuted] = useState(true);
    const videoRef = useRef<HTMLVideoElement>(null);
    const hasLoggedView = useRef<string | null>(null);

    const mode = announcement.mode || (announcement.useTemplate ? 'designer' : 'image');
    const scale = announcement.imageScale || 100;
    const bgOpacity = announcement.bgOpacity ?? 10;
    const fontScale = (announcement.messageFontSize || 100) / 100;

    const views = announcement.viewLogs ? Object.keys(announcement.viewLogs).length : (announcement.views || 0);

    useEffect(() => {
        if (database && announcement.id && profile?.id && hasLoggedView.current !== announcement.id) {
            const userViewKey = `viewed_${announcement.id}_${profile.id}`;
            const alreadySeenLocally = localStorage.getItem(userViewKey);

            if (!alreadySeenLocally) {
                const updates: Record<string, any> = {};
                updates[`directorAnnouncements/${announcement.id}/viewLogs/${profile.id}`] = {
                    name: profile.name || 'Anonymous',
                    schoolName: profile.schoolName || 'Unknown School',
                    role: profile.role || 'user',
                    timestamp: serverTimestamp()
                };
                const viewCountRef = ref(database, `directorAnnouncements/${announcement.id}/views`);
                runTransaction(viewCountRef, (current) => (current || 0) + 1);
                update(ref(database), updates).then(() => localStorage.setItem(userViewKey, 'true')).catch(console.error);
            }
            hasLoggedView.current = announcement.id;
        }
    }, [database, announcement.id, profile?.id, profile?.name, profile?.schoolName, profile?.role]);

    const getBaseFontSize = (text: string) => {
        const charCount = text.length;
        if (charCount > 500) return 12;
        if (charCount > 300) return 14;
        return 20;
    };

    const handleDownload = async () => {
        if (mode === 'video') {
            if (announcement.videoUrl) {
                const link = document.createElement('a');
                link.href = announcement.videoUrl;
                link.download = `MRS_Video_${announcement.id}.mp4`;
                link.target = "_blank";
                link.click();
            }
            return;
        }
        const elementId = `announcement-card-${announcement.id}`;
        const element = document.getElementById(elementId);
        if (!element) return;
        setIsDownloading(true);
        try {
            const canvas = await html2canvas(element, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
            const link = document.createElement('a');
            link.download = `MRS_Announcement_${announcement.id}.png`;
            link.href = canvas.toDataURL('image/png', 1.0);
            link.click();
            toast({ title: 'Poster Imehifadhiwa!', variant: 'success' });
        } catch (error) { toast({ variant: 'destructive', title: 'Hitilafu' }); } finally { setIsDownloading(false); }
    }
    
    return (
        <div className="relative group max-w-5xl mx-auto w-full mb-10 px-2 sm:px-0">
            <Card id={`announcement-card-${announcement.id}`} className={cn(
                "border-none shadow-2xl overflow-hidden rounded-[2.5rem] relative animate-in zoom-in duration-500 flex flex-col font-sans",
                mode === 'text' ? "bg-gradient-to-br from-indigo-600 to-indigo-900 min-h-[400px]" : mode === 'image' ? "bg-black" : mode === 'video' ? "bg-black aspect-[4/5]" : "bg-white min-h-[600px]"
            )}>
                <div className="absolute top-4 right-4 z-[5] flex flex-col items-end gap-2">
                    <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20">
                        <img src="https://i.imgur.com/2zHHfrt.jpeg" alt="Logo" className="h-6 w-6 rounded-full border border-white" />
                        <span className="text-[8px] font-black text-white tracking-widest uppercase">MRS Official</span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-indigo-600/60 backdrop-blur-md px-3 py-1 rounded-full border border-indigo-400/30 text-white animate-in slide-in-from-right-2 duration-700">
                        <Eye className="h-3 w-3" />
                        <span className="text-[9px] font-black uppercase tracking-tighter">{views} Views</span>
                    </div>
                </div>

                {announcement.secondaryImageUrl && (
                    <div className="absolute z-[5] shadow-2xl border-4 border-white bg-slate-100" style={{ width: `${80 * ((announcement.secondaryImageScale || 100) / 100)}px`, height: `${80 * ((announcement.secondaryImageScale || 100) / 100)}px`, left: `${announcement.secondaryImageX ?? 50}%`, top: `${announcement.secondaryImageY ?? 50}%`, transform: 'translate(-50%, -50%)', borderRadius: '50%', overflow: 'hidden' }}>
                        <img src={announcement.secondaryImageUrl} alt="S" className="w-full h-full object-cover" crossOrigin="anonymous" />
                    </div>
                )}

                {mode === 'designer' && (
                    <div className="relative z-10 flex-1 flex flex-col h-full overflow-hidden">
                        {announcement.imageUrl && <div className="absolute inset-0 z-0" style={{ opacity: bgOpacity / 100 }}><img src={announcement.imageUrl} alt="Background" className="absolute inset-0 w-full h-full object-cover grayscale" style={{ transform: `scale(${scale / 100})` }} crossOrigin="anonymous" /></div>}
                        <div className="p-8 md:p-12 flex-1 flex flex-col relative z-20">
                            {!announcement.hideTitle && <div className="mb-6 relative z-10"><h3 className="text-4xl md:text-6xl font-black uppercase leading-[0.85] tracking-tighter text-slate-900 text-left">{announcement.title}</h3></div>}
                            <div className="mb-6 relative z-10"><Badge className="bg-indigo-600 text-white rounded-full px-6 py-2 text-xs font-black uppercase tracking-[0.1em] shadow-lg">{announcement.subTitle || 'OFFICIAL ANNOUNCEMENT'}</Badge></div>
                            <div className="flex-1 space-y-1 relative z-10">
                                {announcement.message.split('\n').filter(p => p.trim() !== '').map((point, i) => (
                                    <div key={i} className="flex gap-4 items-start animate-in slide-in-from-left-4" style={{ animationDelay: `${i * 100}ms` }}><div className="h-2 v-2 rounded-full bg-indigo-600 mt-1.5 shrink-0"></div><p className="font-bold text-slate-700 leading-none uppercase tracking-tight text-left" style={{ fontSize: `${getBaseFontSize(announcement.message) * fontScale}px` }}>{point}</p></div>
                                ))}
                            </div>
                            
                            {announcement.linkUrl && (
                                <div className="mt-auto py-6 relative z-10">
                                    <Button asChild className="necta-button rounded-xl h-14 px-10 font-black uppercase tracking-tight shadow-xl group hover:scale-105 transition-transform">
                                        <a href={announcement.linkUrl} target="_blank" rel="noopener noreferrer">
                                            <ExternalLink className="mr-3 h-6 w-6 group-hover:rotate-12 transition-transform" />
                                            FUNGUA LINK HAPA
                                        </a>
                                    </Button>
                                </div>
                            )}
                        </div>
                        <div className="mt-auto relative z-20 bg-gradient-to-r from-indigo-600 to-indigo-800 p-8 flex items-center justify-between"><div className="bg-white text-indigo-900 px-6 py-2.5 rounded-full font-black text-xs uppercase shadow-xl">MRS SYSTEM</div><div className="text-right text-indigo-100/60 font-bold text-[9px] uppercase tracking-widest">OFFICIAL BROADCAST</div></div>
                    </div>
                )}
                
                {mode === 'video' && (
                     <div className="flex-1 relative overflow-hidden group/video">
                        <div className="absolute top-8 left-8 z-30 max-w-[85%] pointer-events-none transition-all group-hover/video:opacity-0">
                            <h3 className="text-3xl font-black text-white uppercase tracking-tighter drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] leading-[0.85] mb-3">{announcement.title}</h3>
                            <Badge className="bg-indigo-600 text-white font-black uppercase text-[10px] h-6 px-4">{announcement.subTitle}</Badge>
                        </div>
                        <div className="absolute bottom-8 left-8 z-30 max-w-[90%] pointer-events-none transition-all group-hover/video:opacity-0">
                            <p className="text-base font-black text-white uppercase leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">{announcement.message}</p>
                        </div>
                        
                        {announcement.linkUrl && (
                            <div className="absolute bottom-10 left-10 z-40 no-print transition-all group-hover/video:opacity-0">
                                <a href={announcement.linkUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-indigo-600/80 backdrop-blur-md text-white px-6 py-2.5 rounded-xl font-black uppercase text-xs hover:bg-indigo-600 transition-colors pointer-events-auto shadow-2xl border border-white/20">
                                    <ExternalLink className="h-4 w-4" /> FUNGUA LINK HAPA
                                </a>
                            </div>
                        )}

                        <Button variant="ghost" size="icon" onClick={() => setIsMuted(!isMuted)} className="absolute bottom-6 right-6 z-40 h-12 w-12 rounded-full bg-black/40 backdrop-blur-md text-white border border-white/20">{isMuted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}</Button>
                        <video ref={videoRef} src={announcement.videoUrl} autoPlay muted={isMuted} loop playsInline className="w-full h-full object-cover" />
                    </div>
                )}
                {mode === 'text' && (
                    <CardContent className="flex-1 p-10 flex flex-col items-center justify-center text-center space-y-10 relative z-20">
                        <div className="h-16 w-16 bg-white/10 rounded-[1.5rem] flex items-center justify-center border border-white/20"><Megaphone className="h-8 w-8 text-white" /></div>
                        <div className="space-y-8 w-full max-w-2xl">
                            <h3 className="font-black text-white uppercase tracking-tighter leading-none px-4 whitespace-pre-wrap" style={{ fontSize: `${(getBaseFontSize(announcement.message) + 15) * fontScale}px` }}>{announcement.message}</h3>
                            {announcement.linkUrl && (
                                <div className="flex justify-center pt-4">
                                    <Button asChild className="bg-white text-indigo-900 hover:bg-slate-200 font-black uppercase tracking-widest h-14 px-10 rounded-2xl shadow-2xl hover:scale-105 transition-transform">
                                        <a href={announcement.linkUrl} target="_blank" rel="noopener noreferrer">
                                            <ExternalLink className="mr-3 h-5 w-5" /> FUNGUA LINK HAPA
                                        </a>
                                    </Button>
                                </div>
                            )}
                        </div>
                    </CardContent>
                )}
                {mode === 'image' && (
                    <CardContent className="p-0 flex-1 relative bg-black flex items-center justify-center z-20">
                        {announcement.imageUrl && (
                            <>
                                <img src={announcement.imageUrl} alt="Broadcast" className="max-w-full max-h-full object-contain" style={{ transform: `scale(${scale / 100})` }} crossOrigin="anonymous" />
                                {announcement.linkUrl && (
                                    <div className="absolute bottom-10 left-0 right-0 flex justify-center no-print">
                                        <Button asChild className="bg-indigo-600/80 backdrop-blur-xl text-white hover:bg-indigo-700 font-black uppercase h-12 px-10 rounded-2xl border border-white/20 shadow-2xl hover:scale-105 transition-transform">
                                            <a href={announcement.linkUrl} target="_blank" rel="noopener noreferrer">
                                                <ExternalLink className="mr-3 h-5 w-5" /> FUNGUA LINK HAPA
                                            </a>
                                        </Button>
                                    </div>
                                )}
                            </>
                        )}
                    </CardContent>
                )}
            </Card>
            <div className="flex justify-center mt-6 no-print"><Button onClick={handleDownload} disabled={isDownloading} className="rounded-full h-12 px-10 font-black uppercase tracking-widest bg-primary text-white shadow-2xl transition-all hover:scale-105 active:scale-95">{isDownloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (mode === 'video' ? <Video className="mr-2 h-4 w-4" /> : <Download className="mr-2 h-4 w-4" />)}HIFADHI</Button></div>
        </div>
    );
}

export function SchoolDashboard({ isDemoUser, hideMotivation = false, hideAnnouncement = false, hideNotice = false, hideHeader = false }) {
  const database = useDatabase();
  const { profile, loading: profileLoading } = useUserProfile();

  const settingsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null), [database, profile]);
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);
  
  const schoolDetailsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/details`) : null), [database, profile]);
  const { data: schoolDetails, loading: schoolDetailsLoading } = useObject<{name: string}>(schoolDetailsRef);
  
  const studentsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/students`) : null), [database, profile]);
  const { data: allStudents, loading: studentsLoading } = useList<Student>(studentsRef);
  
  const teachersRef = useMemo(() => (database ? ref(database, 'teachers') : null), [database]);
  const { data: allTeachersData, loading: teachersLoading } = useList<TeacherProfile>(teachersRef);
  
  const directorAnnouncementsRef = useMemo(() => (database ? query(ref(database, 'directorAnnouncements'), orderByChild('timestamp'), limitToLast(10)) : null), [database]);
  const { data: latestAnnouncements, loading: announcementLoading } = useList<DirectorAnnouncement>(directorAnnouncementsRef);
  
  const directorAnnouncement = useMemo(() => {
      if (hideAnnouncement || settings?.hideDirectorAnnouncements || !latestAnnouncements) return null;
      const now = Date.now();
      const published = latestAnnouncements.filter(a => 
          a.isPublished === true && (now - a.timestamp < 86400000)
      );
      return (published.length > 0 ? published[published.length - 1] : null);
  }, [latestAnnouncements, settings?.hideDirectorAnnouncements, hideAnnouncement]);

  const loading = settingsLoading || profileLoading || studentsLoading || teachersLoading || announcementLoading || schoolDetailsLoading;
  const currentLevel = settings?.educationLevel;
  const logoUrl = settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg';

  const t = (key: string) => {
    const keyTyped = key as keyof typeof translations.en;
    if (currentLevel === 'O-LEVEL' || currentLevel === 'A-LEVEL') return translations.en[keyTyped] || key;
    const lang = settings?.language || 'sw';
    return lang === 'sw' ? (translations.sw[keyTyped] || translations.en[keyTyped] || key) : (translations.en[keyTyped] || key);
  };
  
  const currentAcademicYear = useMemo(() => {
    if (!settings) return null;
    if (settings.activeYears?.length) return Math.max(...settings.activeYears);
    if (allStudents?.length) {
      const years = allStudents.map(s => Number(s.year)).filter(y => !isNaN(y));
      if (years.length > 0) return Math.max(...years);
    }
    return settings.years?.length ? Math.max(...settings.years) : new Date().getFullYear();
  }, [settings, allStudents]);

  const schoolTeachers = useMemo(() => {
    if (!allTeachersData || !profile?.schoolId || !currentLevel) return [];
    return allTeachersData.filter(t => t.schoolId === profile.schoolId && t.status === 'active' && !t.isPreRegistered);
  }, [allTeachersData, profile?.schoolId, currentLevel]);

  const schoolStats = useMemo(() => {
    if (loading || !allStudents || !settings || !currentAcademicYear) return { totalStudents: 0, maleStudents: 0, femaleStudents: 0, totalSubjects: 0, classPopulations: [] };
    const levelStudents = allStudents.filter(s => Number(s.year) === currentAcademicYear);
    const maleStudents = levelStudents.filter(s => s.gender === 'Male').length;
    const femaleStudents = levelStudents.filter(s => s.gender === 'Female').length;
    const totalStudents = levelStudents.length;
    const totalSubjects = (settings.subjects || []).length;
    const classPopulations = (settings.classes || []).map(className => ({ name: className, count: allStudents.filter(s => s.class === className && Number(s.year) === currentAcademicYear).length }));
    return { totalStudents, maleStudents, femaleStudents, totalSubjects, classPopulations };
  }, [loading, allStudents, settings, currentAcademicYear]);

  const handleCopyDemoLink = () => {
    const link = `${window.location.origin}/demo-access`;
    navigator.clipboard.writeText(link).then(() => {
      toast({ title: t('demoLinkShared'), variant: 'success' });
    });
  };

  const noticeBoardCard = useMemo(() => {
    if (hideNotice || settings?.hideSchoolNotice) return null;
    const notice = settings?.noticeBoard;
    if (!isNoticeVisibleForRole(notice, 'admin')) return null;

    return (
      <SchoolNoticePoster
        notice={notice!}
        schoolId={profile?.schoolId}
        schoolName={schoolDetails?.name || profile?.schoolName || 'SHULE'}
        logoUrl={logoUrl}
        schoolStampUrl={settings?.schoolStampUrl}
        headteacherSignature={settings?.headteacherSignature}
        posterDomId="school-dashboard-notice-poster"
        canSeeViews={true}
        viewer={profile?.id ? { id: profile.id, name: profile.name || 'Mkuu wa Shule', role: 'admin' } : undefined}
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
    hideNotice,
  ]);

  const dashboardItems = useMemo(() => {
    const items = [
        { 
            id: 'director', 
            priority: settings?.priorityDirector ?? 1, 
            component: directorAnnouncement && <AnnouncementViewer announcement={directorAnnouncement} profile={profile} t={t as any} /> 
        },
        { 
            id: 'motivation', 
            priority: settings?.priorityMotivation ?? 2, 
            component: !hideMotivation && !settings?.hideMotivation && <MotivationSection t={t as any} logoUrl={logoUrl} /> 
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
  }, [settings, directorAnnouncement, profile, t, hideMotivation, logoUrl, noticeBoardCard]);

  if (loading) return <div className="flex flex-col gap-4 md:gap-8"><div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"><Skeleton className="h-28"/><Skeleton className="h-28"/><Skeleton className="h-28"/><Skeleton className="h-28"/></div></div>;

  return (
    <div className="flex flex-col gap-4 md:gap-8 animate-fade-in duration-300">
      {isDemoUser && profile && !profile.isImpersonating && (
        <Card className="mb-6 border-yellow-500 bg-yellow-50 rounded-[2rem] overflow-hidden shadow-2xl border-2">
            <CardHeader className="bg-yellow-400 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <CardTitle className="flex items-center gap-3 font-black text-yellow-900 uppercase text-lg text-center sm:text-left">
                    <School className="h-6 w-6" /> {t('demoSubtitle')}
                </CardTitle>
                <div className="flex flex-wrap justify-center gap-2">
                    <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={handleCopyDemoLink}
                        className="bg-white/50 border-yellow-600 text-yellow-900 font-black h-9 rounded-full px-4 text-[10px] uppercase tracking-widest shadow-sm hover:bg-white"
                    >
                        <ClipboardCopy className="mr-2 h-3.5 w-3.5" /> {t('copyDemoLink')}
                    </Button>
                    <Button 
                        size="sm" 
                        variant="outline" 
                        asChild
                        className="bg-green-600 border-green-700 text-white font-black h-9 rounded-full px-4 text-[10px] uppercase tracking-widest shadow-md hover:bg-green-700"
                    >
                        <a href={`https://wa.me/?text=${encodeURIComponent('Tazama Shule ya Mfano kwenye MRS hapa: ' + window.location.origin + '/demo-access')}`} target="_blank" rel="noopener noreferrer">
                            <Share2 className="mr-2 h-3.5 w-3.5" /> SHARE
                        </a>
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="p-8 space-y-6">
                <div className="p-6 bg-white rounded-2xl border-2 border-dashed border-yellow-200 space-y-4 text-center sm:text-left">
                    <p className="text-sm font-bold text-yellow-900 uppercase leading-relaxed">
                        {t('demoTypeInfo')}
                    </p>
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                         <Badge className="bg-yellow-500 text-black font-black px-4 h-8 uppercase tracking-widest text-[10px]">SETTINGS PASSWORD: 1340</Badge>
                         <Button asChild className="necta-button h-11 px-8 rounded-full font-black uppercase text-xs shadow-xl group hover:scale-105 transition-transform w-full sm:w-auto">
                            <Link href="/register">
                                {t('registerMySchool')}
                                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                            </Link>
                         </Button>
                    </div>
                </div>
                <div className="flex items-center gap-4 p-4 bg-indigo-600 text-white rounded-2xl shadow-lg animate-in slide-in-from-right-4 duration-1000">
                    <div className="p-3 bg-white/20 rounded-xl shrink-0"><LinkIcon className="h-6 w-6" /></div>
                    <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Shareable Dashboard Link:</p>
                        <p className="text-sm font-mono font-bold truncate">{window.location.origin}/demo-access</p>
                    </div>
                </div>
            </CardContent>
        </Card>
      )}

      {dashboardItems.map(item => (
          <div key={item.id} className="w-full">{item.component}</div>
      ))}

      {!hideHeader && (
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground uppercase">{t('schoolDashboard')}</h1>
              <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-widest"><CalendarDays className="h-3 w-3" /> {t('currentYear')}: <span className="text-primary">{currentAcademicYear}</span></div>
            </div>
          </div>
      )}
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t('totalStudents')} value={schoolStats.totalStudents} sub={`${schoolStats.maleStudents} ME | ${schoolStats.femaleStudents} KE`} icon={<Users className="h-4 w-4" />} />
        <StatCard label={t('maleStudents')} value={schoolStats.maleStudents} sub={`${schoolStats.maleStudents} ${t('male')}`} icon={<User className="h-4 w-4" />} />
        <StatCard label={t('femaleStudents')} value={schoolStats.femaleStudents} sub={`${schoolStats.femaleStudents} ${t('female')}`} icon={<User className="h-4 w-4" />} />
        <StatCard label={t('totalSubjects')} value={schoolStats.totalSubjects} sub={t('totalSubjectsThisYear')} icon={<BookOpen className="h-4 w-4" />} />
      </div>

      <div className="grid grid-cols-1 gap-6">
        {settings?.leadership && settings.leadership.length > 0 && (
            <Card className="necta-results-container p-0 bg-white shadow-xl rounded-[2.5rem] overflow-hidden border-2 border-primary/5">
                <CardHeader className="p-8 border-b bg-muted/5"><CardTitle className="necta-header flex items-center justify-center gap-3 !text-xl font-black"><ShieldCheck className="h-8 w-8 text-primary" />{t('schoolLeadership')}</CardTitle></CardHeader>
                <CardContent className="p-8"><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                        {settings.leadership.map((leader) => (
                            <div key={leader.id} className="flex flex-col items-center text-center p-6 rounded-[2rem] border-2 border-primary/5 bg-background/50 hover:bg-white hover:shadow-2xl transition-all duration-500 group">
                                <Avatar className="h-32 w-32 border-8 border-white shadow-xl group-hover:scale-105 transition-transform duration-500">
                                    {leader.photoUrl && <AvatarImage src={leader.photoUrl} alt={leader.name} className="object-cover" />}
                                    <AvatarFallback className="bg-primary/5 text-primary font-black text-3xl">{leader.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div className="mt-6 space-y-2">
                                    <p className="text-lg font-black leading-tight uppercase text-slate-900 group-hover:text-primary transition-colors">{leader.name}</p>
                                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">{leader.title}</p>
                                    <a href={`tel:${leader.phone}`} className="flex items-center justify-center gap-2 mt-4 px-4 py-1.5 rounded-full bg-primary/5 hover:bg-primary/10 transition-colors"><Phone className="h-3 w-3 text-primary" /><span className="font-mono text-xs font-bold text-primary">{leader.phone}</span></a>
                                </div>
                            </div>
                        ))}
                    </div></CardContent>
            </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="necta-results-container p-0 bg-white shadow-xl rounded-[2.5rem] overflow-hidden border-2 border-primary/5">
                <CardHeader className="bg-muted/5 p-6 border-b"><CardTitle className="necta-header !text-lg font-black flex items-center gap-2"><Users className="h-5 w-5 text-primary" /> {t('studentsStatistics')} ({currentAcademicYear})</CardTitle></CardHeader>
                <CardContent className="p-0"><Table className="necta-table mt-0"><TableHeader><TableRow className="bg-muted/30"><TableHead className="font-black uppercase text-[10px]">{t('class')}</TableHead><TableHead className="text-right font-black uppercase text-[10px]">{t('count')}</TableHead></TableRow></TableHeader><TableBody>
                            {schoolStats.classPopulations.map(c => (
                                <TableRow key={c.name} className="hover:bg-muted/10 transition-colors"><TableCell className="font-bold text-xs uppercase text-slate-600">{c.name}</TableCell><TableCell className="text-right font-black text-base">{c.count.toLocaleString()}</TableCell></TableRow>
                            ))}
                            <TableRow className="bg-primary/5 hover:bg-primary/10 border-t-2 border-primary/20"><TableCell className="font-black text-sm uppercase text-primary">{t('total')}</TableCell><TableCell className="text-right font-black text-xl text-primary">{schoolStats.totalStudents.toLocaleString()}</TableCell></TableRow>
                        </TableBody></Table></CardContent>
            </Card>

            <Card className="necta-results-container p-0 bg-white shadow-xl rounded-[2.5rem] overflow-hidden border-2 border-primary/5">
                <CardHeader className="bg-muted/5 p-6 border-b"><CardTitle className="necta-header !text-lg font-black flex items-center gap-2"><UserCheck className="h-5 w-5 text-primary" /> {t('teachersAndPhones')}</CardTitle></CardHeader>
                <CardContent className="space-y-4 p-8">
                    {profile && profile.role === 'admin' && (
                        <AdminProfileEditor profile={profile} t={t} database={database} />
                    )}
                    <div className="space-y-3">
                        {schoolTeachers.map((teacher) => (
                            <div key={teacher.id} className="flex items-center p-4 rounded-2xl bg-muted/5 hover:bg-white border border-transparent hover:border-primary/10 transition-all duration-300">
                                <Avatar className="h-11 w-11 border-2 border-white shadow-sm">
                                    <AvatarImage src={(teacher as any).photoUrl} className="object-cover" />
                                    <AvatarFallback className="bg-slate-100 text-slate-600 font-bold">{teacher.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div className="ml-4 space-y-0.5"><p className="text-xs font-black uppercase text-slate-700">{teacher.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{t('teacher')}</p></div>
                                <div className="ml-auto"><a href={`tel:${teacher.phone}`} className="h-9 w-9 flex items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-emerald-500 hover:text-white transition-all"><Phone className="h-4 w-4" /></a></div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, icon }: { label: string, value: number, sub: string, icon: React.ReactNode }) {
    return (
        <Card className="necta-results-container p-6 bg-white shadow-lg rounded-3xl border-2 border-primary/5 hover:scale-[1.03] transition-transform duration-300">
          <div className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">{label}</CardTitle>
            <div className="p-2 bg-primary/5 rounded-xl text-primary">{icon}</div>
          </div>
          <div className="text-3xl font-black text-slate-900 leading-none">{value.toLocaleString()}</div>
          <p className="text-[9px] font-bold text-muted-foreground mt-2 uppercase tracking-tight">{sub}</p>
        </Card>
    );
}
