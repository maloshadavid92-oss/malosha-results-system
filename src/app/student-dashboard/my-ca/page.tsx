'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useDatabase, useList, useObject } from '@/firebase';
import { ref } from 'firebase/database';
import {
  Loader2,
  Lock,
  TrendingUp,
  Activity,
  AlertTriangle,
  Download,
  BarChart2,
  MessageCircle,
  ShieldAlert,
  Printer,
  Globe,
  GraduationCap,
  FileText,
  CalendarRange,
  BookOpen,
  CalendarDays,
  Award,
  CheckCircle2,
} from 'lucide-react';
import type {
  StudentResult,
  SchoolSettings,
  Student,
  ReportCardMeta,
  Subject,
  ResultVisibility,
} from '@/lib/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useStudentSession } from '@/hooks/use-student-session';
import { calculateGrade } from '@/lib/grading';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import html2canvas from 'html2canvas';
import { getDefaultDivisionScheme } from '@/lib/divisions';
import { format } from 'date-fns';
import { Logo } from '@/components/logo';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { Label } from '@/components/ui/label';
import { StudentCaAnalytics } from '@/components/student-ca-analytics';

const TANZANIA_EMBLEM_URL = 'https://i.imgur.com/LMlW8DE.png';

function formatShortSignature(raw?: string): string {
  const cleaned = (raw || '').trim();
  if (!cleaned) return 'H.M.';
  if (cleaned.length <= 13 && cleaned.includes('.')) return cleaned;
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const firstInitial = parts[0].charAt(0).toUpperCase();
    const last = parts[parts.length - 1];
    const shortLast = last.length > 10 ? last.slice(0, 10) : last;
    return `${firstInitial}. ${shortLast}`;
  }
  return cleaned.length > 12 ? `${cleaned.slice(0, 10)}.` : cleaned;
}

function getGradeBadgeStyle(grade: string): string {
  if (grade === 'A') return 'text-emerald-800 bg-emerald-50 border-emerald-200';
  if (grade === 'B') return 'text-sky-800 bg-sky-50 border-sky-200';
  if (grade === 'C') return 'text-amber-800 bg-amber-50 border-amber-200';
  if (grade === 'D') return 'text-orange-800 bg-orange-50 border-orange-200';
  if (['E', 'F'].includes(grade)) return 'text-rose-800 bg-rose-50 border-rose-200';
  return 'text-slate-600 bg-slate-100 border-slate-200';
}

function getGradeRemark(grade: string, lang: 'sw' | 'en'): string {
  const mapSw: Record<string, string> = {
    A: 'Bora Sana',
    B: 'Vizuri Sana',
    C: 'Vizuri',
    D: 'Wastani',
    E: 'Dhaifu',
    F: 'Feli',
  };
  const mapEn: Record<string, string> = {
    A: 'Distinction',
    B: 'Very Good',
    C: 'Credit',
    D: 'Pass',
    E: 'Marginal',
    F: 'Fail',
  };
  return (lang === 'sw' ? mapSw[grade] : mapEn[grade]) || '—';
}

const translations = {
  sw: {
    portalTitle: 'Tathmini Endelevu & Matokeo (My CA)',
    portalSubtitle: 'Rekodi Rasmi ya Kitaaluma na Uchambuzi wa Maendeleo ya Mwanafunzi',
    selectYear: 'Mwaka wa Masomo',
    selectExam: 'Mtihani / Muhula',
    selectLanguage: 'Lugha ya Ripoti',
    noResultsForSelection: 'Hakuna matokeo yaliyopatikana kwa chaguo hili.',
    pleaseSelectYearAndExam: 'Chagua mwaka wa masomo na mtihani hapo juu kutazama nakala yako rasmi.',
    resultsLockedTitle: 'Matokeo Hayajatolewa Rasmi',
    resultsLockedDescription:
      'Matokeo hayajatolewa rasmi kwa sasa. Tafadhali angalia tena baadaye au wasiliana na utawala wa shule.',
    restrictedTitle: 'Ufikiaji Umezuiliwa',
    restrictedMessage: 'Matokeo yako kwa mtihani huu yamezuiliwa na utawala wa shule kwa sasa.',
    contactHeadmasterAt: 'Wasiliana na Mkuu wa Shule kwa namba:',
    subject: 'Somo / Kozi',
    score: 'Alama (%)',
    grade: 'Gredi',
    remark: 'Maoni',
    meanGrade: 'Gredi ya Wastani',
    position: 'Nafasi Darasani',
    average: 'Wastani wa Jumla',
    total: 'Jumla ya Alama',
    division: 'Daraja (Division)',
    points: 'Pointi',
    gpa: 'GPA',
    teacherComment: 'Maoni ya Mwalimu wa Darasa',
    headteacherComment: 'Maoni ya Mkuu wa Shule',
    academicCommentary: 'Uchambuzi wa Kitaaluma',
    excellentPerf:
      'HONGERA SANA! Umeonyesha ufaulu wa kiwango cha juu sana kitaaluma. Endelea na nidhamu na bidii hii.',
    goodPerf:
      'KAZI NZURI! Matokeo yako yana mwelekeo imara. Ongeza juhudi kwenye masomo yenye ushindani mkubwa.',
    avgPerf:
      'WASTANI WA KURIDHISHA. Una nafasi kubwa ya kupanda daraja kwa kuongeza ratiba ya kujisomea na mazoezi.',
    poorPerf:
      'INAHITAJI JUHUDI ZA HARAKA. Tafadhali fanya mazungumzo na walimu wako wa masomo ili kuweka mpango wa maboresho.',
    saveAsImage: 'Pakua Nakala (PNG)',
    printResult: 'Chapisha Ripoti',
    classPerformanceAnalysis: 'Mgawanyo wa Ufaulu Darasani',
    gradeDistribution: 'Mgawanyo wa Gredi',
    divisionDistribution: 'Mgawanyo wa Madaraja',
    male: 'Wavulana',
    female: 'Wasichana',
    contactHeadmaster: 'Wasiliana na Mkuu wa Shule',
    republicTitle: 'THE UNITED REPUBLIC OF TANZANIA',
    transcriptHeading: 'OFFICIAL ACADEMIC STATEMENT & CONTINUOUS ASSESSMENT',
    identityLabel: 'Taarifa za Mwanafunzi',
    resultsLabel: 'Mchanganuo wa Masomo (Coursework & Examination Marks)',
    verdictLabel: 'Tathmini & Maoni ya Kitaaluma',
    changePhoto: 'Pakia / Resize Picha',
    schoolClosing: 'Kufunga Shule',
    schoolOpening: 'Kufungua Shule',
    notSet: 'Haijapangwa',
    subjectsCount: 'Masomo Yaliyosajiliwa',
    standing: 'Hadhi ya Ufaulu',
    unifiedSummaryTitle: 'Muhtasari Mkuu wa Matokeo (Unified Summary Table)',
    unifiedSummaryMetric: 'Kipengele cha Tathmini',
    unifiedSummaryValue: 'Matokeo / Thamani',
    unifiedSummaryNote: 'Maelezo ya Ziada',
    bestSubject: 'Somo Bora Zaidi',
    focusSubject: 'Somo la Kuongeza Bidii',
    cohortMean: 'Wastani wa Darasa',
    cohortGap: 'Tofauti na Darasa',
  },
  en: {
    portalTitle: 'Continuous Assessment & Academic Transcript',
    portalSubtitle: 'Official Student Academic Record & Performance Analytics',
    selectYear: 'Academic Year',
    selectExam: 'Examination / Term',
    selectLanguage: 'Transcript Language',
    noResultsForSelection: 'No examination records found for this selection.',
    pleaseSelectYearAndExam: 'Select an academic year and examination above to load your transcript.',
    resultsLockedTitle: 'Results Not Officially Released',
    resultsLockedDescription:
      'Examination records have not yet been published by the academic office. Please check back later.',
    restrictedTitle: 'Access Restricted',
    restrictedMessage: 'Your transcript for this examination has been restricted by school administration.',
    contactHeadmasterAt: 'Contact Headmaster at:',
    subject: 'Subject / Course',
    score: 'Score (%)',
    grade: 'Grade',
    remark: 'Standing',
    meanGrade: 'Mean Grade',
    position: 'Class Rank',
    average: 'Cumulative Average',
    total: 'Total Marks',
    division: 'Division',
    points: 'Aggregate Points',
    gpa: 'GPA',
    teacherComment: "Class Advisor's Remark",
    headteacherComment: "Head of School's Endorsement",
    academicCommentary: 'Academic Advisory Standing',
    excellentPerf:
      'DISTINCTION PERFORMANCE! Outstanding mastery across assessed subjects. Maintain this exemplary academic standard.',
    goodPerf:
      'COMMENDABLE STANDING! Solid academic comprehension. Targeted revision in weaker modules will elevate your rank.',
    avgPerf:
      'SATISFACTORY PROGRESS. Consistent study routines and past-paper practice will substantially improve your average.',
    poorPerf:
      'ACADEMIC INTERVENTION ADVISED. Schedule consultations with your subject instructors for structured remedial support.',
    saveAsImage: 'Download Transcript (PNG)',
    printResult: 'Print Transcript',
    classPerformanceAnalysis: 'Cohort Performance Distribution',
    gradeDistribution: 'Grade Distribution',
    divisionDistribution: 'Division Distribution',
    male: 'Male',
    female: 'Female',
    contactHeadmaster: 'Contact Head of School',
    republicTitle: 'THE UNITED REPUBLIC OF TANZANIA',
    transcriptHeading: 'OFFICIAL ACADEMIC STATEMENT & CONTINUOUS ASSESSMENT',
    identityLabel: 'Student Academic Profile',
    resultsLabel: 'Subject-Wise Assessment Breakdown',
    verdictLabel: 'Academic Evaluation & Remarks',
    changePhoto: 'Upload / Resize Photo',
    schoolClosing: 'Term Closing Date',
    schoolOpening: 'Next Term Opening',
    notSet: 'TBA',
    subjectsCount: 'Assessed Subjects',
    standing: 'Academic Standing',
    unifiedSummaryTitle: 'Unified Academic & Cohort Summary Table',
    unifiedSummaryMetric: 'Evaluation Metric',
    unifiedSummaryValue: 'Score / Value',
    unifiedSummaryNote: 'Context & Notes',
    bestSubject: 'Strongest Subject',
    focusSubject: 'Priority Focus Subject',
    cohortMean: 'Class Cohort Mean',
    cohortGap: 'Gap vs Class Mean',
  },
};

function AcademicAdvisoryBanner({
  average,
  level,
  lang,
  t,
}: {
  average: number;
  level: 'Primary' | 'O-LEVEL' | 'A-LEVEL';
  lang: 'sw' | 'en';
  t: (key: string) => string;
}) {
  const forceEnglish = lang === 'en';
  const { message, title, tone, Icon } = useMemo(() => {
    if (level === 'Primary') {
      if (average >= 80) {
        return {
          message: t('excellentPerf'),
          title: forceEnglish ? 'First-Class Distinction' : 'Ufaulu wa Juu Kabisa',
          tone: 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
          Icon: Award,
        };
      }
      if (average >= 60) {
        return {
          message: t('goodPerf'),
          title: forceEnglish ? 'Upper Credit Standing' : 'Ufaulu Mzuri Sana',
          tone: 'border-sky-200 bg-sky-50/70 text-sky-950',
          Icon: TrendingUp,
        };
      }
      if (average >= 40) {
        return {
          message: t('avgPerf'),
          title: forceEnglish ? 'Satisfactory Pass' : 'Wastani — Ongeza Bidii',
          tone: 'border-amber-200 bg-amber-50/70 text-amber-950',
          Icon: Activity,
        };
      }
      return {
        message: t('poorPerf'),
        title: forceEnglish ? 'Remedial Attention Required' : 'Inahitaji Juhudi Zaidi',
        tone: 'border-rose-200 bg-rose-50/70 text-rose-950',
        Icon: AlertTriangle,
      };
    }

    if (average >= 75) {
      return {
        message: t('excellentPerf'),
        title: forceEnglish ? 'Honours Distinction' : 'Ufaulu Bora (Honours)',
        tone: 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
        Icon: Award,
      };
    }
    if (average >= 60) {
      return {
        message: t('goodPerf'),
        title: forceEnglish ? 'Merit Standing' : 'Ufaulu wa Kuridhisha (Merit)',
        tone: 'border-sky-200 bg-sky-50/70 text-sky-950',
        Icon: TrendingUp,
      };
    }
    if (average >= 45) {
      return {
        message: t('avgPerf'),
        title: forceEnglish ? 'Pass Standing' : 'Wastani wa Kawaida',
        tone: 'border-amber-200 bg-amber-50/70 text-amber-950',
        Icon: Activity,
      };
    }
    return {
      message: t('poorPerf'),
      title: forceEnglish ? 'Academic Probation Advisory' : 'Inahitaji Maboresho Haraka',
      tone: 'border-rose-200 bg-rose-50/70 text-rose-950',
      Icon: AlertTriangle,
    };
  }, [average, level, t, forceEnglish]);

  return (
    <div className={cn('rounded-xl border p-6 flex items-start gap-4', tone)}>
      <div className="h-10 w-10 rounded-lg bg-white/80 border border-black/5 flex items-center justify-center shrink-0">
        <Icon className="h-5 w-5" />
      </div>
      <div className="space-y-1 min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
          {t('academicCommentary')}
        </p>
        <h4 className="text-base font-bold tracking-tight">{title}</h4>
        <p className="text-sm leading-relaxed opacity-90 font-serif italic">"{message}"</p>
      </div>
    </div>
  );
}

export default function MyCaPage() {
  const { session, loading: sessionLoading } = useStudentSession();
  const database = useDatabase();
  const { toast } = useToast();

  const [selectedYear, setSelectedYear] = useState('');
  const [selectedExam, setSelectedExam] = useState('');
  const [isSavingImage, setIsSavingImage] = useState(false);
  const [reportLang, setReportLang] = useState<'sw' | 'en'>('sw');

  const studentRef = useMemo(
    () =>
      database && session
        ? ref(database, `schools/${session.schoolId}/students/${session.studentId}`)
        : null,
    [database, session]
  );
  const { data: student, loading: studentLoading } = useObject<Student>(studentRef);

  const resultsQuery = useMemo(
    () => (database && session ? ref(database, `schools/${session.schoolId}/results`) : null),
    [database, session]
  );
  const { data: allResults, loading: resultsLoading } = useList<StudentResult>(resultsQuery);

  const settingsRef = useMemo(
    () => (database && session ? ref(database, `schools/${session.schoolId}/settings`) : null),
    [database, session]
  );
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);

  const allStudentsQuery = useMemo(
    () => (database && session ? ref(database, `schools/${session.schoolId}/students`) : null),
    [database, session]
  );
  const { data: allStudents, loading: allStudentsLoading } = useList<Student>(allStudentsQuery);

  const reportMetaQuery = useMemo(
    () =>
      database && session ? ref(database, `schools/${session.schoolId}/reportCardMeta`) : null,
    [database, session]
  );
  const { data: allReportMeta, loading: metaLoading } = useList<ReportCardMeta>(reportMetaQuery);

  const schoolDetailsRef = useMemo(
    () => (database && session ? ref(database, `schools/${session.schoolId}/details`) : null),
    [database, session]
  );
  const { data: schoolDetails, loading: schoolDetailsLoading } = useObject<{ name: string }>(
    schoolDetailsRef
  );

  const publicSchoolRef = useMemo(
    () => (database && session?.schoolId ? ref(database, `public-school-info/${session.schoolId}`) : null),
    [database, session?.schoolId]
  );
  const { data: publicSchoolInfo, loading: publicSchoolLoading } = useObject<any>(publicSchoolRef);

  const visibilityRef = useMemo(() => {
    if (!database || !session || !selectedYear || !selectedExam || !student) return null;
    const classSlug = student.class.replace(/[.#$\[\]/]/g, '_');
    const examSlug = selectedExam.replace(/\s+/g, '_').replace(/[.#$\[\]/]/g, '_');
    return ref(
      database,
      `schools/${session.schoolId}/visibility/${selectedYear}/${classSlug}/${examSlug}/${session.studentId}`
    );
  }, [database, session, selectedYear, selectedExam, student]);
  const { data: visibilityData, loading: visibilityLoading } =
    useObject<ResultVisibility>(visibilityRef);

  const logoUrl = useMemo(
    () => settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg',
    [settings]
  );

  const t = useCallback(
    (key: string) => {
      const keyTyped = key as keyof typeof translations.sw;
      return translations[reportLang][keyTyped] || translations.en[keyTyped] || key;
    },
    [reportLang]
  );

  const studentResults = useMemo(() => {
    if (!allResults || !session) return [];
    return allResults.filter((r) => r.studentId === session.studentId);
  }, [allResults, session]);

  const availableYears = useMemo(() => {
    if (!studentResults) return [];
    const years = new Set(studentResults.map((r) => r.year));
    return Array.from(years).sort((a, b) => b - a);
  }, [studentResults]);

  const availableExams = useMemo(() => {
    if (!studentResults || !selectedYear || !student || !settings || !allResults) return [];
    const examsForYear = Array.from(
      new Set(studentResults.filter((r) => String(r.year) === selectedYear).map((r) => r.examType))
    );
    const visibleExamsForClass = settings.visibleExams?.[student.class] || [];
    const filtered = examsForYear.filter((exam) => visibleExamsForClass.includes(exam));

    const definedOrder =
      settings.classSettings?.[student.class]?.examTypes || settings.examTypes || [];

    const examMetaMap: Record<string, { minTime: number; minIndex: number; minKey: string }> = {};
    allResults.forEach((r, idx) => {
      if (String(r.year) !== selectedYear) return;
      if (!filtered.includes(r.examType)) return;
      const ts = r.createdAt || r.updatedAt || Number.MAX_SAFE_INTEGER;
      const key = r.id || '';
      if (!examMetaMap[r.examType]) {
        examMetaMap[r.examType] = { minTime: ts, minIndex: idx, minKey: key };
      } else {
        if (ts < examMetaMap[r.examType].minTime) examMetaMap[r.examType].minTime = ts;
        if (idx < examMetaMap[r.examType].minIndex) examMetaMap[r.examType].minIndex = idx;
        if (key && (!examMetaMap[r.examType].minKey || key < examMetaMap[r.examType].minKey)) {
          examMetaMap[r.examType].minKey = key;
        }
      }
    });

    // Sort strictly chronologically: earliest exam taken appears FIRST at the top
    return [...filtered].sort((a, b) => {
      const ma = examMetaMap[a];
      const mb = examMetaMap[b];
      if (ma && mb) {
        if (ma.minTime !== mb.minTime) return ma.minTime - mb.minTime;
        if (ma.minKey && mb.minKey && ma.minKey !== mb.minKey) {
          return ma.minKey.localeCompare(mb.minKey);
        }
        if (ma.minIndex !== mb.minIndex) return ma.minIndex - mb.minIndex;
      }
      const idxA = definedOrder.indexOf(a);
      const idxB = definedOrder.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return 0;
    });
  }, [studentResults, allResults, selectedYear, student, settings]);

  useEffect(() => {
    if (availableYears.length > 0 && !selectedYear) {
      setSelectedYear(String(availableYears[0]));
    }
  }, [availableYears, selectedYear]);

  useEffect(() => {
    if (availableExams.length > 0) {
      if (!selectedExam || !availableExams.includes(selectedExam)) {
        setSelectedExam(availableExams[availableExams.length - 1]);
      }
    } else if (selectedExam) {
      setSelectedExam('');
    }
  }, [availableExams, selectedExam]);

  const fullReportData = useMemo(() => {
    if (!selectedYear || !selectedExam || !student || !allResults || !settings || !allStudents)
      return null;
    if (visibilityData?.isHidden) return null;

    const studentResultsForExam = allResults.filter(
      (r) => r.studentId === student.id && String(r.year) === selectedYear && r.examType === selectedExam
    );
    if (studentResultsForExam.length === 0) return null;

    const className = studentResultsForExam[0].class;
    const classSpecificSettings = settings.classSettings?.[className];
    const gradingScheme =
      (classSpecificSettings?.examGradingSchemes?.[selectedExam]?.length
        ? classSpecificSettings.examGradingSchemes[selectedExam]
        : classSpecificSettings?.gradingScheme?.length
        ? classSpecificSettings.gradingScheme
        : settings.gradingScheme) || [];
    const divisionScheme =
      (classSpecificSettings?.examDivisionSchemes?.[selectedExam]?.length
        ? classSpecificSettings.examDivisionSchemes[selectedExam]
        : classSpecificSettings?.divisionScheme?.length
        ? classSpecificSettings.divisionScheme
        : settings.divisionScheme) || getDefaultDivisionScheme(settings.educationLevel as any);

    const studentsInClass = allStudents.filter(
      (s) => String(s.year) === selectedYear && s.class === className
    );
    const relevantResultsForClass = allResults.filter(
      (r) => r.year === Number(selectedYear) && r.class === className && r.examType === selectedExam
    );

    const classReports = studentsInClass.map((s) => {
      const sRes = relevantResultsForClass.filter((res) => res.studentId === s.id);
      const assignedResults = sRes.filter((r) => {
        const sanitized = r.subject.replace(/[.#$\[\]/]/g, '_');
        return s.assignedSubjects?.[sanitized] ?? true;
      });
      const validScores = assignedResults
        .map((r) => Number(r.score))
        .filter((score) => !isNaN(score) && score >= 0);
      const avg =
        validScores.length > 0
          ? validScores.reduce((sum, score) => sum + score, 0) / validScores.length
          : 0;
      return { id: s.id, average: avg };
    });
    classReports.sort((a, b) => b.average - a.average);

    let studentRank = -1,
      rank = 0,
      lastAverage = -1;
    for (let i = 0; i < classReports.length; i++) {
      if (classReports[i].average !== lastAverage) {
        rank = i + 1;
        lastAverage = classReports[i].average;
      }
      if (classReports[i].id === student.id) {
        studentRank = rank;
        break;
      }
    }

    let subjectsForStudent: Subject[] = classSpecificSettings?.subjects || settings.subjects || [];
    subjectsForStudent = subjectsForStudent.filter((subject) => {
      const sName = typeof subject === 'string' ? subject : subject.name;
      const sanitized = sName.replace(/[.#$\[\]/]/g, '_');
      return student.assignedSubjects?.[sanitized] ?? true;
    });

    const resultsBySubject: { [key: string]: { score: string; grade: string } } = {};
    subjectsForStudent.forEach((subject) => {
      const subjectName = typeof subject === 'string' ? subject : subject.name;
      const result = studentResultsForExam.find((r) => r.subject === subjectName);
      if (result && result.score && result.score.trim() !== '-') {
        resultsBySubject[subjectName] = {
          score: result.score,
          grade: calculateGrade(result.score, gradingScheme),
        };
      } else {
        resultsBySubject[subjectName] = { score: '-', grade: '-' };
      }
    });

    const validScores = Object.values(resultsBySubject)
      .map((r) => Number(r.score))
      .filter((s) => !isNaN(s) && s >= 0);
    const total = validScores.reduce((sum, score) => sum + score, 0);
    const average = validScores.length > 0 ? total / validScores.length : 0;
    const grade = calculateGrade(String(Math.round(average)), gradingScheme);

    let points = 0,
      division = '-',
      gpa = 0;
    if (settings.educationLevel !== 'Primary' && gradingScheme && divisionScheme) {
      const ptsList = Object.values(resultsBySubject)
        .map((r) => gradingScheme.find((g) => g.grade === r.grade)?.points)
        .filter((p): p is number => p !== undefined)
        .sort((a, b) => a - b);
      const count = settings.educationLevel === 'A-LEVEL' ? 3 : 7;

      const allPts = Object.values(resultsBySubject)
        .map((r) => gradingScheme.find((g) => g.grade === r.grade)?.points)
        .filter((p): p is number => p !== undefined);
      if (allPts.length > 0) {
        gpa = allPts.reduce((s, p) => s + p, 0) / allPts.length;
      }

      if (ptsList.length >= count) {
        points = ptsList.slice(0, count).reduce((sum, p) => sum + p, 0);
        const divInfo = divisionScheme.find(
          (d) => points >= d.minPoints && points <= d.maxPoints
        );
        division = divInfo ? String(divInfo.division) : '0';
      } else {
        division = 'INC';
      }
    }

    const metaId = `${student.id}_${selectedYear}_${selectedExam
      .replace(/\s+/g, '_')
      .replace(/[.#$\[\]/]/g, '_')}`;
    const meta = allReportMeta?.find((m) => m.id === metaId);

    const detailedResults = subjectsForStudent
      .map((subject) => {
        const subjectName = typeof subject === 'string' ? subject : subject.name;
        const finalResult = resultsBySubject[subjectName];
        const paperResults = studentResultsForExam.filter(
          (r) => r.subject === subjectName && r.paper
        );
        if (finalResult || paperResults.length > 0) {
          return {
            subject: subjectName,
            finalScore: finalResult?.score || '-',
            finalGrade: finalResult?.grade || '-',
            papers: paperResults.map((p) => ({
              name: p.paper!,
              score: p.score,
              grade: calculateGrade(p.score, gradingScheme),
            })),
          };
        }
        return null;
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    const gradeDistribution = {
      A: { Total: 0, Male: 0, Female: 0 },
      B: { Total: 0, Male: 0, Female: 0 },
      C: { Total: 0, Male: 0, Female: 0 },
      D: { Total: 0, Male: 0, Female: 0 },
      E: { Total: 0, Male: 0, Female: 0 },
    };
    const divisionDistribution = {
      I: { Total: 0, Male: 0, Female: 0 },
      II: { Total: 0, Male: 0, Female: 0 },
      III: { Total: 0, Male: 0, Female: 0 },
      IV: { Total: 0, Male: 0, Female: 0 },
      '0': { Total: 0, Male: 0, Female: 0 },
    };

    studentsInClass.forEach((s) => {
      const sResults = relevantResultsForClass.filter(
        (res) =>
          res.studentId === s.id &&
          (s.assignedSubjects?.[res.subject.replace(/[.#$\[\]/]/g, '_')] ?? true)
      );
      if (sResults.length === 0) return;
      const valid = sResults.map((r) => Number(r.score)).filter((sc) => !isNaN(sc) && sc >= 0);
      const avg = valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : 0;
      if (settings.educationLevel === 'Primary') {
        const g = calculateGrade(String(Math.round(avg)), gradingScheme);
        if (gradeDistribution[g as keyof typeof gradeDistribution]) {
          gradeDistribution[g as keyof typeof gradeDistribution].Total++;
          if (s.gender === 'Male') gradeDistribution[g as keyof typeof gradeDistribution].Male++;
          else if (s.gender === 'Female')
            gradeDistribution[g as keyof typeof gradeDistribution].Female++;
        }
      } else {
        const ptsL = sResults
          .map((r) => gradingScheme.find((gs) => gs.grade === r.grade)?.points)
          .filter((p): p is number => p !== undefined)
          .sort((a, b) => a - b);
        const count = settings.educationLevel === 'A-LEVEL' ? 3 : 7;
        if (ptsL.length >= count) {
          const p = ptsL.slice(0, count).reduce((a, b) => a + b, 0);
          const dI = divisionScheme.find((d) => p >= d.minPoints && p <= d.maxPoints);
          const d = dI ? String(dI.division) : '0';
          if (divisionDistribution[d as keyof typeof divisionDistribution]) {
            divisionDistribution[d as keyof typeof divisionDistribution].Total++;
            if (s.gender === 'Male')
              divisionDistribution[d as keyof typeof divisionDistribution].Male++;
            else if (s.gender === 'Female')
              divisionDistribution[d as keyof typeof divisionDistribution].Female++;
          }
        }
      }
    });

    const validClassAvgs = classReports.map((c) => c.average).filter((a) => a > 0);
    const classMeanAverage =
      validClassAvgs.length > 0
        ? validClassAvgs.reduce((sum, a) => sum + a, 0) / validClassAvgs.length
        : average;

    const scoredSubjects = detailedResults
      .map((item) => ({
        subject: item.subject,
        score: Number(item.finalScore),
        grade: item.finalGrade,
      }))
      .filter((item) => !isNaN(item.score) && item.score >= 0)
      .sort((a, b) => b.score - a.score);

    const bestSubject = scoredSubjects[0] || null;
    const weakestSubject = scoredSubjects[scoredSubjects.length - 1] || null;

    return {
      reportCardData: {
        student,
        position: studentRank > 0 ? studentRank : 1,
        results: detailedResults,
        total,
        average,
        points,
        division,
        grade,
        gpa,
      },
      classSize: classReports.length,
      classMeanAverage,
      bestSubject,
      weakestSubject,
      editedData: (meta || {}) as Partial<ReportCardMeta>,
      gradeDistribution,
      divisionDistribution,
    };
  }, [
    selectedYear,
    selectedExam,
    student,
    allResults,
    settings,
    allStudents,
    allReportMeta,
    visibilityData,
  ]);

  const handleSaveAsImage = async () => {
    if (!fullReportData) return;
    const cardElement = document.getElementById('result-card');
    if (!cardElement) return;
    setIsSavingImage(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 150));
      const canvas = await html2canvas(cardElement, {
        scale: 2.5,
        scrollX: 0,
        scrollY: 0,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      const link = document.createElement('a');
      link.download = `Transcript_${(student?.name || 'Student').replace(/\s+/g, '_')}_${selectedExam}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast({
        title: reportLang === 'sw' ? 'Nakala Imehifadhiwa!' : 'Transcript Downloaded!',
        variant: 'success',
      });
    } catch {
      toast({ variant: 'destructive', title: 'Hitilafu ya Kuhifadhi Picha' });
    } finally {
      setIsSavingImage(false);
    }
  };

  const isTotalLoading =
    sessionLoading ||
    studentLoading ||
    resultsLoading ||
    settingsLoading ||
    allStudentsLoading ||
    metaLoading ||
    schoolDetailsLoading ||
    visibilityLoading ||
    publicSchoolLoading;

  if (isTotalLoading) {
    return (
      <main className="flex flex-1 items-center justify-center min-h-[420px] bg-slate-50">
        <div className="animate-pulse-bright">
          <Logo showText={false} />
        </div>
      </main>
    );
  }

  if (settings?.areResultsLocked) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center p-6 bg-slate-50 min-h-[75vh]">
        <Card className="w-full max-w-lg border border-slate-200 shadow-sm rounded-xl bg-white text-center">
          <CardHeader className="p-8 space-y-3">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 text-[#0B1736]">
              <Lock className="h-7 w-7" />
            </div>
            <CardTitle className="text-xl font-bold tracking-tight text-slate-900">
              {t('resultsLockedTitle')}
            </CardTitle>
            <CardDescription className="text-sm text-slate-600 leading-relaxed">
              {t('resultsLockedDescription')}
            </CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  const schoolClosingDateText = settings?.schoolClosingDate
    ? format(new Date(settings.schoolClosingDate), 'dd MMM yyyy')
    : t('notSet');
  const schoolOpeningDateText = settings?.schoolOpeningDate
    ? format(new Date(settings.schoolOpeningDate), 'dd MMM yyyy')
    : t('notSet');

  return (
    <main className="flex-1 min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* University Portal Header Bar */}
      <div className="bg-[#0B1736] text-white border-b border-slate-800 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-300/90">
              <span>{schoolDetails?.name || 'Academic Institution'}</span>
              <span aria-hidden="true">·</span>
              <span>{settings?.educationLevel || 'Academic Portal'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {t('portalTitle')}
            </h1>
            <p className="text-xs text-slate-300">{t('portalSubtitle')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link href="/student-dashboard/contact-headmaster">
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3.5 rounded-lg bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white font-medium text-xs whitespace-nowrap"
              >
                <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
                {t('contactHeadmaster')}
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              disabled={!fullReportData}
              className="h-9 px-3.5 rounded-lg bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white font-medium text-xs whitespace-nowrap"
            >
              <Printer className="mr-1.5 h-3.5 w-3.5" />
              {t('printResult')}
            </Button>
            <Button
              size="sm"
              onClick={handleSaveAsImage}
              disabled={isSavingImage || !fullReportData}
              className="h-9 px-4 rounded-lg bg-[#D4A843] hover:bg-[#c29734] text-[#0B1736] font-bold text-xs whitespace-nowrap"
            >
              {isSavingImage ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="mr-1.5 h-3.5 w-3.5" />
              )}
              {t('saveAsImage')}
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        {/* Academic Filter & Term Schedule Strip */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 no-print space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <CalendarRange className="h-3.5 w-3.5 text-slate-500" />
                {t('selectYear')}
              </Label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="h-10 bg-slate-50 border-slate-200 font-semibold text-sm">
                  <SelectValue placeholder={t('selectYear')} />
                </SelectTrigger>
                <SelectContent>
                  {availableYears.map((year) => (
                    <SelectItem key={year} value={String(year)}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-slate-500" />
                {t('selectExam')}
              </Label>
              <Select
                value={selectedExam}
                onValueChange={setSelectedExam}
                disabled={!selectedYear}
              >
                <SelectTrigger className="h-10 bg-slate-50 border-slate-200 font-semibold text-sm">
                  <SelectValue placeholder={t('selectExam')} />
                </SelectTrigger>
                <SelectContent>
                  {availableExams.map((exam) => (
                    <SelectItem key={exam} value={exam}>
                      {exam}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-slate-500" />
                {t('selectLanguage')}
              </Label>
              <Select value={reportLang} onValueChange={(v: any) => setReportLang(v)}>
                <SelectTrigger className="h-10 bg-slate-50 border-slate-200 font-semibold text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sw">Kiswahili</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-slate-500">{t('schoolClosing')}:</span>
                <strong className="font-semibold text-slate-900 tabular-nums">
                  {schoolClosingDateText}
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-slate-500">{t('schoolOpening')}:</span>
                <strong className="font-semibold text-emerald-700 tabular-nums">
                  {schoolOpeningDateText}
                </strong>
              </span>
            </div>

            {student && (
              <div className="flex items-center gap-2 text-slate-500">
                <span>{student.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-slate-800">
                  {student.examId || 'N/A'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Restricted Access State */}
        {visibilityData?.isHidden ? (
          <div className="max-w-xl mx-auto py-8">
            <Card className="border border-rose-200 bg-white shadow-sm rounded-xl text-center p-8">
              <div className="mx-auto w-14 h-14 bg-rose-50 rounded-xl flex items-center justify-center mb-4">
                <ShieldAlert className="h-7 w-7 text-rose-600" />
              </div>
              <CardTitle className="text-xl font-bold text-rose-800 mb-2">
                {t('restrictedTitle')}
              </CardTitle>
              <p className="text-sm text-slate-700 leading-relaxed mb-6">
                "{visibilityData.reason || t('restrictedMessage')}"
              </p>
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 inline-block">
                <p className="text-xs font-medium text-slate-500 mb-1">
                  {t('contactHeadmasterAt')}
                </p>
                <a
                  href={`tel:${publicSchoolInfo?.adminPhone || '0785197452'}`}
                  className="text-lg font-mono font-bold text-[#0B1736]"
                >
                  {publicSchoolInfo?.adminPhone || '0785197452'}
                </a>
              </div>
            </Card>
          </div>
        ) : fullReportData && student ? (
          <div className="space-y-6">
            {/* Official University-Style Academic Transcript Sheet (#result-card) FIRST (no photo/upload UI) */}
            <div
              id="result-card"
              className="bg-white border border-slate-300 rounded-xl shadow-sm overflow-hidden relative"
            >
              {/* Subtle institutional accent bar */}
              <div className="h-1.5 w-full bg-gradient-to-r from-[#0B1736] via-[#D4A843] to-[#0B1736]" />

              <div className="p-6 sm:p-10 space-y-8 relative z-10">
                {/* Official Header */}
                <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-300">
                  <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-full border border-slate-200 bg-white p-1.5 shrink-0 overflow-hidden flex items-center justify-center">
                    <img
                      src={TANZANIA_EMBLEM_URL}
                      alt="Nembo ya Taifa"
                      crossOrigin="anonymous"
                      className="h-full w-full object-contain rounded-full"
                    />
                  </div>

                  <div className="flex-1 text-center px-2 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-slate-500">
                      {t('republicTitle')}
                    </p>
                    <h2 className="text-lg sm:text-2xl font-black uppercase tracking-tight text-[#0B1736]">
                      {schoolDetails?.name || 'ACADEMIC INSTITUTION'}
                    </h2>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-amber-700">
                      {t('transcriptHeading')}
                    </p>
                    <p className="text-xs font-semibold text-slate-600 tabular-nums">
                      {selectedExam.toUpperCase()} · {selectedYear}
                    </p>
                  </div>

                  <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-full border-2 border-[#0B1736] bg-white p-0.5 shrink-0 overflow-hidden">
                    <img
                      src={logoUrl}
                      alt="School Logo"
                      crossOrigin="anonymous"
                      className="h-full w-full object-cover rounded-full"
                    />
                  </div>
                </div>

                {/* Official Student Particulars Table (No Card) */}
                <div className="border border-slate-300 overflow-x-auto bg-white">
                  <Table className="w-full mt-0 border-collapse">
                    <TableHeader>
                      <TableRow className="bg-[#0B1736] hover:bg-[#0B1736]">
                        <TableHead
                          colSpan={4}
                          className="text-white text-xs font-bold uppercase tracking-wider px-4 py-2.5"
                        >
                          {t('identityLabel')}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow className="border-b border-slate-200 bg-slate-50/70">
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-4 w-1/4">
                          Student Full Name
                        </TableCell>
                        <TableCell className="text-sm font-bold uppercase text-slate-900 border-r border-slate-200 py-2.5 px-4">
                          {student.name}
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-4 hidden sm:table-cell w-1/5">
                          Class / Program
                        </TableCell>
                        <TableCell className="text-sm font-semibold text-slate-900 py-2.5 px-4 hidden sm:table-cell">
                          {student.class}
                          {student.stream ? ` · ${student.stream}` : ''}
                        </TableCell>
                      </TableRow>
                      <TableRow className="border-b border-slate-200 sm:hidden">
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-4">
                          Class / Program
                        </TableCell>
                        <TableCell className="text-sm font-semibold text-slate-900 py-2.5 px-4">
                          {student.class}
                          {student.stream ? ` · ${student.stream}` : ''}
                        </TableCell>
                      </TableRow>
                      <TableRow className="border-b border-slate-200 bg-white">
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-4">
                          Gender
                        </TableCell>
                        <TableCell className="text-sm font-semibold text-slate-800 border-r border-slate-200 py-2.5 px-4">
                          {student.gender || 'N/A'}
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-4 hidden sm:table-cell">
                          Examination Index No.
                        </TableCell>
                        <TableCell className="text-sm font-mono font-bold text-[#0B1736] tabular-nums py-2.5 px-4 hidden sm:table-cell">
                          {student.examId || 'NOT ASSIGNED'}
                        </TableCell>
                      </TableRow>
                      <TableRow className="border-b border-slate-200 sm:hidden bg-white">
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-4">
                          Examination Index No.
                        </TableCell>
                        <TableCell className="text-sm font-mono font-bold text-[#0B1736] tabular-nums py-2.5 px-4">
                          {student.examId || 'NOT ASSIGNED'}
                        </TableCell>
                      </TableRow>
                      <TableRow className="bg-slate-50/70">
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-4">
                          Serial Reference
                        </TableCell>
                        <TableCell className="text-sm font-mono font-semibold text-slate-800 border-r border-slate-200 tabular-nums py-2.5 px-4">
                          {student.serialNumber || 'N/A'}
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-4 hidden sm:table-cell">
                          Cumulative Result
                        </TableCell>
                        <TableCell className="text-sm font-bold text-emerald-700 tabular-nums py-2.5 px-4 hidden sm:table-cell">
                          {fullReportData.reportCardData.average.toFixed(2)}% (Rank{' '}
                          {fullReportData.reportCardData.position}/{fullReportData.classSize})
                        </TableCell>
                      </TableRow>
                      <TableRow className="sm:hidden bg-slate-50/70 border-t border-slate-200">
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-4">
                          Cumulative Result
                        </TableCell>
                        <TableCell className="text-sm font-bold text-emerald-700 tabular-nums py-2.5 px-4">
                          {fullReportData.reportCardData.average.toFixed(2)}% (Rank{' '}
                          {fullReportData.reportCardData.position}/{fullReportData.classSize})
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>

                {/* Subject-Wise Coursework / Exam Breakdown Table (Distinct Row Colors per Subject) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-300 pb-2">
                    <h4 className="text-sm font-bold text-[#0B1736] flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-slate-500" />
                      {t('resultsLabel')}
                    </h4>
                    <span className="text-xs font-semibold text-slate-600 tabular-nums">
                      {fullReportData.reportCardData.results.length} {t('subjectsCount')}
                    </span>
                  </div>

                  <div className="border border-slate-300 overflow-x-auto bg-white">
                    <Table className="w-full mt-0 border-collapse">
                      <TableHeader>
                        <TableRow className="bg-[#0B1736] hover:bg-[#0B1736] border-b border-slate-300">
                          <TableHead className="w-12 text-center text-xs font-bold text-white border-r border-white/15">
                            #
                          </TableHead>
                          <TableHead className="text-left text-xs font-bold text-white border-r border-white/15">
                            {t('subject')}
                          </TableHead>
                          <TableHead className="text-right text-xs font-bold text-white border-r border-white/15 w-24">
                            {t('score')}
                          </TableHead>
                          <TableHead className="text-center text-xs font-bold text-white border-r border-white/15 sm:border-r w-20">
                            {t('grade')}
                          </TableHead>
                          <TableHead className="text-right text-xs font-bold text-white hidden sm:table-cell w-36">
                            {t('remark')}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {fullReportData.reportCardData.results.map((res, index) => {
                          const rowColorPalette = [
                            'bg-sky-50/90 hover:bg-sky-100/70',
                            'bg-emerald-50/90 hover:bg-emerald-100/70',
                            'bg-amber-50/90 hover:bg-amber-100/70',
                            'bg-indigo-50/85 hover:bg-indigo-100/70',
                            'bg-rose-50/85 hover:bg-rose-100/70',
                            'bg-teal-50/90 hover:bg-teal-100/70',
                            'bg-violet-50/85 hover:bg-violet-100/70',
                            'bg-orange-50/85 hover:bg-orange-100/70',
                            'bg-cyan-50/90 hover:bg-cyan-100/70',
                            'bg-lime-50/90 hover:bg-lime-100/70',
                          ];
                          const subRowTint = rowColorPalette[index % rowColorPalette.length];
                          return (
                            <React.Fragment key={res.subject}>
                              <TableRow className={cn('border-b border-slate-300', subRowTint)}>
                                <TableCell className="text-center font-mono text-xs font-bold text-slate-600 tabular-nums py-3 border-r border-slate-200/80">
                                  {String(index + 1).padStart(2, '0')}
                                </TableCell>
                                <TableCell className="font-bold text-sm text-slate-900 uppercase py-3 border-r border-slate-200/80">
                                  {res.subject}
                                </TableCell>
                                <TableCell className="text-right font-mono font-bold text-sm text-slate-950 tabular-nums py-3 border-r border-slate-200/80">
                                  {res.finalScore}
                                </TableCell>
                                <TableCell className="text-center py-3 border-r border-slate-200/80">
                                  <span
                                    className={cn(
                                      'inline-flex items-center justify-center min-w-[30px] h-6 px-2 rounded border text-xs font-mono font-bold tabular-nums',
                                      getGradeBadgeStyle(res.finalGrade)
                                    )}
                                  >
                                    {res.finalGrade}
                                  </span>
                                </TableCell>
                                <TableCell className="text-right text-xs font-semibold text-slate-700 hidden sm:table-cell py-3">
                                  {getGradeRemark(res.finalGrade, reportLang)}
                                </TableCell>
                              </TableRow>

                              {res.papers.map((paper) => (
                                <TableRow
                                  key={paper.name}
                                  className="bg-white border-b border-slate-200 text-xs"
                                >
                                  <TableCell className="border-r border-slate-200/70" />
                                  <TableCell className="pl-8 text-slate-600 font-medium py-2 border-r border-slate-200/70">
                                    ↳ {paper.name}
                                  </TableCell>
                                  <TableCell className="text-right font-mono font-semibold text-slate-700 tabular-nums py-2 border-r border-slate-200/70">
                                    {paper.score}
                                  </TableCell>
                                  <TableCell className="text-center font-mono font-bold text-slate-700 py-2 border-r border-slate-200/70">
                                    {paper.grade}
                                  </TableCell>
                                  <TableCell className="hidden sm:table-cell" />
                                </TableRow>
                              ))}
                            </React.Fragment>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Transcript Totals Table (Flat Table Inside Transcript) */}
                <div className="border border-slate-300 overflow-x-auto bg-white">
                  <Table className="w-full mt-0 border-collapse">
                    <TableHeader>
                      <TableRow className="bg-slate-100 hover:bg-slate-100 border-b border-slate-300">
                        <TableHead className="text-xs font-bold text-slate-700 border-r border-slate-300">
                          {t('total')}
                        </TableHead>
                        <TableHead className="text-xs font-bold text-slate-700 border-r border-slate-300">
                          {t('average')}
                        </TableHead>
                        <TableHead className="text-xs font-bold text-slate-700 border-r border-slate-300">
                          {settings?.educationLevel === 'Primary' ? t('meanGrade') : t('division')}
                        </TableHead>
                        <TableHead className="text-xs font-bold text-slate-700">
                          {t('position')}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow className="bg-white">
                        <TableCell className="font-mono font-bold text-base text-slate-900 tabular-nums border-r border-slate-200">
                          {fullReportData.reportCardData.total}
                        </TableCell>
                        <TableCell className="font-mono font-bold text-base text-[#0B1736] tabular-nums border-r border-slate-200">
                          {fullReportData.reportCardData.average.toFixed(2)}%
                        </TableCell>
                        <TableCell className="font-mono font-bold text-base text-emerald-700 tabular-nums border-r border-slate-200">
                          {settings?.educationLevel === 'Primary'
                            ? fullReportData.reportCardData.grade || '-'
                            : `${fullReportData.reportCardData.division || '-'} (${fullReportData.reportCardData.points} pts)`}
                        </TableCell>
                        <TableCell className="font-mono font-bold text-base text-slate-900 tabular-nums">
                          {fullReportData.reportCardData.position} / {fullReportData.classSize}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>

                {/* Official Comments / Remarks Table */}
                <div className="border border-slate-300 overflow-x-auto bg-white">
                  <Table className="w-full mt-0 border-collapse">
                    <TableHeader>
                      <TableRow className="bg-slate-100 hover:bg-slate-100 border-b border-slate-300">
                        <TableHead
                          colSpan={2}
                          className="text-xs font-bold uppercase tracking-wider text-slate-700 px-4 py-2.5"
                        >
                          {t('verdictLabel')}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fullReportData.editedData?.teacherComment ||
                      fullReportData.editedData?.headteacherComment ? (
                        <>
                          {fullReportData.editedData?.teacherComment && (
                            <TableRow className="border-b border-slate-200">
                              <TableCell className="text-xs font-bold uppercase text-slate-600 border-r border-slate-200 w-1/3 px-4">
                                {t('teacherComment')}
                              </TableCell>
                              <TableCell className="text-sm text-slate-800 italic font-serif leading-relaxed px-4">
                                "{fullReportData.editedData.teacherComment}"
                              </TableCell>
                            </TableRow>
                          )}
                          {fullReportData.editedData?.headteacherComment && (
                            <TableRow>
                              <TableCell className="text-xs font-bold uppercase text-slate-600 border-r border-slate-200 w-1/3 px-4">
                                {t('headteacherComment')}
                              </TableCell>
                              <TableCell className="text-sm text-slate-800 italic font-serif leading-relaxed px-4">
                                "{fullReportData.editedData.headteacherComment}"
                              </TableCell>
                            </TableRow>
                          )}
                        </>
                      ) : (
                        <TableRow>
                          <TableCell className="text-xs font-bold uppercase text-slate-600 border-r border-slate-200 w-1/3 px-4">
                            {t('academicCommentary')}
                          </TableCell>
                          <TableCell className="text-sm font-serif italic text-slate-700 px-4">
                            "
                            {fullReportData.reportCardData.average >= 50
                              ? t('excellentPerf')
                              : t('avgPerf')}
                            "
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Official Signature & Circular School Stamp Footer */}
                <div className="pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-8 items-end">
                  <div className="space-y-1">
                    <p className="font-signature text-2xl text-[#0B1736] leading-none">
                      {formatShortSignature(publicSchoolInfo?.adminName || 'Academic Master')}
                    </p>
                    <div className="h-px bg-slate-300 w-48" />
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      Academic Master's Signature
                    </p>
                    <p className="text-[10px] font-mono text-slate-400">
                      VERIFIED · {session?.schoolId || 'MRS'}
                    </p>
                  </div>

                  <div className="flex items-end justify-start sm:justify-end gap-4">
                    {settings?.schoolStampUrl && (
                      <div className="h-14 w-14 rounded-full overflow-hidden border border-slate-200 bg-white p-0.5 shrink-0">
                        <img
                          src={settings.schoolStampUrl}
                          alt="Official Stamp"
                          crossOrigin="anonymous"
                          className="h-full w-full object-cover rounded-full"
                        />
                      </div>
                    )}
                    <div className="space-y-1 sm:text-right">
                      <p className="font-signature text-2xl text-[#0B1736] leading-none">
                        {formatShortSignature(settings?.headteacherSignature)}
                      </p>
                      <div className="h-px bg-slate-300 w-48 sm:ml-auto" />
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                        Head of School's Endorsement
                      </p>
                      <p className="text-[10px] font-mono text-slate-400 tabular-nums">
                        ISSUED: {format(new Date(), 'dd MMM yyyy')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Unified Single Summary Table + Cohort Distribution (PURE FLAT TABLE, NO CARD) */}
            <div className="border border-slate-300 overflow-x-auto bg-white no-print">
              <Table className="w-full mt-0 border-collapse">
                <TableHeader>
                  <TableRow className="bg-[#0B1736] hover:bg-[#0B1736]">
                    <TableHead
                      colSpan={4}
                      className="text-white font-bold text-xs sm:text-sm px-4 sm:px-6 py-3"
                    >
                      <span className="inline-flex items-center gap-2">
                        <BarChart2 className="h-4 w-4 text-amber-300" />
                        {t('unifiedSummaryTitle')} · {selectedExam} ({selectedYear})
                      </span>
                    </TableHead>
                  </TableRow>
                  <TableRow className="bg-slate-100 hover:bg-slate-100 border-b border-slate-300">
                    <TableHead className="font-bold text-xs text-slate-700 px-4 sm:px-6 border-r border-slate-200">
                      {t('unifiedSummaryMetric')}
                    </TableHead>
                    <TableHead className="font-bold text-xs text-slate-700 border-r border-slate-200">
                      {t('unifiedSummaryValue')}
                    </TableHead>
                    <TableHead
                      colSpan={2}
                      className="font-bold text-xs text-slate-700 px-4 sm:px-6"
                    >
                      {t('unifiedSummaryNote')}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow className="border-b border-slate-200 bg-sky-50/40">
                    <TableCell className="font-semibold text-xs sm:text-sm text-slate-700 px-4 sm:px-6 border-r border-slate-200">
                      {t('average')} & {t('total')}
                    </TableCell>
                    <TableCell className="font-mono font-bold text-sm text-[#0B1736] tabular-nums border-r border-slate-200">
                      {fullReportData.reportCardData.average.toFixed(2)}% ({fullReportData.reportCardData.total})
                    </TableCell>
                    <TableCell colSpan={2} className="text-xs text-slate-600 px-4 sm:px-6">
                      {fullReportData.reportCardData.results.length} {t('subjectsCount')}
                    </TableCell>
                  </TableRow>

                  <TableRow className="border-b border-slate-200 bg-white">
                    <TableCell className="font-semibold text-xs sm:text-sm text-slate-700 px-4 sm:px-6 border-r border-slate-200">
                      {t('position')}
                    </TableCell>
                    <TableCell className="font-mono font-bold text-sm text-[#0B1736] tabular-nums border-r border-slate-200">
                      {fullReportData.reportCardData.position} / {fullReportData.classSize}
                    </TableCell>
                    <TableCell colSpan={2} className="text-xs text-slate-600 px-4 sm:px-6">
                      {student.class}
                      {student.stream ? ` · ${student.stream}` : ''}
                    </TableCell>
                  </TableRow>

                  <TableRow className="border-b border-slate-200 bg-emerald-50/40">
                    <TableCell className="font-semibold text-xs sm:text-sm text-slate-700 px-4 sm:px-6 border-r border-slate-200">
                      {settings?.educationLevel === 'Primary' ? t('meanGrade') : `${t('division')} & ${t('points')}`}
                    </TableCell>
                    <TableCell className="font-mono font-bold text-sm text-emerald-700 tabular-nums border-r border-slate-200">
                      {settings?.educationLevel === 'Primary'
                        ? fullReportData.reportCardData.grade || '-'
                        : `Division ${fullReportData.reportCardData.division || '-'} (${fullReportData.reportCardData.points} pts)`}
                    </TableCell>
                    <TableCell colSpan={2} className="text-xs text-slate-600 px-4 sm:px-6">
                      {settings?.educationLevel === 'Primary'
                        ? getGradeRemark(fullReportData.reportCardData.grade || '-', reportLang)
                        : `${t('gpa')}: ${fullReportData.reportCardData.gpa.toFixed(3)}`}
                    </TableCell>
                  </TableRow>

                  {fullReportData.bestSubject && (
                    <TableRow className="border-b border-slate-200 bg-white">
                      <TableCell className="font-semibold text-xs sm:text-sm text-slate-700 px-4 sm:px-6 border-r border-slate-200">
                        {t('bestSubject')}
                      </TableCell>
                      <TableCell className="font-mono font-bold text-sm text-emerald-700 tabular-nums border-r border-slate-200">
                        {fullReportData.bestSubject.subject} · {fullReportData.bestSubject.score}% ({fullReportData.bestSubject.grade})
                      </TableCell>
                      <TableCell colSpan={2} className="text-xs text-slate-600 px-4 sm:px-6">
                        {getGradeRemark(fullReportData.bestSubject.grade, reportLang)}
                      </TableCell>
                    </TableRow>
                  )}

                  {fullReportData.weakestSubject && (
                    <TableRow className="border-b border-slate-200 bg-amber-50/40">
                      <TableCell className="font-semibold text-xs sm:text-sm text-slate-700 px-4 sm:px-6 border-r border-slate-200">
                        {t('focusSubject')}
                      </TableCell>
                      <TableCell className="font-mono font-bold text-sm text-amber-700 tabular-nums border-r border-slate-200">
                        {fullReportData.weakestSubject.subject} · {fullReportData.weakestSubject.score}% ({fullReportData.weakestSubject.grade})
                      </TableCell>
                      <TableCell colSpan={2} className="text-xs text-slate-600 px-4 sm:px-6">
                        {getGradeRemark(fullReportData.weakestSubject.grade, reportLang)}
                      </TableCell>
                    </TableRow>
                  )}

                  {!settings?.hideClassPerformanceStats && (
                    <>
                      <TableRow className="border-b border-slate-200 bg-white">
                        <TableCell className="font-semibold text-xs sm:text-sm text-slate-700 px-4 sm:px-6 border-r border-slate-200">
                          {t('cohortMean')} & {t('cohortGap')}
                        </TableCell>
                        <TableCell className="font-mono font-bold text-sm text-[#0B1736] tabular-nums border-r border-slate-200">
                          {fullReportData.classMeanAverage.toFixed(2)}% (
                          {fullReportData.reportCardData.average - fullReportData.classMeanAverage >= 0 ? '+' : ''}
                          {(fullReportData.reportCardData.average - fullReportData.classMeanAverage).toFixed(2)}%)
                        </TableCell>
                        <TableCell colSpan={2} className="text-xs text-slate-600 px-4 sm:px-6">
                          {reportLang === 'sw' ? 'Ulinganifu na darasa zima' : 'Vs full cohort average'}
                        </TableCell>
                      </TableRow>

                      {/* Cohort Distribution Table Header Inside Unified Flat Table */}
                      <TableRow className="bg-emerald-800 hover:bg-emerald-800 border-y border-slate-300">
                        <TableHead className="text-white font-bold text-xs px-4 sm:px-6 border-r border-white/15">
                          {t('classPerformanceAnalysis')} ({settings?.educationLevel === 'Primary' ? t('grade') : t('division')})
                        </TableHead>
                        <TableHead className="text-right text-white font-bold text-xs border-r border-white/15">
                          {t('male')}
                        </TableHead>
                        <TableHead className="text-right text-white font-bold text-xs border-r border-white/15">
                          {t('female')}
                        </TableHead>
                        <TableHead className="text-right text-white font-bold text-xs px-4 sm:px-6">
                          {t('total')}
                        </TableHead>
                      </TableRow>

                      {settings?.educationLevel === 'Primary'
                        ? (['A', 'B', 'C', 'D', 'E'] as const).map((grade, idx) => (
                            <TableRow
                              key={grade}
                              className={cn(
                                'border-b border-slate-200',
                                idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/80'
                              )}
                            >
                              <TableCell className="font-mono font-bold text-xs sm:text-sm px-4 sm:px-6 border-r border-slate-200">
                                Grade {grade}
                              </TableCell>
                              <TableCell className="text-right font-mono tabular-nums text-xs sm:text-sm border-r border-slate-200">
                                {fullReportData.gradeDistribution[grade].Male}
                              </TableCell>
                              <TableCell className="text-right font-mono tabular-nums text-xs sm:text-sm border-r border-slate-200">
                                {fullReportData.gradeDistribution[grade].Female}
                              </TableCell>
                              <TableCell className="text-right font-mono font-bold text-xs sm:text-sm text-[#0B1736] tabular-nums px-4 sm:px-6">
                                {fullReportData.gradeDistribution[grade].Total}
                              </TableCell>
                            </TableRow>
                          ))
                        : (['I', 'II', 'III', 'IV', '0'] as const).map((div, idx) => (
                            <TableRow
                              key={div}
                              className={cn(
                                'border-b border-slate-200',
                                idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/80'
                              )}
                            >
                              <TableCell className="font-mono font-bold text-xs sm:text-sm px-4 sm:px-6 border-r border-slate-200">
                                Division {div}
                              </TableCell>
                              <TableCell className="text-right font-mono tabular-nums text-xs sm:text-sm border-r border-slate-200">
                                {fullReportData.divisionDistribution[div].Male}
                              </TableCell>
                              <TableCell className="text-right font-mono tabular-nums text-xs sm:text-sm border-r border-slate-200">
                                {fullReportData.divisionDistribution[div].Female}
                              </TableCell>
                              <TableCell className="text-right font-mono font-bold text-xs sm:text-sm text-[#0B1736] tabular-nums px-4 sm:px-6">
                                {fullReportData.divisionDistribution[div].Total}
                              </TableCell>
                            </TableRow>
                          ))}
                    </>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Academic Advisory Banner */}
            <div className="no-print">
              <AcademicAdvisoryBanner
                average={fullReportData.reportCardData.average}
                level={(settings?.educationLevel as any) || 'O-LEVEL'}
                lang={reportLang}
                t={t}
              />
            </div>

            {/* Deep Academic Analytics with 11-12 Charts & Explanatory Insights */}
            <StudentCaAnalytics
              student={student}
              settings={settings || null}
              lang={reportLang}
              selectedYear={selectedYear}
              selectedExam={selectedExam}
              chronologicalExams={availableExams}
              subjectResults={fullReportData.reportCardData.results}
              studentAverage={fullReportData.reportCardData.average}
              studentTotal={fullReportData.reportCardData.total}
              studentPosition={fullReportData.reportCardData.position}
              classSize={fullReportData.classSize}
              studentGrade={fullReportData.reportCardData.grade}
              studentDivision={fullReportData.reportCardData.division}
              studentPoints={fullReportData.reportCardData.points}
              studentGpa={fullReportData.reportCardData.gpa}
              allResults={allResults || []}
              allStudents={allStudents || []}
              gradeDistribution={fullReportData.gradeDistribution}
              divisionDistribution={fullReportData.divisionDistribution}
            />
          </div>
        ) : (
          <div className="bg-white border border-dashed border-slate-300 rounded-xl p-14 text-center no-print">
            <GraduationCap className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700">
              {selectedYear && selectedExam
                ? t('noResultsForSelection')
                : t('pleaseSelectYearAndExam')}
            </p>
          </div>
        )}
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
          @media print {
            #result-card { border: 1.5pt solid #0f172a !important; box-shadow: none !important; width: 100% !important; margin: 0 !important; }
            .no-print { display: none !important; }
            main { padding: 0 !important; margin: 0 !important; background: white !important; }
            body { background: white !important; }
          }
        `,
        }}
      />
    </main>
  );
}
