'use client';

import { useState, useMemo, useEffect } from 'react';
import { useDatabase, useObject, useUserProfile } from '@/firebase';
import { ref } from 'firebase/database';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AnalysisReport } from './components/analysis-report';
import { SchoolWideAnalysisReport } from './components/school-wide-analysis-report';
import { Skeleton } from '@/components/ui/skeleton';
import type { SchoolSettings, TeacherProfile } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GraduationCap, Building, ListOrdered, SlidersHorizontal, Eye, LayoutPanelTop, BookOpenCheck, Globe } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/logo';
import { cn } from '@/lib/utils';


const translations = {
  sw: {
    performanceAnalysis: 'Uchambuzi wa Utendaji',
    classAnalysis: 'Uchambuzi wa Darasa',
    schoolWideAnalysis: 'Uchambuzi wa Shule',
    selectCriteria: 'Chagua Vigezo vya Uchambuzi',
    selectCriteriaDesc: 'Chagua mwaka, darasa, na mtihani ili kutengeneza ripoti.',
    selectSchoolWideCriteriaDesc: 'Chagua mwaka na mtihani ili kuona uchambuzi wa shule nzima.',
    selectYear: 'Mwaka',
    selectClass: 'Darasa',
    selectStream: 'Mkondo',
    allStreams: 'Mikondo Yote',
    noStream: 'Haina Mkondo',
    selectExam: 'Mtihani',
    pleaseSelectCriteria: 'Tafadhali chagua vigezo ili kutengeneza ripoti.',
    reportWillBeDisplayed: 'Ripoti ya uchambuzi itaonyeshwa hapa ukishachagua.',
    printAnalysis: 'Chapisha Uchambuzi',
    downloadPdf: 'Pakua PDF',
    analysisReportHeader: 'UCHAMBUZI WA MATOKEO YA {examType} - {year}',
    classPrintHeader: 'DARASA: {className} {stream}',
    performanceSummary: 'MUHTASARI WA UTENDAJI',
    totalStudents: 'Jumla ya Wanafunzi',
    tookExam: 'Waliofanya Mtihani',
    absent: 'Wasiokuwepo',
    classAverage: 'Wastani wa Darasa',
    classGpa: 'GPA ya Darasa',
    schoolAverage: 'Wastani wa Shule',
    schoolGpa: 'GPA ya Shule',
    topStudent: 'Mwanafunzi Bora',
    bottomStudent: 'Mwanafunzi wa Mwisho',
    divisionByGender: 'MADARAJA KWA JINSIA',
    gender: 'Jinsia',
    total: 'Jumla',
    subjectPerformance: 'UFAULU WA MASOMO',
    bestSubject: 'Somo Linaloongoza',
    worstSubject: 'Somo Linalohitaji Juhudi',
    subjectPerformanceEvaluation: 'TAHMINI YA UFAULU KWA SOMO',
    rank: 'Nafasi',
    subject: 'Somo',
    average: 'Wastani',
    passed: 'Waliopita',
    failed: 'Waliofeli',
    top10Students: 'WANAFUNZI 10 BORA',
    studentName: 'Jina la Mwanafunzi',
    division: 'Daraja',
    bottom10Students: 'WANAFUNZI 10 WA MWISHO',
    top5Female: 'WASICHANA 5 BORA',
    top5Male: 'WAVULANA 5 BORA',
    noDataFound: 'Hakuna data iliyopatikana kwa vigezo vilivyochaguliwa.',
    noDataDesc: 'Tafadhali hakikisha matokeo yameingizwa kwa darasa na mtihani huu.',
    female: 'Kike',
    male: 'Kiume',
    totalGender: 'Jumla',
    classPerformanceAnalysis: 'Uchambuzi wa Ufaulu wa Madarasa',
    classRank: 'Nafasi',
    className: 'Darasa',
    divisionByGenderPerClass: 'Uchambuzi wa Madaraja kwa Jinsia (kwa Darasa)',
    selectCombination: 'Combination',
    allCombinations: 'Combination Zote',
    hideEmptySubjects: 'Masomo Tupu',
    hideTopBottomLists: 'Orodha',
    landscapePrint: 'Landscape',
    editHeader: 'Header',
  },
  en: {
    performanceAnalysis: 'Performance Analysis',
    classAnalysis: 'Class Analysis',
    schoolWideAnalysis: 'Whole School',
    selectCriteria: 'Select Criteria for Analysis',
    selectCriteriaDesc: 'Select the year, class, and exam to generate the performance report.',
    selectSchoolWideCriteriaDesc: 'Select the year and exam to view the whole school analysis.',
    selectYear: 'Year',
    selectClass: 'Class',
    selectStream: 'Stream',
    allStreams: 'All Streams',
    noStream: 'No Stream',
    selectExam: 'Exam',
    pleaseSelectCriteria: 'Please select criteria to generate a report.',
    reportWillBeDisplayed: 'The analysis report will be displayed here once you make a selection.',
    printAnalysis: 'Print Analysis',
    downloadPdf: 'Download PDF',
    analysisReportHeader: 'ANALYSIS OF {examType} RESULTS - {year}',
    classPrintHeader: 'CLASS: {className} {stream}',
    performanceSummary: 'PERFORMANCE SUMMARY',
    totalStudents: 'Total Students',
    tookExam: 'Took Exam',
    absent: 'Absent',
    classAverage: 'Class Average',
    classGpa: 'Class GPA',
    schoolAverage: 'School Average',
    schoolGpa: 'School GPA',
    topStudent: 'Top Student',
    bottomStudent: 'Bottom Student',
    divisionByGender: 'DIVISION BY GENDER',
    gender: 'Gender',
    total: 'Total',
    subjectPerformance: 'SUBJECT PERFORMANCE',
    bestSubject: 'Best Performing Subject',
    worstSubject: 'Subject Needs Attention',
    subjectPerformanceEvaluation: 'SUBJECT PERFORMANCE EVALUATION',
    rank: 'Rank',
    subject: 'Subject',
    average: 'Average',
    passed: 'Passed',
    failed: 'Failed',
    top10Students: 'TOP 10 STUDENTS',
    studentName: 'Student Name',
    division: 'Division',
    bottom10Students: 'BOTTOM 10 STUDENTS',
    top5Female: 'TOP 5 FEMALE STUDENTS',
    top5Male: 'TOP 5 MALE STUDENTS',
    noDataFound: 'No data found for the selected criteria.',
    noDataDesc: 'Please ensure results have been entered for this class and exam.',
    female: 'Female',
    male: 'Male',
    totalGender: 'Total',
    classPerformanceAnalysis: 'Class Performance Analysis',
    classRank: 'Rank',
    className: 'Class',
    divisionByGenderPerClass: 'Division by Gender (Per Class)',
    selectCombination: 'Select Combination',
    allCombinations: 'All Combinations',
    hideEmptySubjects: 'Empty Subjects',
    hideTopBottomLists: 'Lists',
    landscapePrint: 'Landscape',
    editHeader: 'Header',
  }
};


export default function AnalysisPage() {
  const { user, profile, loading: profileLoading } = useUserProfile();
  const database = useDatabase();

  const [year, setYear] = useState('');
  const [className, setClassName] = useState('');
  const [stream, setStream] = useState('all');
  const [examType, setExamType] = useState('');
  const [hideEmptySubjects, setHideEmptySubjects] = useState(true); 
  const [hideTopBottomLists, setHideTopBottomLists] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  const [isHeaderEditMode, setIsHeaderEditMode] = useState(false);

  const [schoolYear, setSchoolYear] = useState('');
  const [schoolExamType, setSchoolExamType] = useState('');
  
  const settingsRef = useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null),
    [database, profile]
  );
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);
  
  const loading = profileLoading || settingsLoading;

  const isMbeziNative = user?.email === 'mbezi@gmail.com' || user?.email === 'mbez@gmail.com';
  const isSpecialAccount = user?.email === 'mbez@gmail.com' || user?.email === 'stancy2791@gmail.com';

  const level = useMemo(() => {
    if (isMbeziNative) return 'O-LEVEL';
    return settings?.educationLevel?.trim().toUpperCase() || '';
  }, [settings, isMbeziNative]);

  const isALevel = level === 'A-LEVEL';
  const isPrimary = level === 'PRIMARY';

  const lang = useMemo(() => {
    if (isPrimary) {
      return settings?.language || 'sw';
    }
    return 'en';
  }, [settings, isPrimary]);

  const t = (key: string): string => {
    const keyTyped = key as keyof typeof translations.sw;
     if (level === 'O-LEVEL' || level === 'A-LEVEL') {
        return (translations.en as any)[keyTyped] || key;
    }
    if (lang === 'sw') {
        return (translations.sw as any)[keyTyped] || (translations.en as any)[keyTyped] || key;
    }
    return (translations.en as any)[keyTyped] || key;
  };

  const availableYears = useMemo(() => {
    if (!settings) return [];
    if (settings.activeYears && settings.activeYears.length > 0) {
        return settings.activeYears.map(String).sort((a,b) => Number(b) - Number(a));
    }
    return settings.years?.map(String).sort((a,b) => Number(b) - Number(a)) || [];
  }, [settings]);

  const isYearLocked = availableYears.length === 1;

  useEffect(() => {
    if (isYearLocked) {
      setYear(availableYears[0]);
      setSchoolYear(availableYears[0]);
    }
  }, [isYearLocked, availableYears]);


  const availableClasses = useMemo(() => {
    if (!settings) return [];
    let classes = [];
    if (profile?.role === 'teacher' && profile.assignments) {
      classes = Object.keys(profile.assignments).sort((a, b) => a.localeCompare(b));
    } else {
      classes = settings?.classes || [];
    }
    return classes;
  }, [settings, profile, level, isMbeziNative]);

  const classStreams = useMemo(() => {
    if (!className || className === 'all' || !settings) return [];
    if (isALevel && !isMbeziNative) return settings?.combinations || [];
    const classSettings = settings.classSettings?.[className];
    return classSettings?.streams?.length ? classSettings.streams : (settings.streams || []);
  }, [className, settings, isALevel, isMbeziNative]);

  const availableExams = useMemo(() => {
      if (!settings) return [];
      const classHidden = settings.classSettings?.[className]?.hiddenExams || [];
      const schoolHidden = settings.hiddenExams || [];
      const exams = (settings.classSettings?.[className]?.examTypes || settings.examTypes) || [];
      return exams.filter(e => !classHidden.includes(e) && !schoolHidden.includes(e));
  }, [settings, className]);

  const availableSchoolExams = useMemo(() => {
      if (!settings) return [];
      const schoolHidden = settings.hiddenExams || [];
      const exams = settings.examTypes || [];
      return exams.filter(e => !schoolHidden.includes(e));
  }, [settings]);
  
  const showClassReport = year && className && examType;
  const showSchoolReport = schoolYear && schoolExamType;

  const analysisTitle = isSpecialAccount ? "Results Analysis" : t('performanceAnalysis');

  if (loading) return <div className="flex flex-1 items-center justify-center min-h-[400px]"><div className="animate-pulse-bright"><Logo showText={false} /></div></div>;

  return (
    <main className="flex flex-1 flex-col gap-4 p-1 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      {isLandscape && (
          <style dangerouslySetInnerHTML={{ __html: '@media print { @page { size: A4 landscape; } }' }} />
      )}
      <div className="w-full lg:max-w-7xl mx-auto">
        <div className="flex items-center no-print px-4 py-2">
          <h1 className="text-xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
            {analysisTitle}
          </h1>
        </div>

        <Tabs defaultValue="class_analysis" className="w-full mt-2 md:mt-8">
            <TabsList className="grid w-full grid-cols-2 h-auto bg-muted/20 p-1 no-print rounded-xl mx-2 w-[calc(100%-1rem)]">
                <TabsTrigger value="class_analysis" className="py-2 flex flex-col sm:flex-row items-center justify-center gap-2">
                    <GraduationCap className="h-4 w-4" /> 
                    <span className="text-[10px] sm:text-sm font-black uppercase tracking-tight">{t('classAnalysis')}</span>
                </TabsTrigger>
                <TabsTrigger value="school_analysis" className="py-2 flex flex-col sm:flex-row items-center justify-center gap-2">
                    <Building className="h-4 w-4" /> 
                    <span className="text-[10px] sm:text-sm font-black uppercase tracking-tight">{t('schoolWideAnalysis')}</span>
                </TabsTrigger>
            </TabsList>
            
            <TabsContent value="class_analysis" className="mt-2 md:mt-6 space-y-4">
              <div className="necta-results-container p-3 md:p-6 no-print bg-white border-2 border-primary/10 rounded-2xl md:rounded-[2.5rem] shadow-lg mx-2">
                <div className="text-center mb-4 md:mb-8 hidden sm:block">
                    <h2 className="necta-header text-lg sm:text-xl font-black">{t('selectCriteria')}</h2>
                    <p className="text-xs font-medium text-slate-500 mt-1">{t('selectCriteriaDesc')}</p>
                </div>
                
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4 max-w-5xl mx-auto">
                    <div className="space-y-1">
                        <Label className="text-[9px] md:text-[10px] font-black uppercase text-slate-400 ml-1">{t('selectYear')}</Label>
                        <Select value={year} onValueChange={setYear} disabled={isYearLocked}>
                            <SelectTrigger className="necta-input h-9 md:h-11 text-xs"><SelectValue placeholder={t('selectYear')} /></SelectTrigger>
                            <SelectContent>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[9px] md:text-[10px] font-black uppercase text-slate-400 ml-1">{t('selectClass')}</Label>
                        <Select value={className} onValueChange={c => { setClassName(c); setStream('all'); }} disabled={!year}>
                            <SelectTrigger className="necta-input h-9 md:h-11 text-xs"><SelectValue placeholder={t('selectClass')} /></SelectTrigger>
                            <SelectContent>{availableClasses.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[9px] md:text-[10px] font-black uppercase text-slate-400 ml-1">{isALevel && !isMbeziNative ? t('combination') : t('selectStream')}</Label>
                        <Select value={stream} onValueChange={setStream} disabled={!className}>
                            <SelectTrigger className="necta-input h-9 md:h-11 text-xs">
                                <SelectValue placeholder={isALevel && !isMbeziNative ? t('combination') : t('selectStream')} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">{isALevel && !isMbeziNative ? t('allCombinations') : t('allStreams')}</SelectItem>
                                {!(isALevel && !isMbeziNative) && <SelectItem value="none">{t('noStream')}</SelectItem>}
                                {classStreams?.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[9px] md:text-[10px] font-black uppercase text-slate-400 ml-1">{t('selectExam')}</Label>
                        <Select value={examType} onValueChange={setExamType} disabled={!className}>
                            <SelectTrigger className="necta-input h-9 md:h-11 text-xs"><SelectValue placeholder={t('selectExam')} /></SelectTrigger>
                            <SelectContent>{availableExams.map(et => <SelectItem key={et} value={et}>{et}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 mt-4 md:mt-8 border-t border-dashed border-[#90caf9] pt-4 max-w-5xl mx-auto">
                    <div className="flex items-center gap-1 px-2 py-1 bg-primary/5 rounded-full border border-primary/10">
                        <Switch id="hide-empty" checked={hideEmptySubjects} onCheckedChange={setHideEmptySubjects} className="scale-50 md:scale-75" />
                        <Label htmlFor="hide-empty" className="text-[8px] md:text-[10px] font-black text-primary uppercase cursor-pointer">{t('hideEmptySubjects')}</Label>
                    </div>
                    <div className="flex items-center gap-1 px-2 py-1 bg-primary/5 rounded-full border border-primary/10">
                        <Switch id="hide-top-bottom" checked={hideTopBottomLists} onCheckedChange={setHideTopBottomLists} className="scale-50 md:scale-75" />
                        <Label htmlFor="hide-top-bottom" className="text-[8px] md:text-[10px] font-black text-primary uppercase cursor-pointer">{t('hideTopBottomLists')}</Label>
                    </div>
                    <div className="flex items-center gap-1 px-2 py-1 bg-indigo-50 rounded-full border border-indigo-100">
                        <Switch id="landscape-mode" checked={isLandscape} onCheckedChange={setIsLandscape} className="scale-50 md:scale-75" />
                        <Label htmlFor="landscape-mode" className="text-[8px] md:text-[10px] font-black text-indigo-700 uppercase cursor-pointer">{t('landscapePrint')}</Label>
                    </div>
                    <div className="flex items-center gap-1 px-2 py-1 bg-slate-50 rounded-full border border-slate-200">
                        <Switch id="edit-header-mode" checked={isHeaderEditMode} onCheckedChange={setIsHeaderEditMode} className="scale-50 md:scale-75" />
                        <Label htmlFor="edit-header-mode" className="text-[8px] md:text-[10px] font-black text-slate-600 uppercase cursor-pointer">{t('editHeader')}</Label>
                    </div>
                </div>
              </div>
              
              {showClassReport ? (
                <div className="w-full">
                  <AnalysisReport 
                    schoolId={profile?.schoolId}
                    profile={profile}
                    year={year}
                    className={className}
                    stream={stream}
                    examType={examType}
                    hideEmptySubjects={hideEmptySubjects}
                    hideTopBottomLists={hideTopBottomLists}
                    isLandscape={isLandscape}
                    isHeaderEditMode={isHeaderEditMode}
                    t={t}
                    lang={lang as 'sw' | 'en'}
                  />
                </div>
              ) : (
                <div className="necta-results-container flex flex-col items-center justify-center min-h-[300px] no-print border-4 border-dashed rounded-[2rem] bg-white/50 opacity-40 mx-2">
                    <SlidersHorizontal className="h-12 w-12 mb-2 text-primary" />
                    <h3 className="necta-header text-lg uppercase font-black">{t('pleaseSelectCriteria')}</h3>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="school_analysis" className="mt-2 md:mt-6 space-y-4">
                <div className="necta-results-container p-3 md:p-6 no-print bg-white border-2 border-primary/10 rounded-2xl md:rounded-[2.5rem] shadow-lg mx-2">
                  <div className="text-center mb-4 md:mb-8 hidden sm:block">
                    <h2 className="necta-header text-lg sm:text-xl font-black">{t('schoolWideAnalysis')}</h2>
                    <p className="text-xs font-medium text-slate-500 mt-1">{t('selectSchoolWideCriteriaDesc')}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 md:gap-4 max-w-4xl mx-auto">
                      <div className="space-y-1">
                          <Label className="text-[9px] md:text-[10px] font-black uppercase text-slate-400 ml-1">{t('selectYear')}</Label>
                          <Select value={schoolYear} onValueChange={setSchoolYear} disabled={isYearLocked}>
                              <SelectTrigger className="necta-input h-9 md:h-11 text-xs"><SelectValue placeholder={t('selectYear')} /></SelectTrigger>
                              <SelectContent>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                          </Select>
                      </div>
                      <div className="space-y-1">
                          <Label className="text-[9px] md:text-[10px] font-black uppercase text-slate-400 ml-1">{t('selectExam')}</Label>
                          <Select value={schoolExamType} onValueChange={setSchoolExamType} disabled={!schoolYear}>
                              <SelectTrigger className="necta-input h-9 md:h-11 text-xs"><SelectValue placeholder={t('selectExam')} /></SelectTrigger>
                              <SelectContent>{availableSchoolExams.map(et => <SelectItem key={et} value={et}>{et}</SelectItem>)}</SelectContent>
                          </Select>
                      </div>
                  </div>

                   <div className="flex flex-wrap items-center justify-center gap-2 mt-4 md:mt-8 border-t border-dashed border-[#90caf9] pt-4 max-w-4xl mx-auto">
                    <div className="flex items-center gap-1 px-2 py-1 bg-primary/5 rounded-full border border-primary/10">
                        <Switch id="hide-empty-school" checked={hideEmptySubjects} onCheckedChange={setHideEmptySubjects} className="scale-50 md:scale-75" />
                        <Label htmlFor="hide-empty-school" className="text-[8px] md:text-[10px] font-black text-primary uppercase cursor-pointer">{t('hideEmptySubjects')}</Label>
                    </div>
                    <div className="flex items-center gap-1 px-2 py-1 bg-primary/5 rounded-full border border-primary/10">
                        <Switch id="hide-top-bottom-school" checked={hideTopBottomLists} onCheckedChange={setHideTopBottomLists} className="scale-50 md:scale-75" />
                        <Label htmlFor="hide-top-bottom-school" className="text-[8px] md:text-[10px] font-black text-primary uppercase cursor-pointer">{t('hideTopBottomLists')}</Label>
                    </div>
                    <div className="flex items-center gap-1 px-2 py-1 bg-indigo-50 rounded-full border border-indigo-100">
                        <Switch id="landscape-mode-school" checked={isLandscape} onCheckedChange={setIsLandscape} className="scale-50 md:scale-75" />
                        <Label htmlFor="landscape-mode-school" className="text-[8px] md:text-[10px] font-black text-indigo-700 uppercase cursor-pointer">{t('landscapePrint')}</Label>
                    </div>
                    <div className="flex items-center gap-1 px-2 py-1 bg-slate-50 rounded-full border border-slate-200">
                        <Switch id="edit-header-school" checked={isHeaderEditMode} onCheckedChange={setIsHeaderEditMode} className="scale-50 md:scale-75" />
                        <Label htmlFor="edit-header-school" className="text-[8px] md:text-[10px] font-black text-slate-600 uppercase cursor-pointer">{t('editHeader')}</Label>
                    </div>
                  </div>
                </div>

                {showSchoolReport ? (
                  <div className="w-full">
                    <SchoolWideAnalysisReport 
                      schoolId={profile?.schoolId}
                      profile={profile}
                      year={schoolYear}
                      examType={schoolExamType}
                      hideEmptySubjects={hideEmptySubjects}
                      hideTopBottomLists={hideTopBottomLists}
                      isLandscape={isLandscape}
                      isHeaderEditMode={isHeaderEditMode}
                      t={t}
                      lang={lang as 'sw' | 'en'}
                    />
                  </div>
                ) : (
                    <div className="necta-results-container flex flex-col items-center justify-center min-h-[300px] no-print border-4 border-dashed rounded-[2rem] bg-white/50 opacity-40 mx-2">
                        <SlidersHorizontal className="h-12 w-12 mb-2 text-primary" />
                        <h3 className="necta-header text-lg uppercase font-black">{t('pleaseSelectCriteria')}</h3>
                    </div>
                )}
            </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}
