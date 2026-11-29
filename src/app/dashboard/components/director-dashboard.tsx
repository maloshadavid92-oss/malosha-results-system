'use client';

import { useDatabase, useList, useObject, useUserProfile } from '@/firebase';
import { ref, remove, set, serverTimestamp, update, push, child } from 'firebase/database';
import { useMemo, useState, useEffect } from 'react';
import type { Student, UserProfile, TeacherProfile, DirectorAnnouncement, SystemConfig, PublicSchoolInfo, StudentResult, Grade, Division } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableRow, TableHead, TableHeader } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Building, Phone, User, Award, Megaphone, Loader2, Trash2, Save, Badge, TrendingUp, Clock, HardDrive, UserCheck, ShieldCheck, FileSpreadsheet, UserPlus, ArrowUpCircle, ArrowDownCircle, BarChart2, CalendarDays, List, MessageSquare, BarChart3, Info, Wallet, CreditCard, Banknote, GraduationCap, ChevronRight, Activity, Sparkles, Settings } from 'lucide-react';
import { DirectorImpersonation } from './director-impersonation';
import { DirectorAnnouncementManager } from './director-announcement-manager';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { format, differenceInDays, differenceInMonths, differenceInWeeks, startOfDay } from 'date-fns';
import Image from 'next/image';
import { Separator } from '@/components/ui/separator';
import { Bar, BarChart, XAxis, YAxis, Tooltip, Cell, CartesianGrid } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { Logo } from '@/components/logo';
import { cn } from '@/lib/utils';
import { calculateGrade, getDefaultGradingScheme } from '@/lib/grading';
import { getDefaultDivisionScheme } from '@/lib/divisions';

function NotificationCenter({ pendingCount, unreadMessages, resultsToday, studentsToday }: { pendingCount: number, unreadMessages: number, resultsToday: number, studentsToday: number }) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in slide-in-from-top-4 duration-700">
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-red-50 border border-red-100 shadow-sm">
                <div className="p-3 bg-red-500 rounded-xl text-white shadow-lg shadow-red-200"><Building className="h-6 w-6"/></div>
                <div>
                    <p className="text-[10px] font-black text-red-600 uppercase tracking-widest">Maombi ya Shule</p>
                    <p className="text-2xl font-black">{pendingCount}</p>
                </div>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-blue-50 border border-blue-100 shadow-sm">
                <div className="p-3 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-200"><MessageSquare className="h-6 w-6"/></div>
                <div>
                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Ujumbe Mpya</p>
                    <p className="text-2xl font-black">{unreadMessages}</p>
                </div>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-purple-50 border border-purple-100 shadow-sm">
                <div className="p-3 bg-purple-600 rounded-xl text-white shadow-lg shadow-purple-200"><FileSpreadsheet className="h-6 w-6"/></div>
                <div>
                    <p className="text-[10px] font-black text-purple-600 uppercase tracking-widest">Matokeo (Leo)</p>
                    <p className="text-2xl font-black">+{resultsToday.toLocaleString()}</p>
                </div>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-orange-50 border border-orange-100 shadow-sm">
                <div className="p-3 bg-orange-500 rounded-xl text-white shadow-lg shadow-orange-200"><UserPlus className="h-6 w-6"/></div>
                <div>
                    <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest">Wanafunzi (Leo)</p>
                    <p className="text-2xl font-black">+{studentsToday.toLocaleString()}</p>
                </div>
            </div>
        </div>
    );
}

function FinancialSummaryCard({ totalSchoolsMoney, totalPortalsMoney, potentialPortalsMoney }: { totalSchoolsMoney: number, totalPortalsMoney: number, potentialPortalsMoney: number }) {
    return (
        <Card className="necta-results-container p-0 border-indigo-600 border-2 shadow-xl bg-white overflow-hidden rounded-[2.5rem]">
            <CardHeader className="bg-indigo-600 text-white p-6">
                <CardTitle className="flex items-center gap-3 text-lg uppercase tracking-wider font-black">
                    <Wallet className="h-6 w-6" /> Makusanyo ya Mfumo (Financial Overview)
                </CardTitle>
                <CardDescription className="text-indigo-100 font-medium">Ufuatiliaji wa malipo kutoka kwa shule na walimu kwa maisha yote.</CardDescription>
            </CardHeader>
            <CardContent className="p-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                    <div className="space-y-2">
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2"><Building className="h-3 w-3 text-indigo-500" /> Makusanyo ya Shule</p>
                        <p className="text-4xl font-black text-slate-900 leading-none">TSh {totalSchoolsMoney.toLocaleString()}</p>
                        <p className="text-[9px] font-bold text-indigo-600 uppercase">Shule zote zilizolipia leseni</p>
                    </div>
                    <div className="space-y-2">
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2"><GraduationCap className="h-3 w-3 text-emerald-500" /> Teacher Portals</p>
                        <p className="text-4xl font-black text-slate-900 leading-none">TSh {totalPortalsMoney.toLocaleString()}</p>
                        <p className="text-[9px] font-bold text-emerald-600 uppercase">Malipo ya activation ya walimu</p>
                    </div>
                    <div className="space-y-2">
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2"><TrendingUp className="h-3 w-3 text-slate-400" /> Projected Revenue</p>
                        <p className="text-4xl font-black text-slate-300 leading-none">TSh {potentialPortalsMoney.toLocaleString()}</p>
                        <p className="text-[9px] font-bold text-slate-500 uppercase">Kutoka kwa walimu ambao hawajalipia</p>
                    </div>
                </div>
                <div className="mt-10 p-6 bg-indigo-50 border-2 border-indigo-100 rounded-[2rem] flex flex-col sm:flex-row items-center justify-between gap-6 transition-transform hover:scale-[1.01]">
                    <div>
                        <p className="text-xs font-black text-indigo-900 uppercase tracking-widest mb-1">Jumla Kuu Iliyokusanywa (Actual Cashflow)</p>
                        <p className="text-5xl font-black text-indigo-700 tracking-tighter">TSh {(totalSchoolsMoney + totalPortalsMoney).toLocaleString()}</p>
                    </div>
                    <div className="p-6 bg-indigo-600 rounded-3xl text-white shadow-2xl shadow-indigo-200">
                        <Banknote className="h-12 w-12" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function SystemConfigurationManager({ config, configRef }: { config: SystemConfig | null, configRef: any }) {
    const [price, setPrice] = useState<string>(config?.price ? String(config.price) : '30000');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (config?.price) setPrice(String(config.price));
    }, [config]);

    const handleSave = async () => {
        if (!configRef) return;
        setIsSaving(true);
        try {
            await update(configRef, { price: parseFloat(price) || 30000 });
            toast({ title: 'System Config Updated', variant: 'success' });
        } catch (e) {
            toast({ variant: 'destructive', title: 'Error Updating Config' });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Card className="necta-results-container p-0 border-indigo-200 border-2 bg-indigo-50/20 rounded-3xl overflow-hidden">
            <CardHeader className="bg-white/50 border-b">
                <CardTitle className="flex items-center gap-2 text-sm font-black uppercase">
                    <Settings className="h-5 w-5 text-indigo-600" /> Global System Control
                </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
                <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">School License Price (TSh)</Label>
                    <div className="flex gap-2">
                        <Input 
                            value={price} 
                            onChange={e => setPrice(e.target.value)} 
                            className="necta-input h-11 bg-white shadow-inner font-bold text-lg" 
                            type="number"
                        />
                        <Button onClick={handleSave} disabled={isSaving} className="necta-button h-11 px-6">
                            {isSaving ? <Loader2 className="animate-spin h-5 w-5" /> : <Save className="h-5 w-5" />}
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

export function DirectorDashboard() {
  const database = useDatabase();

  const publicSchoolsQuery = useMemo(() => (database ? ref(database, 'public-school-info') : null), [database]);
  const { data: publicSchools, loading: publicLoading } = useList<PublicSchoolInfo>(publicSchoolsQuery);

  const privateSchoolsQuery = useMemo(() => (database ? ref(database, 'schools') : null), [database]);
  const { data: privateSchools, loading: privateLoading } = useList<any>(privateSchoolsQuery);

  const usersQuery = useMemo(() => (database ? ref(database, 'users') : null), [database]);
  const { data: users, loading: usersLoading } = useList<UserProfile>(usersQuery);

  const teachersQuery = useMemo(() => (database ? ref(database, 'teachers') : null), [database]);
  const { data: teachers, loading: teachersLoading } = useList<any>(teachersQuery);

  const activityQuery = useMemo(() => (database ? ref(database, 'userActivity') : null), [database]);
  const { data: activities, loading: activityLoading } = useList<any>(activityQuery);
  
  const allMessagesQuery = useMemo(() => (database ? ref(database, 'directorMessages') : null), [database]);
  const { data: allMessagesData } = useList<any>(allMessagesQuery);

  const configRef = useMemo(() => (database ? ref(database, 'systemConfig') : null), [database]);
  const { data: systemConfig } = useObject<SystemConfig>(configRef);

  const loading = publicLoading || privateLoading || usersLoading || teachersLoading || activityLoading;

  const aggregatedStats = useMemo(() => {
    if (loading || !privateSchools || !users || !teachers || !activities || !publicSchools) {
        return { 
            totalSchools: 0, totalAdmins: 0, totalTeachers: 0, totalParents: 0,
            totalStudents: 0, maleStudents: 0, femaleStudents: 0,
            totalResults: 0, 
            schoolsRanking: [],
            studentsToday: 0,
            resultsToday: 0,
            pendingCount: 0,
            unreadMessages: 0,
            research: null,
            finances: { totalSchoolsMoney: 0, totalPortalsMoney: 0, potentialPortalsMoney: 0 }
        };
    }

    let totalStudentsCount = 0;
    let maleStudentsCount = 0;
    let femaleStudentsCount = 0;
    let totalResultsCount = 0;
    
    let studentsToday = 0;
    let resultsToday = 0;
    const startOfToday = startOfDay(new Date()).getTime();

    const totalAdmins = users.filter(u => u.role === 'admin').length;
    const totalTeachers = teachers.length;
    const totalParents = activities.filter((a: any) => a.role === 'parent').length;

    let totalSchoolsMoney = 0;
    publicSchools.forEach(ps => { if (ps.paymentAmount) totalSchoolsMoney += ps.paymentAmount; });

    let activatedPortals = 0;
    teachers.forEach(t => { if (t.portalData?.settings?.isActivated === true) activatedPortals++; });
    const totalPortalsMoney = activatedPortals * 24000;
    const potentialPortalsMoney = (teachers.length - activatedPortals) * 24000;

    const research = {
        genderAverages: {
            Male: { totalScore: 0, count: 0 },
            Female: { totalScore: 0, count: 0 }
        }
    };

    const schoolsRanking: { name: string, level: string, studentCount: number }[] = [];

    privateSchools.forEach(school => {
        const schoolStudents = school.students ? Object.values(school.students) as any[] : [];
        const schoolResults = school.results ? Object.values(school.results) as StudentResult[] : [];
        
        const count = schoolStudents.length;
        const name = school.details?.name || school.id;
        const schoolLevel = school.settings?.educationLevel || 'O-LEVEL';

        schoolsRanking.push({ name, level: schoolLevel, studentCount: count });

        totalStudentsCount += count;
        totalResultsCount += schoolResults.length;

        schoolResults.forEach(r => {
            if (r.createdAt && r.createdAt >= startOfToday) resultsToday++;
            const targetStudent = schoolStudents.find(s => s.id === r.studentId);
            const gender = targetStudent?.gender === 'Female' ? 'Female' : 'Male';
            const score = parseFloat(r.score);
            if (!isNaN(score)) {
                research.genderAverages[gender].totalScore += score;
                research.genderAverages[gender].count++;
            }
        });

        schoolStudents.forEach(s => {
            if (s.gender === 'Male') maleStudentsCount++;
            else if (s.gender === 'Female') femaleStudentsCount++;
            if (s.createdAt && s.createdAt >= startOfToday) studentsToday++;
        });
    });

    // Sort ranking: Most students to least
    schoolsRanking.sort((a, b) => b.studentCount - a.studentCount);

    let unreadMessages = 0;
    if (allMessagesData) {
        allMessagesData.forEach(schoolConvo => {
            if (schoolConvo.messages) {
                Object.values(schoolConvo.messages).forEach((msg: any) => { if (msg.sender === 'school' && !msg.read) unreadMessages++; });
            }
        });
    }

    const pendingCount = publicSchools?.filter(s => s.status === 'pending').length || 0;
    const maleAvg = research.genderAverages.Male.count > 0 ? research.genderAverages.Male.totalScore / research.genderAverages.Male.count : 0;
    const femaleAvg = research.genderAverages.Female.count > 0 ? research.genderAverages.Female.totalScore / research.genderAverages.Female.count : 0;

    return {
        totalSchools: privateSchools.length,
        totalAdmins,
        totalTeachers,
        totalParents,
        totalStudents: totalStudentsCount,
        maleStudents: maleStudentsCount,
        femaleStudents: femaleStudentsCount,
        totalResults: totalResultsCount,
        schoolsRanking,
        studentsToday,
        resultsToday,
        pendingCount,
        unreadMessages,
        research: { maleAvg: maleAvg.toFixed(2), femaleAvg: femaleAvg.toFixed(2), leader: femaleAvg > maleAvg ? 'Female' : (maleAvg > femaleAvg ? 'Male' : 'Equal') },
        finances: { totalSchoolsMoney, totalPortalsMoney, potentialPortalsMoney }
    };
  }, [loading, privateSchools, publicSchools, users, teachers, activities, allMessagesData]);

  if (loading) return <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8"><div className="animate-pulse-bright flex justify-center py-10"><Logo /></div></main>;

  return (
    <main className="flex flex-1 flex-col items-center p-4 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
        <div className="w-full max-w-7xl mx-auto space-y-8 md:space-y-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-3xl font-black tracking-tight md:text-5xl font-headline text-slate-900 uppercase">Director Panel</h1>
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-[0.3em]">Central Monitoring & Control</p>
                </div>
                <Badge variant="outline" className="w-fit bg-primary/10 text-primary py-1.5 px-4 border-primary/30 font-black tracking-widest text-[10px]">CEO MONITORING ACTIVE</Badge>
            </div>

            <NotificationCenter pendingCount={aggregatedStats.pendingCount} unreadMessages={aggregatedStats.unreadMessages} resultsToday={aggregatedStats.resultsToday} studentsToday={aggregatedStats.studentsToday} />
            
            <FinancialSummaryCard totalSchoolsMoney={aggregatedStats.finances.totalSchoolsMoney} totalPortalsMoney={aggregatedStats.finances.totalPortalsMoney} potentialPortalsMoney={aggregatedStats.finances.potentialPortalsMoney} />
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <SystemConfigurationManager config={systemConfig} configRef={configRef} />
                <DirectorImpersonation />
            </div>

            <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="announcement-manager" className="border-none">
                    <AccordionTrigger className="necta-results-container !p-6 bg-indigo-600 rounded-[2rem] hover:no-underline text-white shadow-xl shadow-indigo-500/20 active:scale-[0.98] transition-transform">
                        <div className="flex items-center gap-4 text-left w-full">
                            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                                <Megaphone className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <p className="font-black text-lg md:text-xl uppercase tracking-tight">MANAGE NATIONAL ANNOUNCEMENTS</p>
                                <p className="text-xs font-bold text-indigo-100 uppercase tracking-widest opacity-80">Create, Edit and Publish Broadcasts</p>
                            </div>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className="pt-6">
                        <DirectorAnnouncementManager />
                    </AccordionContent>
                </AccordionItem>
            </Accordion>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <SummaryCard label="Wanafunzi (Total)" value={aggregatedStats.totalStudents} sub={`${aggregatedStats.maleStudents} ME | ${aggregatedStats.femaleStudents} KE`} icon={<Users className="h-5 w-5 text-blue-600"/>} color="blue" />
                <SummaryCard label="Uongozi (Staff)" value={aggregatedStats.totalAdmins + aggregatedStats.totalTeachers} sub={`${aggregatedStats.totalAdmins} Admins | ${aggregatedStats.totalTeachers} Teachers`} icon={<UserCheck className="h-5 w-5 text-green-600"/>} color="green" />
                <SummaryCard label="Matokeo (Records)" value={aggregatedStats.totalResults} sub="Kumbukumbu za kitaaluma" icon={<FileSpreadsheet className="h-5 w-5 text-purple-600"/>} color="purple" />
                <SummaryCard label="Shule (Enterprises)" value={aggregatedStats.totalSchools} sub="Zilizojisajili kote nchini" icon={<Building className="h-5 w-5 text-orange-600"/>} color="orange" />
            </div>

            {/* School Ranking Table */}
            <Card className="necta-results-container p-0 overflow-hidden bg-white shadow-2xl border-2 border-primary/5 rounded-[2.5rem]">
                <CardHeader className="bg-primary/5 p-8 border-b">
                    <CardTitle className="text-xl necta-header !text-left flex items-center gap-3">
                        <List className="h-7 w-7 text-primary" /> Jedwali la Idadi ya Wanafunzi (School Ranking)
                    </CardTitle>
                    <CardDescription className="text-slate-500 font-medium">Orodha ya shule zilizopangwa kulingana na ukubwa wa idadi ya wanafunzi.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <Table className="necta-table mt-0">
                        <TableHeader>
                            <TableRow className="bg-muted/50">
                                <TableHead className="w-[80px] font-black text-center uppercase text-[10px]">Rank</TableHead>
                                <TableHead className="text-left font-black uppercase text-[10px]">Shule</TableHead>
                                <TableHead className="text-center font-black uppercase text-[10px]">Level</TableHead>
                                <TableHead className="text-right font-black uppercase text-[10px]">Wanafunzi</TableHead>
                                <TableHead className="w-[100px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {aggregatedStats.schoolsRanking.map((school, index) => (
                                <TableRow key={index} className="hover:bg-muted/30 transition-colors">
                                    <TableCell className="text-center">
                                        <Badge variant="secondary" className="font-black h-7 w-7 justify-center p-0 rounded-lg">
                                            {index + 1}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="font-black text-xs uppercase text-slate-800">{school.name}</TableCell>
                                    <TableCell className="text-center">
                                        <Badge variant="outline" className="text-[9px] font-black uppercase px-2">{school.level}</Badge>
                                    </TableCell>
                                    <TableCell className="text-right font-black text-base text-primary">
                                        {school.studentCount.toLocaleString()}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <ChevronRight className="h-4 w-4 opacity-20 ml-auto" />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <SystemVitalityCard totalStudents={aggregatedStats.totalStudents} totalResults={aggregatedStats.totalResults} />
                <ComparisonChart totalSchools={aggregatedStats.totalSchools} totalStudents={aggregatedStats.totalStudents} admins={aggregatedStats.totalAdmins} teachers={aggregatedStats.totalTeachers} parents={aggregatedStats.totalParents} totalResults={aggregatedStats.totalResults} />
            </div>

            {aggregatedStats.research && <PerformanceResearchCard data={aggregatedStats.research} />}
        </div>
    </main>
  );
}

function SummaryCard({ label, value, sub, icon, color }: { label: string, value: number, sub: string, icon: React.ReactNode, color: string }) {
    const borders = { blue: 'border-l-blue-600', green: 'border-l-green-600', purple: 'border-l-purple-600', orange: 'border-l-orange-600' }[color as 'blue'|'green'|'purple'|'orange'];
    return (
        <Card className={cn("necta-results-container p-6 bg-white border-l-8 shadow-sm transition-transform hover:scale-[1.03] rounded-2xl", borders)}>
            <div className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">{label}</CardTitle>
                <div className="p-2 bg-muted/30 rounded-lg">{icon}</div>
            </div>
            <div className="text-3xl font-black text-slate-900 leading-none">{value.toLocaleString()}</div>
            <p className="text-[10px] text-muted-foreground mt-2 font-bold tracking-tight">{sub}</p>
        </Card>
    );
}

function SystemVitalityCard({ totalStudents, totalResults }: { totalStudents: number, totalResults: number }) {
    const launchDate = new Date(2026, 1, 22); // Tarehe ya uzinduzi: Feb 22, 2026
    const today = new Date();
    // Calculate difference, ensure it's not negative
    const days = today >= launchDate ? differenceInDays(today, launchDate) : 0;
    const totalDaysCount = Math.max(0, days);

    return (
        <Card className="necta-results-container p-0 border-primary shadow-lg overflow-hidden bg-white rounded-[2.5rem]">
            <CardHeader className="bg-primary/5 border-b p-6">
                <CardTitle className="necta-header flex items-center justify-center gap-2 !text-base uppercase font-black">
                    <Clock className="h-6 w-6" /> Umri na Uthabiti wa Mfumo
                </CardTitle>
            </CardHeader>
            <CardContent className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-100 rounded-2xl text-blue-600 shadow-inner"><CalendarDays className="h-6 w-6"/></div>
                        <div>
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">Jumla ya Siku (Uptime)</p>
                            <p className="text-3xl font-black text-primary leading-none">{totalDaysCount} Siku</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-orange-100 rounded-2xl text-orange-600 shadow-inner"><Users className="h-6 w-6"/></div>
                        <div>
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">Wanafunzi Waliohudumiwa</p>
                            <p className="text-2xl font-black text-slate-800 leading-none">{totalStudents.toLocaleString()}</p>
                        </div>
                    </div>
                </div>
                <div className="space-y-6">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-purple-100 rounded-2xl text-purple-600 shadow-inner"><HardDrive className="h-6 w-6"/></div>
                        <div>
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">Cloud Status (Est.)</p>
                            <p className="text-2xl font-black text-slate-800 leading-none">Global Sync Active</p>
                        </div>
                    </div>
                    <div className="p-4 bg-green-50 border-2 border-green-100 rounded-2xl">
                        <p className="text-[10px] font-black text-green-700 uppercase tracking-widest mb-1">Sustainability Projection</p>
                        <p className="text-xs font-semibold text-green-900 leading-relaxed">
                            Mfumo una uwezo wa kudumu miaka mingine mingi bila kuongeza hifadhi (Scalable Architecture).
                        </p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function ComparisonChart({ totalSchools, totalStudents, admins, teachers, parents }: { totalSchools: number, totalStudents: number, admins: number, teachers: number, parents: number, totalResults: number }) {
    const data = [
        { name: 'Shule', value: totalSchools, color: '#3b82f6' },
        { name: 'Admins', value: admins, color: '#10b981' },
        { name: 'Teachers', value: teachers, color: '#8b5cf6' },
        { name: 'Parents', value: parents, color: '#f59e0b' },
    ];

    return (
        <Card className="necta-results-container p-0 bg-white rounded-[2.5rem] overflow-hidden shadow-lg border-2 border-primary/5">
            <CardHeader className="p-6 border-b bg-muted/10">
                <CardTitle className="necta-header flex items-center justify-center gap-2 !text-base uppercase font-black">
                    <BarChart2 className="h-6 w-6" /> Ulinganifu wa Watumiaji
                </CardTitle>
            </CardHeader>
            <CardContent className="h-[250px] w-full p-6">
                <ChartContainer config={{}} className="h-full w-full">
                    <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid vertical={false} strokeDasharray="3 3" strokeOpacity={0.1} />
                        <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} fontWeight="800" tickLine={false} axisLine={false}/>
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false}/>
                        <Tooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={45}>
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Bar>
                    </BarChart>
                </ChartContainer>
            </CardContent>
        </Card>
    );
}

function PerformanceResearchCard({ data }: { data: any }) {
    const leaderText = data.leader === 'Female' ? 'WASICHANA WANAONGOZA' : (data.leader === 'Male' ? 'WAVULANA WANAONGOZA' : 'USAWA WA KIJINSIA');
    const leaderColor = data.leader === 'Female' ? 'text-pink-600' : (data.leader === 'Male' ? 'text-blue-700' : 'text-purple-700');
    return (
        <Card className="necta-results-container p-0 bg-white shadow-2xl border-t-8 border-t-purple-600 mt-10 rounded-[2.5rem] overflow-hidden">
            <CardHeader className="bg-purple-50 p-8 border-b">
                <CardTitle className="text-xl necta-header !text-left flex items-center gap-3 text-purple-900">
                    <BarChart3 className="h-8 w-8 text-purple-600"/> Utafiti wa Ufaulu Mashuleni (Global Analytics)
                </CardTitle>
                <CardDescription className="text-purple-700/70 font-medium">Uchambuzi wa ufaulu kwa jinsia na viwango vya madaraja/gredi tangu mfumo uanze.</CardDescription>
            </CardHeader>
            <CardContent className="p-10 space-y-10">
                <div className={cn(
                    "p-8 rounded-[2.5rem] border-2 flex flex-col md:flex-row items-center justify-between gap-8 transition-all hover:shadow-xl",
                    data.leader === 'Female' ? "bg-pink-50 border-pink-100" : (data.leader === 'Male' ? "bg-blue-50 border-blue-100" : "bg-purple-50 border-purple-100")
                )}>
                    <div className="flex items-center gap-6">
                        <div className={cn("p-5 rounded-3xl shadow-2xl", data.leader === 'Female' ? "bg-pink-500 text-white shadow-pink-200" : (data.leader === 'Male' ? "bg-blue-500 text-white shadow-blue-200" : "bg-purple-500 text-white shadow-purple-200"))}>
                            <Award className="h-10 w-10" />
                        </div>
                        <div>
                            <p className="text-[11px] font-black uppercase tracking-[0.3em] opacity-60 mb-2">Bingwa wa Ufaulu Mfumo Mzima</p>
                            <h4 className={cn("text-4xl font-black uppercase tracking-tighter leading-none", leaderColor)}>{leaderText}</h4>
                        </div>
                    </div>
                    <div className="text-center md:text-right">
                         <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Average Score</p>
                         <p className={cn("text-5xl font-black", leaderColor)}>{data.leader === 'Female' ? data.femaleAvg : data.maleAvg}%</p>
                    </div>
                </div>
                <div className="p-10 bg-slate-900 text-white rounded-[2.5rem] border-l-8 border-indigo-500 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform duration-1000"><Sparkles className="h-40 w-40" /></div>
                    <h5 className="font-black text-xs uppercase tracking-[0.4em] text-indigo-300 mb-6 flex items-center gap-2">
                        <Sparkles className="h-4 w-4" /> Professional Academic Insight
                    </h5>
                    <p className="text-lg md:text-xl font-serif italic leading-relaxed text-slate-100 max-w-4xl">
                        "Kulingana na uchunguzi wa ufaulu kote nchini, waliofanya vizuri zaidi katika mfumo mzima wa MRS ni <strong>{data.leader === 'Female' ? 'WASICHANA' : 'WAVULANA'}</strong> wakiwa na wastani wa ufaulu wa <strong>{data.leader === 'Female' ? data.femaleAvg : data.maleAvg}%</strong>."
                    </p>
                </div>
            </CardContent>
        </Card>
    );
}
