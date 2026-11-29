'use client';

import { useDatabase, useList, useUserProfile } from '@/firebase';
import { ref, serverTimestamp, update, get, push } from 'firebase/database';
import { useMemo, useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Users, FileEdit, Loader2, Activity, TrendingUp, Search, ShieldAlert, Phone, UserCheck, Award, Sparkles, Target, CalendarDays, Mail, Clock } from 'lucide-react';
import { format, startOfDay, subDays, addDays, eachDayOfInterval, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import type { StudentResult, AuditLog, PublicSchoolInfo, Student } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/logo';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';

function StatRow({ label, total, growth }: { label: string, total: any, growth: any }) {
    return (
        <TableRow className="hover:bg-muted/30">
            <TableCell className="font-bold text-left text-xs uppercase text-slate-600">{label}</TableCell>
            <TableCell className="text-center font-black text-base">{(total || 0).toLocaleString()}</TableCell>
            <TableCell className="text-right">
                {growth > 0 ? (
                    <Badge className="bg-emerald-500 text-white font-black animate-in fade-in slide-in-from-right-2">
                        +{growth.toLocaleString()} LEO
                    </Badge>
                ) : (
                    <span className="text-[10px] font-bold text-muted-foreground opacity-30">Hakuna leo</span>
                )}
            </TableCell>
        </TableRow>
    );
}

function SectionHeader({ icon: Icon, title, colorClass }: { icon: any, title: string, colorClass: string }) {
    return (
        <div className="flex items-center gap-3 mb-4">
            <div className={cn("p-2 rounded-xl text-white shadow-lg", colorClass)}>
                <Icon className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-black uppercase tracking-tight text-white">{title}</h3>
        </div>
    );
}

function WeeklySchoolLedger({ schools, database }: { schools: any[], database: any }) {
    const [startDate, setStartDate] = useState(() => format(subDays(new Date(), 6), 'yyyy-MM-dd'));
    const [weeklyData, setWeeklyData] = useState<Record<string, Record<string, any>>>({});
    const [loading, setLoading] = useState(false);

    const weekDays = useMemo(() => {
        const start = parseISO(startDate);
        return eachDayOfInterval({ start, end: addDays(start, 6) });
    }, [startDate]);

    const fetchWeeklyData = async () => {
        if (!database) return;
        setLoading(true);
        const data: Record<string, Record<string, any>> = {};
        
        try {
            for (const day of weekDays) {
                const dateKey = format(day, 'yyyy-MM-dd');
                const dailyRef = ref(database, `usageStats/daily/${dateKey}`);
                const resultRef = ref(database, `usageStats/resultActivity/${dateKey}`);
                const viewRef = ref(database, `usageStats/viewActivity/${dateKey}`);

                const [dailySnap, resultSnap, viewSnap] = await Promise.all([
                    get(dailyRef),
                    get(resultRef),
                    get(viewSnap)
                ]);

                if (dailySnap.exists()) {
                    Object.values(dailySnap.val()).forEach((u: any) => {
                        if (!data[u.schoolId]) data[u.schoolId] = {};
                        if (!data[u.schoolId][dateKey]) data[u.schoolId][dateKey] = { logins: new Set(), results: 0, views: 0 };
                        data[u.schoolId][dateKey].logins.add(u.role);
                    });
                }
                if (resultSnap.exists()) {
                    Object.values(resultSnap.val()).forEach((r: any) => {
                        if (!data[r.schoolId]) data[r.schoolId] = {};
                        if (!data[r.schoolId][dateKey]) data[r.schoolId][dateKey] = { logins: new Set(), results: 0, views: 0 };
                        data[r.schoolId][dateKey].results++;
                    });
                }
                if (viewSnap && viewSnap.exists()) {
                    Object.values(viewSnap.val()).forEach((v: any) => {
                        if (!data[v.schoolId]) data[v.schoolId] = {};
                        if (!data[v.schoolId][dateKey]) data[v.schoolId][dateKey] = { logins: new Set(), results: 0, views: 0 };
                        data[v.schoolId][dateKey].views++;
                    });
                }
            }
            setWeeklyData(data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWeeklyData();
    }, [startDate, database]);

    return (
        <Card className="p-0 bg-white border-none shadow-none overflow-hidden">
            <CardHeader className="bg-indigo-50/50 border-b flex flex-col md:flex-row md:items-center justify-between gap-4">
                <CardTitle className="text-base font-black uppercase flex items-center gap-2 text-indigo-900">
                    <CalendarDays className="h-5 w-5 text-indigo-600" /> Weekly Activity Insights
                </CardTitle>
                <div className="flex items-center gap-2">
                    <Label className="text-[10px] font-black uppercase text-indigo-900">Start Date:</Label>
                    <Input 
                        type="date" 
                        value={startDate} 
                        onChange={(e) => setStartDate(e.target.value)} 
                        className="h-9 necta-input w-40 bg-white"
                    />
                </div>
            </CardHeader>
            <CardContent className="p-0">
                <div className="overflow-x-auto">
                    <Table className="necta-table mt-0">
                        <TableHeader>
                            <TableRow className="bg-muted/50">
                                <TableHead className="text-left font-black uppercase text-[10px] sticky left-0 bg-muted/50 z-10 w-[200px]">School</TableHead>
                                {weekDays.map(day => (
                                    <TableHead key={day.toISOString()} className="text-center font-black uppercase text-[10px] min-w-[80px]">
                                        {format(day, 'EEE')}<br />{format(day, 'dd/MM')}
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow><TableCell colSpan={8} className="py-20 text-center"><Loader2 className="animate-spin mx-auto h-8 w-8 text-primary"/></TableCell></TableRow>
                            ) : schools.sort((a,b) => (a.name || '').localeCompare(b.name || '')).map(school => (
                                <TableRow key={school.id} className="hover:bg-muted/20">
                                    <TableCell className="font-black text-[10px] uppercase text-left sticky left-0 bg-white border-r z-10">{school.name || school.id}</TableCell>
                                    {weekDays.map(day => {
                                        const dateKey = format(day, 'yyyy-MM-dd');
                                        const dayData = weeklyData[school.id]?.[dateKey];
                                        return (
                                            <TableCell key={dateKey} className="p-1 text-center">
                                                {dayData ? (
                                                    <div className="flex flex-col gap-1 items-center">
                                                        <div className="flex flex-wrap gap-1 justify-center">
                                                            {dayData.logins.has('admin') && <Badge className="bg-blue-600 text-[8px] h-4 px-1">ADM</Badge>}
                                                            {dayData.logins.has('teacher') && <Badge className="bg-emerald-600 text-[8px] h-4 px-1">TCH</Badge>}
                                                        </div>
                                                        <div className="flex flex-wrap gap-1 justify-center">
                                                            {dayData.results > 0 && <Badge variant="secondary" className="bg-purple-100 text-purple-700 border-purple-200 text-[8px] h-4 px-1">RES</Badge>}
                                                            {dayData.views > 0 && <Badge variant="secondary" className="bg-orange-100 text-orange-700 border-orange-200 text-[8px] h-4 px-1">PRN</Badge>}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-[10px] opacity-20">-</span>
                                                )}
                                            </TableCell>
                                        );
                                    })}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}

export default function UsageMonitoringPage() {
    const database = useDatabase();
    const { profile, loading: profileLoading } = useUserProfile();
    const [searchTerm, setSearchTerm] = useState('');

    const schoolsRef = useMemo(() => (database ? ref(database, 'schools') : null), [database]);
    const { data: schoolsData, loading: schoolsLoading } = useList<any>(schoolsRef);

    const teachersRef = useMemo(() => (database ? ref(database, 'teachers') : null), [database]);
    const { data: teachersData } = useList<any>(teachersRef);

    const downloadStatsRef = useMemo(() => (database ? ref(database, 'usageStats/downloads') : null), [database]);
    const { data: downloadStats } = useList<any>(downloadStatsRef);

    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const dailyStatsRef = useMemo(() => (database ? ref(database, `usageStats/daily/${todayStr}`) : null), [database]);
    const { data: dailyLoginStats } = useList<any>(dailyStatsRef);

    const resultActivityRef = useMemo(() => (database ? ref(database, `usageStats/resultActivity/${todayStr}`) : null), [database]);
    const { data: resultsTodayRaw } = useList<any>(resultActivityRef);

    const reportActivityRef = useMemo(() => (database ? ref(database, `usageStats/reportActivity/${todayStr}`) : null), [database]);
    const { data: reportsTodayRaw } = useList<any>(reportActivityRef);

    const viewActivityRef = useMemo(() => (database ? ref(database, `usageStats/viewActivity/${todayStr}`) : null), [database]);
    const { data: viewsTodayRaw } = useList<any>(viewActivityRef);

    const auditRef = useMemo(() => (database ? ref(database, 'auditLogs') : null), [database]);
    const { data: auditLogs } = useList<AuditLog>(auditRef);

    const loading = profileLoading || schoolsLoading;

    const processedActivity = useMemo(() => {
        if (!dailyLoginStats || !resultsTodayRaw || !viewsTodayRaw) return { admins: [], teachersBySchool: [], resultsBySchool: [], parents: [] };

        const adminGroups: Record<string, any> = {};
        dailyLoginStats.filter(u => u.role === 'admin').forEach(admin => {
            if (!adminGroups[admin.schoolId]) adminGroups[admin.schoolId] = { schoolName: admin.schoolName, admins: [] };
            adminGroups[admin.schoolId].admins.push({ name: admin.name, timestamp: admin.timestamp });
        });

        const teacherGroups: Record<string, any> = {};
        dailyLoginStats.filter(u => u.role === 'teacher').forEach(teacher => {
            if (!teacherGroups[teacher.schoolId]) teacherGroups[teacher.schoolId] = { schoolName: teacher.schoolName, teachers: [] };
            teacherGroups[teacher.schoolId].teachers.push({ name: teacher.name, phone: teacher.phone, timestamp: teacher.timestamp });
        });

        const resultGroups: Record<string, any> = {};
        (resultsTodayRaw || []).filter(r => r.id !== 'id').forEach(act => {
            if (!resultGroups[act.schoolId]) resultGroups[act.schoolId] = { schoolName: act.schoolName, activities: [] };
            resultGroups[act.schoolId].activities.push({ className: act.className, examType: act.examType, timestamp: act.timestamp, updatedBy: act.lastUpdatedBy });
        });

        const parentViewsBySchool: Record<string, any> = {};
        (viewsTodayRaw || []).filter(v => v.id !== 'id').forEach(v => {
            if (!parentViewsBySchool[v.schoolId]) parentViewsBySchool[v.schoolId] = { schoolName: v.schoolName, count: 0, students: new Set<string>() };
            parentViewsBySchool[v.schoolId].count++;
            parentViewsBySchool[v.schoolId].students.add(v.studentName);
        });

        return { 
            admins: Object.values(adminGroups).sort((a,b) => a.schoolName.localeCompare(b.schoolName)), 
            teachersBySchool: Object.values(teacherGroups).sort((a,b) => a.schoolName.localeCompare(b.schoolName)), 
            resultsBySchool: Object.values(resultGroups).sort((a,b) => a.schoolName.localeCompare(b.schoolName)), 
            parents: Object.values(parentViewsBySchool).sort((a, b) => b.count - a.count) 
        };
    }, [dailyLoginStats, resultsTodayRaw, viewsTodayRaw]);

    const globalStats = useMemo(() => {
        if (loading || !schoolsData) return null;
        const startOfToday = startOfDay(new Date()).getTime();
        
        let totalStudents = 0, studentsToday = 0;
        let totalResults = 0, resultsToday = 0;
        let totalPhotos = 0, photosToday = 0, totalPhones = 0, phonesToday = 0;

        schoolsData.forEach(school => {
            const students = school.students ? Object.values(school.students) as Student[] : [];
            totalStudents += students.length;
            students.forEach(s => {
                const isNewToday = s.createdAt && s.createdAt >= startOfToday;
                if (isNewToday) studentsToday++;
                if (s.passportPhotoUrl) {
                    totalPhotos++;
                    if (isNewToday) photosToday++; 
                }
                if (s.phone) {
                    totalPhones++;
                    if (isNewToday) phonesToday++;
                }
            });
            const results = school.results ? Object.values(school.results) as StudentResult[] : [];
            totalResults += results.length;
            results.forEach(r => { if (r.createdAt && r.createdAt >= startOfToday) resultsToday++; });
        });

        const teachersArr = teachersData || [];
        const teachersTodayCount = teachersArr.filter(t => t.createdAt && t.createdAt >= startOfToday).length;
        const totalDownloads = downloadStats?.reduce((acc, curr) => acc + (curr.count || 0), 0) || 0;
        const downloadsToday = downloadStats?.find((d: any) => d.id === todayStr)?.count || 0;

        let totalSchoolsCount = schoolsData.length;
        let schoolsTodayCount = schoolsData.filter(s => s.details?.createdAt && s.details.createdAt >= startOfToday).length;

        // Customizations growth from reportActivity
        const reportsTodayCount = reportsTodayRaw?.length || 0;

        return {
            schools: { total: totalSchoolsCount, growth: schoolsTodayCount },
            students: { total: totalStudents, growth: studentsToday },
            results: { total: totalResults, growth: resultsToday },
            photos: { total: totalPhotos, growth: photosToday },
            phones: { total: totalPhones, growth: phonesToday },
            teachers: { total: teachersArr.length, growth: teachersTodayCount },
            reports: { total: 0, growth: reportsTodayCount }, // Logic: we don't have total report meta easily, but we have growth
            downloads: { total: totalDownloads, growth: downloadsToday }
        };
    }, [loading, schoolsData, teachersData, downloadStats, todayStr, reportsTodayRaw]);

    const researchData = useMemo(() => {
        if (loading || !schoolsData) return null;
        const res = { male: { total: 0, count: 0 }, female: { total: 0, count: 0 } };
        schoolsData.forEach(school => {
            const results = school.results ? Object.values(school.results) as any[] : [];
            const students = school.students ? school.students : {};
            results.forEach(r => {
                const s = students[r.studentId];
                if (!s) return;
                const score = parseFloat(r.score);
                if (!isNaN(score)) {
                    if (s.gender === 'Male') { res.male.total += score; res.male.count++; }
                    else if (s.gender === 'Female') { res.female.total += score; res.female.count++; }
                }
            });
        });
        const mAvg = res.male.count > 0 ? res.male.total / res.male.count : 0;
        const fAvg = res.female.count > 0 ? res.female.total / res.female.count : 0;
        return { mAvg: mAvg.toFixed(2), fAvg: fAvg.toFixed(2), leader: fAvg > mAvg ? 'Female' : (mAvg > fAvg ? 'Male' : 'Equal') };
    }, [loading, schoolsData]);

    const filteredAuditLogs = useMemo(() => {
        if (!auditLogs) return [];
        if (!searchTerm.trim()) return auditLogs;
        return auditLogs.filter(log => 
            log.userName.toLowerCase().includes(searchTerm.toLowerCase()) || 
            log.schoolName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            log.action.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [auditLogs, searchTerm]);

    if (loading) return <main className="flex flex-1 items-center justify-center min-h-[400px]"><div className="animate-pulse-bright"><Logo showText={false} /></div></main>;

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
            <div className="w-full max-w-7xl mx-auto space-y-10 pb-20">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">National System Intelligence</h1>
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 h-7 uppercase font-black text-[10px] tracking-widest">Real-time Global Monitoring</Badge>
                </div>

                <Card className="necta-results-container p-0 overflow-hidden bg-white shadow-xl border-t-4 border-t-primary">
                    <CardHeader className="bg-primary/5 p-6 border-b">
                        <CardTitle className="text-lg necta-header !text-left flex items-center gap-3 text-primary">
                            <TrendingUp className="h-6 w-6 text-primary"/> System Vitality Matrix
                        </CardTitle>
                    </CardHeader>
                    <Table className="necta-table mt-0">
                        <TableHeader>
                            <TableRow className="bg-muted/50">
                                <TableHead className="text-left font-black uppercase text-[10px]">Strategic Indicators</TableHead>
                                <TableHead className="text-center font-black uppercase text-[10px]">Cumulative Total</TableHead>
                                <TableHead className="text-right font-black uppercase text-[10px] text-primary">Daily Growth</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            <StatRow label="Registered Schools" total={globalStats?.schools.total} growth={globalStats?.schools.growth} />
                            <StatRow label="Subject Teachers" total={globalStats?.teachers.total} growth={globalStats?.teachers.growth} />
                            <StatRow label="Student Digital Files" total={globalStats?.students.total} growth={globalStats?.students.growth} />
                            <StatRow label="Student Passport Photos" total={globalStats?.photos.total} growth={globalStats?.photos.growth} />
                            <StatRow label="Verified Phone Numbers" total={globalStats?.phones.total} growth={globalStats?.phones.growth} />
                            <StatRow label="Academic Marks Entry" total={globalStats?.results.total} growth={globalStats?.results.growth} />
                            <StatRow label="Report Card Customizations" total={globalStats?.reports.total || resultsTodayRaw?.length} growth={globalStats?.reports.growth} />
                            <StatRow label="Prints & PDF Exports" total={globalStats?.downloads.total} growth={globalStats?.downloads.growth} />
                        </TableBody>
                    </Table>
                </Card>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                    <Card className="shadow-xl border-none rounded-[2rem] overflow-hidden bg-white">
                        <CardHeader className="bg-slate-900 text-white p-6">
                            <SectionHeader icon={Users} title="Wakuu wa Leo (Admins Active)" colorClass="bg-blue-600" />
                        </CardHeader>
                        <CardContent className="p-0">
                            <ScrollArea className="h-[350px]">
                                <div className="p-4 space-y-4">
                                    {processedActivity.admins.map((group, idx) => (
                                        <div key={idx} className="border rounded-xl p-3 bg-muted/5">
                                            <p className="font-black text-xs uppercase text-blue-800 border-b pb-1 mb-2">{group.schoolName}</p>
                                            {group.admins.map((admin: any, aidx: number) => (
                                                <div key={aidx} className="flex justify-between items-center text-[10px] py-1">
                                                    <span className="font-bold text-slate-600">{admin.name}</span>
                                                    <span className="font-mono opacity-50">{format(new Date(admin.timestamp), 'HH:mm')}</span>
                                                </div>
                                            ))}
                                        </div>
                                    ))}
                                    {processedActivity.admins.length === 0 && <div className="py-20 text-center opacity-30 italic">Hakuna admin leo.</div>}
                                </div>
                            </ScrollArea>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xl border-none rounded-[2rem] overflow-hidden bg-white">
                        <CardHeader className="bg-slate-900 text-white p-6">
                            <SectionHeader icon={UserCheck} title="Walimu wa Leo (Teachers Active)" colorClass="bg-emerald-600" />
                        </CardHeader>
                        <CardContent className="p-0">
                            <ScrollArea className="h-[350px]">
                                <div className="p-4 space-y-4">
                                    {processedActivity.teachersBySchool.map((group, idx) => (
                                        <div key={idx} className="border rounded-xl p-3 bg-muted/5">
                                            <p className="font-black text-xs uppercase text-emerald-800 border-b pb-1 mb-2">{group.schoolName}</p>
                                            <div className="space-y-2">
                                                {group.teachers.map((teacher: any, tidx: number) => (
                                                    <div key={tidx} className="flex justify-between items-start gap-2 text-[10px]">
                                                        <div className="flex flex-col">
                                                            <span className="font-bold text-slate-800">{teacher.name}</span>
                                                            <span className="text-emerald-700 font-mono">{teacher.phone}</span>
                                                        </div>
                                                        <span className="font-mono opacity-50 pt-1">{format(new Date(teacher.timestamp), 'HH:mm')}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                    {processedActivity.teachersBySchool.length === 0 && <div className="py-20 text-center opacity-30 italic">Hakuna mwalimu leo.</div>}
                                </div>
                            </ScrollArea>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xl border-none rounded-[2rem] overflow-hidden bg-white">
                        <CardHeader className="bg-slate-900 text-white p-6">
                            <SectionHeader icon={FileEdit} title="Uingizaji Matokeo (Recent Activity)" colorClass="bg-purple-600" />
                        </CardHeader>
                        <CardContent className="p-0">
                            <ScrollArea className="h-[400px]">
                                <div className="p-4 space-y-4">
                                    {processedActivity.resultsBySchool.map((group, idx) => (
                                        <div key={idx} className="border rounded-xl p-3 bg-muted/5">
                                            <p className="font-black text-xs uppercase text-purple-800 border-b pb-1 mb-2">{group.schoolName}</p>
                                            <div className="space-y-3">
                                                {group.activities.map((act: any, aidx: number) => (
                                                    <div key={aidx} className="flex justify-between items-start gap-4 border-b border-dashed last:border-b-0 pb-1.5 mb-1.5">
                                                        <div className="space-y-0.5">
                                                            <div className="flex items-center gap-2">
                                                                <Badge variant="secondary" className="text-[8px] h-4 font-black">{act.className}</Badge>
                                                                <span className="text-[10px] font-bold text-slate-600">{act.examType}</span>
                                                            </div>
                                                            <p className="text-[9px] text-slate-400 italic">By: {act.updatedBy || 'N/A'}</p>
                                                        </div>
                                                        <span className="font-mono text-[9px] opacity-50 pt-1">{format(new Date(act.timestamp), 'HH:mm')}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                    {processedActivity.resultsBySchool.length === 0 && <div className="py-20 text-center opacity-30 italic">Hakuna kazi leo.</div>}
                                </div>
                            </ScrollArea>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xl border-none rounded-[2rem] overflow-hidden bg-white">
                        <CardHeader className="bg-slate-900 text-white p-6">
                            <SectionHeader icon={Activity} title="Wazazi Leo (Report Views)" colorClass="bg-orange-600" />
                        </CardHeader>
                        <CardContent className="p-0">
                            <ScrollArea className="h-[400px]">
                                <Table className="necta-table mt-0">
                                    <TableHeader><TableRow className="bg-muted/30"><TableHead className="text-[10px] font-black uppercase text-left text-white">Shule</TableHead><TableHead className="text-[10px] font-black uppercase text-left text-white">Watoto Waliotazamwa</TableHead><TableHead className="text-right text-[10px] font-black uppercase text-white">Views</TableHead></TableRow></TableHeader>
                                    <TableBody>
                                        {processedActivity.parents.map((schoolView: any, idx) => (
                                            <TableRow key={idx}>
                                                <TableCell className="font-black text-[11px] uppercase text-orange-800 text-left">{schoolView.schoolName}</TableCell>
                                                <TableCell className="text-[10px] text-left max-w-[200px] truncate italic text-slate-500">
                                                    {Array.from(schoolView.students).join(', ')}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Badge className="bg-orange-600 text-white font-black">{schoolView.count}</Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {processedActivity.parents.length === 0 && <TableRow><TableCell colSpan={3} className="py-20 text-center opacity-30 italic">Hakuna mzazi leo.</TableCell></TableRow>}
                                    </TableBody>
                                </Table>
                            </ScrollArea>
                        </CardContent>
                    </Card>
                </div>

                {researchData && (
                    <Card className="necta-results-container p-0 bg-white shadow-2xl border-t-8 border-t-indigo-600 overflow-hidden rounded-[2.5rem]">
                        <CardHeader className="bg-indigo-50 p-8 border-b">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                <div className="space-y-2">
                                    <CardTitle className="text-2xl necta-header !text-left flex items-center gap-3 text-indigo-900">
                                        <Award className="h-8 w-8 text-indigo-600"/> National Academic Analytics
                                    </CardTitle>
                                    <CardDescription className="text-indigo-700 font-medium">Utafiti wa ufaulu kitaifa kulingana na jinsia.</CardDescription>
                                </div>
                                <Badge className={cn("text-lg h-12 px-6 font-black uppercase tracking-widest shadow-lg", 
                                    researchData.leader === 'Female' ? "bg-pink-50 text-white" : "bg-blue-600 text-white")}>
                                    {researchData.leader === 'Female' ? "WASICHANA WANAONGOZA" : (researchData.leader === 'Male' ? "WAVULANA WANAONGOZA" : "USAWA WA KIJINSIA")}
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="p-8 space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="p-8 rounded-[2rem] bg-pink-50 border-2 border-pink-100 flex items-center justify-between">
                                    <div className="space-y-1">
                                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-pink-600/60">Average: Females</p>
                                        <p className="text-5xl font-black text-pink-700">{researchData.fAvg}%</p>
                                    </div>
                                    <div className="h-16 w-16 bg-pink-500 rounded-2xl flex items-center justify-center text-white shadow-lg"><Target className="h-8 w-8" /></div>
                                </div>
                                <div className="p-8 rounded-[2rem] bg-blue-50 border-2 border-blue-100 flex items-center justify-between">
                                    <div className="space-y-1">
                                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600/60">Average: Males</p>
                                        <p className="text-5xl font-black text-blue-700">{researchData.mAvg}%</p>
                                    </div>
                                    <div className="h-16 w-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg"><Activity className="h-8 w-8" /></div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}

                <div className="pt-10 space-y-6">
                    <Accordion type="multiple" className="w-full space-y-6">
                        <AccordionItem value="weekly-ledger" className="border-none">
                            <AccordionTrigger className="necta-results-container !p-6 bg-indigo-600 rounded-[2rem] hover:no-underline text-white shadow-xl shadow-indigo-500/20 transition-all active:scale-[0.98]">
                                <div className="flex items-center gap-4 text-left w-full">
                                    <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                                        <CalendarDays className="h-6 w-6 text-white" />
                                    </div>
                                    <div>
                                        <p className="font-black text-lg md:text-xl uppercase tracking-tight">JEDWALI LA WIKI (Weekly Activity Ledger)</p>
                                        <p className="text-xs font-bold text-indigo-100 uppercase tracking-widest opacity-80">Gusa hapa kuona mwenendo wa shule kwa siku 7</p>
                                    </div>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pt-6">
                                <Card className="necta-results-container p-0 bg-white shadow-xl border-t-4 border-t-indigo-600 overflow-hidden rounded-[2rem]">
                                    {schoolsData && <WeeklySchoolLedger schools={schoolsData.map(s => ({ id: s.id, name: s.details?.name }))} database={database} />}
                                </Card>
                            </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="security-audit" className="border-none">
                            <AccordionTrigger className="necta-results-container !p-6 bg-red-600 rounded-[2rem] hover:no-underline text-white shadow-xl shadow-red-500/20 active:scale-[0.98] transition-transform">
                                <div className="flex items-center gap-4 text-left w-full">
                                    <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                                        <ShieldAlert className="h-6 w-6 text-white" />
                                    </div>
                                    <div>
                                        <p className="font-black text-lg md:text-xl uppercase tracking-tight">USIMAMIZI WA USALAMA NA UKAGUZI (Audit Logs)</p>
                                        <p className="text-xs font-bold text-red-100 uppercase tracking-widest opacity-80">Gusa hapa kukagua kumbukumbu za vitendo vya watumiaji</p>
                                    </div>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pt-6">
                                <Card className="p-0 overflow-hidden bg-white shadow-xl border-t-4 border-t-red-600 rounded-[2rem]">
                                    <CardHeader className="bg-red-50 p-4 border-b">
                                        <div className="relative max-w-md mx-auto">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input placeholder="Tafuta jina au shule..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="necta-input pl-9 h-10 text-xs" />
                                        </div>
                                    </CardHeader>
                                    <ScrollArea className="h-[500px]">
                                        <div className="p-2 space-y-2">
                                            {filteredAuditLogs.sort((a, b) => b.timestamp - a.timestamp).map((log, idx) => (
                                                <Accordion key={idx} type="single" collapsible className="w-full">
                                                    <AccordionItem value={`log-${idx}`} className="border rounded-2xl bg-white overflow-hidden shadow-sm hover:border-red-200">
                                                        <AccordionTrigger className="px-4 py-3 hover:no-underline">
                                                            <div className="flex flex-1 items-center justify-between gap-4 text-left">
                                                                <div className="flex items-center gap-3">
                                                                    <div className="h-9 w-9 rounded-full bg-red-50 flex items-center justify-center text-red-600 font-black text-xs">{log.userName.charAt(0)}</div>
                                                                    <div className="min-w-0">
                                                                        <p className="font-black text-xs uppercase truncate max-w-[120px] md:max-w-none">{log.userName}</p>
                                                                        <p className="text-[10px] text-muted-foreground uppercase truncate">{log.schoolName}</p>
                                                                    </div>
                                                                </div>
                                                                <div className="flex items-center gap-2 shrink-0">
                                                                    <Badge variant="destructive" className="text-[8px] md:text-[9px] font-black h-5">{log.action}</Badge>
                                                                    <span className="text-[9px] font-mono opacity-50 hidden sm:inline">{format(new Date(log.timestamp), 'dd/MM HH:mm')}</span>
                                                                </div>
                                                            </div>
                                                        </AccordionTrigger>
                                                        <AccordionContent className="p-5 bg-red-50/30 space-y-4 border-t border-red-100">
                                                            <div className="p-4 bg-white rounded-xl border border-red-100 shadow-inner">
                                                                <p className="text-xs font-bold text-slate-700 italic leading-relaxed">"{log.details}"</p>
                                                            </div>
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500">
                                                                    <Mail className="h-3.5 w-3.5" /> {log.userEmail}
                                                                </div>
                                                                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500">
                                                                    <Phone className="h-3.5 w-3.5" /> {log.userPhone}
                                                                </div>
                                                                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500">
                                                                    <Clock className="h-3.5 w-3.5" /> {format(new Date(log.timestamp), 'dd MMMM yyyy HH:mm:ss')}
                                                                </div>
                                                                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500">
                                                                    <UserCheck className="h-3.5 w-3.5" /> Role: {log.userRole}
                                                                </div>
                                                            </div>
                                                        </AccordionContent>
                                                    </AccordionItem>
                                                </Accordion>
                                            ))}
                                            {filteredAuditLogs.length === 0 && (
                                                <div className="py-20 text-center opacity-30 italic">Hakuna kumbukumbu za kiusalama.</div>
                                            )}
                                        </div>
                                    </ScrollArea>
                                </Card>
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>
                </div>
            </div>
        </main>
    );
}