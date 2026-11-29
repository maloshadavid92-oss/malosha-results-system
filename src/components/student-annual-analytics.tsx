'use client';

import React, { useMemo } from 'react';
import type { SchoolSettings, Student, StudentResult } from '@/lib/types';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
} from 'recharts';
import { BarChart3, Award, TrendingUp, AlertTriangle, Compass } from 'lucide-react';

export interface AnnualExamDetail {
  examType: string;
  total: number;
  average: number;
  position: number;
  points: number;
  division: string;
  results: StudentResult[];
}

export interface AnnualLedgerRow {
  subject: string;
  examMarks: Record<string, { score: string; grade: string }>;
  avg: number;
  annualGrade: string;
}

interface StudentAnnualAnalyticsProps {
  student: Student;
  settings: SchoolSettings | null;
  lang: 'sw' | 'en';
  selectedYear: string;
  examsTakenList: string[];
  examDetails: AnnualExamDetail[];
  academicLedger: AnnualLedgerRow[];
  annualAvg: number;
  annualPosition: number;
  classSize: number;
  annualDivision: string;
  annualPoints: number;
  gradeCounts: Record<string, number>;
  allResults: StudentResult[];
  allStudents: Student[];
}

const GRADE_COLORS: Record<string, string> = {
  A: '#059669',
  B: '#0284C7',
  C: '#D97706',
  D: '#EA580C',
  E: '#DC2626',
  F: '#991B1B',
};

const LINE_PALETTE = ['#0B1736', '#059669', '#D97706', '#0284C7', '#7C3AED'];

function shortSubject(name: string, abbr?: Record<string, string>): string {
  if (abbr && abbr[name]) return abbr[name];
  const s = name.trim();
  if (s.length <= 9) return s;
  const parts = s.split(/\s+/);
  if (parts.length >= 2) return parts.map((p) => p.slice(0, 3).toUpperCase()).join(' ');
  return s.slice(0, 8).toUpperCase();
}

function AnnualChartBox({
  index,
  title,
  tag,
  explanation,
  children,
}: {
  index: number;
  title: string;
  tag: string;
  explanation: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3">
      <div className="space-y-1 border-b border-slate-100 pb-2.5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
          <span className="text-[#0B1736] font-bold">Mchoro #{String(index).padStart(2, '0')}</span>
          <span>{tag}</span>
        </div>
        <h4 className="text-sm font-bold text-[#0B1736] leading-snug">{title}</h4>
      </div>
      <div className="w-full h-[235px] sm:h-[260px] min-w-0">{children}</div>
      <p className="text-xs leading-relaxed text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-3">
        {explanation}
      </p>
    </div>
  );
}

export function StudentAnnualAnalytics({
  student,
  settings,
  lang,
  selectedYear,
  examsTakenList,
  examDetails,
  academicLedger,
  annualAvg,
  annualPosition,
  classSize,
  annualDivision,
  annualPoints,
  gradeCounts,
  allResults,
  allStudents,
}: StudentAnnualAnalyticsProps) {
  const isSw = lang === 'sw';
  const hideCohort = Boolean(settings?.hideClassPerformanceStats);
  const yearInt = Number(selectedYear);

  const data = useMemo(() => {
    const classResultsYear = allResults.filter(
      (r) => r.year === yearInt && r.class === student.class
    );
    const studentsInClass = allStudents.filter(
      (s) => s.year === yearInt && s.class === student.class
    );

    // 1. Chronological Exam-by-Exam Comparison (Student Avg vs Class Avg & Rank Percentile)
    const examTrajectory = examDetails.map((ex, idx) => {
      const cohortScores = classResultsYear
        .filter((r) => r.examType === ex.examType)
        .map((r) => parseFloat(r.score))
        .filter((v) => !isNaN(v) && v >= 0);
      const classMean =
        cohortScores.length > 0
          ? cohortScores.reduce((a, b) => a + b, 0) / cohortScores.length
          : ex.average;
      const percentile =
        classSize > 1
          ? Math.round(((classSize - Math.max(1, ex.position)) / (classSize - 1)) * 100)
          : 100;

      return {
        label: `${idx + 1}. ${ex.examType.length > 10 ? `${ex.examType.slice(0, 10)}…` : ex.examType}`,
        fullName: ex.examType,
        studentAvg: Number(ex.average.toFixed(1)),
        classAvg: hideCohort ? 75 : Number(classMean.toFixed(1)),
        rank: ex.position > 0 ? ex.position : 1,
        percentile,
      };
    });

    // 2. Subject-wise Annual Comparison (Student Avg, Class Annual Avg, Min, Max, First vs Last Exam)
    const firstExam = examsTakenList[0];
    const lastExam = examsTakenList[examsTakenList.length - 1];

    const subjectAnnualRows = academicLedger.map((row) => {
      const peerScores = classResultsYear
        .filter((r) => r.subject === row.subject && examsTakenList.includes(r.examType))
        .map((r) => parseFloat(r.score))
        .filter((v) => !isNaN(v) && v >= 0);

      const classAnnualMean =
        peerScores.length > 0
          ? peerScores.reduce((a, b) => a + b, 0) / peerScores.length
          : row.avg;

      const mySubjScores = examsTakenList
        .map((ex) => parseFloat(row.examMarks[ex]?.score || ''))
        .filter((v) => !isNaN(v) && v >= 0);

      const yearMin = mySubjScores.length > 0 ? Math.min(...mySubjScores) : row.avg;
      const yearMax = mySubjScores.length > 0 ? Math.max(...mySubjScores) : row.avg;

      const firstVal = parseFloat(row.examMarks[firstExam]?.score || '');
      const lastVal = parseFloat(row.examMarks[lastExam]?.score || '');

      const baseRef = hideCohort ? annualAvg : classAnnualMean;

      return {
        name: shortSubject(row.subject, settings?.subjectAbbreviations),
        fullName: row.subject,
        studentAvg: Number(row.avg.toFixed(1)),
        classAnnualMean: hideCohort ? 75 : Number(classAnnualMean.toFixed(1)),
        variance: Number((row.avg - baseRef).toFixed(1)),
        yearMin: Number(yearMin.toFixed(1)),
        yearMax: Number(yearMax.toFixed(1)),
        firstScore: !isNaN(firstVal) ? Number(firstVal.toFixed(1)) : Number(row.avg.toFixed(1)),
        lastScore: !isNaN(lastVal) ? Number(lastVal.toFixed(1)) : Number(row.avg.toFixed(1)),
        grade: row.annualGrade,
      };
    });

    // 3. Top 4 Subjects Multi-Exam Line Progression
    const top4 = academicLedger.slice(0, 4).map((r) => r.subject);
    const multiSubjectLines = examsTakenList.map((ex, idx) => {
      const entry: Record<string, string | number> = {
        exam: `${idx + 1}. ${ex.length > 9 ? `${ex.slice(0, 9)}…` : ex}`,
      };
      top4.forEach((subj) => {
        const ledgerRow = academicLedger.find((r) => r.subject === subj);
        const val = parseFloat(ledgerRow?.examMarks[ex]?.score || '');
        entry[shortSubject(subj, settings?.subjectAbbreviations)] = !isNaN(val)
          ? Number(val.toFixed(1))
          : 0;
      });
      return entry;
    });

    // 4. Annual Grade Pie Mix
    const gradePie = Object.entries(gradeCounts)
      .filter(([, count]) => count > 0)
      .map(([grade, count]) => ({
        name: `${isSw ? 'Gredi' : 'Grade'} ${grade}`,
        grade,
        value: count,
        color: GRADE_COLORS[grade] || '#64748B',
      }));

    // 5. Class Cohort Annual Gender Benchmarks
    let maleSum = 0,
      maleN = 0,
      femaleSum = 0,
      femaleN = 0,
      cohortSum = 0,
      cohortN = 0,
      topTenAvg = annualAvg;

    const peerAvgs: number[] = [];
    studentsInClass.forEach((peer) => {
      const pRes = classResultsYear
        .filter((r) => r.studentId === peer.id && examsTakenList.includes(r.examType))
        .map((r) => parseFloat(r.score))
        .filter((v) => !isNaN(v) && v >= 0);
      if (pRes.length === 0) return;
      const pAvg = pRes.reduce((a, b) => a + b, 0) / pRes.length;
      peerAvgs.push(pAvg);
      cohortSum += pAvg;
      cohortN++;
      if (peer.gender === 'Male') {
        maleSum += pAvg;
        maleN++;
      } else if (peer.gender === 'Female') {
        femaleSum += pAvg;
        femaleN++;
      }
    });

    if (peerAvgs.length > 0) {
      peerAvgs.sort((a, b) => b - a);
      const slice = peerAvgs.slice(0, Math.max(1, Math.ceil(peerAvgs.length * 0.1)));
      topTenAvg = slice.reduce((a, b) => a + b, 0) / slice.length;
    }
    const classAnnualOverall = cohortN > 0 ? cohortSum / cohortN : annualAvg;

    const annualBenchmark = hideCohort
      ? [
          { group: isSw ? 'Wastani Wako' : 'Student', score: Number(annualAvg.toFixed(1)) },
          { group: isSw ? 'Somo Bora' : 'Best Subj', score: subjectAnnualRows[0]?.studentAvg || 0 },
          {
            group: isSw ? 'La Chini' : 'Lowest Subj',
            score: subjectAnnualRows[subjectAnnualRows.length - 1]?.studentAvg || 0,
          },
          { group: isSw ? 'Lengo (80%)' : 'Target (80%)', score: 80 },
        ]
      : [
          { group: isSw ? 'Mwanafunzi' : 'Student', score: Number(annualAvg.toFixed(1)) },
          { group: isSw ? 'Wastani Darasa' : 'Class Mean', score: Number(classAnnualOverall.toFixed(1)) },
          { group: isSw ? 'Wavulana' : 'Male Mean', score: maleN > 0 ? Number((maleSum / maleN).toFixed(1)) : 0 },
          { group: isSw ? 'Wasichana' : 'Female Mean', score: femaleN > 0 ? Number((femaleSum / femaleN).toFixed(1)) : 0 },
          { group: isSw ? 'Top 10%' : 'Top 10%', score: Number(topTenAvg.toFixed(1)) },
        ];

    const firstExamAvg = examTrajectory[0]?.studentAvg ?? annualAvg;
    const latestExamAvg = examTrajectory[examTrajectory.length - 1]?.studentAvg ?? annualAvg;
    const yearGrowth = latestExamAvg - firstExamAvg;

    return {
      examTrajectory,
      subjectAnnualRows,
      multiSubjectLines,
      top4Keys: top4.map((s) => shortSubject(s, settings?.subjectAbbreviations)),
      gradePie,
      annualBenchmark,
      classAnnualOverall,
      firstExam,
      lastExam,
      firstExamAvg,
      latestExamAvg,
      yearGrowth,
      bestSubj: subjectAnnualRows[0],
      weakSubj: subjectAnnualRows[subjectAnnualRows.length - 1],
    };
  }, [
    allResults,
    allStudents,
    yearInt,
    student.class,
    examDetails,
    academicLedger,
    examsTakenList,
    classSize,
    hideCohort,
    annualAvg,
    settings,
    gradeCounts,
    isSw,
  ]);

  if (academicLedger.length === 0 || examDetails.length === 0) {
    return null;
  }

  return (
    <section className="space-y-5 no-print">
      {/* Executive Full-Year Narrative Overview */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" />
              {isSw
                ? 'UCHAMBUZI LINGANISHI WA MWAKA MZIMA (MICHORO 10)'
                : 'FULL-YEAR COMPARATIVE ANALYTICS (10 CHARTS)'}
            </p>
            <h3 className="text-base sm:text-lg font-bold text-[#0B1736]">
              {isSw
                ? `Mlinganisho wa Maendeleo ya ${student.name} · Mwaka ${selectedYear}`
                : `Annual Progress & Benchmark Review · ${student.name} (${selectedYear})`}
            </h3>
          </div>
          <span className="text-xs font-mono font-bold text-[#0B1736] bg-slate-100 px-3 py-1 rounded">
            {examsTakenList.length} {isSw ? 'Mitihani' : 'Exams'} · {academicLedger.length}{' '}
            {isSw ? 'Masomo' : 'Subjects'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm leading-relaxed text-slate-700">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <h4 className="font-bold text-[#0B1736] flex items-center gap-1.5">
              <Award className="h-4 w-4 text-emerald-600" />
              {isSw ? 'Ufaulu wa Mwaka Mzima' : 'Annual Overall Standing'}
            </h4>
            <p>
              {isSw ? (
                <>
                  Katika mwaka <strong>{selectedYear}</strong>, mwanafunzi amefanya mitihani{' '}
                  <strong>{examsTakenList.length}</strong> akipata wastani wa jumla wa mwaka{' '}
                  <strong>{annualAvg.toFixed(2)}%</strong> na kushika nafasi ya{' '}
                  <strong>
                    {annualPosition} / {classSize}
                  </strong>{' '}
                  darasani
                  {settings?.educationLevel !== 'Primary'
                    ? ` (Division ${annualDivision}, Pointi ${annualPoints})`
                    : ''}
                  .
                </>
              ) : (
                <>
                  Across <strong>{examsTakenList.length}</strong> exams in{' '}
                  <strong>{selectedYear}</strong>, the student achieved an annual mean of{' '}
                  <strong>{annualAvg.toFixed(2)}%</strong>, ranking{' '}
                  <strong>
                    {annualPosition} / {classSize}
                  </strong>{' '}
                  overall
                  {settings?.educationLevel !== 'Primary'
                    ? ` (Division ${annualDivision}, ${annualPoints} Points)`
                    : ''}
                  .
                </>
              )}
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <h4 className="font-bold text-[#0B1736] flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-sky-600" />
              {isSw ? 'Mabadiliko Kuanzia Mwanzo Hadi Mwisho' : 'Start-to-End Year Growth'}
            </h4>
            <p>
              {isSw ? (
                <>
                  Kutoka mtihani wa kwanza (<strong>{data.firstExam}</strong>:{' '}
                  {data.firstExamAvg.toFixed(1)}%) hadi wa mwisho (<strong>{data.lastExam}</strong>:{' '}
                  {data.latestExamAvg.toFixed(1)}%), ufaulu{' '}
                  <strong>
                    {data.yearGrowth >= 0
                      ? `umepanda kwa +${data.yearGrowth.toFixed(1)}%`
                      : `umeshuka kwa ${data.yearGrowth.toFixed(1)}%`}
                  </strong>
                  . Somo bora la mwaka ni <strong>{data.bestSubj?.fullName}</strong> (
                  {data.bestSubj?.studentAvg}%).
                </>
              ) : (
                <>
                  From <strong>{data.firstExam}</strong> ({data.firstExamAvg.toFixed(1)}%) to{' '}
                  <strong>{data.lastExam}</strong> ({data.latestExamAvg.toFixed(1)}%), average{' '}
                  <strong>
                    {data.yearGrowth >= 0
                      ? `grew by +${data.yearGrowth.toFixed(1)}%`
                      : `changed by ${data.yearGrowth.toFixed(1)}%`}
                  </strong>
                  . Top annual subject is <strong>{data.bestSubj?.fullName}</strong> (
                  {data.bestSubj?.studentAvg}%).
                </>
              )}
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <h4 className="font-bold text-[#0B1736] flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              {isSw ? 'Mlinganisho na Vipaumbele' : 'Cohort Benchmark & Focus'}
            </h4>
            <p>
              {isSw ? (
                <>
                  {!hideCohort && (
                    <>
                      Wastani wa mwaka wa darasa zima ni{' '}
                      <strong>{data.classAnnualOverall.toFixed(1)}%</strong>.{' '}
                    </>
                  )}
                  Somo lililoonyesha changamoto zaidi mwaka huu ni{' '}
                  <strong>
                    {data.weakSubj?.fullName} ({data.weakSubj?.studentAvg}%)
                  </strong>
                  . Kuweka mkakati maalum kwenye somo hili kabla ya mwaka mpya wa masomo kutaleta
                  matokeo bora zaidi.
                </>
              ) : (
                <>
                  {!hideCohort && (
                    <>
                      The full-year class cohort mean stands at{' '}
                      <strong>{data.classAnnualOverall.toFixed(1)}%</strong>.{' '}
                    </>
                  )}
                  Priority improvement focus is needed in{' '}
                  <strong>
                    {data.weakSubj?.fullName} ({data.weakSubj?.studentAvg}%)
                  </strong>{' '}
                  ahead of the next academic cycle.
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* 10 Comparative Recharts Charts (Mobile Single Column -> Desktop 2 Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* CHART 1: AreaChart - Chronological Exam Trajectory vs Class Mean */}
        <AnnualChartBox
          index={1}
          title={
            isSw
              ? 'Mwenendo wa Wastani wa Mwanafunzi vs Darasa Katika Mitihani Yote'
              : 'Chronological Exam Average vs Class Cohort Mean'
          }
          tag={isSw ? 'Mtiririko wa Mwaka' : 'Annual Trajectory'}
          explanation={
            isSw
              ? `Inalinganisha wastani wa ${student.name} dhidi ya ${
                  hideCohort ? 'lengo la 75%' : 'wastani wa darasa'
                } kutoka mtihani wa kwanza (${data.firstExam}) hadi wa mwisho (${data.lastExam}).`
              : `Compares student exam-by-exam trajectory against the ${
                  hideCohort ? '75% target' : 'class cohort mean'
                } across all exams taken this year.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.examTrajectory} margin={{ top: 10, right: 10, left: -18, bottom: 5 }}>
              <defs>
                <linearGradient id="annualStudentArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#475569' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Area
                type="monotone"
                dataKey="studentAvg"
                name={isSw ? 'Wastani Wako' : 'Student Avg'}
                stroke="#059669"
                strokeWidth={2.5}
                fill="url(#annualStudentArea)"
              />
              <Line
                type="monotone"
                dataKey="classAvg"
                name={hideCohort ? (isSw ? 'Lengo (75%)' : 'Target (75%)') : isSw ? 'Wastani Darasa' : 'Class Avg'}
                stroke="#0B1736"
                strokeWidth={2}
                strokeDasharray="4 4"
              />
            </AreaChart>
          </ResponsiveContainer>
        </AnnualChartBox>

        {/* CHART 2: Grouped Bar - Student Annual Subject Avg vs Class Annual Avg */}
        <AnnualChartBox
          index={2}
          title={
            isSw
              ? hideCohort
                ? 'Wastani wa Mwaka kwa Kila Somo vs Lengo (75%)'
                : 'Wastani wa Mwaka wa Mwanafunzi vs Darasa Kwa Kila Somo'
              : hideCohort
              ? 'Annual Subject Average vs 75% Target'
              : 'Annual Subject Average vs Class Mean'
          }
          tag={isSw ? 'Ulinganisho wa Masomo' : 'Grouped Bar'}
          explanation={
            isSw
              ? 'Unaonyesha kwa uwazi ni masomo yapi mwanafunzi alifanya vizuri kuliko kiwango cha kawaida kwa mwaka mzima na yapi yanahitaji nguvu zaidi.'
              : 'Highlights which subjects outperformed the annual reference benchmark across the entire year and which require extra support.'
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.subjectAnnualRows} margin={{ top: 10, right: 10, left: -18, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#475569' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="studentAvg" name={isSw ? 'Wastani Wako' : 'Student'} fill="#0B1736" radius={[4, 4, 0, 0]} />
              <Bar
                dataKey="classAnnualMean"
                name={hideCohort ? (isSw ? 'Lengo' : 'Target') : isSw ? 'Wastani Darasa' : 'Class Avg'}
                fill="#D4A843"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </AnnualChartBox>

        {/* CHART 3: RadarChart - Annual Competency Profile */}
        <AnnualChartBox
          index={3}
          title={
            isSw
              ? 'Ramani ya Umahiri wa Mwaka Mzima (Annual Radar)'
              : 'Full-Year Multi-Subject Competency Radar'
          }
          tag={isSw ? 'Uwiano wa Mwaka' : 'Radar'}
          explanation={
            isSw
              ? `Inaonyesha uwiano wa ufaulu kwenye masomo yote ya mwaka ${selectedYear}; eneo kubwa la kijani linaashiria msingi mpana wa kitaaluma.`
              : `Visualizes academic breadth across all subjects in ${selectedYear}; wider emerald coverage reflects stronger all-round mastery.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data.subjectAnnualRows} outerRadius="70%">
              <PolarGrid stroke="#CBD5E1" />
              <PolarAngleAxis dataKey="name" tick={{ fontSize: 10, fill: '#334155' }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
              <Radar
                name={isSw ? 'Mwanafunzi' : 'Student'}
                dataKey="studentAvg"
                stroke="#059669"
                fill="#059669"
                fillOpacity={0.35}
              />
              <Radar
                name={hideCohort ? (isSw ? 'Lengo' : 'Target') : isSw ? 'Darasa' : 'Class'}
                dataKey="classAnnualMean"
                stroke="#0B1736"
                fill="#0B1736"
                fillOpacity={0.12}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </AnnualChartBox>

        {/* CHART 4: Multi-Line Chart - Top Subjects Trajectory Across All Exams */}
        <AnnualChartBox
          index={4}
          title={
            isSw
              ? 'Mabadiliko ya Masomo Makuu Katika Mitihani Yote ya Mwaka'
              : 'Top Subjects Progression Across All Year Exams'
          }
          tag={isSw ? 'Mfuatano wa Masomo' : 'Multi-Line'}
          explanation={
            isSw
              ? 'Inafuatilia kupanda na kushuka kwa alama katika masomo manne makuu kutoka mtihani mmoja hadi mwingine ndani ya mwaka mmoja.'
              : 'Tracks individual curves for four key subjects across each examination throughout the academic year.'
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.multiSubjectLines} margin={{ top: 10, right: 10, left: -18, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="exam" tick={{ fontSize: 10, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#475569' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              {data.top4Keys.map((key, idx) => (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={LINE_PALETTE[idx % LINE_PALETTE.length]}
                  strokeWidth={2.2}
                  dot={{ r: 3.5 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </AnnualChartBox>

        {/* CHART 5: First Exam vs Latest Exam Grouped Bar */}
        <AnnualChartBox
          index={5}
          title={
            isSw
              ? `Ulinganisho: Mtihani wa Kwanza (${data.firstExam}) vs wa Mwisho (${data.lastExam})`
              : `Growth Comparison: ${data.firstExam} vs ${data.lastExam}`
          }
          tag={isSw ? 'Ukuaji wa Mwaka' : 'Start vs End'}
          explanation={
            isSw
              ? 'Inalinganisha alama za mwanzo wa mwaka na alama za mwisho wa mwaka kwa kila somo ili kuona masomo yaliyokuwa zaidi.'
              : 'Compares each subject’s earliest recorded score against its latest recorded score to highlight yearly academic growth.'
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.subjectAnnualRows} margin={{ top: 10, right: 10, left: -18, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#475569' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="firstScore" name={data.firstExam} fill="#64748B" radius={[4, 4, 0, 0]} />
              <Bar dataKey="lastScore" name={data.lastExam} fill="#059669" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </AnnualChartBox>

        {/* CHART 6: Annual Subject Variance (+/-) */}
        <AnnualChartBox
          index={6}
          title={
            isSw
              ? hideCohort
                ? 'Tofauti (+/-) ya Kila Somo Dhidi ya Wastani Wako wa Mwaka'
                : 'Tofauti (+/-) ya Wastani wa Mwaka Dhidi ya Wastani wa Darasa'
              : hideCohort
              ? 'Subject Variance (+/-) vs Annual Personal Mean'
              : 'Annual Subject Variance (+/-) vs Class Mean'
          }
          tag={isSw ? 'Ziada / Pengo' : 'Variance'}
          explanation={
            isSw
              ? 'Nguzo za kijani ziko juu ya wastani wa kulinganisha; nguzo nyekundu zinaonyesha upungufu unaohitaji kurekebishwa.'
              : 'Emerald bars show subjects outperforming the benchmark; red bars identify point gaps requiring remedial revision.'
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.subjectAnnualRows} margin={{ top: 10, right: 10, left: -18, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} />
              <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
              <Tooltip />
              <ReferenceLine y={0} stroke="#0F172A" strokeWidth={1.5} />
              <Bar dataKey="variance" name={isSw ? 'Tofauti (%)' : 'Variance (%)'} radius={[4, 4, 0, 0]}>
                {data.subjectAnnualRows.map((entry, idx) => (
                  <Cell key={idx} fill={entry.variance >= 0 ? '#059669' : '#DC2626'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </AnnualChartBox>

        {/* CHART 7: ComposedChart - Year Min vs Annual Avg vs Year Max */}
        <AnnualChartBox
          index={7}
          title={
            isSw
              ? 'Kiwango cha Chini, Wastani, na Kilele cha Alama Kwa Mwaka (Min / Avg / Max)'
              : 'Annual Score Range per Subject (Floor / Mean / Peak)'
          }
          tag={isSw ? 'Uthabiti wa Alama' : 'Min-Avg-Max'}
          explanation={
            isSw
              ? 'Unaonyesha uthabiti wa mwanafunzi: tofauti ndogo kati ya alama ya chini na ya juu huonyesha mwenendo imara mwaka mzima.'
              : 'Demonstrates score stability over the year: narrow gaps between floor and peak indicate reliable mastery.'
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data.subjectAnnualRows} margin={{ top: 10, right: 10, left: -18, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#475569' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="studentAvg" name={isSw ? 'Wastani' : 'Annual Avg'} fill="#0284C7" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="yearMax" name={isSw ? 'Juu Zaidi' : 'Year Peak'} stroke="#059669" strokeWidth={2} />
              <Line type="monotone" dataKey="yearMin" name={isSw ? 'Chini Zaidi' : 'Year Low'} stroke="#DC2626" strokeWidth={2} strokeDasharray="3 3" />
            </ComposedChart>
          </ResponsiveContainer>
        </AnnualChartBox>

        {/* CHART 8: Annual Grade Mix Donut */}
        <AnnualChartBox
          index={8}
          title={
            isSw
              ? 'Mgawanyo wa Gredi za Mwisho wa Mwaka (Annual Grade Mix)'
              : 'Annual Subject Grade Composition'
          }
          tag={isSw ? 'Gredi za Mwaka' : 'Donut Share'}
          explanation={
            isSw
              ? `Inagawanya masomo yote ${academicLedger.length} kulingana na gredi zao za wastani wa mwaka mzima.`
              : `Summarizes the final annual grade distribution across all ${academicLedger.length} assessed subjects.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data.gradePie}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={48}
                outerRadius={78}
                paddingAngle={3}
                label={({ name, value }) => `${name} (${value})`}
              >
                {data.gradePie.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </AnnualChartBox>

        {/* CHART 9: Horizontal Subject Ranking */}
        <AnnualChartBox
          index={9}
          title={
            isSw
              ? 'Mpangilio wa Masomo Toka Bora Zaidi Hadi La Chini (Mwaka Mzima)'
              : 'Annual Subject Mastery Ranking (Highest to Lowest)'
          }
          tag={isSw ? 'Orodha ya Ubora' : 'Horizontal Rank'}
          explanation={
            isSw
              ? `Masomo yamepangwa kutoka la kwanza (${data.bestSubj?.fullName}: ${data.bestSubj?.studentAvg}%) hadi la mwisho (${data.weakSubj?.fullName}: ${data.weakSubj?.studentAvg}%).`
              : `Orders subjects from highest annual average (${data.bestSubj?.fullName}: ${data.bestSubj?.studentAvg}%) down to priority focus (${data.weakSubj?.fullName}: ${data.weakSubj?.studentAvg}%).`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.subjectAnnualRows}
              layout="vertical"
              margin={{ top: 5, right: 16, left: 6, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#475569' }} />
              <YAxis dataKey="name" type="category" width={60} tick={{ fontSize: 10, fill: '#0F172A' }} />
              <Tooltip />
              <Bar dataKey="studentAvg" name={isSw ? 'Wastani (%)' : 'Annual Avg (%)'} radius={[0, 4, 4, 0]}>
                {data.subjectAnnualRows.map((entry, idx) => (
                  <Cell
                    key={idx}
                    fill={
                      entry.studentAvg >= 75
                        ? '#059669'
                        : entry.studentAvg >= 55
                        ? '#0284C7'
                        : entry.studentAvg >= 40
                        ? '#D97706'
                        : '#DC2626'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </AnnualChartBox>

        {/* CHART 10: Cohort Percentile & Benchmark Comparison */}
        <AnnualChartBox
          index={10}
          title={
            isSw
              ? hideCohort
                ? 'Ulinganisho wa Vigezo Vikuu vya Mwaka (Mwanafunzi vs Lengo)'
                : 'Ulinganisho wa Mwanafunzi vs Wavulana, Wasichana & Top 10% (Mwaka Mzima)'
              : hideCohort
              ? 'Annual Performance Benchmark Comparison'
              : 'Annual Benchmark: Student vs Class, Male, Female & Top 10%'
          }
          tag={isSw ? 'Ushindani wa Darasa' : 'Cohort Benchmark'}
          explanation={
            isSw
              ? 'Unaonyesha nafasi ya mwanafunzi kulinganisha na makundi mengine darasani kwa mwaka mzima ili kuona umbali wa kufikia Top 10%.'
              : 'Benchmarks the student’s annual average against peer groups and the top 10% cohort threshold.'
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.annualBenchmark} margin={{ top: 10, right: 10, left: -18, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="group" tick={{ fontSize: 10, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#475569' }} />
              <Tooltip />
              <Bar dataKey="score" name={isSw ? 'Wastani (%)' : 'Annual Avg (%)'} radius={[4, 4, 0, 0]}>
                {data.annualBenchmark.map((_, idx) => (
                  <Cell key={idx} fill={LINE_PALETTE[idx % LINE_PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </AnnualChartBox>
      </div>

      {/* Percentile Progress Strip across chronological exams */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
        <h4 className="text-xs sm:text-sm font-bold text-[#0B1736] flex items-center gap-2 mb-3">
          <Compass className="h-4 w-4 text-amber-600" />
          {isSw
            ? 'Mabadiliko ya Nafasi Darasani Katika Mitihani Yote ya Mwaka'
            : 'Class Rank Progression Across All Examinations'}
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {data.examTrajectory.map((item) => (
            <div key={item.fullName} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-[11px] font-semibold text-slate-500 truncate">{item.fullName}</p>
              <p className="text-sm font-mono font-bold text-[#0B1736] tabular-nums mt-0.5">
                {isSw ? 'Nafasi' : 'Rank'} {item.rank}/{classSize}
              </p>
              <p className="text-[11px] font-mono text-emerald-700 tabular-nums">
                {item.studentAvg}% · Top {Math.max(1, 100 - item.percentile)}%
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
