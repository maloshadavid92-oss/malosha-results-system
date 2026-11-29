'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useDatabase, useList, useObject } from '@/firebase';
import { ref } from 'firebase/database';
import {
  Loader2,
  CalendarRange,
  TrendingUp,
  TrendingDown,
  Award,
  AlertTriangle,
  Download,
  BookOpen,
  Star,
  ShieldCheck,
  ListChecks,
  FileCheck,
  PieChart,
  Lock,
  Printer,
  FileText,
  ArrowLeft,
} from 'lucide-react';
import type {
  StudentResult,
  SchoolSettings,
  Student,
  Grade,
  Division,
} from '@/lib/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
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
import { getDefaultDivisionScheme } from '@/lib/divisions';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import html2canvas from 'html2canvas';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/logo';
import Link from 'next/link';
import {
  StudentAnnualAnalytics,
  type AnnualExamDetail,
  type AnnualLedgerRow,
} from '@/components/student-annual-analytics';

const TANZANIA_EMBLEM_URL = 'https://i.imgur.com/LMlW8DE.png';

const ROW_COLOR_PALETTE = [
  { row: 'bg-sky-50/90', header: 'bg-sky-100/80 border-sky-200' },
  { row: 'bg-emerald-50/90', header: 'bg-emerald-100/80 border-emerald-200' },
  { row: 'bg-amber-50/90', header: 'bg-amber-100/80 border-amber-200' },
  { row: 'bg-indigo-50/85', header: 'bg-indigo-100/80 border-indigo-200' },
  { row: 'bg-rose-50/85', header: 'bg-rose-100/80 border-rose-200' },
  { row: 'bg-teal-50/90', header: 'bg-teal-100/80 border-teal-200' },
  { row: 'bg-violet-50/85', header: 'bg-violet-100/80 border-violet-200' },
  { row: 'bg-orange-50/85', header: 'bg-orange-100/80 border-orange-200' },
  { row: 'bg-cyan-50/90', header: 'bg-cyan-100/80 border-cyan-200' },
  { row: 'bg-lime-50/90', header: 'bg-lime-100/80 border-lime-200' },
];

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

const translations = {
  sw: {
    republicTitle: 'JAMHURI YA MUUNGANO WA TANZANIA · REKODI RASMI YA MWAKA',
    annualReport: 'Ripoti Kamili ya Mwaka',
    subtitle: 'Mkusanyiko kamili wa ufaulu wa mwaka mzima na ulinganisho wa kina',
    selectYear: 'Chagua Mwaka',
    noDataForYear: 'Hakuna matokeo yaliyopatikana kwa mwaka huu.',
    pleaseSelectYear: 'Tafadhali chagua mwaka ili kuona ripoti kamili ya mwaka.',
    identityLabel: 'Taarifa Binafsi za Mwanafunzi',
    annualSummary: 'MUHTASARI MKUU WA MWAKA (UNIFIED ANNUAL SUMMARY)',
    metric: 'Kigezo cha Tathmini',
    value: 'Kiwango / Maelezo',
    examsTaken: 'Mitihani Aliyofanya Mwaka Mzima',
    totalYearMarks: 'Jumla ya Alama za Mwaka',
    annualAverage: 'Wastani Mkuu wa Mwaka',
    annualPosition: 'Nafasi ya Mwaka Darasani',
    annualDivision: 'Daraja la Mwaka (Division)',
    annualPoints: 'Pointi za Mwaka',
    annualMeanGrade: 'Gredi Kuu ya Mwaka',
    yearGrowth: 'Mabadiliko (Mwanzo Hadi Mwisho)',
    subjectAnalysis: 'MCHANGANUO KAMILI WA MASOMO MWAKA MZIMA (ACADEMIC LEDGER)',
    subject: 'Somo',
    avgScore: 'Wastani',
    grade: 'Gredi',
    minMax: 'Chini / Juu',
    trend: 'Mwelekeo',
    bestSubject: 'Somo Linaloongoza Mwaka',
    weakSubject: 'Somo Linalohitaji Juhudi',
    examHistory: 'REKODI ZA KINA ZA KILA MTIHANI (KWA MFUATANO)',
    examName: 'Mtihani',
    score: 'Alama',
    position: 'Nafasi',
    downloadFullReport: 'Pakua Ripoti (PNG)',
    printReport: 'Chapisha',
    backToDashboard: 'Rudi Dashibodi',
    congratsMessage:
      'HONGERA SANA! Umeonyesha mwenendo imara wa kitaaluma katika mwaka mzima. Endelea na nidhamu na bidii hii.',
    effortMessage:
      'JUHUDI INAHITAJIKA. Una uwezo wa kufanya vizuri zaidi. Ongeza bidii na ratiba ya kujisomea ili kuboresha wastani wako.',
    academicVerdict: 'MAONI RASMI YA KITAALUMA',
    summaryOfResults: 'MUHTASARI WA ALAMA',
    gradeSummary: 'MGAWANYO WA MADARAJA YA MWAKA',
    total: 'Jumla',
    average: 'Wastani',
    points: 'Pointi',
    division: 'Daraja',
    count: 'Idadi',
    annualGrade: 'Gredi ya Mwaka',
    teacherComment: 'Maoni ya Mwalimu (Taaluma)',
    headteacherComment: 'Maoni ya Mkuu wa Shule',
    annualReportLockedTitle: 'Ripoti ya Mwaka Haijatolewa Rasmi',
    annualReportLockedDesc:
      'Ripoti ya mwaka mzima bado haijatolewa rasmi na utawala wa shule. Tafadhali angalia tena baadaye.',
  },
  en: {
    republicTitle: 'UNITED REPUBLIC OF TANZANIA · OFFICIAL ANNUAL TRANSCRIPT',
    annualReport: 'Annual Progress Report',
    subtitle: 'Comprehensive full-year academic record and comparative progress analytics',
    selectYear: 'Select Year',
    noDataForYear: 'No results found for this academic year.',
    pleaseSelectYear: 'Please select an academic year to view the annual report.',
    identityLabel: 'Student Official Particulars',
    annualSummary: 'UNIFIED ANNUAL PERFORMANCE SUMMARY',
    metric: 'Assessment Metric',
    value: 'Result / Details',
    examsTaken: 'Chronological Exams Completed',
    totalYearMarks: 'Cumulative Year Marks',
    annualAverage: 'Annual Mean Score',
    annualPosition: 'Annual Class Rank',
    annualDivision: 'Annual Division',
    annualPoints: 'Annual Points',
    annualMeanGrade: 'Annual Mean Grade',
    yearGrowth: 'Start-to-Latest Exam Change',
    subjectAnalysis: 'FULL-YEAR SUBJECT ACADEMIC LEDGER',
    subject: 'Subject',
    avgScore: 'Annual Avg',
    grade: 'Grade',
    minMax: 'Min / Max',
    trend: 'Change',
    bestSubject: 'Top Subject of Year',
    weakSubject: 'Priority Focus Subject',
    examHistory: 'CHRONOLOGICAL EXAM-BY-EXAM BREAKDOWN',
    examName: 'Exam Type',
    score: 'Score',
    position: 'Rank',
    downloadFullReport: 'Download PNG',
    printReport: 'Print',
    backToDashboard: 'Back to Portal',
    congratsMessage:
      'CONGRATULATIONS! You have maintained a strong academic trajectory throughout the entire year. Keep up the great work.',
    effortMessage:
      'MORE EFFORT REQUIRED. You have clear potential to perform higher. Strengthen daily revision habits for the next cycle.',
    academicVerdict: 'OFFICIAL ACADEMIC VERDICT',
    summaryOfResults: 'OVERALL SUMMARY',
    gradeSummary: 'ANNUAL GRADE DISTRIBUTION',
    total: 'Total',
    average: 'Average',
    points: 'Points',
    division: 'Division',
    count: 'Count',
    annualGrade: 'Annual Grade',
    teacherComment: "Academic Master's Comment",
    headteacherComment: "Headteacher's Comment",
    annualReportLockedTitle: 'Annual Report Not Released',
    annualReportLockedDesc:
      'The full-year annual report has not been officially released by the school administration. Please check back later.',
  },
};

export default function AnnualReportPage() {
  const { session } = useStudentSession();
  const database = useDatabase();
  const { toast } = useToast();

  const [selectedYear, setSelectedYear] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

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
  const { data: publicSchoolInfo } = useObject<{ adminName?: string; adminPhone?: string }>(
    publicSchoolRef
  );

  const visibilityQuery = useMemo(
    () =>
      database && session && selectedYear
        ? ref(database, `schools/${session.schoolId}/visibility/${selectedYear}`)
        : null,
    [database, session, selectedYear]
  );
  const { data: rawVisibilityData } = useObject<any>(visibilityQuery);

  const loading =
    studentLoading ||
    resultsLoading ||
    settingsLoading ||
    allStudentsLoading ||
    schoolDetailsLoading;
  const logoUrl = settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg';

  const lang: 'sw' | 'en' = settings?.language === 'en' ? 'en' : 'sw';

  const t = useCallback(
    (key: string) => {
      const keyTyped = key as keyof typeof translations.sw;
      return translations[lang][keyTyped] || translations.en[keyTyped] || key;
    },
    [lang]
  );

  const availableYears = useMemo(() => {
    if (!allResults || !session) return [];
    const years = new Set(allResults.filter((r) => r.studentId === session.studentId).map((r) => r.year));
    return Array.from(years).sort((a, b) => b - a);
  }, [allResults, session]);

  useEffect(() => {
    if (availableYears.length > 0 && !selectedYear) {
      setSelectedYear(String(availableYears[0]));
    }
  }, [availableYears, selectedYear]);

  const isExamVisibleForStudent = useCallback(
    (examType: string) => {
      if (!rawVisibilityData || !student) return true;
      const classSlug = student.class.replace(/[.#$\[\]/]/g, '_');
      const examSlug = examType.replace(/\s+/g, '_').replace(/[.#$\[\]/]/g, '_');
      const vis = rawVisibilityData[classSlug]?.[examSlug]?.[student.id];
      return vis ? !vis.isHidden : true;
    },
    [rawVisibilityData, student]
  );

  const calculatePointsAndDivision = (
    marksMap: Record<string, { score: string; grade: string }>,
    level: string,
    gradingScheme: Grade[],
    divisionScheme: Division[]
  ) => {
    let points = 0;
    let division = '-';
    if (level === 'Primary') return { points: 0, division: '-' };

    const studentPointsList = Object.values(marksMap)
      .map((r) => gradingScheme.find((gs) => gs.grade === r.grade)?.points)
      .filter((p): p is number => p !== undefined)
      .sort((a, b) => a - b);

    const subjectsToConsider = level === 'A-LEVEL' ? 3 : 7;

    if (studentPointsList.length >= subjectsToConsider) {
      points = studentPointsList.slice(0, subjectsToConsider).reduce((sum, p) => sum + p, 0);
      const divInfo = divisionScheme.find((d) => points >= d.minPoints && points <= d.maxPoints);
      division = divInfo ? divInfo.division : '0';
    } else {
      division = 'INC';
      points = studentPointsList.reduce((sum, p) => sum + p, 0);
    }
    return { points, division };
  };

  const annualData = useMemo(() => {
    if (!selectedYear || !student || !allResults || !settings || !allStudents) return null;

    const yearInt = Number(selectedYear);
    const myResultsForYearRaw = allResults.filter(
      (r) => r.studentId === student.id && r.year === yearInt
    );
    const myResultsForYear = myResultsForYearRaw.filter((r) => {
      const isVisible = isExamVisibleForStudent(r.examType);
      const sanitized = r.subject.replace(/[.#$\[\]]/g, '_');
      const isAssigned = student.assignedSubjects?.[sanitized] ?? true;
      return isVisible && isAssigned;
    });

    if (myResultsForYear.length === 0) return null;

    // Chronological exam ordering: earliest recorded timestamp -> RTDB push key -> array order -> configured examTypes
    const rawExams = Array.from(new Set(myResultsForYear.map((r) => r.examType)));
    const definedOrder =
      settings.classSettings?.[student.class]?.examTypes || settings.examTypes || [];

    const examMetaMap: Record<string, { minTime: number; minIndex: number; minKey: string }> = {};
    allResults.forEach((r, idx) => {
      if (r.year !== yearInt || !rawExams.includes(r.examType)) return;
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

    const examsTaken = [...rawExams].sort((a, b) => {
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
      return a.localeCompare(b);
    });

    const gradingScheme =
      settings.classSettings?.[student.class]?.gradingScheme || settings.gradingScheme || [];
    const divisionScheme =
      settings.classSettings?.[student.class]?.divisionScheme ||
      settings.divisionScheme ||
      getDefaultDivisionScheme(settings.educationLevel as any);

    const subjectsFound = Array.from(new Set(myResultsForYear.map((r) => r.subject))).sort();

    // 1. Chronological Exam Details
    const examDetails: AnnualExamDetail[] = examsTaken.map((examType) => {
      const examResults = myResultsForYear
        .filter((r) => r.examType === examType)
        .sort((a, b) => a.subject.localeCompare(b.subject));
      const marksMap: Record<string, { score: string; grade: string }> = {};
      examResults.forEach((r) => {
        marksMap[r.subject] = { score: r.score, grade: r.grade };
      });

      const validScores = examResults.map((r) => parseFloat(r.score)).filter((s) => !isNaN(s));
      const total = validScores.reduce((a, b) => a + b, 0);
      const average = validScores.length > 0 ? total / validScores.length : 0;

      const classResultsForExam = allResults.filter(
        (r) => r.year === yearInt && r.examType === examType && r.class === student.class
      );
      const classAverages = allStudents
        .filter((s) => s.class === student.class && s.year === yearInt)
        .map((s) => {
          const sResRaw = classResultsForExam.filter((r) => r.studentId === s.id);
          const sRes = sResRaw.filter((r) => {
            const sanitized = r.subject.replace(/[.#$\[\]]/g, '_');
            return s.assignedSubjects?.[sanitized] ?? true;
          });
          const sValid = sRes.map((r) => parseFloat(r.score)).filter((score) => !isNaN(score));
          const sAvg = sValid.length > 0 ? sValid.reduce((a, b) => a + b, 0) / sValid.length : 0;
          return { id: s.id, average: sAvg };
        })
        .sort((a, b) => b.average - a.average);

      const position = classAverages.findIndex((s) => s.id === student.id) + 1;
      const { points, division } = calculatePointsAndDivision(
        marksMap,
        settings.educationLevel,
        gradingScheme,
        divisionScheme
      );

      return { examType, total, average, position, points, division, results: examResults };
    });

    // 2. Annual Academic Ledger & Grade Distribution
    const gradeCounts: Record<string, number> = {};
    gradingScheme.forEach((gs) => {
      gradeCounts[gs.grade] = 0;
    });

    const firstExamName = examsTaken[0];
    const lastExamName = examsTaken[examsTaken.length - 1];

    const academicLedger: (AnnualLedgerRow & {
      minScore: number;
      maxScore: number;
      delta: number | null;
    })[] = subjectsFound
      .map((subjectName) => {
        const subjectResults = myResultsForYear.filter((r) => r.subject === subjectName);
        const examMarks: Record<string, { score: string; grade: string }> = {};

        examsTaken.forEach((examType) => {
          const res = myResultsForYear.find(
            (r) => r.subject === subjectName && r.examType === examType
          );
          examMarks[examType] = res
            ? { score: res.score, grade: res.grade }
            : { score: '-', grade: '-' };
        });

        const validScores = subjectResults.map((r) => parseFloat(r.score)).filter((s) => !isNaN(s));
        const avg =
          validScores.length > 0 ? validScores.reduce((a, b) => a + b, 0) / validScores.length : 0;
        const annualGrade = calculateGrade(String(Math.round(avg)), gradingScheme);
        const minScore = validScores.length > 0 ? Math.min(...validScores) : avg;
        const maxScore = validScores.length > 0 ? Math.max(...validScores) : avg;

        const firstVal = parseFloat(examMarks[firstExamName]?.score || '');
        const lastVal = parseFloat(examMarks[lastExamName]?.score || '');
        const delta =
          examsTaken.length > 1 && !isNaN(firstVal) && !isNaN(lastVal)
            ? Number((lastVal - firstVal).toFixed(1))
            : null;

        if (gradeCounts[annualGrade] !== undefined) {
          gradeCounts[annualGrade]++;
        }

        return { subject: subjectName, examMarks, avg, annualGrade, minScore, maxScore, delta };
      })
      .sort((a, b) => b.avg - a.avg);

    // 3. Annual Aggregates
    const allAnnualScores = myResultsForYear.map((r) => parseFloat(r.score)).filter((s) => !isNaN(s));
    const totalYearMarks = allAnnualScores.reduce((a, b) => a + b, 0);
    const annualAvg = allAnnualScores.length > 0 ? totalYearMarks / allAnnualScores.length : 0;

    const classAnnualAverages = allStudents
      .filter((s) => s.class === student.class && s.year === yearInt)
      .map((s) => {
        const sResultsTotalRaw = allResults.filter((r) => r.studentId === s.id && r.year === yearInt);
        const sResults = sResultsTotalRaw.filter((r) => {
          const isVisible = isExamVisibleForStudent(r.examType);
          const sanitized = r.subject.replace(/[.#$\[\]]/g, '_');
          const isAssigned = s.assignedSubjects?.[sanitized] ?? true;
          return isVisible && isAssigned;
        });
        const sScores = sResults.map((r) => parseFloat(r.score)).filter((score) => !isNaN(score));
        const sAvg = sScores.length > 0 ? sScores.reduce((a, b) => a + b, 0) / sScores.length : 0;
        return { id: s.id, average: sAvg };
      })
      .sort((a, b) => b.average - a.average);

    const annualPosition = classAnnualAverages.findIndex((s) => s.id === student.id) + 1;

    const annualMarksMap: Record<string, { score: string; grade: string }> = {};
    academicLedger.forEach((row) => {
      annualMarksMap[row.subject] = { score: String(row.avg), grade: row.annualGrade };
    });
    const { points: annualPoints, division: annualDivision } = calculatePointsAndDivision(
      annualMarksMap,
      settings.educationLevel,
      gradingScheme,
      divisionScheme
    );

    const isPrimary = settings.educationLevel === 'Primary';
    const annualMeanGrade = calculateGrade(String(Math.round(annualAvg)), gradingScheme);
    const commentKey = isPrimary ? annualMeanGrade : annualDivision;
    const automatedComment = settings.automatedComments?.[commentKey];

    const defaultVerdict = annualAvg >= 50 ? t('congratsMessage') : t('effortMessage');
    const teacherVerdict = automatedComment?.teacher || defaultVerdict;
    const headteacherVerdict = automatedComment?.headteacher || defaultVerdict;

    const firstExamAvg = examDetails[0]?.average ?? annualAvg;
    const latestExamAvg = examDetails[examDetails.length - 1]?.average ?? annualAvg;
    const overallGrowth =
      examDetails.length > 1 ? Number((latestExamAvg - firstExamAvg).toFixed(1)) : 0;

    return {
      examsTakenList: examsTaken,
      totalYearMarks,
      annualAvg,
      annualMeanGrade,
      annualPosition,
      annualDivision,
      annualPoints,
      overallGrowth,
      examDetails,
      academicLedger,
      gradeCounts,
      bestSubject: academicLedger[0] || null,
      weakSubject: academicLedger[academicLedger.length - 1] || null,
      classSize: classAnnualAverages.length,
      teacherVerdict,
      headteacherVerdict,
      gradingScheme,
    };
  }, [selectedYear, student, allResults, settings, allStudents, isExamVisibleForStudent, t]);

  const handleDownload = async () => {
    const input = document.getElementById('annual-report-printable');
    if (!input) return;
    setIsDownloading(true);
    try {
      const canvas = await html2canvas(input, { scale: 2.5, useCORS: true, backgroundColor: '#ffffff' });
      const link = document.createElement('a');
      link.download = `Annual_Report_${(student?.name || 'Student').replace(/\s+/g, '_')}_${selectedYear}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      toast({ title: 'Ripoti Imehifadhiwa', variant: 'success' });
    } catch {
      toast({
        title: 'Hitilafu',
        description: 'Imeshindikana kupakua ripoti.',
        variant: 'destructive',
      });
    } finally {
      setIsDownloading(false);
    }
  };

  if (loading) {
    return (
      <main className="flex flex-1 items-center justify-center min-h-[400px] bg-slate-50">
        <div className="animate-pulse-bright">
          <Logo />
        </div>
      </main>
    );
  }

  if (settings?.isAnnualReportLocked) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 sm:p-8 bg-slate-50 min-h-[75vh]">
        <Card className="w-full max-w-md text-center border border-slate-200 shadow-sm rounded-xl overflow-hidden bg-white">
          <CardHeader className="bg-slate-50 border-b border-slate-200 pb-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-sky-50 border border-sky-200 text-[#0B1736] mb-3">
              <Lock className="h-7 w-7" />
            </div>
            <CardTitle className="text-xl font-bold text-[#0B1736]">
              {t('annualReportLockedTitle')}
            </CardTitle>
            <CardDescription className="text-sm text-slate-600">
              {t('annualReportLockedDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <p className="text-xs font-medium text-slate-600 italic leading-relaxed">
                "Tunashukuru kwa uvumilivu wako wakati tukikamilisha taratibu za mwisho za uwasilishaji
                wa matokeo ya mwaka mzima."
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* Top Academic Header */}
      <header className="bg-[#0B1736] text-white border-b border-slate-800 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 flex flex-col gap-4">
          <div className="flex items-start sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1.5">
                <CalendarRange className="h-3.5 w-3.5 shrink-0" />
                {schoolDetails?.name || 'ACADEMIC INSTITUTION'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {t('annualReport')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 truncate">{t('subtitle')}</p>
            </div>
            <Link
              href="/student-dashboard"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white px-3 min-h-[44px] text-xs font-semibold shrink-0 transition"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{t('backToDashboard')}</span>
            </Link>
          </div>

          {/* Mobile-First Controls Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-white/10">
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="bg-white text-slate-900 border-slate-300 min-h-[44px] font-semibold text-sm">
                <SelectValue placeholder={t('selectYear')} />
              </SelectTrigger>
              <SelectContent>
                {availableYears.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {t('selectYear')}: {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              onClick={handleDownload}
              disabled={isDownloading || !annualData}
              className="bg-amber-500 hover:bg-amber-400 text-[#0B1736] font-bold min-h-[44px] w-full"
            >
              {isDownloading ? (
                <Loader2 className="animate-spin h-4 w-4 mr-2" />
              ) : (
                <Download className="h-4 w-4 mr-2" />
              )}
              {t('downloadFullReport')}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => window.print()}
              disabled={!annualData}
              className="bg-white/10 hover:bg-white/20 text-white border-white/25 font-semibold min-h-[44px] w-full"
            >
              <Printer className="h-4 w-4 mr-2" />
              {t('printReport')}
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-3 sm:px-6 pt-5 sm:pt-7 space-y-6">
        {!annualData || !student ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 sm:p-16 text-center space-y-3 no-print">
            <AlertTriangle className="h-10 w-10 mx-auto text-amber-600" />
            <p className="font-bold text-slate-800 text-sm sm:text-base">
              {selectedYear ? t('noDataForYear') : t('pleaseSelectYear')}
            </p>
          </div>
        ) : (
          <>
            {/* Printable Official Annual Report Sheet */}
            <div
              id="annual-report-printable"
              className="bg-white border border-slate-300 rounded-xl shadow-sm overflow-hidden"
            >
              {/* Top Institutional Accent Bar */}
              <div className="h-1.5 w-full bg-gradient-to-r from-[#0B1736] via-[#D4A843] to-[#0B1736]" />

              <div className="p-4 sm:p-8 space-y-7">
                {/* 1. Official Header */}
                <div className="flex items-center justify-between gap-3 pb-5 border-b border-slate-300">
                  <div className="h-14 w-14 sm:h-20 sm:w-20 rounded-full border border-slate-200 bg-white p-1 shrink-0 overflow-hidden flex items-center justify-center">
                    <img
                      src={TANZANIA_EMBLEM_URL}
                      alt="Nembo ya Taifa"
                      crossOrigin="anonymous"
                      className="h-full w-full object-contain rounded-full"
                    />
                  </div>

                  <div className="flex-1 text-center px-1 space-y-1 min-w-0">
                    <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                      {t('republicTitle')}
                    </p>
                    <h2 className="text-base sm:text-2xl font-black uppercase tracking-tight text-[#0B1736] leading-tight">
                      {schoolDetails?.name || 'ACADEMIC INSTITUTION'}
                    </h2>
                    <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-amber-700">
                      {t('annualReport')} · {selectedYear}
                    </p>
                  </div>

                  <div className="h-14 w-14 sm:h-20 sm:w-20 rounded-full border-2 border-[#0B1736] bg-white p-0.5 shrink-0 overflow-hidden">
                    <img
                      src={logoUrl}
                      alt="School Logo"
                      crossOrigin="anonymous"
                      className="h-full w-full object-cover rounded-full"
                    />
                  </div>
                </div>

                {/* 2. Student Particulars Flat Table */}
                <div className="border border-slate-300 overflow-hidden bg-white">
                  <Table className="w-full mt-0 border-collapse">
                    <TableHeader>
                      <TableRow className="bg-[#0B1736] hover:bg-[#0B1736]">
                        <TableHead
                          colSpan={4}
                          className="text-white text-xs font-bold uppercase tracking-wider px-3 sm:px-4 py-2.5"
                        >
                          {t('identityLabel')}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow className="border-b border-slate-200 bg-slate-50/70">
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-3 sm:px-4 w-2/5 sm:w-1/4">
                          Student Full Name
                        </TableCell>
                        <TableCell className="text-xs sm:text-sm font-bold uppercase text-slate-900 sm:border-r border-slate-200 py-2.5 px-3 sm:px-4">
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
                      <TableRow className="border-b border-slate-200 sm:hidden bg-white">
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-3">
                          Class / Program
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-slate-900 py-2.5 px-3">
                          {student.class}
                          {student.stream ? ` · ${student.stream}` : ''}
                        </TableCell>
                      </TableRow>
                      <TableRow className="border-b border-slate-200 bg-white">
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-3 sm:px-4">
                          Gender
                        </TableCell>
                        <TableCell className="text-xs sm:text-sm font-semibold text-slate-800 sm:border-r border-slate-200 py-2.5 px-3 sm:px-4">
                          {student.gender || 'N/A'}
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-4 hidden sm:table-cell">
                          Examination Index No.
                        </TableCell>
                        <TableCell className="text-sm font-mono font-bold text-[#0B1736] tabular-nums py-2.5 px-4 hidden sm:table-cell">
                          {student.examId || 'NOT ASSIGNED'}
                        </TableCell>
                      </TableRow>
                      <TableRow className="border-b border-slate-200 sm:hidden bg-slate-50/70">
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-3">
                          Examination Index No.
                        </TableCell>
                        <TableCell className="text-xs font-mono font-bold text-[#0B1736] tabular-nums py-2.5 px-3">
                          {student.examId || 'NOT ASSIGNED'}
                        </TableCell>
                      </TableRow>
                      <TableRow className="bg-slate-50/70">
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-3 sm:px-4">
                          Serial Reference
                        </TableCell>
                        <TableCell className="text-xs sm:text-sm font-mono font-semibold text-slate-800 sm:border-r border-slate-200 tabular-nums py-2.5 px-3 sm:px-4">
                          {student.serialNumber || 'N/A'}
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-4 hidden sm:table-cell">
                          Annual Standing
                        </TableCell>
                        <TableCell className="text-sm font-bold text-emerald-700 tabular-nums py-2.5 px-4 hidden sm:table-cell">
                          {annualData.annualAvg.toFixed(2)}% (Rank {annualData.annualPosition}/
                          {annualData.classSize})
                        </TableCell>
                      </TableRow>
                      <TableRow className="sm:hidden bg-white border-t border-slate-200">
                        <TableCell className="text-xs font-semibold text-slate-600 border-r border-slate-200 py-2.5 px-3">
                          Annual Standing
                        </TableCell>
                        <TableCell className="text-xs font-bold text-emerald-700 tabular-nums py-2.5 px-3">
                          {annualData.annualAvg.toFixed(2)}% (Rank {annualData.annualPosition}/
                          {annualData.classSize})
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>

                {/* 3. Master Annual Summary Table */}
                <section className="space-y-2.5">
                  <div className="flex items-center gap-2 border-b border-slate-300 pb-2">
                    <ListChecks className="h-4 w-4 text-[#0B1736]" />
                    <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0B1736]">
                      {t('annualSummary')}
                    </h3>
                  </div>

                  <div className="border border-slate-300 overflow-hidden bg-white">
                    <Table className="w-full mt-0 border-collapse">
                      <TableHeader>
                        <TableRow className="bg-[#0B1736] hover:bg-[#0B1736] border-b border-slate-300">
                          <TableHead className="text-white text-xs font-bold uppercase px-3 sm:px-4 py-2.5 w-2/5 sm:w-1/3 border-r border-white/15">
                            {t('metric')}
                          </TableHead>
                          <TableHead className="text-white text-xs font-bold uppercase px-3 sm:px-4 py-2.5">
                            {t('value')}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow className="border-b border-slate-200 bg-sky-50/70">
                          <TableCell className="text-xs font-semibold text-slate-700 border-r border-slate-200 px-3 sm:px-4 py-2.5">
                            {t('annualAverage')}
                          </TableCell>
                          <TableCell className="font-mono font-bold text-base sm:text-xl text-[#0B1736] tabular-nums px-3 sm:px-4 py-2.5">
                            {annualData.annualAvg.toFixed(2)}%
                          </TableCell>
                        </TableRow>
                        <TableRow className="border-b border-slate-200 bg-white">
                          <TableCell className="text-xs font-semibold text-slate-700 border-r border-slate-200 px-3 sm:px-4 py-2.5">
                            {t('totalYearMarks')}
                          </TableCell>
                          <TableCell className="font-mono font-bold text-sm sm:text-base text-slate-900 tabular-nums px-3 sm:px-4 py-2.5">
                            {Math.round(annualData.totalYearMarks).toLocaleString()}
                          </TableCell>
                        </TableRow>
                        <TableRow className="border-b border-slate-200 bg-emerald-50/60">
                          <TableCell className="text-xs font-semibold text-slate-700 border-r border-slate-200 px-3 sm:px-4 py-2.5">
                            {t('annualPosition')}
                          </TableCell>
                          <TableCell className="font-mono font-bold text-sm sm:text-lg text-emerald-800 tabular-nums px-3 sm:px-4 py-2.5">
                            {annualData.annualPosition} / {annualData.classSize}
                          </TableCell>
                        </TableRow>
                        {settings?.educationLevel !== 'Primary' ? (
                          <TableRow className="border-b border-slate-200 bg-white">
                            <TableCell className="text-xs font-semibold text-slate-700 border-r border-slate-200 px-3 sm:px-4 py-2.5">
                              {t('annualDivision')} & {t('points')}
                            </TableCell>
                            <TableCell className="font-mono font-bold text-sm sm:text-base text-indigo-800 tabular-nums px-3 sm:px-4 py-2.5">
                              Division {annualData.annualDivision} ({annualData.annualPoints} pts)
                            </TableCell>
                          </TableRow>
                        ) : (
                          <TableRow className="border-b border-slate-200 bg-white">
                            <TableCell className="text-xs font-semibold text-slate-700 border-r border-slate-200 px-3 sm:px-4 py-2.5">
                              {t('annualMeanGrade')}
                            </TableCell>
                            <TableCell className="font-mono font-bold text-sm sm:text-base text-indigo-800 px-3 sm:px-4 py-2.5">
                              {annualData.annualMeanGrade}
                            </TableCell>
                          </TableRow>
                        )}
                        <TableRow className="border-b border-slate-200 bg-amber-50/60">
                          <TableCell className="text-xs font-semibold text-slate-700 border-r border-slate-200 px-3 sm:px-4 py-2.5">
                            {t('yearGrowth')}
                          </TableCell>
                          <TableCell
                            className={cn(
                              'font-mono font-bold text-sm tabular-nums px-3 sm:px-4 py-2.5',
                              annualData.overallGrowth >= 0 ? 'text-emerald-700' : 'text-rose-700'
                            )}
                          >
                            {annualData.overallGrowth >= 0
                              ? `+${annualData.overallGrowth}%`
                              : `${annualData.overallGrowth}%`}
                          </TableCell>
                        </TableRow>
                        <TableRow className="bg-white">
                          <TableCell className="text-xs font-semibold text-slate-700 border-r border-slate-200 px-3 sm:px-4 py-2.5">
                            {t('examsTaken')}
                          </TableCell>
                          <TableCell className="px-3 sm:px-4 py-2.5 text-xs font-semibold text-slate-800 leading-relaxed">
                            {annualData.examsTakenList.map((exam, i) => (
                              <span key={exam}>
                                {i + 1}. {exam.toUpperCase()}
                                {i < annualData.examsTakenList.length - 1 ? '  ·  ' : ''}
                              </span>
                            ))}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </section>

                {/* 4. Full-Year Subject Ledger ("Kile Alichofanya Mwaka Mzima") */}
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-2">
                    <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0B1736] flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-slate-600" />
                      {t('subjectAnalysis')}
                    </h3>
                    <span className="text-xs font-semibold text-slate-500 tabular-nums">
                      {annualData.academicLedger.length}{' '}
                      {lang === 'sw' ? 'Masomo' : 'Subjects'} · {annualData.examsTakenList.length}{' '}
                      {lang === 'sw' ? 'Mitihani' : 'Exams'}
                    </span>
                  </div>

                  {/* Mobile View: Crisp Stacked Subject Blocks (Zero Horizontal Overflow) */}
                  <div className="md:hidden space-y-3">
                    {annualData.academicLedger.map((row, idx) => {
                      const palette = ROW_COLOR_PALETTE[idx % ROW_COLOR_PALETTE.length];
                      return (
                        <div
                          key={row.subject}
                          className="border border-slate-300 rounded-lg overflow-hidden bg-white"
                        >
                          <div
                            className={cn(
                              'px-3.5 py-2.5 border-b flex items-center justify-between gap-2',
                              palette.header
                            )}
                          >
                            <div className="min-w-0">
                              <span className="text-[10px] font-mono font-bold text-slate-600 mr-1.5">
                                {String(idx + 1).padStart(2, '0')}.
                              </span>
                              <span className="text-xs font-bold uppercase text-slate-900">
                                {row.subject}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono font-bold text-sm text-[#0B1736] tabular-nums">
                                {row.avg.toFixed(1)}%
                              </span>
                              <span
                                className={cn(
                                  'inline-flex items-center justify-center min-w-[26px] h-6 px-1.5 rounded border text-xs font-mono font-bold',
                                  getGradeBadgeStyle(row.annualGrade)
                                )}
                              >
                                {row.annualGrade}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 border-b border-slate-200 bg-white">
                            {annualData.examsTakenList.map((examType, exIdx) => {
                              const m = row.examMarks[examType];
                              return (
                                <div
                                  key={examType}
                                  className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                                >
                                  <span className="text-[11px] font-medium text-slate-600 truncate">
                                    {exIdx + 1}. {examType}
                                  </span>
                                  <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                                    {m.score !== '-' ? (
                                      <>
                                        {m.score}{' '}
                                        <span
                                          className={cn(
                                            'text-[10px]',
                                            ['E', 'F'].includes(m.grade)
                                              ? 'text-rose-600'
                                              : 'text-emerald-700'
                                          )}
                                        >
                                          ({m.grade})
                                        </span>
                                      </>
                                    ) : (
                                      '—'
                                    )}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          <div className="px-3.5 py-2 bg-slate-50 flex items-center justify-between text-[11px] text-slate-600 font-medium">
                            <span className="tabular-nums">
                              {t('minMax')}:{' '}
                              <strong className="text-slate-800">
                                {Math.round(row.minScore)}–{Math.round(row.maxScore)}%
                              </strong>
                            </span>
                            {row.delta !== null && (
                              <span
                                className={cn(
                                  'font-mono font-bold inline-flex items-center gap-1 tabular-nums',
                                  row.delta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                                )}
                              >
                                {row.delta >= 0 ? (
                                  <TrendingUp className="h-3 w-3" />
                                ) : (
                                  <TrendingDown className="h-3 w-3" />
                                )}
                                {row.delta >= 0 ? `+${row.delta}` : row.delta}%
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop View: Distinct Pastel Row Table */}
                  <div className="hidden md:block border border-slate-300 overflow-x-auto bg-white">
                    <Table className="w-full mt-0 border-collapse">
                      <TableHeader>
                        <TableRow className="bg-[#0B1736] hover:bg-[#0B1736] border-b border-slate-300">
                          <TableHead className="text-white font-bold uppercase text-xs px-3 py-2.5 border-r border-white/15">
                            {t('subject')}
                          </TableHead>
                          {annualData.examsTakenList.map((examType, i) => (
                            <TableHead
                              key={examType}
                              className="text-white text-center font-bold uppercase text-[11px] px-2.5 py-2.5 border-r border-white/15"
                            >
                              {i + 1}. {examType}
                            </TableHead>
                          ))}
                          <TableHead className="text-white text-center font-bold uppercase text-[11px] px-2.5 py-2.5 border-r border-white/15">
                            {t('minMax')}
                          </TableHead>
                          <TableHead className="text-white text-center font-bold uppercase text-[11px] px-2.5 py-2.5 border-r border-white/15">
                            {t('trend')}
                          </TableHead>
                          <TableHead className="text-white text-center font-bold uppercase text-xs px-3 py-2.5 border-r border-white/15">
                            {t('avgScore')}
                          </TableHead>
                          <TableHead className="text-white text-center font-bold uppercase text-xs px-3 py-2.5">
                            {t('annualGrade')}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {annualData.academicLedger.map((row, idx) => {
                          const palette = ROW_COLOR_PALETTE[idx % ROW_COLOR_PALETTE.length];
                          return (
                            <TableRow
                              key={row.subject}
                              className={cn('border-b border-slate-300', palette.row)}
                            >
                              <TableCell className="font-bold text-xs uppercase text-slate-900 px-3 py-2.5 border-r border-slate-300/70">
                                {String(idx + 1).padStart(2, '0')}. {row.subject}
                              </TableCell>
                              {annualData.examsTakenList.map((examType) => {
                                const m = row.examMarks[examType];
                                return (
                                  <TableCell
                                    key={examType}
                                    className="text-center font-mono text-xs px-2 py-2.5 border-r border-slate-300/60 tabular-nums"
                                  >
                                    {m.score !== '-' ? (
                                      <div className="flex flex-col items-center">
                                        <span className="font-bold text-slate-900">{m.score}</span>
                                        <span
                                          className={cn(
                                            'text-[10px] font-bold',
                                            ['E', 'F'].includes(m.grade)
                                              ? 'text-rose-700'
                                              : 'text-emerald-700'
                                          )}
                                        >
                                          {m.grade}
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="text-slate-400">—</span>
                                    )}
                                  </TableCell>
                                );
                              })}
                              <TableCell className="text-center font-mono text-xs text-slate-700 border-r border-slate-300/60 tabular-nums">
                                {Math.round(row.minScore)}–{Math.round(row.maxScore)}
                              </TableCell>
                              <TableCell
                                className={cn(
                                  'text-center font-mono font-bold text-xs border-r border-slate-300/60 tabular-nums',
                                  row.delta === null
                                    ? 'text-slate-400'
                                    : row.delta >= 0
                                    ? 'text-emerald-700'
                                    : 'text-rose-700'
                                )}
                              >
                                {row.delta === null
                                  ? '—'
                                  : row.delta >= 0
                                  ? `+${row.delta}%`
                                  : `${row.delta}%`}
                              </TableCell>
                              <TableCell className="text-center font-mono font-bold text-sm text-[#0B1736] border-r border-slate-300/60 tabular-nums">
                                {row.avg.toFixed(1)}%
                              </TableCell>
                              <TableCell className="text-center">
                                <span
                                  className={cn(
                                    'inline-flex items-center justify-center min-w-[30px] h-6 px-2 rounded border text-xs font-mono font-bold',
                                    getGradeBadgeStyle(row.annualGrade)
                                  )}
                                >
                                  {row.annualGrade}
                                </span>
                              </TableCell>
                            </TableRow>
                          );
                        })}

                        {/* Footer Averages Row */}
                        <TableRow className="bg-slate-100 border-t-2 border-[#0B1736]">
                          <TableCell className="font-bold text-xs uppercase text-[#0B1736] px-3 py-3 border-r border-slate-300">
                            {t('summaryOfResults')}
                          </TableCell>
                          {annualData.examsTakenList.map((examType) => {
                            const details = annualData.examDetails.find(
                              (d) => d.examType === examType
                            );
                            return (
                              <TableCell
                                key={examType}
                                className="text-center px-2 py-2.5 border-r border-slate-300"
                              >
                                <div className="font-mono font-bold text-xs text-slate-900 tabular-nums">
                                  {details?.average.toFixed(1)}%
                                </div>
                                <div className="text-[10px] font-mono font-semibold text-slate-600 tabular-nums">
                                  #{details?.position}
                                </div>
                              </TableCell>
                            );
                          })}
                          <TableCell colSpan={2} className="border-r border-slate-300" />
                          <TableCell className="text-center font-mono font-bold text-base text-[#0B1736] border-r border-slate-300 tabular-nums">
                            {annualData.annualAvg.toFixed(1)}%
                          </TableCell>
                          <TableCell className="text-center font-mono font-bold text-base text-emerald-800">
                            {annualData.annualMeanGrade}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </section>

                {/* 5. Detailed Chronological Exam-by-Exam Breakdown */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-slate-300 pb-2">
                    <FileCheck className="h-4 w-4 text-[#0B1736]" />
                    <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0B1736]">
                      {t('examHistory')}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {annualData.examDetails.map((exam, idx) => (
                      <div
                        key={exam.examType}
                        className="border border-slate-300 bg-white overflow-hidden"
                      >
                        <div className="bg-[#0B1736] text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider truncate">
                            {idx + 1}. {exam.examType}
                          </h4>
                          <span className="text-[11px] font-mono font-bold bg-white/15 px-2 py-0.5 rounded tabular-nums shrink-0">
                            {t('position')}: {exam.position}/{annualData.classSize}
                          </span>
                        </div>

                        <Table className="w-full mt-0 border-collapse">
                          <TableHeader>
                            <TableRow className="bg-slate-100 hover:bg-slate-100 border-b border-slate-300">
                              <TableHead className="text-left font-bold text-[11px] uppercase text-slate-700 px-3 py-2 border-r border-slate-200">
                                {t('subject')}
                              </TableHead>
                              <TableHead className="text-right font-bold text-[11px] uppercase text-slate-700 px-3 py-2 border-r border-slate-200 w-20">
                                {t('score')}
                              </TableHead>
                              <TableHead className="text-center font-bold text-[11px] uppercase text-slate-700 px-3 py-2 w-16">
                                {t('grade')}
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {exam.results.map((r, ridx) => (
                              <TableRow
                                key={r.subject}
                                className={cn(
                                  'border-b border-slate-200',
                                  ROW_COLOR_PALETTE[ridx % ROW_COLOR_PALETTE.length].row
                                )}
                              >
                                <TableCell className="text-left text-xs font-semibold uppercase text-slate-900 px-3 py-2 border-r border-slate-200/70">
                                  {r.subject}
                                </TableCell>
                                <TableCell className="text-right font-mono font-bold text-xs text-slate-900 px-3 py-2 border-r border-slate-200/70 tabular-nums">
                                  {r.score}
                                </TableCell>
                                <TableCell className="text-center px-2 py-1.5">
                                  <span
                                    className={cn(
                                      'inline-flex items-center justify-center min-w-[26px] h-5 px-1.5 rounded border text-[11px] font-mono font-bold',
                                      getGradeBadgeStyle(r.grade)
                                    )}
                                  >
                                    {r.grade}
                                  </span>
                                </TableCell>
                              </TableRow>
                            ))}
                            <TableRow className="bg-slate-100 border-t border-slate-300">
                              <TableCell className="text-left font-bold text-xs uppercase text-slate-700 px-3 py-2.5 border-r border-slate-200">
                                {t('total')}: {Math.round(exam.total)}
                              </TableCell>
                              <TableCell className="text-right font-mono font-bold text-xs text-[#0B1736] px-3 py-2.5 border-r border-slate-200 tabular-nums">
                                {exam.average.toFixed(1)}%
                              </TableCell>
                              <TableCell className="text-center font-mono font-bold text-xs text-indigo-800 px-2 py-2.5">
                                {settings?.educationLevel !== 'Primary' ? exam.division : '-'}
                              </TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 6. Annual Grade Spectrum Table */}
                <section className="space-y-2.5">
                  <div className="flex items-center gap-2 border-b border-slate-300 pb-2">
                    <PieChart className="h-4 w-4 text-emerald-700" />
                    <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0B1736]">
                      {t('gradeSummary')}
                    </h3>
                  </div>

                  <div className="border border-slate-300 overflow-hidden bg-white">
                    <Table className="w-full mt-0 border-collapse">
                      <TableHeader>
                        <TableRow className="bg-[#0B1736] hover:bg-[#0B1736] border-b border-slate-300">
                          <TableHead className="text-white font-bold uppercase text-xs text-center w-20 border-r border-white/15">
                            {t('grade')}
                          </TableHead>
                          <TableHead className="text-white font-bold uppercase text-xs text-center w-20 border-r border-white/15">
                            {t('count')}
                          </TableHead>
                          <TableHead className="text-white font-bold uppercase text-xs text-left px-3 sm:px-4">
                            {t('subject')}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[...annualData.gradingScheme]
                          .sort((a, b) => a.grade.localeCompare(b.grade))
                          .map((gs) => {
                            const grade = gs.grade;
                            const count = annualData.gradeCounts[grade] || 0;
                            const subjectList = annualData.academicLedger
                              .filter((row) => row.annualGrade === grade)
                              .map((row) => row.subject)
                              .join(', ');
                            return (
                              <TableRow
                                key={grade}
                                className={cn(
                                  'border-b border-slate-200',
                                  count === 0 ? 'opacity-45 bg-slate-50' : 'bg-white'
                                )}
                              >
                                <TableCell className="text-center border-r border-slate-200 py-2.5">
                                  <span
                                    className={cn(
                                      'inline-flex items-center justify-center min-w-[30px] h-6 px-2 rounded border text-xs font-mono font-bold',
                                      getGradeBadgeStyle(grade)
                                    )}
                                  >
                                    {grade}
                                  </span>
                                </TableCell>
                                <TableCell className="text-center font-mono font-bold text-sm text-slate-900 border-r border-slate-200 tabular-nums py-2.5">
                                  {count}
                                </TableCell>
                                <TableCell className="text-left px-3 sm:px-4 py-2.5 text-xs font-semibold text-slate-700 uppercase">
                                  {subjectList || '—'}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                      </TableBody>
                    </Table>
                  </div>
                </section>

                {/* 7. Official Academic Verdicts & Highlights Table */}
                <section className="space-y-2.5">
                  <div className="flex items-center gap-2 border-b border-slate-300 pb-2">
                    <ShieldCheck className="h-4 w-4 text-amber-700" />
                    <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0B1736]">
                      {t('academicVerdict')}
                    </h3>
                  </div>

                  <div className="border border-slate-300 overflow-hidden bg-white">
                    <Table className="w-full mt-0 border-collapse">
                      <TableBody>
                        {annualData.bestSubject && (
                          <TableRow className="border-b border-slate-200 bg-emerald-50/70">
                            <TableCell className="font-bold text-xs uppercase text-emerald-900 border-r border-slate-200 w-2/5 sm:w-1/3 px-3 sm:px-4 py-3">
                              <span className="inline-flex items-center gap-1.5">
                                <Star className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                                {t('bestSubject')}
                              </span>
                            </TableCell>
                            <TableCell className="px-3 sm:px-4 py-3 text-xs sm:text-sm font-bold text-emerald-950 uppercase">
                              {annualData.bestSubject.subject}{' '}
                              <span className="font-mono text-emerald-700 ml-1 tabular-nums">
                                ({annualData.bestSubject.avg.toFixed(1)}%)
                              </span>
                            </TableCell>
                          </TableRow>
                        )}
                        {annualData.weakSubject && (
                          <TableRow className="border-b border-slate-200 bg-amber-50/70">
                            <TableCell className="font-bold text-xs uppercase text-amber-900 border-r border-slate-200 px-3 sm:px-4 py-3">
                              <span className="inline-flex items-center gap-1.5">
                                <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                                {t('weakSubject')}
                              </span>
                            </TableCell>
                            <TableCell className="px-3 sm:px-4 py-3 text-xs sm:text-sm font-bold text-amber-950 uppercase">
                              {annualData.weakSubject.subject}{' '}
                              <span className="font-mono text-amber-800 ml-1 tabular-nums">
                                ({annualData.weakSubject.avg.toFixed(1)}%)
                              </span>
                            </TableCell>
                          </TableRow>
                        )}
                        <TableRow className="border-b border-slate-200 bg-white">
                          <TableCell className="font-bold text-xs uppercase text-slate-700 border-r border-slate-200 px-3 sm:px-4 py-3">
                            {t('teacherComment')}
                          </TableCell>
                          <TableCell className="px-3 sm:px-4 py-3 text-xs sm:text-sm italic font-serif text-slate-800 leading-relaxed">
                            "{annualData.teacherVerdict}"
                          </TableCell>
                        </TableRow>
                        <TableRow className="bg-slate-50/70">
                          <TableCell className="font-bold text-xs uppercase text-slate-700 border-r border-slate-200 px-3 sm:px-4 py-3">
                            {t('headteacherComment')}
                          </TableCell>
                          <TableCell className="px-3 sm:px-4 py-3 text-xs sm:text-sm italic font-serif text-slate-800 leading-relaxed">
                            "{annualData.headteacherVerdict}"
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </section>

                {/* 8. Official Signature & Circular Stamp Footer */}
                <div className="pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 items-end">
                  <div className="space-y-1">
                    <p className="font-signature text-2xl text-[#0B1736] leading-none">
                      {formatShortSignature(publicSchoolInfo?.adminName || 'Academic Master')}
                    </p>
                    <div className="h-px bg-slate-300 w-44" />
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      Academic Master&apos;s Signature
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
                          className="h-full w-full object-contain rounded-full"
                        />
                      </div>
                    )}
                    <div className="space-y-1 sm:text-right">
                      <p className="font-signature text-2xl text-[#0B1736] leading-none">
                        {formatShortSignature(publicSchoolInfo?.adminName || 'Headteacher')}
                      </p>
                      <div className="h-px bg-slate-300 w-44 sm:ml-auto" />
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                        Headteacher&apos;s Signature &amp; Stamp
                      </p>
                      <p className="text-[10px] font-mono text-slate-400">
                        ISSUED · {new Date().toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 9. Comprehensive 10-Chart Comparative Analytics Section */}
            <StudentAnnualAnalytics
              student={student}
              settings={settings ?? null}
              lang={lang}
              selectedYear={selectedYear}
              examsTakenList={annualData.examsTakenList}
              examDetails={annualData.examDetails}
              academicLedger={annualData.academicLedger}
              annualAvg={annualData.annualAvg}
              annualPosition={annualData.annualPosition}
              classSize={annualData.classSize}
              annualDivision={annualData.annualDivision}
              annualPoints={annualData.annualPoints}
              gradeCounts={annualData.gradeCounts}
              allResults={allResults || []}
              allStudents={allStudents || []}
            />
          </>
        )}
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              #annual-report-printable { padding: 0 !important; background: white !important; margin: 0 !important; max-width: 100% !important; border: none !important; box-shadow: none !important; }
              .no-print { display: none !important; }
              body { background: white !important; }
              main { padding: 0 !important; margin: 0 !important; background: white !important; }
            }
          `,
        }}
      />
    </main>
  );
}
