'use client';

import { useState, useMemo, useEffect } from 'react';
import { useDatabase, useList, useUserProfile } from '@/firebase';
import { ref, update, push } from 'firebase/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, UserCog, Loader2, Save, XCircle, Trash2, Building, Mail, Phone, BookOpen, GraduationCap, AlertTriangle, ShieldX, Info, CheckCircle2 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/hooks/use-toast';
import type { TeacherProfile, UserProfile, SchoolSettings, Subject } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

export const rebuildOccupiedSlots = (teachers: TeacherProfile[], schoolId: string) => {
    const slots: Record<string, string> = {};
    const sanitizeKey = (key: string) => key.replace(/[.#$[\]/]/g, '_');

    teachers.forEach(t => {
        if (t.schoolId === schoolId && t.assignments && !t.isPreRegistered && t.status === 'active') {
            Object.entries(t.assignments).forEach(([className, streams]) => {
                Object.entries(streams).forEach(([streamName, subjects]) => {
                    subjects.forEach(subject => {
                        const rawKey = `${className}|${streamName}|${subject}`;
                        const key = sanitizeKey(rawKey);
                        slots[key] = t.name;
                    });
                });
            });
        }
    });
    return slots;
};

export default function ManageTeachersPage() {
    const { profile } = useUserProfile();
    const database = useDatabase();
    
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);
    const [localAssignments, setLocalAssignments] = useState<TeacherProfile['assignments']>({});
    const [isSaving, setIsSaving] = useState(false);
    const [isBlocking, setIsBlocking] = useState(false);

    const teachersRef = useMemo(() => (database ? ref(database, 'teachers') : null), [database]);
    const { data: allTeachers, loading: teachersLoading } = useList<TeacherProfile>(teachersRef);
    const schoolsRef = useMemo(() => (database ? ref(database, 'schools') : null), [database]);
    const { data: schoolsData, loading: schoolsLoading } = useList<any>(schoolsRef);

    const filteredTeachers = useMemo(() => {
        if (!allTeachers || !searchTerm.trim()) return [];
        return allTeachers.filter(t => 
            t.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
            t.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            t.schoolName.toLowerCase().includes(searchTerm.toLowerCase())
        ).sort((a,b) => a.name.localeCompare(b.name));
    }, [allTeachers, searchTerm]);

    const selectedTeacher = useMemo(() => {
        if (!selectedTeacherId || !allTeachers) return null;
        return allTeachers.find(t => t.id === selectedTeacherId);
    }, [selectedTeacherId, allTeachers]);

    const teacherSchool = useMemo(() => {
        if (!selectedTeacher || !schoolsData) return null;
        return schoolsData.find((s: any) => s.id === selectedTeacher.schoolId);
    }, [selectedTeacher, schoolsData]);

    const occupiedSlots = useMemo(() => {
        const slots = new Map<string, string>();
        if (!allTeachers || !selectedTeacher) return slots;
        const sanitizeKey = (key: string) => key.replace(/[.#$[\]/]/g, '_');

        allTeachers.forEach(t => {
            if (t.id === selectedTeacher.id || t.schoolId !== selectedTeacher.schoolId || (t as any).isPreRegistered || t.status !== 'active') return;
            if (t.assignments) {
                Object.entries(t.assignments).forEach(([className, streams]) => {
                    Object.entries(streams).forEach(([streamName, subjects]) => {
                        if (Array.isArray(subjects)) {
                            subjects.forEach(subject => {
                                const rawKey = `${className}|${streamName}|${subject}`;
                                const key = sanitizeKey(rawKey);
                                slots.set(key, t.name);
                            });
                        }
                    });
                });
            }
        });
        return slots;
    }, [allTeachers, selectedTeacher]);

    const handleSelectTeacher = (teacher: TeacherProfile) => {
        setSelectedTeacherId(teacher.id!);
        setLocalAssignments(teacher.assignments ? JSON.parse(JSON.stringify(teacher.assignments)) : {});
    };

    const handleToggleSubject = (className: string, streamName: string, subjectName: string) => {
        setLocalAssignments(prev => {
            const next = { ...prev };
            if (!next[className]) next[className] = {};
            if (!next[className][streamName]) next[className][streamName] = [];
            const subjects = [...next[className][streamName]];
            const index = subjects.indexOf(subjectName);
            if (index > -1) subjects.splice(index, 1);
            else subjects.push(subjectName);
            if (subjects.length === 0) {
                delete next[className][streamName];
                if (Object.keys(next[className]).length === 0) delete next[className];
            } else next[className][streamName] = subjects;
            return next;
        });
    };

    const handleSave = async () => {
        if (!database || !selectedTeacherId || !allTeachers) return;
        setIsSaving(true);
        try {
            await update(ref(database, `teachers/${selectedTeacherId}`), { assignments: localAssignments });
            const updatedTeachers = allTeachers.map(t => t.id === selectedTeacherId ? { ...t, assignments: localAssignments } : t);
            const slots = rebuildOccupiedSlots(updatedTeachers, selectedTeacher!.schoolId);
            await update(ref(database, `schools/${selectedTeacher!.schoolId}/details`), { occupiedSlots: slots });
            toast({ variant: 'success', title: 'Imefanikiwa', description: 'Majukumu yamesasishwa.' });
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Hitilafu', description: error.message });
        } finally { setIsSaving(false); }
    };

    const handleBlockAccount = async () => {
        if (!database || !selectedTeacherId || !selectedTeacher || !allTeachers) return;
        setIsBlocking(true);
        try {
            await update(ref(database, `teachers/${selectedTeacherId}`), { status: 'blocked' });
            const updatedTeachers = allTeachers.map(t => t.id === selectedTeacherId ? { ...t, status: 'blocked' } : t);
            const slots = rebuildOccupiedSlots(updatedTeachers, selectedTeacher.schoolId);
            await update(ref(database, `schools/${selectedTeacher.schoolId}/details`), { occupiedSlots: slots });
            toast({ variant: 'destructive', title: 'Akaunti Imefungwa' });
            setSelectedTeacherId(null);
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Hitilafu', description: error.message });
        } finally { setIsBlocking(false); }
    };

    if (profile?.role !== 'director') return <main className="flex flex-1 items-center justify-center p-8 text-destructive font-black uppercase">Access Denied.</main>;

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
            <div className="w-full max-w-7xl mx-auto space-y-6 pb-20">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4"><div className="space-y-1"><h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground flex items-center gap-3"><UserCog className="h-8 w-8 text-primary" />Usimamizi wa Walimu (Assignments Control)</h1></div></div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <Card className="lg:col-span-1 necta-results-container p-0 overflow-hidden bg-white shadow-xl border-2 border-primary/5"><CardHeader className="bg-primary/5 p-6 border-b"><CardTitle className="text-sm font-black uppercase flex items-center gap-2"><Search className="h-4 w-4" /> Tafuta Mwalimu</CardTitle></CardHeader><CardContent className="p-4 space-y-4"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Andika jina la mwalimu..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="necta-input pl-9 h-11" /></div><ScrollArea className="h-[500px] border rounded-xl bg-background/50"><div className="p-2 space-y-1">{filteredTeachers.map(teacher => (<button key={teacher.id} onClick={() => handleSelectTeacher(teacher)} className={cn("w-full text-left p-3 rounded-lg transition-all border-b last:border-b-0", selectedTeacherId === teacher.id ? "bg-primary text-white" : "hover:bg-primary/5", teacher.status === 'blocked' ? "opacity-50 grayscale" : "")}><p className="font-black text-xs uppercase truncate">{teacher.name}</p><p className={cn("text-[10px] truncate uppercase", selectedTeacherId === teacher.id ? "text-white/80" : "text-muted-foreground")}>{teacher.schoolName}</p></button>))}</div></ScrollArea></CardContent></Card>
                    <Card className="lg:col-span-2 necta-results-container p-0 overflow-hidden bg-white shadow-xl border-2 border-primary/5">
                        {selectedTeacher ? (
                            <>
                                <CardHeader className="bg-slate-900 text-white p-6 border-b">
                                    <div className="flex justify-between items-start">
                                        <div className="space-y-1"><div className="flex items-center gap-3"><CardTitle className="text-xl font-black uppercase tracking-tight">{selectedTeacher.name}</CardTitle></div><div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest"><span className="flex items-center gap-1"><Building className="h-3 w-3" /> {selectedTeacher.schoolName}</span><span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {selectedTeacher.email}</span></div></div>
                                        <div className="flex gap-2">{selectedTeacher.status !== 'blocked' && (<Button variant="destructive" size="sm" className="h-9 px-4 font-bold text-[10px] uppercase shadow-lg" onClick={handleBlockAccount} disabled={isBlocking}>{isBlocking ? <Loader2 className="animate-spin h-3 w-3 mr-2"/> : <ShieldX className="h-3 w-3 mr-2" />}Block Account</Button>)}<Button variant="ghost" size="icon" onClick={() => setSelectedTeacherId(null)} className="text-white/50 hover:text-white"><XCircle className="h-6 w-6" /></Button></div>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-6">
                                    <div className="space-y-8">
                                        {teacherSchool?.settings ? (
                                            (teacherSchool.settings.classes || []).map((className: string) => {
                                                const schoolSettings = teacherSchool.settings as SchoolSettings;
                                                const classSpecific = schoolSettings.classSettings?.[className];
                                                const isALevel = schoolSettings.educationLevel === 'A-LEVEL';
                                                const combinationSubjects = classSpecific?.combinationSubjects || schoolSettings.combinationSubjects || {};
                                                const streams = Array.from(new Set(['_general', ...(isALevel ? (classSpecific?.combinations || schoolSettings.combinations || []) : (classSpecific?.streams || schoolSettings.streams || []))]));

                                                return (
                                                    <div key={className} className="space-y-4">
                                                        <div className="flex items-center gap-2 border-b pb-1"><GraduationCap className="h-5 w-5 text-primary" /><h3 className="font-black text-base uppercase tracking-tight text-slate-800">{className}</h3></div>
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                            {streams.map((streamName: any) => {
                                                                let subjectsToDisplay: string[] = [];
                                                                if (isALevel && streamName !== '_general') {
                                                                    const comboData = combinationSubjects[streamName];
                                                                    if (comboData) subjectsToDisplay = [...(comboData.core || []), ...(comboData.nonCore || [])];
                                                                    else subjectsToDisplay = (classSpecific?.subjects ?? schoolSettings.subjects || []).map((s: any) => typeof s === 'string' ? s : s.name);
                                                                } else subjectsToDisplay = (classSpecific?.subjects ?? schoolSettings.subjects || []).map((s: any) => typeof s === 'string' ? s : s.name);

                                                                return (
                                                                    <div key={streamName} className="p-4 border rounded-2xl bg-muted/5 space-y-3">
                                                                        <p className="text-[10px] font-black uppercase text-primary tracking-widest mb-2">{streamName === '_general' ? 'GENERAL' : `COMB: ${streamName}`}</p>
                                                                        <div className="grid grid-cols-1 gap-2">
                                                                            {subjectsToDisplay.map((subject: string) => {
                                                                                const isChecked = localAssignments[className]?.[streamName]?.includes(subject);
                                                                                const sanitizeKey = (key: string) => key.replace(/[.#$[\]/]/g, '_');
                                                                                const slotKey = sanitizeKey(`${className}|${streamName}|${subject}`);
                                                                                const occupyingTeacher = occupiedSlots.get(slotKey);
                                                                                return (
                                                                                    <div key={subject} className={cn("flex items-center justify-between p-2 rounded-lg bg-white border transition-all", isChecked ? "bg-primary/5 border-primary/20" : occupyingTeacher ? "bg-muted/30 border-muted opacity-60" : "border-slate-100 shadow-sm")}>
                                                                                        <div className="flex items-center gap-3"><Checkbox id={`${className}-${streamName}-${subject}`} checked={isChecked} onCheckedChange={() => handleToggleSubject(className, streamName, subject)} className="h-5 w-5" disabled={!!occupyingTeacher} /><div className="flex flex-col"><label htmlFor={`${className}-${streamName}-${subject}`} className="text-xs font-black uppercase text-slate-700 cursor-pointer select-none">{subject}</label>{occupyingTeacher && (<span className="text-[8px] font-black text-destructive uppercase tracking-tighter">Taken by: {occupyingTeacher}</span>)}</div></div>
                                                                                        {isChecked && <Badge variant="secondary" className="text-[8px] font-black h-4 px-1.5 bg-green-100 text-green-700">ASSIGNED</Badge>}
                                                                                    </div>
                                                                                );
                                                                            })}
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : <div className="py-20 text-center opacity-30"><Loader2 className="h-10 w-10 animate-spin" /><p className="font-black uppercase tracking-widest text-sm">Loading curriculum...</p></div>}
                                    </div>
                                </CardContent>
                                <CardFooter className="p-6 border-t bg-muted/10 sticky bottom-0 z-20 backdrop-blur-md"><Button onClick={handleSave} disabled={isSaving} className="w-full necta-button h-12 text-lg font-black shadow-xl shadow-primary/20">{isSaving ? <Loader2 className="animate-spin h-5 w-5 mr-2"/> : <Save className="h-5 w-5 mr-2" />}HIFADHI MABADILIKO</Button></CardFooter>
                            </>
                        ) : <div className="flex flex-col items-center justify-center py-40 opacity-20 px-8 text-center space-y-4"><UserCog className="h-24 w-24" /><div><p className="font-black text-xl uppercase tracking-tighter">Assignment Control Panel</p></div></div>}
                    </Card>
                </div>
            </div>
        </main>
    );
}
