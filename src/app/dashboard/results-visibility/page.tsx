'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useDatabase, useObject, useList, useUserProfile } from '@/firebase';
import { ref, update, set } from 'firebase/database';
import { useRouter } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
    Eye, 
    EyeOff, 
    KeyRound, 
    ArrowLeft, 
    Search, 
    Loader2, 
    Save, 
    ShieldAlert,
    Users,
    Filter,
    MessageSquare,
    AlertCircle,
    Lock,
    Key,
    ShieldCheck,
    ShieldX
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Logo } from '@/components/logo';
import { toast } from '@/hooks/use-toast';
import type { SchoolSettings, Student, ResultVisibility } from '@/lib/types';
import { cn } from '@/lib/utils';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const translations = {
    sw: {
        title: 'Uonekano wa Matokeo',
        description: 'Dhibiti ufikiaji wa matokeo kwa wanafunzi mmoja mmoja.',
        enterPassword: 'Ingiza nenosiri ili kuendelee.',
        incorrectPassword: 'Nenosiri si sahihi.',
        useDefaultPassword: 'Tumia nenosiri la awali: ',
        goBack: 'Rudi Nyuma',
        enter: 'Ingia',
        filterTitle: 'Chagua Vigezo',
        selectYear: 'Mwaka',
        selectClass: 'Darasa',
        selectStream: 'Mkondo / Combo',
        selectExam: 'Aina ya Mtihani',
        searchPlaceholder: 'Tafuta mwanafunzi...',
        blockingReason: 'Sababu ya Jumla (Default Reason)',
        reasonPlaceholder: 'Matokeo yako yamezuiliwa hujamaliza kulipa ada, baada ya kulipa ada utaweza kuona matokeo',
        individualReasonPlaceholder: 'Sababu maalum...',
        studentName: 'JINA LA MWANAFUNZI',
        status: 'HALI',
        hidden: 'IMEZUILIWA',
        visible: 'INAFUNGUKA',
        saveChanges: 'Hifadhi Mabadiliko',
        noStudents: 'Hakuna wanafunzi waliopatikana kwa vigezo hivi.',
        success: 'Mabadiliko yamehifadhiwa.',
        error: 'Hitilafu imetokea.',
        allStreams: 'Mikondo Yote',
        noStream: 'Haina Mkondo',
        securitySettings: 'Nenosiri la Usalama',
        changePassword: 'Badili Nenosiri la Mipangilio',
        newPasswordPlaceholder: 'Ingiza nenosiri jipya',
        passwordUpdated: 'Nenosiri limesasishwa kwa mafanikio.',
        passwordEmpty: 'Tafadhali ingiza nenosiri.',
        individualReasonHeader: 'SABABU MAALUM',
        blockDashboard: 'ZUIA DASHBOARD',
        blockDashboardDesc: 'Zuia ufikiaji wa vipengele vyote vya mfumo kwa mwanafunzi huyu.',
    },
    en: {
        title: 'Results Visibility',
        description: 'Manage individual student access to their exam results.',
        enterPassword: 'Enter password to proceed.',
        incorrectPassword: 'Password is incorrect.',
        useDefaultPassword: 'Use default password: ',
        goBack: 'Go Back',
        enter: 'Enter',
        filterTitle: 'Select Criteria',
        selectYear: 'Year',
        selectClass: 'Class',
        selectStream: 'Stream / Combo',
        selectExam: 'Exam Type',
        searchPlaceholder: 'Search student...',
        blockingReason: 'Common Reason (Fallback)',
        reasonPlaceholder: 'Your results are hidden because you have not cleared fees. You will see them after payment.',
        individualReasonPlaceholder: 'Specific reason...',
        studentName: 'STUDENT NAME',
        status: 'STATUS',
        hidden: 'HIDDEN',
        visible: 'VISIBLE',
        saveChanges: 'Save Changes',
        noStudents: 'No students found for these criteria.',
        success: 'Changes saved successfully.',
        error: 'An error occurred.',
        allStreams: 'All Streams',
        noStream: 'No Stream',
        securitySettings: 'Security Settings',
        changePassword: 'Change Settings Password',
        newPasswordPlaceholder: 'Enter new password',
        passwordUpdated: 'Password updated successfully.',
        passwordEmpty: 'Please enter a password.',
        individualReasonHeader: 'INDIVIDUAL REASON',
        blockDashboard: 'BLOCK DASHBOARD',
        blockDashboardDesc: 'Prevent student from accessing any system features.',
    }
};

export default function ResultsVisibilityPage() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const { profile, loading: profileLoading } = useUserProfile();
  const database = useDatabase();

  const settingsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null), [database, profile]);
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);

  const [year, setYear] = useState('');
  const [className, setClassName] = useState('');
  const [stream, setStream] = useState('all');
  const [examType, setExamType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [commonReason, setCommonReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  
  const [newSettingsPassword, setNewSettingsPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  
  const [localHiddenIds, setLocalHiddenIds] = useState<Set<string>>(new Set());
  const [localBlockedDashboardIds, setLocalBlockedDashboardIds] = useState<Set<string>>(new Set());
  const [individualReasons, setIndividualReasons] = useState<Record<string, string>>({});

  const studentsQuery = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/students`) : null), [database, profile]);
  const { data: allStudents, loading: studentsLoading } = useList<Student>(studentsQuery);

  const visibilityQuery = useMemo(() => {
    if (!database || !profile?.schoolId || !year || !className || !examType) return null;
    const classSlug = className.replace(/[.#$\[\]]/g, '_');
    const examSlug = examType.replace(/\s+/g, '_').replace(/[.#$\[\]]/g, '_');
    return ref(database, `schools/${profile.schoolId}/visibility/${year}/${classSlug}/${examSlug}`);
  }, [database, profile?.schoolId, year, className, examType]);

  const { data: serverVisibility, loading: visibilityLoading } = useObject<Record<string, ResultVisibility>>(visibilityQuery);

  const globalVisibilityRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/globalVisibility`) : null), [database, profile?.schoolId]);
  const { data: globalVisibility } = useObject<Record<string, { isHidden: boolean; reason?: string }>>(globalVisibilityRef);

  useEffect(() => {
    if (serverVisibility) {
        const hidden = new Set<string>();
        const reasons: Record<string, string> = {};
        Object.entries(serverVisibility).forEach(([id, data]) => {
            if (typeof data === 'object') {
                if (data.isHidden) hidden.add(id);
                if (data.reason) reasons[id] = data.reason;
            }
        });
        setLocalHiddenIds(hidden);
        setIndividualReasons(reasons);
        
        if (!commonReason) {
            const firstReason = Object.values(serverVisibility).find(v => v.reason)?.reason;
            if (firstReason) setCommonReason(firstReason);
        }
    } else {
        setLocalHiddenIds(new Set());
        setIndividualReasons({});
    }
  }, [serverVisibility, commonReason]);

  useEffect(() => {
      if (globalVisibility) {
          const blocked = new Set<string>();
          Object.entries(globalVisibility).forEach(([id, data]) => {
              if (data.isHidden) blocked.add(id);
          });
          setLocalBlockedDashboardIds(blocked);
      } else {
          setLocalBlockedDashboardIds(new Set());
      }
  }, [globalVisibility]);

  const lang = useMemo(() => settings?.language || 'sw', [settings]);

  const t = useCallback((key: string) => {
    const keyTyped = key as keyof typeof translations.sw;
    if (settings?.educationLevel === 'O-LEVEL' || settings?.educationLevel === 'A-LEVEL') {
        return (translations.en as any)[keyTyped] || key;
    }
    if (lang === 'sw') {
        return (translations.sw as any)[keyTyped] || (translations.en as any)[keyTyped] || key;
    }
    return (translations.en as any)[keyTyped] || key;
  }, [settings?.educationLevel, lang]);

  const isALevel = settings?.educationLevel === 'A-LEVEL';

  const availableYears = useMemo(() => {
    if (!settings) return [];
    return (settings.activeYears || settings.years || []).map(String).sort((a, b) => Number(b) - Number(a));
  }, [settings]);

  const classStreams = useMemo(() => {
    if (!className || !settings) return [];
    if (isALevel) return settings.combinations || [];
    const classSettings = settings.classSettings?.[className];
    return classSettings?.streams?.length ? classSettings.streams : (settings.streams || []);
  }, [className, settings, isALevel]);

  const availableExams = useMemo(() => {
      if (!settings) return [];
      const classSpecific = settings.classSettings?.[className];
      const exams = (classSpecific?.examTypes && classSpecific.examTypes.length > 0) ? classSpecific.examTypes : (settings.examTypes || []);
      const classHidden = classSpecific?.hiddenExams || [];
      const schoolHidden = settings.hiddenExams || [];
      return exams.filter(e => !classHidden.includes(e) && !schoolHidden.includes(e));
  }, [settings, className]);

  const filteredStudents = useMemo(() => {
    if (!allStudents || !year || !className) return [];
    return allStudents.filter(s => 
        String(s.year) === year && 
        s.class === className && 
        (stream === 'all' || s.stream === stream || (stream === 'none' && !s.stream)) &&
        (!searchTerm || s.name.toLowerCase().includes(searchTerm.toLowerCase()))
    ).sort((a, b) => a.name.localeCompare(b.name));
  }, [allStudents, year, className, stream, searchTerm]);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validPassword = settings?.settingsPassword || 'MRS';
    if (password.toLowerCase() === validPassword.toLowerCase()) {
      setIsAuthenticated(true);
      setError('');
    } else {
      setError(t('incorrectPassword'));
    }
  };

  const handleToggleStudent = (studentId: string) => {
      setLocalHiddenIds(prev => {
          const next = new Set(prev);
          if (next.has(studentId)) next.delete(studentId);
          else next.add(studentId);
          return next;
      });
  };

  const handleToggleDashboardBlock = (studentId: string) => {
      setLocalBlockedDashboardIds(prev => {
          const next = new Set(prev);
          if (next.has(studentId)) next.delete(studentId);
          else next.add(studentId);
          return next;
      });
  };

  const handleIndividualReasonChange = (studentId: string, val: string) => {
      setIndividualReasons(prev => ({
          ...prev,
          [studentId]: val
      }));
  };

  const handleSaveVisibility = async () => {
    if (!database || !profile?.schoolId || !year || !className || !examType) return;
    setIsSaving(true);
    
    const classSlug = className.replace(/[.#$\[\]]/g, '_');
    const examSlug = examType.replace(/\s+/g, '_').replace(/[.#$\[\]]/g, '_');
    const examPath = `schools/${profile.schoolId}/visibility/${year}/${classSlug}/${examSlug}`;
    const globalPath = `schools/${profile.schoolId}/globalVisibility`;
    
    const updates: Record<string, any> = {};
    const fallbackReason = commonReason.trim() || t('reasonPlaceholder');

    filteredStudents.forEach(student => {
        const isExamHidden = localHiddenIds.has(student.id);
        const isDashboardBlocked = localBlockedDashboardIds.has(student.id);
        const specificReason = individualReasons[student.id]?.trim();
        const finalReason = specificReason || fallbackReason;
        
        // 1. Exam Level Visibility
        updates[`${examPath}/${student.id}`] = {
            isHidden: isExamHidden,
            reason: isExamHidden ? finalReason : null
        };

        // 2. Global Dashboard Level Visibility
        updates[`${globalPath}/${student.id}`] = {
            isHidden: isDashboardBlocked,
            reason: isDashboardBlocked ? finalReason : null
        };
    });

    try {
        await update(ref(database), updates);
        toast({ title: t('success'), variant: 'success' });
    } catch (e) {
        toast({ variant: 'destructive', title: t('error') });
    } finally {
        setIsSaving(false);
    }
  };

  const handleUpdateSettingsPassword = async () => {
      if (!newSettingsPassword.trim()) {
          toast({ variant: 'destructive', title: t('error'), description: t('passwordEmpty') });
          return;
      }
      if (!database || !profile?.schoolId) return;

      setIsUpdatingPassword(true);
      try {
          const path = `schools/${profile.schoolId}/settings/settingsPassword`;
          await set(ref(database, path), newSettingsPassword.trim());
          toast({ title: t('success'), description: t('passwordUpdated'), variant: 'success' });
          setNewSettingsPassword('');
      } catch (error) {
          toast({ variant: 'destructive', title: t('error'), description: 'Failed to update password.' });
      } finally {
          setIsUpdatingPassword(false);
      }
  };

  const isGlobalLoading = profileLoading || settingsLoading || studentsLoading;

  if (isGlobalLoading) return <main className="flex flex-1 items-center justify-center min-h-[400px]"><div className="animate-pulse-bright"><Logo showText={false} /></div></main>;

  if (!isAuthenticated) {
    const isDefault = !settings?.settingsPassword || settings.settingsPassword === 'MRS';
    return (
      <main className="flex flex-1 flex-col items-center justify-center p-4 min-h-[calc(100vh-10rem)]">
        <div className="w-full max-w-md">
          <div className="necta-results-container p-6 text-center bg-white shadow-2xl border-2 border-primary/10 rounded-[2.5rem]">
             <div className="flex justify-center mb-4"><KeyRound className="h-12 w-12 text-primary" /></div>
            <h1 className="text-xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground mb-2">{t('title')}</h1>
            <p className="text-sm text-muted-foreground mb-6">
                {t('enterPassword')}
                {isDefault && <span className="block mt-1 font-bold text-primary">{t('useDefaultPassword')} MRS</span>}
            </p>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="necta-input text-center h-12 rounded-2xl"
              />
              {error && <p className="text-sm text-destructive font-bold">{error}</p>}
              <div className="flex flex-col sm:flex-row gap-2">
                  <Button type="button" variant="outline" onClick={() => router.back()} className="flex-1 h-11 rounded-xl">
                      <ArrowLeft className="mr-2 h-4 w-4" /> {t('goBack')}
                  </Button>
                  <Button type="submit" className="necta-button flex-1 h-11 rounded-xl shadow-lg">{t('enter')}</Button>
              </div>
            </form>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col gap-6 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
        <div className="w-full max-w-7xl mx-auto space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20"><EyeOff className="h-7 w-7 text-primary" /></div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground uppercase">{t('title')}</h1>
                        <p className="text-muted-foreground text-sm font-medium">{t('description')}</p>
                    </div>
                </div>

                <div className="w-full md:w-auto no-print">
                    <Accordion type="single" collapsible className="w-full">
                        <AccordionItem value="password-settings" className="border-none">
                            <AccordionTrigger className="h-10 px-6 rounded-full bg-slate-800 text-white hover:no-underline font-black uppercase text-[10px] tracking-widest shadow-lg active:scale-95 transition-all">
                                <div className="flex items-center gap-2">
                                    <Key className="h-4 w-4 text-primary" /> {t('securitySettings')}
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pt-4">
                                <Card className="p-4 border-2 border-primary/10 bg-white rounded-2xl shadow-xl space-y-4">
                                    <div className="space-y-1">
                                        <Label className="text-[10px] font-black uppercase text-primary tracking-widest">{t('changePassword')}</Label>
                                        <div className="flex gap-2">
                                            <div className="relative flex-1">
                                                <Input 
                                                    type={showNewPassword ? 'text' : 'password'} 
                                                    value={newSettingsPassword} 
                                                    onChange={e => setNewSettingsPassword(e.target.value)} 
                                                    className="necta-input h-10 pr-10"
                                                    placeholder={t('newPasswordPlaceholder')}
                                                />
                                                <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground">
                                                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                </button>
                                            </div>
                                            <Button onClick={handleUpdateSettingsPassword} disabled={isUpdatingPassword} className="necta-button h-10 px-4">
                                                {isUpdatingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                                            </Button>
                                        </div>
                                    </div>
                                </Card>
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>
                </div>
            </div>

            <Card className="necta-results-container p-0 bg-white border-2 border-primary/10 shadow-xl overflow-hidden rounded-[2.5rem]">
                <CardHeader className="bg-primary/5 p-6 border-b">
                    <CardTitle className="text-base font-black uppercase flex items-center gap-2 text-primary">
                        <Filter className="h-4 w-4" /> {t('filterTitle')}
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1">
                            <Label className="text-[10px] font-black uppercase text-slate-500">{t('selectYear')}</Label>
                            <Select value={year} onValueChange={setYear}>
                                <SelectTrigger className="necta-input h-10"><SelectValue placeholder={t('selectYear')} /></SelectTrigger>
                                <SelectContent>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[10px] font-black uppercase text-slate-500">{t('selectClass')}</Label>
                            <Select value={className} onValueChange={c => { setClassName(c); setStream('all'); }}>
                                <SelectTrigger className="necta-input h-10"><SelectValue placeholder={t('selectClass')} /></SelectTrigger>
                                <SelectContent>{settings?.classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[10px] font-black uppercase text-slate-500">{t('selectStream')}</Label>
                            <Select value={stream} onValueChange={setStream} disabled={!className}>
                                <SelectTrigger className="necta-input h-10"><SelectValue placeholder={t('selectStream')} /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('allStreams')}</SelectItem>
                                    {!isALevel && <SelectItem value="none">{t('noStream')}</SelectItem>}
                                    {classStreams.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[10px] font-black uppercase text-slate-500">{t('selectExam')}</Label>
                            <Select value={examType} onValueChange={setExamType} disabled={!className}>
                                <SelectTrigger className="necta-input h-10"><SelectValue placeholder={t('selectExam')} /></SelectTrigger>
                                <SelectContent>{availableExams.map(et => <SelectItem key={et} value={et}>{et}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {year && className && examType ? (
                <div className="space-y-6 animate-in fade-in duration-500">
                    <Card className="necta-results-container p-0 bg-white border-2 border-primary/5 shadow-2xl rounded-[2.5rem] overflow-hidden">
                        <CardHeader className="bg-slate-900 text-white p-6">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div className="space-y-1">
                                    <CardTitle className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
                                        <Users className="h-6 w-6 text-primary" /> {className} {stream !== 'all' ? `(${stream})` : ''}
                                    </CardTitle>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{examType} | {year}</p>
                                </div>
                                <div className="relative w-full md:w-64">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                    <Input 
                                        placeholder={t('searchPlaceholder')} 
                                        value={searchTerm} 
                                        onChange={e => setSearchTerm(e.target.value)} 
                                        className="bg-white/10 border-white/20 text-white h-10 pl-9 placeholder:text-white/40 focus:bg-white focus:text-slate-900 transition-all"
                                    />
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-6">
                             <div className="p-6 bg-amber-50 border-2 border-dashed border-amber-200 rounded-3xl mb-8 space-y-4">
                                <div className="flex items-center gap-3 text-amber-700">
                                    <MessageSquare className="h-6 w-6" />
                                    <Label className="text-sm font-black uppercase tracking-tight">{t('blockingReason')}</Label>
                                </div>
                                <Textarea 
                                    value={commonReason}
                                    onChange={e => setCommonReason(e.target.value)}
                                    placeholder={t('reasonPlaceholder')}
                                    className="bg-white border-amber-200 min-h-[100px] rounded-2xl resize-none font-medium italic shadow-inner"
                                />
                                <div className="flex items-center gap-2 text-[10px] font-bold text-amber-600 px-2 uppercase">
                                    <ShieldAlert className="h-3 w-3" />
                                    <span>{lang === 'sw' ? 'Hii itatumika kama hutajaza sababu maalum kwa mwanafunzi.' : 'This will be used if you don\'t provide a specific reason for a student.'}</span>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <Table className="necta-table mt-0">
                                    <TableHeader>
                                        <TableRow className="bg-muted/50 border-black border-b-2">
                                            <TableHead className="w-[60px] text-center font-black">#</TableHead>
                                            <TableHead className="text-left font-black">{t('studentName')}</TableHead>
                                            <TableHead className="text-left font-black">{t('individualReasonHeader')}</TableHead>
                                            <TableHead className="w-[150px] text-center font-black">{t('status')}</TableHead>
                                            <TableHead className="w-[100px] text-center font-black">{t('hidden').toUpperCase()}</TableHead>
                                            <TableHead className="w-[100px] text-center font-black text-destructive">{t('blockDashboard').split(' ')[0]}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredStudents.length > 0 ? filteredStudents.map((student, idx) => {
                                            const isHidden = localHiddenIds.has(student.id);
                                            const isDashboardBlocked = localBlockedDashboardIds.has(student.id);
                                            return (
                                                <TableRow key={student.id} className={cn("transition-colors hover:bg-muted/10", (isHidden || isDashboardBlocked) ? "bg-red-50/50" : "")}>
                                                    <TableCell className="text-center font-bold opacity-40">{idx + 1}</TableCell>
                                                    <TableCell className="text-left font-black uppercase text-xs md:text-sm">
                                                        <div className="flex items-center gap-3">
                                                            <div className={cn("h-8 w-8 rounded-full flex items-center justify-center font-black text-xs", (isHidden || isDashboardBlocked) ? "bg-red-100 text-red-600" : "bg-primary/10 text-primary")}>
                                                                {student.name.charAt(0)}
                                                            </div>
                                                            <div className="flex flex-col">
                                                                <span>{student.name}</span>
                                                                {isDashboardBlocked && <Badge className="bg-destructive text-[7px] h-3 w-fit font-black mt-0.5">FULL BLOCK</Badge>}
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Input 
                                                            value={individualReasons[student.id] || ''} 
                                                            onChange={(e) => handleIndividualReasonChange(student.id, e.target.value)}
                                                            placeholder={t('individualReasonPlaceholder')}
                                                            className={cn("h-9 text-xs font-medium italic", (isHidden || isDashboardBlocked) ? "bg-white" : "bg-transparent border-transparent opacity-30")}
                                                            disabled={!isHidden && !isDashboardBlocked}
                                                        />
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                        {isDashboardBlocked ? (
                                                            <Badge variant="destructive" className="font-black px-3 h-6 gap-1.5 rounded-full shadow-sm bg-slate-900">
                                                                <ShieldX className="h-3 w-3" /> FULL BLOCK
                                                            </Badge>
                                                        ) : isHidden ? (
                                                            <Badge variant="destructive" className="font-black px-3 h-6 gap-1.5 rounded-full shadow-sm">
                                                                <EyeOff className="h-3 w-3" /> {t('hidden')}
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="success" className="bg-emerald-500 font-black px-3 h-6 gap-1.5 rounded-full shadow-sm text-white">
                                                                <Eye className="h-3 w-3" /> {t('visible')}
                                                            </Badge>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                        <div className="flex justify-center">
                                                            <Checkbox 
                                                                checked={isHidden} 
                                                                onCheckedChange={() => handleToggleStudent(student.id)} 
                                                                className="h-6 w-6 border-2"
                                                            />
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                        <div className="flex justify-center">
                                                            <Checkbox 
                                                                checked={isDashboardBlocked} 
                                                                onCheckedChange={() => handleToggleDashboardBlock(student.id)} 
                                                                className="h-6 w-6 border-2 border-destructive data-[state=checked]:bg-destructive"
                                                            />
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        }) : (
                                            <TableRow><TableCell colSpan={6} className="py-20 text-center opacity-30 italic">{t('noStudents')}</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                            
                            <div className="mt-10 p-6 bg-slate-50 border-t flex flex-col sm:flex-row items-center justify-between gap-6">
                                <div className="flex items-center gap-3">
                                    <div className="bg-indigo-600 text-white h-12 w-12 rounded-2xl flex items-center justify-center shadow-lg"><Users className="h-6 w-6" /></div>
                                    <div className="text-left">
                                        <p className="text-lg font-black text-slate-800 leading-none">{localHiddenIds.size + localBlockedDashboardIds.size} Changes Detected</p>
                                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">Updates will be applied immediately</p>
                                    </div>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                                     <Button 
                                        onClick={handleSaveVisibility} 
                                        disabled={isSaving || visibilityLoading} 
                                        className="necta-button h-14 px-12 rounded-2xl font-black uppercase tracking-widest text-base shadow-2xl shadow-primary/20 w-full sm:w-auto"
                                    >
                                        {isSaving ? <Loader2 className="mr-2 h-6 w-6 animate-spin" /> : <Save className="mr-2 h-6 w-6" />}
                                        {t('saveChanges')}
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            ) : (
                <div className="flex-1 flex items-center justify-center py-40 opacity-30 necta-results-container border-4 border-dashed rounded-[3rem] bg-white">
                    <div className="text-center space-y-4">
                        <AlertCircle className="h-20 w-20 mx-auto text-primary" />
                        <p className="font-black uppercase tracking-[0.2em] text-xl text-center px-10">{t('pleaseSelectCriteria')}</p>
                    </div>
                </div>
            )}
        </div>
    </main>
  );
}
