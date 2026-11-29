'use client';

import { useState, useMemo, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useDatabase, useObject, useUserProfile, useList } from '@/firebase';
import { ref, push, update, set } from 'firebase/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { Loader2, Upload, Info, Users, BookOpenCheck, Sparkles, Check, X, Search, FileText, ListFilter } from 'lucide-react';
import type { SchoolSettings, Student, Subject } from '@/lib/types';
import * as XLSX from 'xlsx';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Logo } from '@/components/logo';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

type RegistrationFormValues = {
  year: string;
  class: string;
  stream?: string;
  names: string;
};

type ParsedStudent = {
    name: string;
    gender: 'Male' | 'Female' | '';
    phone: string;
};

const translations = {
  sw: {
    studentRegistration: 'Usajili wa Wanafunzi',
    subjectAssignment: 'Panga Masomo',
    registrationTab: 'Sajili Wanafunzi',
    assignmentTab: 'Panga Masomo',
    bulkStudentRegistration: 'Usajili wa Wanafunzi kwa Pamoja',
    bulkRegistrationDesc: 'Chagua darasa na mwaka, kisha weka orodha ya majina ya wanafunzi.',
    academicYear: 'Mwaka wa Masomo',
    selectYear: 'Chagua mwaka',
    noYearsConfigured: 'Hakuna miaka iliyosanidiwa',
    class: 'Darasa',
    selectClass: 'Chagua darasa',
    noClassesConfigured: 'Hakuna madarasa yaliyosanidiwa',
    streamOptional: 'Mkondo / Combination',
    selectStream: 'Chagua mkondo',
    noStream: 'Haina Mkondo',
    noStreamsConfigured: 'Hakuna mikondo iliyosanidiwa',
    studentNames: 'Majina ya Wanafunzi',
    studentNamesPlaceholder: 'Weka majina ya wanafunzi hapa, jina moja kwa kila mstari...',
    studentNamesDesc: 'Kila jina kwenye mstari mpya litasajiliwa kama mwanafunzi tofauti.',
    registerStudents: 'Sajili Wanafunzi',
    error: 'Hitilafu',
    pleaseSelectYear: 'Tafadhali chagua mwaka.',
    pleaseSelectClass: 'Tafadhali chagua darasa.',
    pleaseEnterNames: 'Tafadhali ingiza angalau jina moja la mwanafunzi.',
    registrationFailed: 'Usajili umeshindikana',
    profileNotLoaded: 'Imeshindikana kuwasilisha. Profaili ya mtumiaji haijapakiwa ipasavyo.',
    noNamesEntered: 'Hakuna Majina Yaliyoingizwa',
    noNamesEnteredDesc: 'Tafadhali ingiza majina ya wanafunzi, moja kwa kila mstari.',
    studentsRegistered: 'Wanafunzi Wamesajiliwa!',
    studentsRegisteredDesc: 'Wanafunzi {count} wamesajiliwa kwa mafanikio.',
    registrationFailedDesc: 'Kulikuwa na hitilafu wakati wa kuhifadhi data ya wanafunzi. Tafadhali jaribu tena.',
    duplicateStudents: 'Majina Yanajirudia',
    duplicateStudentsDesc: 'Wanafunzi wafuatao tayari wamesajiliwa katika darasa/mkondo huu: {names}. Tafadhali waondoe kwenye orodha.',
    combination: 'Combination',
    selectCombination: 'Select Combination',
    noCombinationsConfigured: 'No combinations configured',
    uploadExcel: 'Pakia kutoka Excel (Hiari)',
    excelHint: 'Bofya hapa chini kusoma maelekezo ya mfumo wa Excel.',
    uploadInstructions: 'SOMA MAELEKEZO YA KUPAKIA EXCEL HAPA',
    regStep1: '1. Safu ya kwanza (Column A): Jina kamili la mwanafunzi (mf. DAVID MALOSHA).',
    regStep2: '2. Safu ya pili (Column B): Jinsia (Tumia ME au M kwa wa kiume, KE au F kwa wa kike).',
    regStep3: '3. Safu ya tatu (Column C): Namba ya simu ya mzazi (mf. 0795237158). Hii itatumika kutuma matokeo.',
    regStep4: '4. Safu ya nne (Column D): ID ya mwanafunzi (Hiari kama unayo tayari).',
    regStep5: 'MUHIMU: Hakikisha safu ya kwanza haina kichwa cha habari (Header) kama "Jina", anza moja kwa moja na majina.',
    assignmentTitle: 'Panga Masomo ya Wanafunzi',
    assignmentDesc: 'Chagua vigezo kuona mchanganuo wa masomo kwa kila mwanafunzi. Weka TICK kwa somo analosoma, na X kwa somo asilosoma.',
    studentNameHeader: 'JINA LA MWANAFUNZI',
    pleaseSelectCriteria: 'Tafadhali chagua Mwaka, Darasa na Mkondo kuona orodha.',
    searchPlaceholder: 'Tafuta mwanafunzi...',
    sortBy: 'Panga kwa...',
    alphabetical: 'Alfabeti (A-Z)',
    femaleFirst: 'Wasichana Kwanza',
    maleFirst: 'Wavulana Kwanza',
    sortByExamNumber: 'Namba ya Mtihani (0001...)',
  },
  en: {
    studentRegistration: 'Student Registration',
    subjectAssignment: 'Subject Assignment',
    registrationTab: 'Register Students',
    assignmentTab: 'Assign Subjects',
    bulkStudentRegistration: 'Bulk Student Registration',
    bulkRegistrationDesc: 'Select the class and year, then paste the list of student names.',
    academicYear: 'Academic Year',
    selectYear: 'Select year',
    noYearsConfigured: 'No years configured',
    class: 'Class',
    selectClass: 'Select class',
    noClassesConfigured: 'No classes configured',
    streamOptional: 'Stream / Combination',
    selectStream: 'Select stream',
    noStream: 'No Stream',
    noStreamsConfigured: 'No streams configured',
    studentNames: 'Student Names',
    studentNamesPlaceholder: 'Paste student names here, one name per line...',
    studentNamesDesc: 'Each name on a new line will be registered as a separate student.',
    registerStudents: 'Register Students',
    error: 'Error',
    pleaseSelectYear: 'Please select a year.',
    pleaseSelectClass: 'Please select a class.',
    pleaseEnterNames: 'Please enter at least one student name.',
    registrationFailed: 'Registration Failed',
    profileNotLoaded: 'Could not submit. User profile not loaded correctly.',
    noNamesEntered: 'No Names Entered',
    noNamesEnteredDesc: 'Please enter student names, one per line.',
    studentsRegistered: 'Students Registered!',
    studentsRegisteredDesc: '{count} students have been successfully registered.',
    registrationFailedDesc: 'There was an error saving student data. Please try again.',
    duplicateStudents: 'Duplicate Names Found',
    duplicateStudentsDesc: 'The following students are already registered in this class/stream: {names}. Please remove them from the list.',
    combination: 'Combination',
    selectCombination: 'Select Combination',
    noCombinationsConfigured: 'No combinations configured',
    uploadExcel: 'Upload from Excel (Optional)',
    excelHint: 'Click below to read Excel formatting instructions.',
    uploadInstructions: 'READ EXCEL UPLOAD INSTRUCTIONS HERE',
    regStep1: '1. First Column (Column A): Student full name (e.g., DAVID MALOSHA).',
    regStep2: '2. Second Column (Column B): Gender (Use M or Male, F or Female).',
    regStep3: '3. Third Column (Column C): Parent phone number (e.g., 0795237158).',
    regStep4: '4. Fourth Column (Column D): Student ID (Optional).',
    regStep5: 'IMPORTANT: Ensure the first row contains student data directly, no headers.',
    assignmentTitle: 'Assign Student Subjects',
    assignmentDesc: 'Select criteria to see the subject matrix. Mark TICK for subjects the student takes, and X for those they do not.',
    studentNameHeader: 'STUDENT NAME',
    pleaseSelectCriteria: 'Please select Year, Class and Stream to see the list.',
    searchPlaceholder: 'Search student...',
    sortBy: 'Sort by...',
    alphabetical: 'Alphabetical',
    femaleFirst: 'Female First',
    maleFirst: 'Male First',
    sortByExamNumber: 'Exam Number (0001...)',
  }
};

function SubjectAssignmentTab({ settings, allStudents, profile, database, t }: { settings: SchoolSettings | null, allStudents: Student[] | null, profile: any, database: any, t: any }) {
    const [year, setYear] = useState('');
    const [className, setClassName] = useState('');
    const [stream, setStream] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortOrder, setSortOrder] = useState('alpha');

    const isALevel = settings?.educationLevel === 'A-LEVEL';

    const availableYears = useMemo(() => {
        if (!settings) return [];
        return (settings.activeYears && settings.activeYears.length > 0) 
            ? settings.activeYears.map(String).sort((a,b) => Number(b) - Number(a)) 
            : settings.years?.map(String).sort((a,b) => Number(b) - Number(a)) || [];
    }, [settings]);

    const isYearLocked = availableYears.length === 1;
    useEffect(() => { if (isYearLocked) setYear(availableYears[0]); }, [isYearLocked, availableYears]);

    const classStreams = useMemo(() => {
        if (isALevel) return settings?.combinations || [];
        if (!className || !settings) return [];
        const classSettings = settings.classSettings?.[className];
        return classSettings?.streams?.length ? classSettings.streams : (settings.streams || []);
    }, [className, settings, isALevel]);

    const classSubjects = useMemo((): string[] => {
        if (!settings || !className) return [];
        const classSpecific = settings.classSettings?.[className];
        
        let subjects: Subject[] = [];
        if (isALevel && stream !== 'all' && stream !== 'none') {
            const comboData = classSpecific?.combinationSubjects?.[stream] || settings.combinationSubjects?.[stream];
            if (comboData) {
                const names = [...(comboData.core || []), ...(comboData.nonCore || [])];
                subjects = (classSpecific?.subjects || settings.subjects || []).filter(s => {
                    const sName = typeof s === 'string' ? s : s.name;
                    return names.includes(sName);
                });
            } else {
                subjects = classSpecific?.subjects || settings.subjects || [];
            }
        } else {
            subjects = classSpecific?.subjects || settings.subjects || [];
        }

        return subjects.map(s => typeof s === 'string' ? s : s.name);
    }, [className, stream, settings, isALevel]);

    const filteredStudents = useMemo(() => {
        if (!allStudents || !year || !className) return [];
        const base = allStudents.filter(s => 
            String(s.year) === year && 
            s.class === className && 
            (stream === 'all' || s.stream === stream || (stream === 'none' && !s.stream)) &&
            (!searchTerm || s.name.toLowerCase().includes(searchTerm.toLowerCase()))
        );

        return base.sort((a, b) => {
            if (sortOrder === 'alpha') return a.name.localeCompare(b.name);
            
            if (sortOrder === 'examNumber') {
                const getNumeric = (id: string | undefined) => {
                    if (!id) return Infinity;
                    const parts = id.split('/');
                    const lastPart = parts[parts.length - 1];
                    const num = parseInt(lastPart);
                    return isNaN(num) ? Infinity : num;
                };
                const valA = getNumeric(a.examId);
                const valB = getNumeric(b.examId);
                if (valA !== valB) return valA - valB;
                return (a.examId || '').localeCompare(b.examId || '');
            }

            const getRank = (g: any) => sortOrder === 'femaleFirst' ? (g==='Female'?1:g==='Male'?2:3) : (g==='Male'?1:g==='Female'?2:3);
            const rA = getRank(a.gender), rB = getRank(b.gender);
            return rA !== rB ? rA - rB : a.name.localeCompare(b.name);
        });
    }, [allStudents, year, className, stream, searchTerm, sortOrder]);

    const handleToggleSubject = async (studentId: string, subjectName: string, currentState: boolean) => {
        if (!database || !profile?.schoolId) return;
        const newState = !currentState;
        try {
            const studentPath = `schools/${profile.schoolId}/students/${studentId}/assignedSubjects/${subjectName.replace(/[.#$\[\]]/g, '_')}`;
            await set(ref(database, studentPath), newState);
        } catch (e) {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to update subject.' });
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500 pb-20">
            <div className="necta-results-container p-6 bg-white shadow-xl border-2 border-primary/10 rounded-3xl mb-6 no-print">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <Select value={year} onValueChange={setYear} disabled={isYearLocked}>
                        <SelectTrigger className="necta-input h-11"><SelectValue placeholder={t('academicYear')} /></SelectTrigger>
                        <SelectContent>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                    </Select>
                    <Select value={className} onValueChange={c => { setClassName(c); setStream('all'); }} disabled={!year}>
                        <SelectTrigger className="necta-input h-11"><SelectValue placeholder={t('class')} /></SelectTrigger>
                        <SelectContent>{settings?.classes?.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                    <Select value={stream} onValueChange={setStream} disabled={!className}>
                        <SelectTrigger className="necta-input"><SelectValue placeholder={isALevel ? t('combination') : t('streamOptional')} /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{isALevel ? t('allCombinations') : t('allStreams')}</SelectItem>
                            {!isALevel && <SelectItem value="none">{t('noStream')}</SelectItem>}
                            {classStreams?.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Select value={sortOrder} onValueChange={setSortOrder} disabled={!className}>
                        <SelectTrigger className="necta-input h-11">
                            <ListFilter className="mr-2 h-4 w-4 opacity-50" />
                            <SelectValue placeholder={t('sortBy')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="alpha">{t('alphabetical')}</SelectItem>
                            <SelectItem value="examNumber">{t('sortByExamNumber')}</SelectItem>
                            <SelectItem value="femaleFirst">{t('femaleFirst')}</SelectItem>
                            <SelectItem value="maleFirst">{t('maleFirst')}</SelectItem>
                        </SelectContent>
                    </Select>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder={t('searchPlaceholder')} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="necta-input pl-10 h-11" disabled={!className} />
                    </div>
                </div>
            </div>

            {year && className ? (
                <div className="space-y-4">
                    <div className="flex items-center justify-between px-2 no-print">
                        <div>
                            <h3 className="text-xl font-black uppercase tracking-tight text-slate-800">{t('assignmentTitle')}</h3>
                            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{t('assignmentDesc')}</p>
                        </div>
                        <Badge variant="outline" className="font-black h-8 px-4 border-primary/30 bg-primary/5 text-primary">{filteredStudents.length} WANAFUNZI</Badge>
                    </div>

                    <Card className="necta-results-container p-0 bg-white shadow-2xl border-2 border-primary/5 rounded-[2.5rem] overflow-hidden">
                        <div className="w-full overflow-x-auto">
                            <Table className="necta-table mt-0 font-sans min-w-full border-collapse">
                                <TableHeader>
                                    <TableRow className="bg-slate-900 hover:bg-slate-900 border-none">
                                        <TableHead className="w-[40px] min-w-[40px] font-black text-center text-white sticky left-0 bg-slate-900 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.3)]">#</TableHead>
                                        <TableHead className="w-[180px] min-w-[180px] font-black text-left text-white sticky left-[40px] bg-slate-900 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.3)]">{t('studentNameHeader')}</TableHead>
                                        {classSubjects.map(sub => (
                                            <TableHead key={sub} className="min-w-[140px] font-black text-center text-white uppercase text-[10px] px-4 py-5 border-l border-white/10">
                                                {sub}
                                            </TableHead>
                                        ))}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredStudents.map((student, idx) => (
                                        <TableRow key={student.id} className="hover:bg-muted/10 transition-colors group">
                                            <TableCell className="text-center font-bold opacity-30 sticky left-0 bg-white z-10 group-hover:bg-muted/10 shadow-[2px_0_5px_rgba(0,0,0,0.05)] border-r">
                                                {idx + 1}
                                            </TableCell>
                                            <TableCell className="sticky left-[40px] bg-white z-10 border-r group-hover:bg-muted/10 shadow-[2px_0_5px_rgba(0,0,0,0.05)] truncate max-w-[180px]">
                                                <div className="flex flex-col text-left">
                                                    <span className="font-black text-[10px] uppercase text-slate-800 truncate">{student.name}</span>
                                                    {student.examId && (
                                                        <span className="text-[8px] font-mono font-black text-primary mt-0.5 tracking-tighter">
                                                            {student.examId}
                                                        </span>
                                                    )}
                                                </div>
                                            </TableCell>
                                            {classSubjects.map(subName => {
                                                const sanitizedSub = subName.replace(/[.#$\[\]]/g, '_');
                                                const isAssigned = student.assignedSubjects?.[sanitizedSub] ?? true;
                                                return (
                                                    <TableCell key={subName} className="p-0 border-l">
                                                        <Button 
                                                            variant="ghost" 
                                                            className={cn(
                                                                "w-full h-12 rounded-none transition-all",
                                                                isAssigned ? "text-emerald-500 hover:bg-emerald-50" : "text-red-400 hover:bg-red-50"
                                                            )}
                                                            onClick={() => handleToggleSubject(student.id, subName, isAssigned)}
                                                        >
                                                            {isAssigned ? <Check className="h-6 w-6" strokeWidth={4} /> : <X className="h-6 w-6" strokeWidth={4} />}
                                                        </Button>
                                                    </TableCell>
                                                );
                                            })}
                                        </TableRow>
                                    ))}
                                    {filteredStudents.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={classSubjects.length + 2} className="h-40 text-center opacity-30 italic font-bold uppercase">{t('noStudents')}</TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </Card>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-40 opacity-30 necta-results-container border-4 border-dashed rounded-[3rem] bg-white">
                    <Info className="h-16 w-16 mb-4 text-primary" />
                    <p className="font-black uppercase tracking-widest text-lg text-center px-10">{t('pleaseSelectCriteria')}</p>
                </div>
            )}
        </div>
    );
}

export default function StudentRegistrationPage() {
  const database = useDatabase();
  const { profile, loading: profileLoading } = useUserProfile();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [parsedExcelStudents, setParsedExcelStudents] = useState<ParsedStudent[]>([]);

  const settingsRef = useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null),
    [database, profile]
  );
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);
  
  const studentsQuery = useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/students`) : null),
    [database, profile]
  );
  const { data: allStudents, loading: studentsLoading } = useList<Student>(studentsQuery);

  const lang = useMemo(() => (settings?.educationLevel === 'Primary' ? (settings.language || 'sw') : 'en'), [settings]);
  const t = (key: string) => {
    const keyTyped = key as keyof typeof translations.sw;
    return translations[lang as 'sw' | 'en'][keyTyped] || translations.en[keyTyped] || key;
  };

  const form = useForm<RegistrationFormValues>({
    defaultValues: {
      year: '',
      class: '',
      stream: '',
      names: '',
    },
  });
  
  const availableYears = useMemo(() => {
    if (!settings) return [];
    if (settings.activeYears && settings.activeYears.length > 0) {
        return settings.activeYears.map(String).sort((a,b) => Number(b) - Number(a));
    }
    return settings.years?.map(String).sort((a,b) => Number(b) - Number(a)) || [];
  }, [settings]);

  const isYearLocked = availableYears.length === 1;
  useEffect(() => { if (isYearLocked) form.setValue('year', availableYears[0]); }, [isYearLocked, availableYears, form]);

  const watchedClass = form.watch('class');
  const classStreams = useMemo(() => {
    const isALevel = settings?.educationLevel === 'A-LEVEL';
    if (isALevel) return settings?.combinations || [];
    if (!watchedClass || !settings) return settings?.streams || [];
    const classSettings = settings.classSettings?.[watchedClass];
    return classSettings?.streams?.length ? classSettings.streams : (settings.streams || []);
  }, [watchedClass, settings]);

  const mapGender = (val: any): 'Male' | 'Female' | '' => {
    const s = String(val || '').toLowerCase().trim();
    if (['m', 'me', 'male', 'mwanaume', 'mvulana'].includes(s)) return 'Male';
    if (['f', 'ke', 'female', 'mwanamke', 'msichana'].includes(s)) return 'Female';
    return '';
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
        try {
            const bstr = evt.target?.result;
            const wb = XLSX.read(bstr, { type: 'binary' });
            const ws = wb.Sheets[wb.SheetNames[0]];
            const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
            const parsed: ParsedStudent[] = data.map(row => ({ name: String(row[0] || '').trim(), gender: mapGender(row[1]), phone: String(row[2] || '').trim() })).filter(s => s.name.length > 1 && !['name', 'jina', 'student name'].includes(s.name.toLowerCase()));
            setParsedExcelStudents(parsed);
            form.setValue('names', parsed.map(p => p.name).join('\n'));
            toast({ title: 'Excel Processed', description: `${parsed.length} students loaded.` });
        } catch (err) { toast({ variant: 'destructive', title: 'Error Processing File' }); }
    };
    reader.readAsBinaryString(file);
  };

  const onSubmit = async (data: RegistrationFormValues) => {
    if (!database || !profile?.schoolId) return;
    setIsSubmitting(true);
    const studentNames = data.names.split('\n').map(name => name.trim()).filter(name => name.length > 0);
    if (studentNames.length === 0) { setIsSubmitting(false); return; }
    
    const updates: { [key: string]: any } = {};
    const timestamp = Date.now();
    studentNames.forEach((name) => {
        const newStudentKey = push(ref(database, `schools/${profile.schoolId}/students`)).key;
        if (newStudentKey) {
            const serialNumber = Math.random().toString(36).substring(2, 8).toUpperCase();
            const excelDetail = parsedExcelStudents.find(p => p.name === name);
            updates[`/schools/${profile.schoolId}/students/${newStudentKey}`] = { name, class: data.class, stream: data.stream === 'none' ? '' : data.stream || '', year: Number(data.year), serialNumber, gender: excelDetail?.gender || '', phone: excelDetail?.phone || '', createdAt: timestamp };
            updates[`/serialNumberIndex/${serialNumber}`] = { schoolId: profile.schoolId, studentId: newStudentKey };
        }
    });

    try {
      await update(ref(database), updates);
      toast({ title: t('studentsRegistered'), description: t('studentsRegisteredDesc').replace('{count}', String(studentNames.length)) });
      form.reset({ ...form.getValues(), names: '' });
      setParsedExcelStudents([]);
    } catch (error) { toast({ variant: 'destructive', title: t('registrationFailed') }); } finally { setIsSubmitting(false); }
  };

  if (profileLoading || settingsLoading || studentsLoading) return <main className="flex flex-1 items-center justify-center"><div className="animate-pulse-bright"><Logo showText={false} /></div></main>;

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <h1 className="text-2xl font-bold md:text-3xl font-headline uppercase">{t('studentRegistration')}</h1>
      <Tabs defaultValue="registration" className="w-full mt-4">
        <TabsList className="grid w-full grid-cols-2 h-14 bg-muted/20 p-1 mb-8 rounded-2xl">
          <TabsTrigger value="registration" className="h-full font-black text-xs uppercase gap-2"><Users className="h-4 w-4" /> {t('registrationTab')}</TabsTrigger>
          <TabsTrigger value="subject-assignment" className="h-full font-black text-xs uppercase gap-2"><BookOpenCheck className="h-4 w-4" /> {t('assignmentTab')}</TabsTrigger>
        </TabsList>

        <TabsContent value="registration" className="animate-in fade-in slide-in-from-left-4">
           <div className="w-full necta-results-container bg-transparent p-0">
              <h2 className="necta-header text-lg sm:text-xl">{t('bulkStudentRegistration')}</h2>
              <p className="text-center text-xs mt-2 mb-6">{t('bulkRegistrationDesc')}</p>
              <Card className="mb-6 border-dashed border-primary bg-primary/5 p-4 rounded-[2rem] shadow-sm">
                  <div className="flex flex-col gap-4">
                      <Accordion type="single" collapsible className="w-full"><AccordionItem value="instructions" className="border-none"><AccordionTrigger className="hover:no-underline py-0"><div className="flex items-center gap-2 text-primary font-black uppercase text-xs md:text-sm"><Info className="h-5 w-5" /> {t('uploadInstructions')}</div></AccordionTrigger><AccordionContent className="pt-4 space-y-2 text-sm text-blue-900 font-medium leading-relaxed"><p>{t('regStep1')}</p><p>{t('regStep2')}</p><p>{t('regStep3')}</p><p>{t('regStep4')}</p><p className="font-black text-red-700 pt-2 border-t border-red-200 mt-2">{t('regStep5')}</p></AccordionContent></AccordionItem></Accordion>
                      <Label className="flex items-center gap-3 cursor-pointer p-4 bg-white rounded-2xl border-2 border-dashed border-primary/20 hover:border-primary/50 transition-all text-primary font-black uppercase text-xs"><div className="p-2 bg-primary/10 rounded-xl"><Upload className="h-5 w-5" /></div><span>{t('uploadExcel')}</span><input type="file" accept=".xlsx, .xls, .csv" className="hidden" onChange={handleExcelUpload} /></Label>
                  </div>
              </Card>
              <Card className="bg-white shadow-xl rounded-[2.5rem] p-8 border-2 border-primary/5"><Form {...form}><form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8"><div className="grid grid-cols-1 md:grid-cols-3 gap-6"><FormField control={form.control} name="year" render={({ field }) => (<FormItem><FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-500">{t('academicYear')}</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={isYearLocked}><FormControl><SelectTrigger className="necta-input h-11"><SelectValue placeholder={t('selectYear')} /></SelectTrigger></FormControl><SelectContent>{availableYears.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} /><FormField control={form.control} name="class" render={({ field }) => (<FormItem><FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-500">{t('class')}</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger className="necta-input h-11"><SelectValue placeholder={t('selectClass')} /></SelectTrigger></FormControl><SelectContent>{settings?.classes?.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} /><FormField control={form.control} name="stream" render={({ field }) => (<FormItem><FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-500">{t('streamOptional')}</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger className="necta-input h-11"><SelectValue placeholder={t('selectStream')} /></SelectTrigger></FormControl><SelectContent><SelectItem value="none">{t('noStream')}</SelectItem>{classStreams?.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} /></div><FormField control={form.control} name="names" render={({ field }) => (<FormItem><FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-500">{t('studentNames')}</FormLabel><FormControl><Textarea placeholder={t('studentNamesPlaceholder')} className="min-h-[250px] necta-input rounded-2xl bg-slate-50/50 p-4 font-bold uppercase text-sm border-2" {...field}/></FormControl><FormMessage /></FormItem>)} /><Button type="submit" disabled={isSubmitting} className="w-full h-14 necta-button rounded-2xl font-black uppercase text-base shadow-xl">{isSubmitting ? <Loader2 className="mr-2 h-6 w-6 animate-spin" /> : <Users className="mr-2 h-6 w-6" />}{t('registerStudents')}</Button></form></Form></Card>
            </div>
        </TabsContent>

        <TabsContent value="subject-assignment" className="animate-in fade-in slide-in-from-right-4 duration-500">
            <SubjectAssignmentTab settings={settings} allStudents={allStudents} profile={profile} database={database} t={t} />
        </TabsContent>
      </Tabs>
    </main>
  );
}
