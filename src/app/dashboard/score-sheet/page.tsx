'use client';

import { useState, useMemo, useEffect } from 'react';
import { useDatabase, useObject, useList, useUserProfile } from '@/firebase';
import { ref } from 'firebase/database';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Printer, FileSpreadsheet, Loader2, Info, FileDown, Download, BookOpen, LayoutGrid, ArrowLeft, CheckCircle2, LayoutPanelTop, ListFilter, CheckSquare, Square, Merge, Hash } from 'lucide-react';
import type { SchoolSettings, Student, Subject, TeacherProfile } from '@/lib/types';
import { Logo } from '@/components/logo';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import * as XLSX from 'xlsx';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import Image from 'next/image';

const translations = {
  sw: {
    scoreSheet: 'Score Sheet',
    generateScoreSheet: 'Tengeneza Score Sheet',
    scoreSheetDesc: 'Chagua vigezo ili kupata karatasi ya kujaza alama (Score Sheet) kwa ajili ya mwalimu wa somo.',
    selectYear: 'Chagua Mwaka',
    selectClass: 'Chagua Darasa',
    selectStream: 'Chagua Mkondo',
    allStreams: 'Mikondo Yote',
    noStream: 'Haina Mkondo',
    selectExam: 'Chagua Mtihani',
    selectSubject: 'Chagua Somo',
    allSubjects: 'Masomo Yote (All Subjects)',
    printScoreSheet: 'Chapisha Score Sheet',
    exportExcel: 'Excel (XLSX)',
    studentName: 'Jina la Mwanafunzi',
    sex: 'Sex',
    score: 'Score',
    grade: 'Grade',
    signature: 'Sahihi',
    noStudents: 'Hakuna wanafunzi waliopatikana kwa vigezo hivi.',
    pleaseSelect: 'Tafadhali chagua vigezo vyote kwanza.',
    schoolName: 'Jina la Shule',
    combination: 'Combination',
    allCombinations: 'Combination Zote',
    changeSubject: 'Badili Somo',
    selectSubjectCard: 'Gusa Somo Husika Kutoa Score Sheet',
    examNumberHeader: 'Namba ya Mtihani',
    sortBy: 'Panga kwa...',
    alphabetical: 'Alfabeti (A-Z)',
    femaleFirst: 'Wasichana Kwanza',
    maleFirst: 'Wavulana Kwanza',
    sortByExamNumber: 'Namba ya Mtihani (0001...)',
    mergeCombinations: 'Unganisha Mikondo Maalum',
    mergeDesc: 'Weka TICK kwenye michepuo/mikondo unayotaka kuunganisha kwa ajili ya somo hili.',
    selectAll: 'Zote',
    streamLabel: 'Mkondo',
    combo: 'COMB',
    nationalEmblem: 'https://i.imgur.com/LMlW8DE.png',
    schoolResultsPrintHeader: '{examType} - {year}',
    streamOptional: 'Mkondo (Hiari)',
  },
  en: {
    scoreSheet: 'Score Sheet',
    generateScoreSheet: 'Generate Score Sheet',
    scoreSheetDesc: 'Select criteria to generate a blank score sheet for manual mark recording.',
    selectYear: 'Select Year',
    selectClass: 'Select Class',
    selectStream: 'Select Stream',
    allStreams: 'All Streams',
    noStream: 'No Stream',
    selectExam: 'Select Exam',
    selectSubject: 'Select Subject',
    allSubjects: 'All Subjects',
    printScoreSheet: 'Print Score Sheet',
    exportExcel: 'Excel (XLSX)',
    studentName: 'Student Name',
    sex: 'Sex',
    score: 'Score',
    grade: 'Grade',
    signature: 'Signature',
    noStudents: 'No students found for the selected criteria.',
    pleaseSelect: 'Please select all criteria first.',
    schoolName: 'School Name',
    combination: 'Combination',
    allCombinations: 'All Combinations',
    changeSubject: 'Change Subject',
    selectSubjectCard: 'Click on a Subject to Generate Sheet',
    examNumberHeader: 'Exam Number',
    sortBy: 'Sort by...',
    alphabetical: 'Alphabetical',
    femaleFirst: 'Female First',
    maleFirst: 'Male First',
    sortByExamNumber: 'Exam Number (0001...)',
    mergeCombinations: 'Merge Specific Streams',
    mergeDesc: 'Tick the streams/combinations you want to pool together for this common subject.',
    selectAll: 'Select All',
    streamLabel: 'Stream',
    combo: 'COMB',
    nationalEmblem: 'https://i.imgur.com/LMlW8DE.png',
    schoolResultsPrintHeader: '{examType} - {year}',
    streamOptional: 'Stream (Optional)',
  }
};

export default function ScoreSheetPage() {
  const database = useDatabase();
  const { user, profile, loading: profileLoading } = useUserProfile();

  const [year, setYear] = useState('');
  const [className, setClassName] = useState('');
  const [stream, setStream] = useState('all');
  const [examType, setExamType] = useState('');
  const [subject, setSubject] = useState('');
  const [sortOrder, setSortOrder] = useState('alpha');
  const [isExporting, setIsExporting] = useState(false);
  
  const [selectedMergeStreams, setSelectedMergeStreams] = useState<string[]>([]);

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

  const loading = profileLoading || settingsLoading || studentsLoading;

  const level = useMemo(() => settings?.educationLevel?.trim().toUpperCase() || '', [settings]);
  const isALevel = level === 'A-LEVEL';

  const lang = useMemo(() => {
    if (level === 'PRIMARY') {
      return settings?.language || 'sw';
    }
    return 'en';
  }, [settings, level]);

  const t = (key: string) => {
    const keyTyped = key as keyof typeof translations.sw;
    return translations[lang as 'sw' | 'en'][keyTyped] || translations.en[keyTyped] || key;
  };

  const availableYears = useMemo(() => {
    if (!settings) return [];
    if (settings.activeYears && settings.activeYears.length > 0) {
        return settings.activeYears.map(String).sort((a,b) => Number(b) - Number(a));
    }
    return (settings.years || []).map(String).sort((a,b) => Number(b) - Number(a));
  }, [settings]);

  const availableClasses = useMemo(() => {
      let classes: string[] = [];
      const teacherAssignments = profile?.role === 'teacher' ? (profile as TeacherProfile).assignments : null;
      if (teacherAssignments) {
          classes = Object.keys(teacherAssignments).sort((a, b) => a.localeCompare(b));
      } else {
          classes = settings?.classes || [];
      }
      return classes;
  }, [settings, profile]);

  const classStreams = useMemo(() => {
    if (!className || !settings) return [];
    let list: string[] = [];
    if (isALevel) {
        list = settings.combinations || [];
    } else {
        const classSettings = settings.classSettings?.[className];
        list = classSettings?.streams?.length ? classSettings.streams : (settings.streams || []);
    }
    return Array.from(new Set([...list, 'none']));
  }, [className, settings, isALevel]);

  useEffect(() => {
    if (classStreams.length > 0) {
        setSelectedMergeStreams(classStreams);
    } else {
        setSelectedMergeStreams([]);
    }
  }, [classStreams]);

  const availableExams = useMemo(() => {
      if (!settings) return [];
      const classSpecific = settings.classSettings?.[className];
      const exams = (classSpecific?.examTypes && classSpecific.examTypes.length > 0) ? classSpecific.examTypes : (settings.examTypes || []);
      const classHidden = classSpecific?.hiddenExams || [];
      const schoolHidden = settings.hiddenExams || [];
      return exams.filter(e => !classHidden.includes(e) && !schoolHidden.includes(e));
  }, [settings, className]);

  const combinationSubjects = useMemo(() => {
      if (!isALevel || !className || !settings || stream === 'all' || stream === 'none') return null;
      return settings.classSettings?.[className]?.combinationSubjects?.[stream] || settings.combinationSubjects?.[stream];
  }, [isALevel, className, settings, stream]);

  const availableSubjects = useMemo(() => {
    if (!settings || !className) return [];
    const classSpecific = settings.classSettings?.[className];
    const subjectsToUse = (classSpecific?.subjects && classSpecific.subjects.length > 0) 
        ? classSpecific.subjects 
        : (settings.subjects || []);

    let allMasterSubjects = subjectsToUse.map(s => typeof s === 'string' ? { name: s } : s);

    if (isALevel && stream !== 'all' && stream !== 'none' && combinationSubjects) {
        const relevantNames = new Set([...(combinationSubjects.core || []), ...(combinationSubjects.nonCore || [])]);
        return allMasterSubjects
            .filter(s => relevantNames.has(s.name))
            .map(s => s.name);
    }
    
    return allMasterSubjects.map(s => s.name);
  }, [settings, className, isALevel, stream, combinationSubjects]);

  const filteredStudents = useMemo(() => {
    if (!allStudents || !year || !className) return [];
    
    let base = allStudents.filter(s => 
      String(s.year) === year && 
      s.class === className
    );

    if (subject && subject !== 'all') {
        base = base.filter(s => {
            const sStream = s.stream || 'none';
            return selectedMergeStreams.includes(sStream);
        });
        
        const sanitizedSub = subject.replace(/[.#$\[\]]/g, '_');
        base = base.filter(s => s.assignedSubjects?.[sanitizedSub] ?? true);
    } else {
        if (stream !== 'all') {
            base = base.filter(s => {
                if (stream === 'none') return !s.stream;
                return s.stream === stream;
            });
        }
    }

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

        const genderRank = (gender: string | undefined) => {
            if (sortOrder === 'femaleFirst') {
                if (gender === 'Female') return 1;
                if (gender === 'Male') return 2;
                return 3;
            } else {
                if (gender === 'Male') return 1;
                if (gender === 'Female') return 2;
                return 3;
            }
        };

        const rankA = genderRank(a.gender);
        const rankB = genderRank(b.gender);

        if (rankA !== rankB) return rankA - rankB;
        return a.name.localeCompare(b.name);
    });
  }, [allStudents, year, className, stream, subject, sortOrder, selectedMergeStreams]);

  const handleExportExcel = () => {
    if (!filteredStudents.length || !subject) return;
    setIsExporting(true);

    try {
        let excelData = [];
        const fileName = `Score_Sheet_${className}_${examType}_${year}`;

        if (subject === 'all') {
            excelData = filteredStudents.map((s, idx) => {
                const row: any = {
                    [t('examNumberHeader')]: s.examId || '-',
                    [t('studentName')]: s.name,
                    [t('sex')]: s.gender?.charAt(0) || '-'
                };
                availableSubjects.forEach(sub => {
                    row[sub.toUpperCase()] = ''; 
                });
                return row;
            });
        } else {
            excelData = filteredStudents.map((s, idx) => ({
                [t('examNumberHeader')]: s.examId || '-',
                [t('studentName')]: s.name,
                [t('sex')]: s.gender?.charAt(0) || '-',
                [t('score')]: '',
                [t('grade')]: '',
                [t('signature')]: ''
            }));
        }

        const worksheet = XLSX.utils.json_to_sheet(excelData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Score Sheet");
        XLSX.writeFile(workbook, `${fileName}${subject === 'all' ? '_ALL' : `_${subject}`}.xlsx`);
        toast({ title: t('success'), description: 'Excel imepakuliwa.', variant: 'success' });
    } catch (err) {
        toast({ variant: 'destructive', title: t('error'), description: 'Imeshindikana kutengeneza Excel.' });
    } finally {
        setIsExporting(false);
    }
  };

  const handleToggleMergeStream = (s: string) => {
      setSelectedMergeStreams(prev => {
          if (prev.includes(s)) return prev.filter(item => item !== s);
          return [...prev, s];
      });
  };

  const handleSelectAllMerge = () => {
      if (selectedMergeStreams.length === classStreams.length) {
          setSelectedMergeStreams([]);
      } else {
          setSelectedMergeStreams(classStreams);
      }
  };

  const isYearLocked = availableYears.length === 1;
  useEffect(() => { if (isYearLocked) setYear(availableYears[0]); }, [isYearLocked, availableYears]);

  const showSheet = year && className && examType && subject;
  const showCards = year && className && examType && !subject;
  const logoUrl = settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg';

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <div className="w-full max-w-7xl mx-auto space-y-6">
        <div className="no-print flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground uppercase">
            {t('scoreSheet')}
          </h1>
          {subject && (
              <Button variant="outline" className="bg-yellow-400 hover:bg-yellow-500 text-black border-yellow-600 font-bold h-11 px-6 rounded-full shadow-lg transition-all" onClick={() => setSubject('')}>
                  <ArrowLeft className="mr-2 h-4 w-4" /> {t('changeSubject')}
              </Button>
          )}
        </div>

        <Card className="necta-results-container p-4 no-print border-2 border-primary/10 bg-white/50 backdrop-blur-sm shadow-xl rounded-[2.5rem]">
          <h2 className="necta-header text-base sm:text-lg">{t('generateScoreSheet')}</h2>
          <p className="text-center text-xs mt-2 mb-6">{t('scoreSheetDesc')}</p>
          
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <Select value={year} onValueChange={v => { setYear(v); setSubject(''); }} disabled={isYearLocked}>
                  <SelectTrigger className="necta-input h-11"><SelectValue placeholder={t('selectYear')} /></SelectTrigger>
                  <SelectContent>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={className} onValueChange={c => { setClassName(c); setStream('all'); setSubject(''); }} disabled={!year}>
                  <SelectTrigger className="necta-input h-11"><SelectValue placeholder={t('selectClass')} /></SelectTrigger>
                  <SelectContent>{availableClasses.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={stream} onValueChange={v => { setStream(v); setSubject(''); }} disabled={!className}>
                  <SelectTrigger className="necta-input h-11">
                    <SelectValue placeholder={isALevel ? t('combination') : t('streamOptional')} />
                  </SelectTrigger>
                  <SelectContent>
                      <SelectItem value="all">{isALevel ? t('allCombinations') : t('allStreams')}</SelectItem>
                      {!isALevel && <SelectItem value="none">{t('noStream')}</SelectItem>}
                      {classStreams?.filter(s => s !== 'none').map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
              </Select>
              <Select value={examType} onValueChange={v => { setExamType(v); setSubject(''); }} disabled={!className}>
                  <SelectTrigger className="necta-input h-11"><SelectValue placeholder={t('selectExam')} /></SelectTrigger>
                  <SelectContent>{availableExams.map(et => <SelectItem key={et} value={et}>{et}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={sortOrder} onValueChange={setSortOrder}>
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
          </div>

          {showSheet && (
              <div className="mt-6 flex flex-wrap justify-center gap-4 border-t border-dashed border-primary/20 pt-6 animate-in slide-in-from-top-2">
                  <Button className="necta-button h-12 px-10 rounded-full font-black shadow-xl transition-all hover:scale-105" onClick={() => window.print()}>
                      <Printer className="mr-2 h-5 w-5" /> {t('printScoreSheet')}
                  </Button>
                  <Button variant="outline" className="h-12 px-10 rounded-full font-black shadow-xl border-green-600 text-green-700 hover:bg-green-50 transition-all hover:scale-105" onClick={handleExportExcel} disabled={isExporting}>
                      {isExporting ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <FileSpreadsheet className="mr-2 h-5 w-5" />} {t('exportExcel')}
                  </Button>
              </div>
          )}
        </Card>

        {showCards && (
            <div className="space-y-6 animate-in fade-in duration-500 no-print">
                <div className="flex items-center gap-3 border-b-2 border-primary/20 pb-2">
                    <LayoutGrid className="h-6 w-6 text-primary" />
                    <h3 className="font-black uppercase tracking-tight text-slate-800">{t('selectSubjectCard')}</h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    <Card 
                        className="p-6 cursor-pointer bg-slate-900 text-white hover:scale-[1.03] transition-all shadow-xl border-none flex flex-col items-center justify-center text-center gap-2 group rounded-3xl"
                        onClick={() => setSubject('all')}
                    >
                        <LayoutPanelTop className="h-8 w-8 group-hover:rotate-12 transition-transform text-primary" />
                        <span className="font-black text-xs uppercase tracking-widest">{t('allSubjects')}</span>
                    </Card>

                    {availableSubjects.map((sName) => (
                        <Card 
                            key={sName}
                            className="p-6 cursor-pointer bg-white hover:bg-primary/5 hover:border-primary/40 transition-all border-2 border-primary/10 flex flex-col items-center justify-center text-center gap-2 shadow-sm group rounded-3xl"
                            onClick={() => setSubject(sName)}
                        >
                            <BookOpen className="h-6 w-6 text-primary/60 group-hover:scale-110 transition-transform" />
                            <span className="font-bold text-xs uppercase text-slate-700">{sName}</span>
                        </Card>
                    ))}
                </div>
            </div>
        )}

        {showSheet && (
            <div className="space-y-8 animate-in fade-in duration-500">
                {classStreams.length > 1 && subject !== 'all' && (
                    <Card className="border-2 border-indigo-600 bg-indigo-50/50 rounded-[2.5rem] overflow-hidden shadow-xl p-0 no-print">
                        <div className="bg-indigo-600 p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-white">
                            <div className="flex items-center gap-3">
                                <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                                    <Merge className="h-6 w-6 text-white" />
                                </div>
                                <div>
                                    <h3 className="font-black text-lg uppercase tracking-tight">{t('mergeCombinations')}</h3>
                                    <p className="text-[10px] font-bold text-indigo-100 uppercase tracking-widest opacity-80">{t('mergeDesc')}</p>
                                </div>
                            </div>
                            <Button variant="outline" size="sm" onClick={handleSelectAllMerge} className="bg-white/10 text-white border-white/30 hover:bg-white hover:text-indigo-900 rounded-full h-9 px-6 font-black uppercase text-[10px]">
                                {selectedMergeStreams.length === classStreams.length ? <Square className="mr-2 h-3.5 w-3.5" /> : <CheckSquare className="mr-2 h-3.5 w-3.5" />}
                                {t('selectAll')}
                            </Button>
                        </div>
                        <CardContent className="p-8">
                            <div className="flex flex-wrap items-center justify-center gap-4">
                                {classStreams.map(s => (
                                    <div 
                                        key={s} 
                                        onClick={() => handleToggleMergeStream(s)}
                                        className={cn(
                                            "px-6 py-3 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-3 select-none",
                                            selectedMergeStreams.includes(s) 
                                                ? "bg-indigo-600 border-indigo-700 text-white shadow-lg scale-105" 
                                                : "bg-white border-slate-200 text-slate-400 hover:border-indigo-300"
                                        )}
                                    >
                                        {selectedMergeStreams.includes(s) ? <CheckCircle2 className="h-5 w-5" /> : <div className="h-5 w-5 rounded-full border-2 border-current"></div>}
                                        <span className="font-black uppercase tracking-widest">{s === 'none' ? t('noStream') : s}</span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                <div id="score-sheet-printable-container" className="space-y-12 animate-in slide-in-from-bottom-4 duration-700">
                    {(subject === 'all' ? availableSubjects : [subject]).map((subName, sIdx) => (
                        <div key={subName} className={cn("bg-white p-2 sm:p-10 rounded text-black relative", sIdx > 0 ? "print-only-page-break" : "")}>
                            <div className="hidden print-only w-full mb-8 border-b-4 border-double border-black pb-4 bg-white">
                                <div className="flex items-center justify-between w-full bg-white">
                                    <div className="w-24 h-24 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden bg-white">
                                        <img src={t('nationalEmblem')} alt="Nation" className="w-full h-full object-contain p-2" crossOrigin="anonymous" />
                                    </div>
                                    <div className="flex-1 text-center px-4 flex flex-col gap-1 bg-white">
                                        <h1 className="text-[14pt] font-black uppercase leading-tight tracking-tight text-black">THE UNITED REPUBLIC OF TANZANIA</h1>
                                        <h3 className="text-[18pt] font-black uppercase leading-tight text-[#4a148c] mt-1">{profile?.schoolName?.toUpperCase()}</h3>
                                        <div className="flex justify-center my-1 bg-white">
                                            <div className="border border-black px-8 py-1 inline-block bg-white">
                                                <h2 className="text-[12pt] font-black uppercase leading-tight text-black">
                                                    SCORE SHEET: {subName.toUpperCase()}
                                                </h2>
                                            </div>
                                        </div>
                                        <p className="text-[11pt] font-bold uppercase leading-tight text-black">
                                            {examType.toUpperCase()} - {year}
                                        </p>
                                        <p className="text-[10pt] font-bold uppercase leading-tight text-black mt-1">
                                            CLASS: {className.toUpperCase()} 
                                            {subject !== 'all' 
                                                ? ` (${selectedMergeStreams.sort().map(s => s === 'none' ? 'No Stream' : s).join(', ')})`
                                                : (stream === 'all' ? ' (ALL STREAMS)' : (stream !== 'none' ? ` (${stream.toUpperCase()})` : ''))
                                            }
                                        </p>
                                    </div>
                                    <div className="w-24 h-24 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden bg-white">
                                        <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" crossOrigin="anonymous" />
                                    </div>
                                </div>
                            </div>

                            {filteredStudents.length > 0 ? (
                                <Table className="necta-table font-serif mt-0 border-2 border-black text-black">
                                    <TableHeader>
                                        <TableRow className="bg-slate-100 border-black">
                                            <TableHead className="w-[120px] font-black border-black border text-black text-center uppercase">{t('examNumberHeader')}</TableHead>
                                            <TableHead className="font-black border-black border text-black text-left uppercase">{t('studentName')}</TableHead>
                                            <TableHead className="w-[60px] font-black border-black border text-black text-center uppercase">{t('sex')}</TableHead>
                                            {subject !== 'all' && <TableHead className="w-[80px] font-black border-black border text-black text-center uppercase">{isALevel ? t('combo') : t('streamLabel')}</TableHead>}
                                            <TableHead className="w-[100px] font-black border-black border text-black text-center uppercase">{t('score')}</TableHead>
                                            <TableHead className="w-[80px] font-black border-black border text-black text-center uppercase">{t('grade')}</TableHead>
                                            <TableHead className="w-[150px] font-black border-black border text-black text-left uppercase">{t('signature')}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredStudents.map((s, idx) => (
                                            <TableRow key={idx} className="border-black">
                                                <TableCell className="border-black border font-mono text-[10pt] text-center">{s.examId || '-'}</TableCell>
                                                <TableCell className="border-black border font-black uppercase text-left whitespace-nowrap text-[9pt]">{s.name}</TableCell>
                                                <TableCell className="border-black border text-center font-bold">{s.gender?.charAt(0) || '-'}</TableCell>
                                                {subject !== 'all' && <TableCell className="border-black border text-center font-black text-[9pt]">{s.stream || '-'}</TableCell>}
                                                <TableCell className="border-black border h-10"></TableCell>
                                                <TableCell className="border-black border"></TableCell>
                                                <TableCell className="border-black border"></TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            ) : (
                                <div className="py-20 text-center text-slate-400 font-bold uppercase italic">{t('noStudents')}</div>
                            )}

                            <div className="mt-16 grid grid-cols-2 gap-32 print-only bg-white">
                                <div className="text-center space-y-2 bg-white">
                                    <div className="h-px bg-black w-full mb-4"></div>
                                    <p className="font-black uppercase text-xs">Subject Teacher's Name & Signature</p>
                                    <p className="text-[10px] opacity-40">Date: {new Date().toLocaleDateString()}</p>
                                </div>
                                <div className="text-center space-y-2 bg-white">
                                    <div className="h-px bg-black w-full mb-4"></div>
                                    <p className="font-black uppercase text-xs">Academic Office Stamp</p>
                                    <p className="text-[10px] opacity-40">Verified by MRS - {profile?.schoolId}</p>
                                </div>
                            </div>
                            
                            <div className="hidden print-only mt-10 text-center opacity-30">
                                <p className="text-[8px] font-black uppercase tracking-[0.4em]">Official Score Sheet - Malosha Results System (MRS)</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {!showSheet && !showCards && (
            <div className="necta-results-container flex flex-1 items-center justify-center min-h-[300px] border-4 border-dashed rounded-[3rem] bg-white/50 no-print">
                <div className="text-center space-y-2 opacity-30">
                    <FileSpreadsheet className="h-16 w-16 mx-auto mb-4 text-primary" />
                    <p className="font-black uppercase tracking-widest text-lg text-center">{t('pleaseSelect')}</p>
                </div>
            </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
            body { background: white !important; }
            .sidebar-inset, main { padding: 0 !important; margin: 0 !important; background: white !important; }
            .no-print { display: none !important; }
            .print-only { display: block !important; }
            .print-only-page-break { page-break-before: always !important; border-top: 1px dashed #ccc; padding-top: 20px; }
            #score-sheet-printable-container { width: 100% !important; max-width: 100% !important; }
            .necta-table { border: 2px solid black !important; table-layout: auto !important; width: 100% !important; }
            .necta-table th, .necta-table td { border: 1.5pt solid black !important; padding: 6px !important; color: black !important; font-size: 10pt !important; }
            .necta-table thead th { background: #f1f5f9 !important; -webkit-print-color-adjust: exact; }
        }
      `}} />
    </main>
  );
}