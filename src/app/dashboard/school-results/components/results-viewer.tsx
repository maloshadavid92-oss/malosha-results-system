'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useDatabase, useList, useObject, useUserProfile } from '@/firebase';
import { ref, runTransaction, update, push, child, set, remove } from 'firebase/database';
import { isStudentInYearContext } from '@/lib/student-history';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
    Printer, 
    FileDown, 
    SlidersHorizontal, 
    Loader2, 
    FileSpreadsheet, 
    Search, 
    X, 
    BarChart3, 
    ShieldCheck, 
    CheckCircle2, 
    ListChecks, 
    Users, 
    History, 
    TrendingUp, 
    Award, 
    FileText, 
    Building, 
    Banknote, 
    ChevronRight, 
    Activity, 
    Target, 
    ChevronUp, 
    ChevronDown, 
    Sliders,
    BookOpen,
    ShieldAlert,
    Wrench,
    Hash,
    Eye,
    EyeOff,
    AlertCircle,
    ArrowUpDown,
    Merge,
    Info,
    ListFilter
} from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { toast } from '@/hooks/use-toast';
import type { SchoolSettings, Student, StudentResult, Grade, Division, TeacherProfile, Subject, StudentReport, Paper, AuditLog } from '@/lib/types';
import { calculateGrade } from '@/lib/grading';
import { getDefaultDivisionScheme } from '@/lib/divisions';
import html2canvas from 'html2canvas';
import jspdf from 'jspdf';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { Logo } from '@/components/logo';
import { cn } from '@/lib/utils';

const translations = {
  sw: {
    resultsAndAnalysis: 'Matokeo na Uchambuzi',
    resultsAndAnalysisDesc: 'Chagua darasa na mtihani, kisha mchepuo ili kuona jedwali sahihi la matokeo.',
    selectYear: 'Chagua Mwaka',
    selectClass: 'Chagua Darasa',
    selectStream: 'Chagua Mkondo',
    allStreams: 'Mikondo Yote',
    noStream: 'Haina Mkondo',
    selectExam: 'Chagua Mtihani',
    optionsAndActions: 'Chaguzi na Vitendo',
    viewAsCard: 'Onyesha kama Kadi',
    showPosition: 'Onyesha Nafasi',
    showNames: 'Onyesha Majina',
    showExamNumber: 'Onyesha Namba ya Mtihani',
    hideEmptySubjects: 'Ficha Masomo Tupu',
    hideDashes: 'Ficha Deshi Tupu',
    sortAndExport: 'Panga na Hamisha',
    sortBy: 'Panga Kwa',
    sortByPlaceholder: 'Panga kwa...',
    sortByPerformance: 'Ufaulu (Wastani)',
    sortByAlphabetical: 'Alfabeti (A-Z)',
    sortByFemaleFirst: 'Wasichana Kwanza',
    sortByMaleFirst: 'Wavulana Kwanza',
    sortByPoints: 'Panga kwa Points (O/A-Level)',
    sortByExamNumber: 'Panga kwa Namba ya Mtihani',
    rankGlobal: 'Panga Nafasi Kitaifa (All Combos)',
    print: 'Chapisha',
    downloadPdf: 'Pakua PDF',
    exportCsv: 'Toa CSV',
    exportExcel: 'Excel (XLSX)',
    noData: 'Hakuna Data',
    noDataDesc: 'Chagua vigezo wenye matokeo ili kupakua.',
    headerPosition: 'POS',
    headerName: 'STUDENT NAME',
    headerGender: 'SEX',
    headerTotal: 'TOT',
    headerAverage: 'AVG',
    headerPoints: 'PNTS',
    headerDivision: 'DIV',
    headerGrade: 'GRD',
    noResultsFound: 'Hakuna matokeo yaliyopatikana kwa vigezo hivi. Tafadhali ingiza matokeo kwanza.',
    cardSubject: 'Somo',
    cardScore: 'Alama',
    cardGrade: 'Gredi',
    cardTotal: 'TOTAL',
    cardAverage: 'AVG',
    cardPoints: 'PNTS',
    cardDivision: 'DIV',
    noResultsToShow: 'Hakuna matokeo ya kuonyesha.',
    pleaseSelectCriteria: 'Tafadhali chagua mwaka, darasa, na aina ya mtihani ili kuona matokeo.',
    schoolResultsPrintHeader: '{examType} EXAMINATION SERIES - {year}',
    classPrintHeader: 'CLASS: {className} {stream}',
    searchByNamePlaceholder: 'Tafuta kwa jina...',
    noStudentFoundForSearch: 'Hakuna mwanafunzi anayeitwa "{searchTerm}".',
    selectCombination: 'Chagua Combination',
    allCombinations: 'Combination Zote',
    separateScoreGrade: 'Tenganisha Alama-Gredi',
    landscapePrint: 'Landscape Print',
    editHeader: 'Hariri Kichwa cha Ripoti',
    showSummaries: 'Onyesha Muhtasari',
    hideBottomTables: 'Ficha Majedwali ya Chini Tu',
    hideDivisionSummary: 'Ficha Division Summary',
    hideAllExtraTables: 'Ficha Division & Majedwali ya Chini',
    overallPerformance: 'OVERALL PERFORMANCE SUMMARY',
    divisionPerformance: 'DIVISION PERFORMANCE SUMMARY',
    gradeSummary: 'MGAWANYO WA MADARAJA',
    subjectPerformance: 'SUBJECTS PERFORMANCE SUMMARY',
    centreRegion: 'EXAMINATION CENTRE REGION',
    totalPassed: 'TOTAL PASSED',
    regist: 'REG',
    absent: 'ABS',
    sat: 'SAT',
    withheld: 'W/H',
    noCa: 'NO-CA',
    clean: 'CLEAN',
    code: 'CODE',
    subjectName: 'SUBJECT',
    pass: 'PASS',
    gpa: 'GPA',
    competency: 'LEVEL',
    male: 'Male',
    female: 'Female',
    total: 'Total',
    gradeHeader: 'GRD',
    avrgHeader: 'AVRG',
    rankHeader: 'RANK',
    passHeader: 'PASS%',
    failHeader: 'FAIL%',
    divPerCombo: 'DIVISION PERFORMANCE PER COMBINATION',
    overallSummary: 'OVERALL ATTENDANCE & PERFORMANCE SUMMARY',
    manageSubjectCodes: 'Usimamizi wa Code za Masomo',
    manageSubjectCodesDesc: 'Weka code za masomo hapa ili zionekane kwenye jedwali la uchambuzi.',
    detailedResults: 'Detailed Results',
    incomplete: 'INC',
    combo: 'COMB',
    strictIncomplete: 'Ukokotoaji Mkali wa INC',
    strictIncompleteDesc: 'Wanafunzi wenye alama pungufu ya masomo walioapangiwa watapewa INC. Pia pointi < 3 au > 21 kwa A-Level itatoa INC.',
  },
  en: {
    resultsAndAnalysis: 'View & Analyze School Results',
    resultsAndAnalysisDesc: 'Select class and exam, then combination to get accurate summary reports.',
    selectYear: 'Select Year',
    selectClass: 'Select Class',
    selectStream: 'Select Stream',
    allStreams: 'All Streams',
    noStream: 'No Stream',
    selectExam: 'Select Exam',
    optionsAndActions: 'Options & Actions',
    viewAsCard: 'View as Card',
    showPosition: 'Show Position',
    showNames: 'Show Names',
    showExamNumber: 'Show Exam Number',
    hideEmptySubjects: 'Hide Empty Subjects',
    hideDashes: 'Hide Empty Dashes',
    sortAndExport: 'Sort & Export Options',
    sortBy: 'Sort by',
    sortByPlaceholder: 'Sort by...',
    sortByPerformance: 'Performance (Average)',
    sortByAlphabetical: 'Alphabetical (A-Z)',
    sortByFemaleFirst: 'Female First',
    sortByMaleFirst: 'Male First',
    sortByPoints: 'Sort by Points (O/A-Level)',
    sortByExamNumber: 'Sort by Exam Number',
    rankGlobal: 'Rank Across All Combinations',
    print: 'Print',
    downloadPdf: 'Download PDF',
    exportCsv: 'Export CSV',
    exportExcel: 'Export Excel (XLSX)',
    noData: 'No Data',
    noDataDesc: 'Select criteria with results to download.',
    headerPosition: 'POS',
    headerName: 'STUDENT NAME',
    headerGender: 'SEX',
    headerTotal: 'TOT',
    headerAverage: 'AVG',
    headerPoints: 'PNTS',
    headerDivision: 'DIV',
    headerGrade: 'GRD',
    noResultsFound: 'No results found for the selected criteria. Please enter results first.',
    cardSubject: 'Subject',
    cardScore: 'Score',
    cardGrade: 'Grade',
    cardTotal: 'TOTAL',
    cardAverage: 'AVG',
    cardPoints: 'POINTS',
    cardDivision: 'DIV',
    noResultsToShow: 'No results to show.',
    pleaseSelectCriteria: 'Please select year, class, and exam type to view results.',
    schoolResultsPrintHeader: '{examType} EXAMINATION SERIES - {year}',
    classPrintHeader: 'CLASS: {className} {stream}',
    searchByNamePlaceholder: 'Search by name...',
    noStudentFoundForSearch: 'No student found named "{searchTerm}".',
    selectCombination: 'Select Combination',
    allCombinations: 'All Combinations',
    separateScoreGrade: 'Separate Score-Grade',
    landscapePrint: 'Landscape Print',
    editHeader: 'Edit Report Header',
    showSummaries: 'Show Summaries',
    hideBottomTables: 'Hide Bottom Tables Only',
    hideDivisionSummary: 'Hide Division Summary',
    hideAllExtraTables: 'Hide Division & Bottom Tables',
    overallPerformance: 'OVERALL PERFORMANCE SUMMARY',
    divisionPerformance: 'DIVISION PERFORMANCE SUMMARY',
    gradeSummary: 'GRADE SUMMARY',
    subjectPerformance: 'SUBJECTS PERFORMANCE SUMMARY',
    centreRegion: 'EXAMINATION CENTRE REGION',
    totalPassed: 'TOTAL PASSED',
    regist: 'REG',
    absent: 'ABS',
    sat: 'SAT',
    withheld: 'W/H',
    noCa: 'NO-CA',
    clean: 'CLEAN',
    code: 'CODE',
    subjectName: 'SUBJECT',
    pass: 'PASS',
    gpa: 'GPA',
    competency: 'LEVEL',
    male: 'Male',
    female: 'Female',
    total: 'Total',
    gradeHeader: 'GRD',
    avrgHeader: 'AVRG',
    rankHeader: 'RANK',
    passHeader: 'PASS%',
    failHeader: 'FAIL%',
    divPerCombo: 'DIVISION PERFORMANCE PER COMBINATION',
    overallSummary: 'OVERALL ATTENDANCE & PERFORMANCE SUMMARY',
    manageSubjectCodes: 'Manage Subject Codes',
    manageSubjectCodesDesc: 'Set subject codes here to display them in the performance summary table.',
    detailedResults: 'Detailed Results',
    incomplete: 'INC',
    combo: 'COMB',
    strictIncomplete: 'Strict Incomplete Logic',
    strictIncompleteDesc: 'Students with missing assigned subjects get INC. A-Level points < 3 or > 21 also triggers INC.',
  }
};

type ResultBlock = {
    comboName: string;
    headers: Subject[];
    reports: StudentReport[];
};

type SubjectAnalysisRow = {
  name: string;
  code: string;
  reg: number;
  sat: number;
  absent: number;
  pass: number;
  fail: number;
  passPercentage: string;
  failPercentage: string;
  gpa: number;
  avgScore: number;
  competency: string;
  gradeCounts: Record<string, number>;
  rank: number;
};

type ComboDivisionStats = {
    name: string;
    reg: number;
    sat: number;
    absent: number;
    inc: number;
    divisions: Record<string, number>;
};

type GenderSummaryRow = {
    gender: string;
    reg: number;
    sat: number;
    abs: number;
    inc: number;
    divisions: Record<string, number>;
};

export function ResultsViewer() {
  const database = useDatabase();
  const { user, profile, loading: profileLoading } = useUserProfile();

  const [year, setYear] = useState('');
  const [className, setClassName] = useState('');
  const [stream, setStream] = useState('all');
  const [examType, setExamType] = useState('');
  const [sortOrder, setSortOrder] = useState('performance');
  const [searchTerm, setSearchTerm] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [showNames, setShowNames] = useState(true);
  const [showExamNumber, setShowExamNumber] = useState(false);
  const [hideEmptySubjects, setHideEmptySubjects] = useState(false);
  const [hideDashes, setHideDashes] = useState(false);
  const [showPosition, setShowPosition] = useState(true);
  const [isCardView, setIsCardView] = useState(false);
  const [separateScoreAndGrade, setSeparateScoreAndGrade] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  const [sortByPoints, setSortByPoints] = useState(false);
  const [sortByExamId, setSortByExamId] = useState(false);
  const [rankGlobal, setRankGlobal] = useState(false); 
  const [showSummaries, setShowSummaries] = useState(true);
  const [hideBottomTables, setHideBottomTables] = useState(false);
  const [hideDivisionSummary, setHideDivisionSummary] = useState(false);
  const [hideAllSummaries, setHideAllSummaries] = useState(false);
  const [strictIncomplete, setStrictIncomplete] = useState(false);

  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);
  
  const [isHeaderEditMode, setIsHeaderEditMode] = useState(false);
  const [headerLine1, setHeaderLine1] = useState('PRIME MINISTER\'S OFFICE - REGIONAL ADMINISTRATION AND LOCAL GOVERNMENT');
  const [headerLine2, setHeaderLine2] = useState('');
  const [headerLine3, setHeaderLine3] = useState('');
  
  const [localCodes, setLocalCodes] = useState<Record<string, string>>({});

  const prevSelectionKey = useRef('');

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

  const resultsQuery = useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/results`) : null),
    [database, profile]
  );
  const { data: allResults, loading: resultsLoading } = useList<StudentResult>(resultsQuery);

  const loading = profileLoading || settingsLoading || studentsLoading || resultsLoading;
  
  const logoUrl = settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg';

  const level = useMemo(() => {
    return settings?.educationLevel?.trim().toUpperCase() || '';
  }, [settings]);

  const isALevel = level === 'A-LEVEL';
  const isPrimary = level === 'PRIMARY';
  const isTeacher = profile?.role === 'teacher';

  const lang = useMemo(() => {
    if (isPrimary) {
      return settings?.language || 'sw';
    }
    return 'en';
  }, [settings, isPrimary]);

  const t = useCallback((key: string) => {
    const keyTyped = key as keyof typeof translations.sw;
    if (isALevel || level === 'O-LEVEL') {
        return (translations.en as any)[keyTyped] || key;
    }
    if (lang === 'sw') {
        return (translations.sw as any)[keyTyped] || (translations.en as any)[keyTyped] || key;
    }
    return (translations.en as any)[keyTyped] || key;
  }, [level, lang, isALevel]);

  const getSubjectAbbreviation = useCallback((subject: Subject): string => {
    const subjectName = typeof subject === 'string' ? subject : subject.name;
    if (settings?.subjectAbbreviations && typeof settings.subjectAbbreviations[subjectName] === 'string') {
        return settings.subjectAbbreviations[subjectName];
    }

    const defaultAbbreviations: { [key: string]: string } = {
        'Hisabati': 'HBS', 'English': 'ENG', 'Sayansi na Teknolojia': 'S&T',
        'Uraia na Maadili': 'U&M', 'Jiografia': 'JGF', 'Historia': 'HST',
        'Stadi za Kazi': 'S/K', 'Kiswahili': 'KSW', 'Civics': 'CIV',
        'History': 'HIST', 'Geography': 'GEO', 'Physics': 'PHY', 'Chemistry': 'CHEM',
        'Biology': 'BIOS', 'English Language': 'ENGL', 'Basic Mathematics': 'MATH',
        'Commerce': 'COMM', 'Book-Keeping': 'BK/P'
    };
    return defaultAbbreviations[subjectName] || subjectName.substring(0, 4).toUpperCase();
  }, [settings]);

  const getSubjectCode = useCallback((subjectName: string): string => {
      if (localCodes[subjectName] !== undefined) return localCodes[subjectName];
      if (settings?.subjectCodes && typeof settings.subjectCodes[subjectName] === 'string') {
          return settings.subjectCodes[subjectName];
      }
      return getSubjectAbbreviation(subjectName);
  }, [settings, getSubjectAbbreviation, localCodes]);

  useEffect(() => {
    if (settings?.subjectCodes) {
        setLocalCodes(settings.subjectCodes);
    }
  }, [settings?.subjectCodes]);

  const handleUpdateCode = async (subjectName: string, newCode: string) => {
      if (!settingsRef || !profile?.schoolId) return;
      try {
          const safeSubjectName = subjectName.replace(/[.#$[\]\/]/g, '_');
          const path = `subjectCodes/${safeSubjectName}`;
          await update(settingsRef, { [path]: newCode });
      } catch (e) {
          toast({ variant: 'destructive', title: 'Failed to update code' });
      }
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
    }
  }, [isYearLocked, availableYears]);
  
  useEffect(() => {
      const selectionKey = `${year}-${className}-${stream}-${examType}`;
      if (selectionKey !== prevSelectionKey.current && year && className && examType) {
          setHeaderLine1("PRIME MINISTER'S OFFICE - REGIONAL ADMINISTRATION AND LOCAL GOVERNMENT");
          setHeaderLine2(`${examType.toUpperCase()} RESULTS - ${year}`);
          setHeaderLine3(profile?.schoolName?.toUpperCase() || '');
          prevSelectionKey.current = selectionKey;
      }
  }, [profile?.schoolName, profile?.schoolId, year, className, stream, examType]);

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
    if (isALevel) {
        return settings.combinations || [];
    }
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

  const currentCombinationData = useMemo(() => {
      if (!isALevel || !className || !settings || stream === 'all' || stream === 'none') return null;
      return settings.classSettings?.[className]?.combinationSubjects?.[stream] || settings.combinationSubjects?.[stream];
  }, [isALevel, className, settings, stream]);

  const { tableHeaders, studentReports, subjectAnalysis, aggregateSummaries, blocks, comboStats, attendanceStats, useGradesForSummary, divKeys, gradingScheme } = useMemo(() => {
    if (loading || !year || !className || !examType || !allStudents || !allResults || !settings) {
      return { tableHeaders: [], studentReports: [], subjectAnalysis: [], aggregateSummaries: null, blocks: [], comboStats: [], attendanceStats: [], useGradesForSummary: false, divKeys: [], gradingScheme: [] };
    }

    const classSpecificSettings = settings.classSettings?.[className];
    const gradingScheme = (classSpecificSettings?.examGradingSchemes?.[examType]?.length ? classSpecificSettings.examGradingSchemes[examType] : (classSpecificSettings?.gradingScheme?.length ? classSpecificSettings.gradingScheme : settings.gradingScheme)) || [];
    const divisionScheme = (classSpecificSettings?.examDivisionSchemes?.[examType]?.length ? classSpecificSettings.examDivisionSchemes[examType] : (classSpecificSettings?.divisionScheme?.length ? classSpecificSettings.divisionScheme : settings.divisionScheme)) || getDefaultDivisionScheme(level as 'Primary' | 'O-LEVEL' | 'A-LEVEL');

    const studentsInContextList = allStudents
      .filter(s => isStudentInYearContext(s, year, className, stream, isALevel, allResults).matches)
      .map(s => {
        const ctx = isStudentInYearContext(s, year, className, stream, isALevel, allResults);
        return ctx.effectiveStream !== (s.stream || '') ? { ...s, stream: ctx.effectiveStream } : s;
      });

    const contextStudentIds = new Set(studentsInContextList.map(s => s.id));

    const relevantResults = allResults.filter(r => 
        r.year === Number(year) && 
        r.class === className && 
        r.examType === examType &&
        contextStudentIds.has(r.studentId)
    );

    let subjectsForClass: Subject[] = (classSpecificSettings?.subjects && classSpecificSettings.subjects.length > 0) 
        ? classSpecificSettings.subjects 
        : (settings.subjects || []);

    if (hideEmptySubjects) {
        subjectsForClass = subjectsForClass.filter(subject => {
            const subjectName = typeof subject === 'string' ? subject : subject.name;
            return relevantResults.some(r => r.subject === subjectName && r.score && r.score.trim() !== '' && r.score.trim() !== '-');
        });
    }

    if (profile?.role === 'teacher' && profile.assignments) {
        const teacherAssignments = profile.assignments as TeacherProfile['assignments'];
        if (teacherAssignments[className]) {
            const subjectsSet = new Set<string>();
            if (stream === 'all') {
                Object.values(teacherAssignments[className]).forEach(streamSubjects => {
                    if (Array.isArray(streamSubjects)) streamSubjects.forEach(subject => subjectsSet.add(subject));
                });
            } else if (stream === 'none') {
                (teacherAssignments[className]['_general'] || []).forEach(subject => subjectsSet.add(subject));
            } else if (teacherAssignments[className][stream]) {
                (teacherAssignments[className][stream] || []).forEach(subject => subjectsSet.add(subject));
            }
            subjectsForClass = subjectsForClass.filter(s => subjectsSet.has(typeof s === 'string' ? s : s.name));
        } else { subjectsForClass = []; }
    }
    
    if (isALevel && stream !== 'all' && stream !== 'none') {
        const comboData = classSpecificSettings?.combinationSubjects?.[stream] || settings.combinationSubjects?.[stream];
        if (comboData) {
            const relevantSubjectNames = new Set([...(comboData.core || []), ...(comboData.nonCore || [])]);
            subjectsForClass = subjectsForClass.filter(s => {
                const sName = typeof s === 'string' ? s : s.name;
                return relevantSubjectNames.has(sName);
            });
        }
    }
    
    const finalHeaderNames = subjectsForClass.map(h => typeof h === 'string' ? h : h.name);

    let totalPointsForGpa = 0;
    let totalSubjectsSatForGpa = 0;

    let reports = studentsInContextList.map(student => {
        const studentResults = relevantResults.filter(r => r.studentId === student.id);
        const resultsBySubject: StudentReport['results'] = {};
        
        let assignedCount = 0;
        let validScoresCount = 0;

        finalHeaderNames.forEach(subjectName => {
            const sanitizedSub = subjectName.replace(/[.#$\[\]\/]/g, '_');
            const isAssigned = student.assignedSubjects?.[sanitizedSub] ?? true;
            
            if (!isAssigned) return;

            assignedCount++;

            let finalScoreValue: string | null = null;
            let finalGradeValue: string | null = null;

            const mainRes = studentResults.find(r => r.subject === subjectName && (!r.paper || r.paper === '' || r.paper === 'Main'));
            
            if (mainRes && mainRes.score && mainRes.score.trim() !== '-') {
                finalScoreValue = String(mainRes.score).replace(/[a-zA-Z]/g, '');
                finalGradeValue = mainRes.grade;
            } else if (isALevel) {
                const p1Result = studentResults.find(r => r.subject === subjectName && r.paper === 'Paper 1');
                const p2Result = studentResults.find(r => r.subject === subjectName && r.paper === 'Paper 2');
                const pracResult = studentResults.find(r => r.subject === subjectName && r.paper === 'Practical');

                const s1 = (p1Result && p1Result.score && p1Result.score.trim() !== '-') ? parseFloat(String(p1Result.score).replace(/[a-zA-Z]/g, '')) : null;
                const s2 = (p2Result && p2Result.score && p2Result.score.trim() !== '-') ? parseFloat(String(p2Result.score).replace(/[a-zA-Z]/g, '')) : null;
                const sPr = (pracResult && pracResult.score && pracResult.score.trim() !== '-') ? parseFloat(String(pracResult.score).replace(/[a-zA-Z]/g, '')) : null;

                if (s1 !== null || s2 !== null || sPr !== null) {
                    let totalObtained = 0;
                    let totalPossible = 0;
                    
                    if (s1 !== null && s2 !== null && sPr !== null) {
                        totalObtained = s1 + s2 + sPr;
                        totalPossible = 250;
                    } else if (s1 !== null && s2 !== null) {
                        totalObtained = s1 + s2;
                        totalPossible = 200;
                    } else if ((s1 !== null || s2 !== null) && sPr !== null) {
                        totalObtained = (s1 ?? s2 ?? 0) + sPr;
                        totalPossible = 150;
                    } else {
                        totalObtained = s1 ?? s2 ?? sPr ?? 0;
                        totalPossible = sPr !== null ? 50 : 100;
                    }

                    if (totalPossible > 0) {
                        const finalPerc = (totalObtained / totalPossible) * 100;
                        finalScoreValue = String(Math.round(finalPerc));
                        finalGradeValue = calculateGrade(finalScoreValue, gradingScheme);
                    }
                }
            }

            if (finalScoreValue !== null) { 
                validScoresCount++;
                resultsBySubject[subjectName] = { score: finalScoreValue, grade: finalGradeValue || '-' }; 
                
                let shouldCountInPerformance = true;
                if (isALevel) {
                    const studentCombo = student.stream || stream;
                    const comboData = classSpecificSettings?.combinationSubjects?.[studentCombo] || settings.combinationSubjects?.[studentCombo];
                    if (comboData && comboData.core) {
                        shouldCountInPerformance = comboData.core.includes(subjectName);
                    }
                }

                if (shouldCountInPerformance) {
                    const g = (finalGradeValue || '-').toUpperCase();
                    const pt = g === 'A' ? 1 : g === 'B' ? 2 : g === 'C' ? 3 : g === 'D' ? 4 : g === 'E' ? 5 : g === 'S' ? 6 : 7;
                    totalPointsForGpa += pt;
                    totalSubjectsSatForGpa++;
                }
            }
            else { resultsBySubject[subjectName] = { score: '-', grade: '-' }; }
        });

        const perfResults = Object.entries(resultsBySubject).filter(([name]) => {
            if (!isALevel) return true;
            const studentCombo = student.stream || stream;
            const comboData = classSpecificSettings?.combinationSubjects?.[studentCombo] || settings.combinationSubjects?.[studentCombo];
            return comboData?.core?.includes(name) ?? true;
        });

        const validFinalScores = perfResults.map(([_, r]) => parseFloat(r.score)).filter(s => !isNaN(s));
        const total = validFinalScores.reduce((sum, score) => sum + score, 0);
        const average = validFinalScores.length > 0 ? total / validFinalScores.length : 0;
        
        let grade = '-';
        if ((isPrimary || isTeacher) && gradingScheme) { grade = calculateGrade(String(Math.round(average)), gradingScheme); }
        
        let points = 0, division = '-';

        if (isALevel && gradingScheme && divisionScheme) {
            const studentCombination = student.stream;
            const comboData = settings.classSettings?.[student.class]?.combinationSubjects?.[studentCombination || ''] || settings.combinationSubjects?.[studentCombination || ''];
            const coreSubjects = comboData?.core || [];
            const principalSubjectResults = Object.entries(resultsBySubject).filter(([subjectName, result]) => coreSubjects.includes(subjectName) && result.grade && result.grade !== '-');
            const subjectsToConsider = 3;
            if (principalSubjectResults.length < subjectsToConsider) {
                division = 'INC';
                points = principalSubjectResults.map(([_, result]) => gradingScheme.find(gs => gs.grade === result.grade)?.points).filter((p): p is number => p !== undefined).reduce((sum, p) => sum + p, 0);
            } else {
                const studentPointsList = principalSubjectResults.map(([_, result]) => gradingScheme.find(gs => gs.grade === result.grade)?.points).filter((p): p is number => p !== undefined).sort((a, b) => a - b);
                points = studentPointsList.slice(0, subjectsToConsider).reduce((sum, p) => sum + p, 0);
                const divInfo = divisionScheme.find(d => points >= d.minPoints && points <= d.maxPoints); division = divInfo ? String(divInfo.division) : '0';
            }
        } else if (level === 'O-LEVEL' && gradingScheme && divisionScheme) {
            const studentPointsList = Object.values(resultsBySubject).map(r => gradingScheme.find(g => g.grade === r.grade)?.points).filter((p): p is number => p !== undefined).sort((a, b) => a - b);
            const subjectsToConsider = 7;
            if (studentPointsList.length < subjectsToConsider) { division = 'INC'; points = studentPointsList.reduce((sum,p) => sum+p, 0); }
            else { points = studentPointsList.slice(0, subjectsToConsider).reduce((sum, p) => sum + p, 0); const divInfo = divisionScheme.find(d => points >= d.minPoints && points <= d.maxPoints); division = divInfo ? String(divInfo.division) : '0'; }
        }

        if (strictIncomplete) {
            const allAssignedDone = validScoresCount >= assignedCount;
            if (!allAssignedDone || validScoresCount === 0) {
                division = 'INC';
            } else if (isALevel) {
                if (points < 3 || points > 21) {
                    division = 'INC';
                }
            } else if (level === 'O-LEVEL') {
                if (validScoresCount < 7) division = 'INC';
            }
        }

        return { studentId: student.id, studentName: student.name, examId: student.examId, gender: student.gender || '-', results: resultsBySubject, total, average, points, division, grade, stream: student.stream, assignedSubjects: student.assignedSubjects };
    });

    const getDivisionOrder = (div: string) => {
        const order: Record<string, number> = { 'I': 1, 'II': 2, 'III': 3, 'IV': 4, '0': 5, 'INC': 6, '-': 7 };
        return order[div] || 10;
    };

    const performanceSorted = [...reports].sort((a, b) => {
        const isAInc = a.division === 'INC';
        const isBInc = b.division === 'INC';
        
        if (isAInc && !isBInc) return 1;
        if (!isAInc && isBInc) return -1;
        if (isAInc && isBInc) return b.average - a.average;

        if (isALevel && stream === 'all' && rankGlobal) {
            if (a.points !== b.points) return a.points - b.points;
            const divA = getDivisionOrder(a.division);
            const divB = getDivisionOrder(b.division);
            if (divA !== divB) return divA - divB;
            return b.average - a.average;
        }

        if (sortByPoints && !isPrimary && !isTeacher) { 
            if (a.points !== b.points) return a.points - b.points; 
            return b.average - a.average; 
        }
        
        return b.average - a.average;
    });

    const reportsWithRank = performanceSorted.reduce<StudentReport[]>((acc, report, index) => {
        const position = (index > 0 && report.average === performanceSorted[index - 1]?.average && report.points === performanceSorted[index - 1]?.points) 
            ? acc[index - 1].position 
            : index + 1;
        acc.push({ ...report, position });
        return acc;
    }, []);

    let studentReportsForDisplay = [...reportsWithRank].sort((a, b) => {
        if (sortByExamId) {
            const idA = a.examId || '';
            const idB = b.examId || '';
            const getNumeric = (id: string) => {
                const parts = id.split('/');
                const last = parts[parts.length - 1];
                const num = parseInt(last);
                return isNaN(num) ? Infinity : num;
            };
            const nA = getNumeric(idA);
            const nB = getNumeric(idB);
            if (nA !== nB) return nA - nB;
            return idA.localeCompare(idB);
        }

        if (sortOrder === 'alpha') return a.studentName.localeCompare(b.studentName);
        if (sortOrder === 'femaleFirst') { if (a.gender === 'Female' && b.gender !== 'Female') return -1; if (a.gender !== 'Female' && b.gender === 'Female') return 1; return a.position - b.position; }
        if (sortOrder === 'maleFirst') { if (a.gender === 'Male' && b.gender !== 'Male') return -1; if (a.gender !== 'Male' && b.gender === 'Female') return 1; return a.position - b.position; }
        
        return a.position - b.position;
    });

    if (searchTerm.trim()) {
        studentReportsForDisplay = studentReportsForDisplay.filter(r => r.studentName.toLowerCase().includes(searchTerm.toLowerCase()));
    }

    const blocks: ResultBlock[] = [];
    const comboStatsArr: ComboDivisionStats[] = [];
    const uniqueCombosInSelectedContext = Array.from(new Set(studentReportsForDisplay.map(r => r.stream || 'N/A'))).sort();
    
    if (isALevel) {
        if (rankGlobal && stream === 'all' && !sortByExamId) {
             blocks.push({ comboName: "WHOLE SCHOOL RANKING", headers: subjectsForClass, reports: studentReportsForDisplay });
        } else {
            const combosToAnalyze = stream === 'all' ? uniqueCombosInSelectedContext : [stream];
            combosToAnalyze.forEach(combo => {
                const comboReports = studentReportsForDisplay.filter(r => (r.stream || 'N/A') === combo);
                if (comboReports.length === 0) return;
                const cData = classSpecificSettings?.combinationSubjects?.[combo] || settings.combinationSubjects?.[combo];
                const comboHeaders = subjectsForClass.filter(s => {
                    const sName = typeof s === 'string' ? s : s.name;
                    return cData ? ([...(cData.core || []), ...(cData.nonCore || [])].includes(sName)) : true;
                });
                blocks.push({ comboName: combo, headers: comboHeaders, reports: comboReports });
                
                const divObj: Record<string, number> = { 'I': 0, 'II': 0, 'III': 0, 'IV': 0, '0': 0 };
                let abs = 0, inc = 0, sat = 0;
                comboReports.forEach(r => {
                    const hasMarks = Object.values(r.results).some(v => v.score !== '-' && v.score !== '');
                    if (!hasMarks) abs++;
                    else { 
                        sat++; 
                        if (r.division === 'INC') inc++; 
                        else if (divObj[r.division] !== undefined) divObj[r.division]++; 
                    }
                });
                comboStatsArr.push({ name: combo, reg: comboReports.length, sat, absent: abs, inc, divisions: divObj });
            });
        }
    } else {
        blocks.push({ comboName: stream === 'all' ? t('allStreams') : stream, headers: subjectsForClass, reports: studentReportsForDisplay });
    }

    const attendance: GenderSummaryRow[] = [
        { gender: 'Male', reg: 0, sat: 0, abs: 0, inc: 0, divisions: {} },
        { gender: 'Female', reg: 0, sat: 0, abs: 0, inc: 0, divisions: {} },
        { gender: 'Total', reg: 0, sat: 0, abs: 0, inc: 0, divisions: {} }
    ];
    
    const useGradesForSummary = isPrimary || isTeacher;
    const divKeys = useGradesForSummary 
        ? gradingScheme.map(gs => gs.grade).sort()
        : ['I', 'II', 'III', 'IV', '0'];

    attendance.forEach(row => divKeys.forEach(k => row.divisions[k] = 0));

    studentReportsForDisplay.forEach(r => {
        const gender = r.gender === 'Female' ? 'Female' : 'Male';
        const targetRow = r.gender === 'Female' ? attendance[1] : attendance[0];
        const totalRow = attendance[2];

        [targetRow, totalRow].forEach(row => {
            row.reg++;
            const hasAnyResult = Object.values(r.results).some(res => res.score !== '-' && res.score !== '');
            
            if (!hasAnyResult) {
                row.abs++;
            } else {
                row.sat++;
                if (useGradesForSummary) {
                    const gradeVal = r.grade || '-';
                    if (row.divisions[gradeVal] !== undefined) row.divisions[gradeVal]++;
                } else {
                    if (r.division === 'INC') row.inc++;
                    else if (row.divisions[r.division] !== undefined) row.divisions[r.division]++;
                }
            }
        });
    });

    const subAnalysis: SubjectAnalysisRow[] = Array.from(new Set(subjectsForClass.map(s => typeof s === 'string' ? s : s.name))).map(sName => {
        const code = getSubjectCode(sName);
        const sanitizedSub = sName.replace(/[.#$\[\]\/]/g, '_');
        
        const assignedStudents = studentReportsForDisplay.filter(r => (r as any).assignedSubjects?.[sanitizedSub] ?? true);
        const reg = assignedStudents.length;
        const subjectResultsForExam = assignedStudents.map(r => r.results[sName]).filter(res => res && res.score !== '-' && res.score !== '');
        const sat = subjectResultsForExam.length;
        const abs = reg - sat;
        
        const gCounts: Record<string, number> = {};
        gradingScheme.forEach(gs => gCounts[gs.grade] = 0);
        let totalPointsForSubject = 0, totalScore = 0;
        subjectResultsForExam.forEach(res => {
            const scoreNum = parseFloat(res.score);
            if (!isNaN(scoreNum)) totalScore += scoreNum;
            if (gCounts[res.grade] !== undefined) gCounts[res.grade]++;
            
            const g = (res.grade || '-').toUpperCase();
            if (g !== '-') {
                const pt = g === 'A' ? 1 : g === 'B' ? 2 : g === 'C' ? 3 : g === 'D' ? 4 : g === 'E' ? 5 : g === 'S' ? 6 : 7;
                totalPointsForSubject += pt;
            }
        });
        const avgScore = sat > 0 ? totalScore / sat : 0;
        const gpa = sat > 0 ? totalPointsForSubject / sat : 0;
        const competency = calculateGrade(String(Math.round(avgScore)), gradingScheme);
        const failingGrades = gradingScheme.filter(gs => gs.description?.toLowerCase().includes('fail')).map(gs => gs.grade);
        const fail = subjectResultsForExam.filter(res => failingGrades.includes(res.grade)).length;
        const pass = sat - fail;
        return { name: sName, code, reg, sat, absent: abs, pass, fail, passPercentage: sat > 0 ? ((pass/sat)*100).toFixed(1) : '0.0', failPercentage: sat > 0 ? ((fail/sat)*100).toFixed(1) : '0.0', gpa, avgScore, competency: `${competency} (${gradingScheme.find(gs => gs.grade === competency)?.description || '-'})`, gradeCounts: gCounts, rank: 0 };
    }).sort((a, b) => {
        if (a.gpa === 0 && b.gpa !== 0) return 1;
        if (a.gpa !== 0 && b.gpa === 0) return -1;
        if (a.gpa !== b.gpa) return a.gpa - b.gpa;
        return b.avgScore - a.avgScore;
    });
    subAnalysis.forEach((s, i) => s.rank = i + 1);

    const schoolWideGpa = totalSubjectsSatForGpa > 0 ? (totalPointsForGpa / totalSubjectsSatForGpa) : 0;

    return { 
        tableHeaders: subjectsForClass, 
        studentReports: studentReportsForDisplay, 
        subjectAnalysis: subAnalysis, 
        aggregateSummaries: { 
            overallAvg: studentReportsForDisplay.length > 0 ? studentReportsForDisplay.reduce((a,b) => a+b.average, 0) / studentReportsForDisplay.length : 0, 
            overallGrade: calculateGrade(String(Math.round(studentReportsForDisplay.length > 0 ? studentReportsForDisplay.reduce((a,b) => a+b.average, 0) / studentReportsForDisplay.length : 0)), gradingScheme), 
            overallGpa: schoolWideGpa, 
            totalSat: studentReportsForDisplay.filter(r => r.total > 0).length, 
            totalPassed: studentReportsForDisplay.filter(r => !['F', 'E', 'S', '0', 'INC'].includes(isPrimary || isTeacher ? r.grade! : r.division) && r.total > 0).length, 
            contextPrefix: (isALevel && stream === 'all') ? 'School' : isALevel ? 'Combination' : 'Class' 
        }, 
        blocks, 
        comboStats: comboStatsArr, 
        attendanceStats: attendance, 
        useGradesForSummary, 
        divKeys, 
        gradingScheme 
    };
  }, [loading, year, className, stream, examType, allStudents, allResults, settings, sortOrder, hideEmptySubjects, profile, searchTerm, level, isPrimary, sortByPoints, sortByExamId, rankGlobal, getSubjectCode, t, isTeacher, strictIncomplete]);

  const handlePrint = () => { logDownload(); window.print(); }
  
  const handleDownloadPDF = async () => {
    if (!studentReports.length) return;
    setIsDownloadingPdf(true);
    logDownload();
    const input = document.getElementById('results-viewer-content');
    if (!input) { setIsDownloadingPdf(false); return; }
    try {
        const canvas = await html2canvas(input, { scale: 2, useCORS: true, logging: false, windowWidth: input.scrollWidth + 100 });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jspdf({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const ratio = pdfWidth / ((canvas.width * 25.4) / 96);
        const finalImgHeight = ((canvas.height * 25.4) / 96) * ratio;
        let heightLeft = finalImgHeight, position = 0;
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, finalImgHeight);
        heightLeft -= pdf.internal.pageSize.getHeight();
        while (heightLeft > 0) { position -= pdf.internal.pageSize.getHeight(); pdf.addPage(); pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, finalImgHeight); heightLeft -= pdf.internal.pageSize.getHeight(); }
        pdf.save(`Matokeo_${className}_${examType}_${year}.pdf`);
    } catch (error) { console.error(error); } finally { setIsDownloadingPdf(false); }
  };

  const handleExportExcel = () => {
    if (!studentReports.length) return;
    setIsDownloadingExcel(true);
    logDownload();
    try {
      const data = studentReports.map(report => {
          const row: any = {};
          if (showPosition) row[t('headerPosition')] = report.position;
          
          let idStr = '';
          if (showNames && showExamNumber) idStr = `${report.studentName} [${report.examId || 'N/A'}]`;
          else if (showNames) idStr = report.studentName;
          else if (showExamNumber) idStr = report.examId || 'N/A';
          else idStr = report.studentName; 

          row[t('headerName')] = idStr;
          row[t('headerGender')] = report.gender.charAt(0);
          tableHeaders.forEach(sub => {
              const sName = typeof sub === 'string' ? sub : sub.name;
              const res = report.results[sName];
              const abbr = getSubjectAbbreviation(sub).toUpperCase();
              
              const sanitizedSub = sName.replace(/[.#$\[\]\/]/g, '_');
              const isAssigned = (report as any).assignedSubjects?.[sanitizedSub] ?? true;

              if (!isAssigned) {
                  row[abbr] = '';
              } else if (res && res.score && res.score.trim() !== '-') {
                  const scoreOnly = String(res.score).replace(/[a-zA-Z]/g, '');
                  row[abbr] = separateScoreAndGrade ? `${scoreOnly}-${res.grade}` : `${scoreOnly}${res.grade}`;
              } else {
                  row[abbr] = hideDashes ? '' : '-';
              }
          });
          row[t('headerTotal')] = report.total;
          row[t('headerAverage')] = report.average.toFixed(1);
          if (!isPrimary && !isTeacher) row[t('headerPoints')] = report.points;
          row[(isPrimary || isTeacher) ? t('headerGrade') : t('headerDivision')] = (isPrimary || isTeacher) ? (report.grade || '-') : report.division;
          return row;
      });
      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Results");
      XLSX.writeFile(workbook, `Matokeo_${className}_${examType}_${year}.xlsx`);
    } catch (error) { console.error(error); } finally { setIsDownloadingExcel(false); }
  };

  const logDownload = () => {
    if (!database) return;
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const downloadRef = ref(database, `usageStats/downloads/${todayStr}/count`);
    runTransaction(downloadRef, (current) => (current || 0) + 1).catch(() => {});
  };

  const showResults = year && className && examType;

  if (loading) return <main className="flex flex-1 items-center justify-center min-h-[400px]"><div className="animate-pulse-bright"><Logo showText={false} /></div></main>;

  return (
    <div className="flex flex-1 flex-col gap-4 min-w-0 min-h-screen bg-transparent w-full">
        {isLandscape && <style dangerouslySetInnerHTML={{ __html: '@media print { @page { size: A4 landscape; } }' }} />}
        <div className="no-print p-4 w-full">
            <h2 className="necta-header text-lg sm:text-xl">{t('resultsAndAnalysis')}</h2>
            <p className="text-center text-xs mt-2 mb-6">{t('resultsAndAnalysisDesc')}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                <Select value={year} onValueChange={v => setYear(v)} disabled={isYearLocked}><SelectTrigger className="necta-input"><SelectValue placeholder={t('selectYear')} /></SelectTrigger>
                <SelectContent>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent></Select>
                <Select value={className} onValueChange={c => setClassName(c)} disabled={!year}><SelectTrigger className="necta-input"><SelectValue placeholder={t('selectClass')} /></SelectTrigger>
                <SelectContent>{availableClasses.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
                 <Select value={stream} onValueChange={setStream} disabled={!className}>
                    <SelectTrigger className="necta-input"><SelectValue placeholder={isALevel ? t('selectCombination') : t('selectStream')} /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{isALevel ? t('allCombinations') : t('allStreams')}</SelectItem>
                        {!isALevel && <SelectItem value="none">{t('noStream')}</SelectItem>}
                        {classStreams?.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                </Select>
                <Select value={examType} onValueChange={setExamType} disabled={!className}><SelectTrigger className="necta-input"><SelectValue placeholder={t('selectExam')} /></SelectTrigger>
                <SelectContent>{availableExams.map(et => <SelectItem key={et} value={et}>{et}</SelectItem>)}</SelectContent></Select>
            </div>
            
            {showResults && (
                <div className="mt-6 space-y-6 w-full">
                    <div className="flex flex-wrap items-center justify-center gap-3 border-t border-dashed border-[#90caf9] pt-6">
                        <Button variant="outline" className={cn("h-11 px-6 font-bold shadow-md transition-all", showOptions ? "bg-slate-700 text-white" : "bg-yellow-400 hover:bg-yellow-500 text-black border-yellow-600")} onClick={() => setShowOptions(!showOptions)}>{showOptions ? <ChevronUp className="mr-2 h-4 w-4" /> : <SlidersHorizontal className="mr-2 h-4 w-4" />}{t('optionsAndActions')}</Button>
                        <Button className="necta-button bg-blue-600 hover:bg-blue-700 h-11 px-6" onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> {t('print')}</Button>
                        <Button className="necta-button bg-[#4a148c] hover:bg-[#380f6b] h-11 px-6" onClick={handleDownloadPDF} disabled={isDownloadingPdf}>{isDownloadingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <FileDown className="mr-2 h-4 w-4" />} {t('downloadPdf')}</Button>
                        <Button className="necta-button bg-green-700 hover:bg-green-800 h-11 px-6" onClick={handleExportExcel} disabled={isDownloadingExcel}>{isDownloadingExcel ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <FileSpreadsheet className="mr-2 h-4 w-4" />} {t('exportExcel')}</Button>
                    </div>

                    {showOptions && (
                        <Card className="w-full border-2 border-indigo-100 bg-white shadow-xl rounded-[2rem] overflow-hidden animate-in slide-in-from-top-4 duration-300">
                            <CardHeader className="bg-indigo-50/50 border-b py-4"><CardTitle className="text-sm font-black uppercase text-indigo-900 flex items-center gap-2"><Sliders className="h-4 w-4" /> Customization & Visibility Control</CardTitle></CardHeader>
                            <CardContent className="p-6 space-y-10">
                                <div className="space-y-6">
                                    <h3 className="font-bold text-indigo-900 uppercase text-xs py-2 bg-indigo-50 px-4 rounded-xl">1. Visibility & Layout</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 px-2">
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between"><Label htmlFor="summary-mode" className="text-xs cursor-pointer font-bold text-primary">{t('showSummaries')}</Label><Switch id="summary-mode" checked={showSummaries} onCheckedChange={setShowSummaries} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="hide-bottom-tables" className="text-xs cursor-pointer font-bold text-red-600">{t('hideBottomTables')}</Label><Switch id="hide-bottom-tables" checked={hideBottomTables} onCheckedChange={setHideBottomTables} /></div>
                                            {!isTeacher && <div className="flex items-center justify-between"><Label htmlFor="hide-div-summary" className="text-xs cursor-pointer font-bold text-red-600">{t('hideDivisionSummary')}</Label><Switch id="hide-div-summary" checked={hideDivisionSummary} onCheckedChange={setHideDivisionSummary} /></div>}
                                            <div className="flex items-center justify-between"><Label htmlFor="hide-all-extra" className="text-xs cursor-pointer font-black text-destructive">{t('hideAllExtraTables')}</Label><Switch id="hide-all-extra" checked={hideAllSummaries} onCheckedChange={hideAllSummaries ? () => { setHideAllSummaries(false); setHideDivisionSummary(false); setHideBottomTables(false); } : () => { setHideAllSummaries(true); setHideDivisionSummary(true); setHideBottomTables(true); }} /></div>
                                        </div>
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between"><Label htmlFor="view-mode" className="text-xs cursor-pointer">{t('viewAsCard')}</Label><Switch id="view-mode" checked={isCardView} onCheckedChange={setIsCardView} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="show-position" className="text-xs cursor-pointer">{t('showPosition')}</Label><Switch id="show-position" checked={showPosition} onCheckedChange={setShowPosition} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="show-names" className="text-xs cursor-pointer">{t('showNames')}</Label><Switch id="show-names" checked={showNames} onCheckedChange={setShowNames} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="show-exam-no" className="text-xs cursor-pointer font-bold text-indigo-600">{t('showExamNumber')}</Label><Switch id="show-exam-no" checked={showExamNumber} onCheckedChange={setShowExamNumber} /></div>
                                        </div>
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between"><Label htmlFor="hide-empty" className="text-xs cursor-pointer">{t('hideEmptySubjects')}</Label><Switch id="hide-empty" checked={hideEmptySubjects} onCheckedChange={setHideEmptySubjects} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="hide-dashes" className="text-xs cursor-pointer">{t('hideDashes')}</Label><Switch id="hide-dashes" checked={hideDashes} onCheckedChange={setHideDashes} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="separate-score-grade" className="text-xs cursor-pointer">{t('separateScoreGrade')}</Label><Switch id="separate-score-grade" checked={separateScoreAndGrade} onCheckedChange={setSeparateScoreAndGrade} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="landscape-toggle" className="text-xs font-bold text-indigo-700 cursor-pointer">{t('landscapePrint')}</Label><Switch id="landscape-toggle" checked={isLandscape} onCheckedChange={setIsLandscape} /></div>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <h3 className="font-bold text-indigo-900 uppercase text-xs py-2 bg-indigo-50 px-4 rounded-xl">2. Sorting & Customization</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 px-2">
                                        <div className="space-y-4">
                                            <div className="space-y-2">
                                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">{t('sortBy')}</Label>
                                                <Select value={sortOrder} onValueChange={setSortOrder}>
                                                    <SelectTrigger className="necta-input h-10">
                                                        <SelectValue placeholder={t('sortByPlaceholder')} />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="performance">{t('sortByPerformance')}</SelectItem>
                                                        <SelectItem value="alpha">{t('sortByAlphabetical')}</SelectItem>
                                                        <SelectItem value="femaleFirst">{t('sortByFemaleFirst')}</SelectItem>
                                                        <SelectItem value="maleFirst">{t('sortByMaleFirst')}</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="flex items-center justify-between p-3 bg-muted/20 rounded-xl">
                                                <Label htmlFor="edit-header-mode" className="text-xs font-black uppercase text-indigo-900 cursor-pointer">{t('editHeader')}</Label>
                                                <Switch id="edit-header-mode" checked={isHeaderEditMode} onCheckedChange={setIsHeaderEditMode} />
                                            </div>
                                            {isHeaderEditMode && (
                                                <div className="grid grid-cols-1 gap-3 p-6 border-2 border-dashed border-primary/20 bg-primary/5 rounded-2xl">
                                                    <div className="space-y-1"><Label className="text-[10px] font-bold uppercase">Line 1 (Nation)</Label><Input value={headerLine1} onChange={e => setHeaderLine1(e.target.value)} className="necta-input h-9" /></div>
                                                    <div className="space-y-1"><Label className="text-[10px] font-bold uppercase">Line 2 (School Name)</Label><Input value={headerLine3} onChange={e => setHeaderLine3(e.target.value)} className="necta-input h-9" /></div>
                                                    <div className="space-y-1"><Label className="text-[10px] font-bold uppercase">Line 3 (Exam Series)</Label><Input value={headerLine2} onChange={e => setHeaderLine2(e.target.value)} className="necta-input h-9" /></div>
                                                </div>
                                            )}
                                        </div>
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between p-4 border-2 border-primary/20 bg-primary/5 rounded-2xl">
                                                <div>
                                                    <Label htmlFor="sort-by-exam-number" className="text-xs font-black uppercase text-primary cursor-pointer flex items-center gap-2"><Hash className="h-4 w-4" /> {t('sortByExamNumber')}</Label>
                                                    <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">Numerical Ascending Sort</p>
                                                </div>
                                                <Switch id="sort-by-exam-number" checked={sortByExamId} onCheckedChange={setSortByExamId} />
                                            </div>

                                            {!isPrimary && !isTeacher && (
                                                <div className="flex items-center justify-between p-4 border-2 border-primary/20 bg-primary/5 rounded-2xl">
                                                    <div>
                                                        <Label htmlFor="sort-by-points-master" className="text-xs font-black uppercase text-primary cursor-pointer">{t('sortByPoints')}</Label>
                                                        <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">Points (Kamili) {'>'} Wastani (Tie-breaker)</p>
                                                    </div>
                                                    <Switch id="sort-by-points-master" checked={sortByPoints} onCheckedChange={setSortByPoints} />
                                                </div>
                                            )}
                                            {isALevel && stream === 'all' && !isTeacher && (
                                                <div className="flex items-center justify-between p-4 border-2 border-indigo-200 bg-indigo-50/50 rounded-2xl">
                                                    <div>
                                                        <Label htmlFor="rank-global" className="text-xs font-black uppercase text-indigo-700 cursor-pointer">{t('rankGlobal')}</Label>
                                                        <p className="text-[9px] font-bold text-muted-foreground uppercase mt-1">Pool everyone for school-wide ranking</p>
                                                    </div>
                                                    <Switch id="rank-global" checked={rankGlobal} onCheckedChange={setRankGlobal} />
                                                </div>
                                            )}
                                            <div className="p-4 border-2 border-red-100 bg-red-50/30 rounded-2xl space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <AlertCircle className="h-4 w-4 text-red-600" />
                                                        <Label htmlFor="strict-inc" className="text-xs font-black uppercase text-red-800 cursor-pointer">{t('strictIncomplete')}</Label>
                                                    </div>
                                                    <Switch id="strict-inc" checked={strictIncomplete} onCheckedChange={setStrictIncomplete} />
                                                </div>
                                                <p className="text-[9px] font-medium text-red-600/70 leading-relaxed italic">{t('strictIncompleteDesc')}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <Accordion type="single" collapsible className="w-full">
                                    <AccordionItem value="subject-codes" className="border-none">
                                        <AccordionTrigger className="hover:no-underline p-0">
                                            <h3 className="font-bold text-indigo-900 uppercase text-xs py-2 bg-indigo-50 px-4 rounded-xl w-full text-left flex items-center gap-2">
                                                <Wrench className="h-4 w-4" /> 3. {t('manageSubjectCodes')}
                                            </h3>
                                        </AccordionTrigger>
                                        <AccordionContent className="pt-6 px-2">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                                                {Array.from(new Set((settings?.subjects || []).map(s => typeof s === 'string' ? s : s.name))).map(subjectName => (
                                                    <div key={subjectName} className="space-y-1">
                                                        <Label className="text-[10px] font-bold uppercase truncate block">{subjectName}</Label>
                                                        <Input value={getSubjectCode(subjectName)} onChange={(e) => setLocalCodes(prev => ({ ...prev, [subjectName]: e.target.value }))} onBlur={(e) => handleUpdateCode(subjectName, e.target.value)} className="h-8 necta-input text-xs font-black uppercase" />
                                                    </div>
                                                ))}
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                </Accordion>
                            </CardContent>
                        </Card>
                    )}

                    <div className="max-w-4xl mx-auto w-full relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input className="necta-input pl-10 h-11 bg-white" placeholder={t('searchByNamePlaceholder')} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                </div>
            )}
        </div>

        <div className="mt-0 p-4 bg-white w-full overflow-hidden" id="results-viewer-content">
            {showResults && (
              <div className="space-y-4 w-full">
                <div className="hidden print-only w-full mb-8 border-b-2 border-black pb-4 bg-white">
                    <div className="flex items-center justify-between w-full bg-white">
                        <div className="w-24 h-24 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden bg-white">
                            <img src="https://i.imgur.com/LMlW8DE.png" alt="Nation" className="w-full h-full object-contain p-2" crossOrigin="anonymous" />
                        </div>
                        <div className="flex-1 text-center px-4 flex flex-col gap-1 bg-white">
                            <h1 className="text-[14pt] font-black uppercase leading-tight tracking-tight text-black">{headerLine1}</h1>
                            <h3 className="text-[18pt] font-black uppercase leading-tight text-[#4a148c] mt-1">{headerLine3}</h3>
                            <div className="flex justify-center my-1 bg-white">
                                <div className="border border-black px-8 py-1 inline-block bg-white">
                                    <h2 className="text-[12pt] font-black uppercase leading-tight text-black">{headerLine2}</h2>
                                </div>
                            </div>
                            <p className="text-[11pt] font-bold uppercase leading-tight text-black">CLASS: {className.toUpperCase()} {stream !== 'all' && stream !== 'none' ? `- ${stream.toUpperCase()}` : ''}</p>
                        </div>
                        <div className="w-24 h-24 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden bg-white">
                            <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" crossOrigin="anonymous" />
                        </div>
                    </div>
                </div>

                {showSummaries && aggregateSummaries && !hideDivisionSummary && !hideAllSummaries && (
                  <div className="animate-in fade-in duration-500 flex flex-col items-center gap-1 pb-4 bg-white w-full">
                    <div className="w-full max-w-[700px] bg-white">
                        <div className="text-left mb-1">
                            <h3 className="font-black text-[9pt] uppercase tracking-tight text-slate-900">{ useGradesForSummary ? t('gradeSummary') : t('divisionPerformance') }</h3>
                        </div>
                        <table className="necta-table print-compact-table w-full font-serif border-[1.5pt] border-black">
                          <thead>
                              <tr className="bg-slate-100">
                                  <th className="font-black text-[9pt] border-black border text-left px-2">GENDER</th>
                                  {divKeys.map(k => <th key={k} className="font-black text-[9pt] border-black border">{k}</th>)}
                                  {!useGradesForSummary && <th className="font-black text-[9pt] border-black border">{t('incomplete')}</th>}
                                  <th className="font-black text-[9pt] border-black border">ABS</th>
                              </tr>
                          </thead>
                          <tbody>
                              {attendanceStats.map((row, i) => (
                                  <tr key={i} className={cn(row.gender === 'Total' ? "font-black bg-slate-50" : "", row.gender === 'Female' ? "bg-cyan-50" : "bg-white")}>
                                      <td className="font-black py-1 text-[9pt] text-left border-black border uppercase px-2">{row.gender}</td>
                                      {divKeys.map(k => (
                                          <td key={k} className="py-1 text-[10pt] border-black border text-center">{row.divisions[k] || 0}</td>
                                      ))}
                                      {!useGradesForSummary && <td className="py-1 text-[10pt] border-black border text-center">{row.inc}</td>}
                                      <td className="py-1 text-[10pt] border-black border text-center">{row.abs}</td>
                                  </tr>
                              ))}
                          </tbody>
                        </table>
                    </div>
                    <div className="w-full max-w-[850px] flex justify-between items-center py-4 border-b border-t border-slate-200 mt-4 text-[10pt] font-serif uppercase text-slate-500 bg-white">
                        <div className="flex gap-1">{aggregateSummaries.contextPrefix.toUpperCase()} AVERAGE: <span className="font-black text-indigo-700">{aggregateSummaries.overallAvg.toFixed(2)}</span></div>
                        <div className="flex gap-1">{aggregateSummaries.contextPrefix.toUpperCase()} GPA: <span className="font-black text-indigo-700">{aggregateSummaries.overallGpa.toFixed(4)}</span></div>
                        <div className="flex gap-1">{aggregateSummaries.contextPrefix.toUpperCase()} GRADE/DIVISION: <span className="font-black text-slate-900">{aggregateSummaries.overallGrade} ({gradingScheme.find(gs => gs.grade === aggregateSummaries.overallGrade)?.description || ''})</span></div>
                    </div>
                  </div>
                )}
                
                <div className={cn("print-table-view pt-0 bg-white w-full", isCardView ? "hidden" : "block")}>
                    <div className="overflow-x-auto print:overflow-visible bg-white space-y-0 w-full">
                        {blocks.map((block, bIdx) => (
                            <div key={block.comboName} className="bg-white mb-0 print:break-inside-auto w-full">
                                <div className="bg-slate-200 border-x-2 border-t-2 border-black p-2 font-black text-[10pt] uppercase text-left">
                                    RESULTS FOR {block.comboName}
                                </div>
                                <Table className={cn(
                                    "necta-table font-serif mt-0 w-full min-w-full border-black border-[1.5pt]",
                                    bIdx < blocks.length - 1 ? "border-b-0" : "" 
                                )}>
                                    <TableHeader>
                                        <TableRow className="bg-slate-100">
                                            {showPosition && <TableHead className="w-10 border-black border text-[9pt] font-black text-center">POS</TableHead>}
                                            <TableHead className="student-name-cell whitespace-nowrap border-black border text-[9pt] font-black text-left">{t('headerName')}</TableHead>
                                            <TableHead className="w-10 text-center border-black border text-[9pt] font-black">SEX</TableHead>
                                            {block.headers.map(subject => (
                                                <TableHead key={typeof subject === 'string' ? subject : subject.name} className="uppercase text-center border-black border text-[9pt] font-black">
                                                    {getSubjectAbbreviation(subject)}
                                                </TableHead>
                                            ))}
                                            <TableHead className="w-14 border-black border text-[9pt] font-black text-center">TOT</TableHead>
                                            <TableHead className="w-14 border-black border text-[9pt] font-black text-center">AVG</TableHead>
                                            {!isPrimary && !isTeacher && <TableHead className="w-14 border-black border text-[9pt] font-black text-center">PNTS</TableHead>}
                                            <TableHead className="w-14 border-black border text-[9pt] font-black text-center">
                                                { (isPrimary || isTeacher) ? 'GRD' : 'DIV' }
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {block.reports.length > 0 ? (
                                            block.reports.map((report, rIdx) => {
                                                return (
                                                    <TableRow key={report.studentId} className={cn("border-black print:break-inside-avoid", (rIdx + 1) % 2 === 0 ? "bg-cyan-50" : "bg-white")}>
                                                        {showPosition && <TableCell className="font-bold border-black border text-[9pt] text-center">{report.position}</TableCell>}
                                                        <TableCell className="student-name-cell border-black border text-[9pt] text-left">
                                                            <div className="flex flex-col">
                                                                {showNames && <span className="uppercase font-bold whitespace-nowrap">{report.studentName}</span>}
                                                                {showExamNumber && <span className="text-[7pt] font-mono text-primary font-black mt-0.5">{report.examId || 'N/A'}</span>}
                                                                {!showNames && !showExamNumber && <span className="uppercase font-bold whitespace-nowrap">{report.studentName}</span>}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="text-center border-black border text-[9pt]">{report.gender.charAt(0)}</TableCell>
                                                        {block.headers.map(subject => {
                                                            const subjectName = typeof subject === 'string' ? subject : subject.name;
                                                            
                                                            const sanitizedSub = subjectName.replace(/[.#$\[\]\/]/g, '_');
                                                            const isAssigned = (report as any).assignedSubjects?.[sanitizedSub] ?? true;
                                                            
                                                            if (!isAssigned) {
                                                                return <TableCell key={subjectName} className="border-black border text-[9pt] text-center"></TableCell>;
                                                            }

                                                            const res = report.results[subjectName];
                                                            const hasValue = res && res.score && res.score.trim() !== '' && res.score.trim() !== '-';
                                                            
                                                            let displayValue = hideDashes ? '' : '-';
                                                            if (hasValue) {
                                                                const scoreOnly = String(res.score).replace(/[a-zA-Z]/g, '');
                                                                displayValue = separateScoreAndGrade ? `${scoreOnly}-${res.grade}` : `${scoreOnly}${res.grade}`;
                                                            }
                                                            
                                                            return (<TableCell key={subjectName} className="border-black border text-[9pt] text-center">{displayValue}</TableCell>);
                                                        })}
                                                        <TableCell className="font-bold border-black border text-[9pt] text-center">{report.total}</TableCell>
                                                        <TableCell className="font-bold border-black border text-[9pt] text-center">{report.average.toFixed(1)}</TableCell>
                                                        {!isPrimary && !isTeacher && <TableCell className="font-bold border-black border text-[9pt] text-center">{report.points}</TableCell>}
                                                        <TableCell className="font-black border-black border text-[9pt] text-center">
                                                            { (isPrimary || isTeacher) ? report.grade : report.division }
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })
                                        ) : (
                                            <TableRow><TableCell colSpan={100} className="h-24 text-center">No Results</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        ))}
                    </div>
                </div>

                {!hideBottomTables && !hideAllSummaries && (
                  <div className="space-y-10 mt-10 print:mt-12 bg-white w-full">
                      {isALevel && stream === 'all' && comboStats.length > 0 && !isTeacher && (
                          <div className="print-section bg-white w-full">
                              <h3 className="font-black text-[10pt] uppercase mb-2 border-b-2 border-black pb-1 text-slate-900">
                                  {t('divPerCombo')}
                              </h3>
                              <div className="w-full">
                                  <table className="necta-table font-serif border-[1.5pt] border-black w-full">
                                      <thead>
                                          <tr className="bg-slate-100">
                                              <th className="font-black text-[9pt] border-black border text-left px-2">COMBINATION</th>
                                              <th className="font-black text-[9pt] border-black border">{t('regist')}</th>
                                              <th className="font-black text-[9pt] border-black border">{t('sat')}</th>
                                              <th className="font-black text-[9pt] border-black border">{t('abs')}</th>
                                              {['I', 'II', 'III', 'IV', '0'].map(k => <th key={k} className="border-black border">{k}</th>)}
                                              <th className="font-black text-[9pt] border-black border">{t('incomplete')}</th>
                                          </tr>
                                      </thead>
                                      <tbody>
                                          {comboStats.map((stat, i) => (
                                              <tr key={stat.name} className={cn(i % 2 === 0 ? "bg-white" : "bg-cyan-50")}>
                                                  <td className="font-black py-1 text-[9pt] text-left border-black border uppercase px-2">{stat.name}</td>
                                                  <td className="py-1 text-[10pt] border-black border text-center">{stat.reg}</td>
                                                  <td className="py-1 text-[10pt] border-black border text-center">{stat.sat}</td>
                                                  <td className="py-1 text-[10pt] border-black border text-center">{stat.absent}</td>
                                                  {['I', 'II', 'III', 'IV', '0'].map(k => (
                                                      <td key={k} className="py-1 text-[10pt] border-black border text-center">{stat.divisions[k] || 0}</td>
                                                  ))}
                                                  <td className="py-1 text-[10pt] border-black border text-center">{stat.inc}</td>
                                              </tr>
                                          ))}
                                      </tbody>
                                  </table>
                              </div>
                          </div>
                      )}

                      <div className="print-section bg-white w-full">
                          <h3 className="font-black text-[10pt] uppercase mb-2 border-b-2 border-black pb-1 text-slate-900">
                              {t('overallSummary')}
                          </h3>
                          <div className="w-full max-w-[800px]">
                              <table className="necta-table font-serif border-[1.5pt] border-black w-full">
                                  <thead>
                                      <tr className="bg-slate-100">
                                          <th className="font-black text-[9pt] border-black border text-left px-2">GENDER</th>
                                          <th className="font-black text-[9pt] border-black border">{t('regist')}</th>
                                          <th className="font-black text-[9pt] border-black border">{t('sat')}</th>
                                          <th className="font-black text-[9pt] border-black border">{t('abs')}</th>
                                          {divKeys.map(k => <th key={k} className="font-black text-[9pt] border-black border">{k}</th>)}
                                          {!useGradesForSummary && <th className="font-black text-[9pt] border-black border">{t('incomplete')}</th>}
                                      </tr>
                                  </thead>
                                  <tbody>
                                      {attendanceStats.map((row, i) => (
                                          <tr key={i} className={cn(row.gender === 'Total' ? "font-black bg-slate-100" : "", row.gender === 'Female' ? "bg-cyan-50" : "bg-white")}>
                                              <td className="font-black py-1 text-[9pt] text-left border-black border uppercase px-2">{row.gender}</td>
                                              <td className="py-1 text-[10pt] border-black border text-center">{row.reg}</td>
                                              <td className="py-1 text-[10pt] border-black border text-center">{row.sat}</td>
                                              <td className="py-1 text-[10pt] border-black border text-center">{row.abs}</td>
                                              {divKeys.map(k => (
                                                  <td key={k} className="py-1 text-[10pt] border-black border text-center">{row.divisions[k] || 0}</td>
                                              ))}
                                              {!useGradesForSummary && <td className="py-1 text-[10pt] border-black border text-center">{row.inc}</td>}
                                          </tr>
                                      ))}
                                  </tbody>
                              </table>
                          </div>
                      </div>

                      <div className="print-section bg-white w-full">
                          <h3 className="font-black text-[10pt] uppercase mb-2 border-b-2 border-black pb-1 text-slate-900">
                              {t('subjectPerformance')}
                          </h3>
                          <div className="overflow-x-auto w-full">
                              <table className="necta-table font-serif border-[1.5pt] border-black text-[8.5pt] w-full">
                                  <thead>
                                      <tr className="bg-slate-100">
                                          <th className="border-black border px-1 font-black">{t('code')}</th>
                                          <th className="border-black border px-2 text-left font-black">{t('subjectName')}</th>
                                          <th className="border-black border font-black">{t('regist')}</th>
                                          <th className="border-black border font-black">{t('sat')}</th>
                                          <th className="border-black border font-black">{t('abs')}</th>
                                          {gradingScheme.map(gs => <th key={gs.grade} className="border-black border font-black">{gs.grade}</th>)}
                                          <th className="border-black border font-black">{t('pass')}</th>
                                          <th className="border-black border text-center">{t('fail')}</th>
                                          <th className="border-black border font-black text-center">{t('gpa')}</th>
                                          <th className="border-black border font-black text-center">{t('competency')}</th>
                                          <th className="border-black border font-black text-center">{t('rankHeader')}</th>
                                      </tr>
                                  </thead>
                                  <tbody>
                                      {subjectAnalysis.map((row, rIdx) => (
                                          <tr key={row.name} className={cn("hover:bg-muted/10", rIdx % 2 !== 0 ? "bg-cyan-50" : "bg-white")}>
                                              <td className="border-black border font-bold text-center">{row.code}</td>
                                              <td className="border-black border px-2 text-left uppercase font-bold">{row.name}</td>
                                              <td className="border-black border text-center">{row.reg}</td>
                                              <td className="border-black border text-center">{row.sat}</td>
                                              <td className="border-black border text-center">{row.absent}</td>
                                              {gradingScheme.map(gs => (
                                                  <td key={gs.grade} className="border-black border text-center">{row.gradeCounts[gs.grade] || 0}</td>
                                              ))}
                                              <td className="border-black border font-black text-center">{row.pass}</td>
                                              <td className="border-black border text-center">{row.fail}</td>
                                              <td className="border-black border font-black text-center">{row.gpa.toFixed(4)}</td>
                                              <td className="border-black border whitespace-nowrap text-center text-[7pt] uppercase font-bold">{row.competency.split(' ')[0]}</td>
                                              <td className="border-black border font-black text-center">{row.rank}</td>
                                          </tr>
                                      ))}
                                  </tbody>
                              </table>
                          </div>
                      </div>
                  </div>
                )}

                <div className="hidden print-only mt-24 bg-white">
                    <div className="grid grid-cols-2 gap-x-24 gap-y-12 bg-white">
                        {/* Left Side: Academic Master */}
                        <div className="flex flex-col items-center space-y-3 bg-white">
                            <div className="w-full border-b border-black h-12 flex items-center justify-center">
                                <span className="font-signature text-3xl text-primary">{profile?.name}</span>
                            </div>
                            <div className="text-center">
                                <p className="font-black uppercase text-[10px] tracking-widest text-black">Academic Master / Office Seal</p>
                                <p className="text-[8px] font-bold text-slate-500 uppercase mt-1 italic">Verified via MRS Terminal: {profile?.schoolId}</p>
                            </div>
                        </div>

                        {/* Right Side: Headteacher */}
                        <div className="flex flex-col items-center space-y-3 bg-white">
                            <div className="w-full border-b border-black h-12 flex items-center justify-center">
                                <span className="font-signature text-3xl text-primary">{settings?.headteacherSignature || '................................'}</span>
                            </div>
                            <div className="text-center">
                                <p className="font-black uppercase text-[10px] tracking-widest text-black">Head of School / Official Stamp</p>
                                <p className="text-[8px] font-bold text-slate-500 uppercase mt-1 italic">Date: {new Date().toLocaleDateString()}</p>
                            </div>
                        </div>
                    </div>
                    
                    <div className="mt-16 text-center opacity-30">
                        <p className="text-[7px] font-black uppercase tracking-[0.4em] text-black">Official Academic Record via Malosha Results System (MRS)</p>
                    </div>
                </div>
              </div>
            )}
            {!showResults && (
                <div className="flex-1 flex items-center justify-center py-40 opacity-30 necta-results-container border-4 border-dashed rounded-[3rem] bg-white no-print">
                    <div className="text-center space-y-4">
                        <Info className="h-20 w-20 mx-auto text-primary" />
                        <p className="font-black uppercase tracking-[0.2em] text-xl text-center px-10">{t('pleaseSelectCriteria')}</p>
                    </div>
                </div>
            )}
        </div>
    </div>
  );
}