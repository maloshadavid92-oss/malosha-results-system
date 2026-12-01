'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useDatabase, useList, useObject } from '@/firebase';
import { ref } from 'firebase/database';
import { 
  BookOpen, 
  History, 
  ExternalLink, 
  Loader2, 
  AlertCircle, 
  Info,
  BadgeInfo,
  Calendar,
  User,
  GraduationCap,
  Maximize2,
  X,
  Download
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useStudentSession } from '@/hooks/use-student-session';
import { format } from 'date-fns';
import { Logo } from '@/components/logo';
import { cn } from '@/lib/utils';
import type { Student, SchoolSettings } from '@/lib/types';
import { isStudentRegisteredForSubject } from '@/lib/student-history';
import Image from 'next/image';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const translations = {
    sw: {
        title: 'Take Home Assignments',
        subtitle: 'Kagua notes na kazi zako za nyumbani hapa.',
        noAssignments: 'Bado huna kazi zozote zilizotumwa kwa sasa.',
        noAssignmentsDesc: 'Kazi zikitumwa na walimu wako wa masomo unayosoma, zitaonekana hapa.',
        viewLink: 'Fungua Link',
        sentBy: 'Mwalimu:',
        date: 'Tarehe:',
        loading: 'Inapakia kazi...',
        viewImage: 'Kagua Picha',
        downloadImage: 'Pakua Picha',
    },
    en: {
        title: 'Take Home Assignments',
        subtitle: 'Check your academic notes and assignments here.',
        noAssignments: 'No assignments available at the moment.',
        noAssignmentsDesc: 'When teachers post tasks for your registered subjects, they will appear here.',
        viewLink: 'Open Link',
        sentBy: 'Teacher:',
        date: 'Date:',
        loading: 'Loading assignments...',
        viewImage: 'View Image',
        downloadImage: 'Download Image',
    }
};

export default function StudentAssignmentsPage() {
    const { session, loading: sessionLoading } = useStudentSession();
    const database = useDatabase();

    const [zoomedImage, setZoomedImage] = useState<string | null>(null);

    const studentRef = useMemo(() => (database && session ? ref(database, `schools/${session.schoolId}/students/${session.studentId}`) : null), [database, session]);
    const { data: student, loading: studentLoading } = useObject<Student>(studentRef);

    const settingsRef = useMemo(() => (database && session ? ref(database, `schools/${session.schoolId}/settings`) : null), [database, session]);
    const { data: settings } = useObject<SchoolSettings>(settingsRef);

    // Fetch assignments for the student's class
    const assignmentsQuery = useMemo(() => {
        if (!database || !session || !student?.class) return null;
        return ref(database, `schools/${session.schoolId}/assignments/${student.class}`);
    }, [database, session, student?.class]);

    const { data: rawAssignmentsData, loading: assignmentsLoading } = useObject<any>(assignmentsQuery);

    const lang = useMemo(() => (settings?.educationLevel === 'Primary' ? (settings.language || 'sw') : 'en'), [settings]);
    const t = (key: keyof typeof translations.sw) => (translations[lang as 'sw'|'en'] as any)[key] || (translations.en as any)[key];

    const filteredAssignments = useMemo(() => {
        if (!rawAssignmentsData || !student) return [];

        const all: any[] = [];

        Object.entries(rawAssignmentsData).forEach(([subjectKey, subjectAssignments]: [string, any]) => {
            if (subjectKey === 'id' || typeof subjectAssignments !== 'object' || !subjectAssignments) return;

            Object.entries(subjectAssignments).forEach(([id, data]: [string, any]) => {
                if (!data || typeof data !== 'object') return;
                const resolvedSubjectName = data.subjectName || subjectKey.replace(/_/g, ' ');
                const isRegistered = isStudentRegisteredForSubject(student, resolvedSubjectName, settings);
                if (!isRegistered) return;

                // If teacher explicitly picked specific registered students, enforce membership
                if (data.targetScope === 'specific_students' && data.targetStudentIds) {
                    if (!data.targetStudentIds[student.id]) return;
                }

                all.push({
                    id,
                    ...data,
                    subjectName: resolvedSubjectName,
                });
            });
        });

        return all.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }, [rawAssignmentsData, student, settings]);

    const loading = sessionLoading || studentLoading || assignmentsLoading;

    if (loading) return <main className="flex flex-1 items-center justify-center min-h-[400px]"><div className="animate-pulse-bright"><Logo showText={false} /></div></main>;

    return (
        <main className="flex flex-1 flex-col gap-6 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
            <div className="w-full max-w-5xl mx-auto space-y-8 pb-20">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-primary rounded-2xl text-white shadow-xl shadow-primary/20">
                            <BookOpen className="h-8 w-8" />
                        </div>
                        <div className="space-y-0.5">
                            <h1 className="text-2xl font-black uppercase tracking-tight text-slate-800">{t('title')}</h1>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.3em]">{t('subtitle')}</p>
                        </div>
                    </div>
                    <Badge variant="outline" className="w-fit h-7 px-4 border-primary/20 bg-primary/5 text-primary font-black uppercase text-[10px] tracking-widest">{student?.class.toUpperCase()} FACULTY</Badge>
                </div>

                {filteredAssignments.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-bottom-4 duration-700">
                        {filteredAssignments.map((item) => (
                            <Card key={item.id} className="border-2 border-primary/5 bg-white shadow-lg rounded-[2.5rem] overflow-hidden hover:shadow-2xl transition-all duration-300 flex flex-col group">
                                <CardHeader className="bg-muted/5 p-6 border-b">
                                    <div className="flex justify-between items-start mb-3">
                                        <Badge className="bg-primary text-white font-black text-[9px] px-3 h-5 uppercase tracking-widest">{item.subjectName}</Badge>
                                        <div className="flex items-center gap-1 text-[9px] font-bold text-muted-foreground">
                                            <Calendar className="h-3 w-3" />
                                            {format(new Date(item.timestamp), 'dd MMM yyyy')}
                                        </div>
                                    </div>
                                    <CardTitle className="text-lg font-black uppercase text-slate-800 leading-tight group-hover:text-primary transition-colors">
                                        {item.title}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-6 flex-1 space-y-4">
                                    <p className="text-sm font-medium text-slate-600 leading-relaxed italic border-l-4 border-primary/20 pl-4 py-1">
                                        "{item.description}"
                                    </p>
                                    
                                    {item.imageUrl && (
                                        <div 
                                            className="relative w-full aspect-video rounded-2xl overflow-hidden border-2 border-slate-100 bg-slate-50 cursor-zoom-in group/img"
                                            onClick={() => setZoomedImage(item.imageUrl!)}
                                        >
                                            <img 
                                                src={item.imageUrl} 
                                                alt="Assignment attachment" 
                                                className="w-full h-full object-cover transition-transform group-hover/img:scale-105"
                                            />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity">
                                                <div className="bg-white/20 backdrop-blur-md p-3 rounded-full border border-white/30">
                                                    <Maximize2 className="text-white h-6 w-6" />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                                <CardFooter className="p-6 pt-0 mt-auto flex flex-col gap-4">
                                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                                        <div className="flex items-center gap-2">
                                            <User className="h-3.5 w-3.5 text-primary/50" />
                                            <span>{t('sentBy')} {item.sender}</span>
                                        </div>
                                    </div>
                                    {item.link && (
                                        <Button asChild className="w-full h-11 necta-button rounded-xl font-black uppercase tracking-tight shadow-lg shadow-primary/20 group-hover:scale-[1.02] transition-transform">
                                            <a href={item.link} target="_blank" rel="noopener noreferrer">
                                                <ExternalLink className="mr-2 h-4 w-4" /> {t('viewLink')}
                                            </a>
                                        </Button>
                                    )}
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="py-40 flex flex-col items-center justify-center opacity-20 border-4 border-dashed rounded-[3rem] bg-white text-center px-10">
                        <History className="h-20 w-20 mb-6 text-primary" />
                        <h3 className="text-xl font-black uppercase tracking-widest text-slate-800">{t('noAssignments')}</h3>
                        <p className="text-sm font-bold text-slate-500 uppercase mt-2">{t('noAssignmentsDesc')}</p>
                    </div>
                )}
            </div>

            {/* Image Zoom Dialog */}
            <Dialog open={!!zoomedImage} onOpenChange={(open) => !open && setZoomedImage(null)}>
                <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/95 border-none">
                    <DialogHeader className="p-4 absolute top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/50 to-transparent">
                        <DialogTitle className="text-white flex justify-between items-center pr-8">
                            <span className="font-black uppercase tracking-widest text-xs">{t('viewImage')}</span>
                            <div className="flex items-center gap-2">
                                <a 
                                    href={zoomedImage || '#'} 
                                    download="MRS_Attachment.png" 
                                    className="flex items-center gap-2 text-xs bg-primary px-4 py-2 rounded-full text-white hover:bg-primary/90 transition-colors shadow-lg"
                                    onClick={(e) => !zoomedImage && e.preventDefault()}
                                >
                                    <Download className="h-3.5 w-3.5" /> {t('downloadImage')}
                                </a>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-white rounded-full hover:bg-white/20" onClick={() => setZoomedImage(null)}>
                                    <X className="h-5 w-5" />
                                </Button>
                            </div>
                        </DialogTitle>
                    </DialogHeader>
                    <div className="relative w-full h-[85vh] flex items-center justify-center p-4 pt-20" onClick={() => setZoomedImage(null)}>
                        {zoomedImage && (
                            <Image 
                                src={zoomedImage} 
                                alt="Zoomed Attachment" 
                                fill 
                                className="object-contain cursor-zoom-out"
                                crossOrigin="anonymous"
                            />
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </main>
    );
}
