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
  RadialBarChart,
  RadialBar,
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  Target,
  Activity,
  Award,
  Layers,
  Compass,
  BookOpenCheck,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SubjectDetailItem {
  subject: string;
  finalScore: string;
  finalGrade: string;
  papers: { name: string; score: string; grade: string }[];
}

export interface StudentCaAnalyticsProps {
  student: Student;
  settings: SchoolSettings | null;
  lang: 'sw' | 'en';
  selectedYear: string;
  selectedExam: string;
  chronologicalExams: string[];
  subjectResults: SubjectDetailItem[];
  studentAverage: number;
  studentTotal: number;
  studentPosition: number;
  classSize: number;
  studentGrade: string;
  studentDivision: string;
  studentPoints: number;
  studentGpa: number;
  allResults: StudentResult[];
  allStudents: Student[];
  gradeDistribution: Record<'A' | 'B' | 'C' | 'D' | 'E', { Total: number; Male: number; Female: number }>;
  divisionDistribution: Record<'I' | 'II' | 'III' | 'IV' | '0', { Total: number; Male: number; Female: number }>;
}

const GRADE_COLORS: Record<string, string> = {
  A: '#059669',
  B: '#0284C7',
  C: '#D97706',
  D: '#EA580C',
  E: '#DC2626',
  F: '#991B1B',
};

const RADIAL_PALETTE = ['#0B1736', '#059669', '#0284C7', '#D4A843', '#7C3AED', '#EA580C'];

function abbreviateSubject(name: string, abbrMap?: Record<string, string>): string {
  if (abbrMap && abbrMap[name]) return abbrMap[name];
  const cleaned = name.trim();
  if (cleaned.length <= 10) return cleaned;
  const words = cleaned.split(/\s+/);
  if (words.length >= 2) {
    return words.map((w) => w.slice(0, 3).toUpperCase()).join(' ');
  }
  return cleaned.slice(0, 8).toUpperCase();
}

function ChartCard({
  index,
  title,
  subtitle,
  explanation,
  children,
}: {
  index: number;
  title: string;
  subtitle: string;
  explanation: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 shadow-xs">
      <div className="space-y-1 border-b border-slate-100 pb-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
            #{String(index).padStart(2, '0')}
          </span>
          <span className="text-[11px] font-medium text-slate-400">{subtitle}</span>
        </div>
        <h4 className="text-sm font-bold text-[#0B1736] pt-1">{title}</h4>
      </div>

      <div className="w-full h-[245px] min-w-0">{children}</div>

      <p className="text-xs leading-relaxed text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-3">
        {explanation}
      </p>
    </div>
  );
}

export function StudentCaAnalytics({
  student,
  settings,
  lang,
  selectedYear,
  selectedExam,
  chronologicalExams,
  subjectResults,
  studentAverage,
  studentTotal,
  studentPosition,
  classSize,
  studentGrade,
  studentDivision,
  studentPoints,
  studentGpa,
  allResults,
  allStudents,
  gradeDistribution,
  divisionDistribution,
}: StudentCaAnalyticsProps) {
  const isSw = lang === 'sw';
  const hideCohort = Boolean(settings?.hideClassPerformanceStats);
  const className = student.class;

  const analytics = useMemo(() => {
    const validSubjects = subjectResults
      .map((item) => ({
        subject: item.subject,
        short: abbreviateSubject(item.subject, settings?.subjectAbbreviations),
        score: Number(item.finalScore),
        grade: item.finalGrade,
      }))
      .filter((item) => !isNaN(item.score) && item.score >= 0);

    const studentsInClass = allStudents.filter(
      (s) => String(s.year) === selectedYear && s.class === className
    );
    const classExamResults = allResults.filter(
      (r) => String(r.year) === selectedYear && r.class === className && r.examType === selectedExam
    );

    // Build class stats per subject
    const subjectStatsMap: Record<
      string,
      { mean: number; max: number; min: number; percentile: number; rank: number; count: number }
    > = {};

    validSubjects.forEach((subj) => {
      const peerScores = classExamResults
        .filter((r) => r.subject === subj.subject)
        .map((r) => Number(r.score))
        .filter((v) => !isNaN(v) && v >= 0);

      if (peerScores.length === 0) {
        subjectStatsMap[subj.subject] = {
          mean: subj.score,
          max: subj.score,
          min: subj.score,
          percentile: 100,
          rank: 1,
          count: 1,
        };
        return;
      }

      const sortedDesc = [...peerScores].sort((a, b) => b - a);
      const mean = peerScores.reduce((a, b) => a + b, 0) / peerScores.length;
      const max = sortedDesc[0];
      const min = sortedDesc[sortedDesc.length - 1];
      const strictlyHigher = peerScores.filter((p) => p > subj.score).length;
      const rank = strictlyHigher + 1;
      const percentile =
        peerScores.length > 1
          ? Math.round(((peerScores.length - rank) / (peerScores.length - 1)) * 100)
          : 100;

      subjectStatsMap[subj.subject] = {
        mean: Number(mean.toFixed(1)),
        max: Number(max.toFixed(1)),
        min: Number(min.toFixed(1)),
        percentile,
        rank,
        count: peerScores.length,
      };
    });

    // Previous chronological exam map for comparison
    const currentExamIdx = chronologicalExams.indexOf(selectedExam);
    const prevExamName = currentExamIdx > 0 ? chronologicalExams[currentExamIdx - 1] : null;
    const prevExamScoresMap: Record<string, number> = {};
    if (prevExamName) {
      allResults
        .filter(
          (r) =>
            r.studentId === student.id &&
            String(r.year) === selectedYear &&
            r.examType === prevExamName
        )
        .forEach((r) => {
          const val = Number(r.score);
          if (!isNaN(val) && val >= 0) prevExamScoresMap[r.subject] = val;
        });
    }

    // 1. Subject Comparison & Benchmark dataset
    const subjectComparisonData = validSubjects.map((s) => {
      const st = subjectStatsMap[s.subject];
      const varianceBase = hideCohort ? studentAverage : st.mean;
      const prevScore = prevExamScoresMap[s.subject] ?? s.score;
      return {
        name: s.short,
        fullName: s.subject,
        studentScore: Number(s.score.toFixed(1)),
        classMean: hideCohort ? 75 : st.mean,
        classTop: hideCohort ? 85 : st.max,
        prevScore: Number(prevScore.toFixed(1)),
        variance: Number((s.score - varianceBase).toFixed(1)),
        percentile: st.percentile,
        rank: st.rank,
        peers: st.count,
        gapToA: Number(Math.max(0, 80 - s.score).toFixed(1)),
        achievedPct: Number(Math.min(100, s.score).toFixed(1)),
        grade: s.grade,
      };
    });

    // Sorted Horizontal Ranking (highest to lowest)
    const subjectRankedData = [...subjectComparisonData].sort(
      (a, b) => b.studentScore - a.studentScore
    );

    // 2. Chronological Exam Trajectory across selected year
    const examTrajectoryData = chronologicalExams.map((examName, idx) => {
      const myRes = allResults.filter(
        (r) =>
          r.studentId === student.id &&
          String(r.year) === selectedYear &&
          r.examType === examName
      );
      const validMy = myRes.map((r) => Number(r.score)).filter((v) => !isNaN(v) && v >= 0);
      const myAvg = validMy.length > 0 ? validMy.reduce((a, b) => a + b, 0) / validMy.length : 0;

      const cohortRes = allResults.filter(
        (r) => String(r.year) === selectedYear && r.class === className && r.examType === examName
      );
      const validCohort = cohortRes.map((r) => Number(r.score)).filter((v) => !isNaN(v) && v >= 0);
      const cohortAvg =
        validCohort.length > 0
          ? validCohort.reduce((a, b) => a + b, 0) / validCohort.length
          : 0;

      return {
        step: `${idx + 1}. ${examName.length > 12 ? `${examName.slice(0, 12)}…` : examName}`,
        fullExam: examName,
        studentAvg: Number(myAvg.toFixed(1)),
        classAvg: hideCohort ? 75 : Number(cohortAvg.toFixed(1)),
      };
    });

    // 3. Multi-exam Top Subjects Line Progression (up to 4 core/strong subjects across chronological exams)
    const top4Subjects = subjectRankedData.slice(0, 4).map((s) => s.fullName);
    const multiSubjectTrendData = chronologicalExams.map((examName, idx) => {
      const row: Record<string, string | number> = {
        exam: `${idx + 1}. ${examName.length > 10 ? `${examName.slice(0, 10)}…` : examName}`,
      };
      top4Subjects.forEach((subjName) => {
        const match = allResults.find(
          (r) =>
            r.studentId === student.id &&
            String(r.year) === selectedYear &&
            r.examType === examName &&
            r.subject === subjName
        );
        const val = match ? Number(match.score) : NaN;
        row[abbreviateSubject(subjName, settings?.subjectAbbreviations)] =
          !isNaN(val) && val >= 0 ? Number(val.toFixed(1)) : 0;
      });
      return row;
    });

    // 4. Grade Breakdown Pie Data
    const gradeCounts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
    validSubjects.forEach((s) => {
      const g = s.grade.toUpperCase();
      if (gradeCounts[g] !== undefined) gradeCounts[g]++;
      else if (g !== '-') gradeCounts.E++;
    });
    const gradePieData = Object.entries(gradeCounts)
      .filter(([, count]) => count > 0)
      .map(([grade, count]) => ({
        name: `${isSw ? 'Gredi' : 'Grade'} ${grade}`,
        grade,
        value: count,
        color: GRADE_COLORS[grade] || '#64748B',
      }));

    // 5. Score Band Histogram
    const bands = [
      { label: '0–29', min: 0, max: 29.99, studentCount: 0, peerPct: 0 },
      { label: '30–44', min: 30, max: 44.99, studentCount: 0, peerPct: 0 },
      { label: '45–64', min: 45, max: 64.99, studentCount: 0, peerPct: 0 },
      { label: '65–79', min: 65, max: 79.99, studentCount: 0, peerPct: 0 },
      { label: '80–100', min: 80, max: 100.1, studentCount: 0, peerPct: 0 },
    ];
    validSubjects.forEach((s) => {
      const b = bands.find((item) => s.score >= item.min && s.score <= item.max);
      if (b) b.studentCount++;
    });
    const allClassScores = classExamResults
      .map((r) => Number(r.score))
      .filter((v) => !isNaN(v) && v >= 0);
    if (allClassScores.length > 0) {
      bands.forEach((b) => {
        const c = allClassScores.filter((v) => v >= b.min && v <= b.max).length;
        b.peerPct = Number(((c / allClassScores.length) * validSubjects.length).toFixed(1));
      });
    }

    // 6. Mastery Radial Data (Overall + top 5 subjects)
    const radialData = [
      {
        name: isSw ? 'Wastani' : 'Overall',
        score: Number(studentAverage.toFixed(1)),
        fill: '#0B1736',
      },
      ...subjectRankedData.slice(0, 5).map((s, i) => ({
        name: s.name,
        score: s.studentScore,
        fill: RADIAL_PALETTE[(i + 1) % RADIAL_PALETTE.length],
      })),
    ];

    // 7. Gender & Cohort Mean Benchmark
    let maleSum = 0,
      maleN = 0,
      femaleSum = 0,
      femaleN = 0,
      cohortSum = 0,
      cohortN = 0,
      topTenAvg = studentAverage;

    const studentAvgs: number[] = [];
    studentsInClass.forEach((peer) => {
      const pScores = classExamResults
        .filter((r) => r.studentId === peer.id)
        .map((r) => Number(r.score))
        .filter((v) => !isNaN(v) && v >= 0);
      if (pScores.length === 0) return;
      const pAvg = pScores.reduce((a, b) => a + b, 0) / pScores.length;
      studentAvgs.push(pAvg);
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

    if (studentAvgs.length > 0) {
      studentAvgs.sort((a, b) => b - a);
      const topSlice = studentAvgs.slice(0, Math.max(1, Math.ceil(studentAvgs.length * 0.1)));
      topTenAvg = topSlice.reduce((a, b) => a + b, 0) / topSlice.length;
    }

    const classOverallMean = cohortN > 0 ? cohortSum / cohortN : studentAverage;
    const benchmarkData = hideCohort
      ? [
          { group: isSw ? 'Mwanafunzi' : 'Student', score: Number(studentAverage.toFixed(1)) },
          { group: isSw ? 'Somo Bora' : 'Best Subject', score: subjectRankedData[0]?.studentScore || 0 },
          {
            group: isSw ? 'Somo la Chini' : 'Lowest Subj',
            score: subjectRankedData[subjectRankedData.length - 1]?.studentScore || 0,
          },
          { group: isSw ? 'Lengo (80%)' : 'Target (80%)', score: 80 },
        ]
      : [
          { group: isSw ? 'Mwanafunzi' : 'Student', score: Number(studentAverage.toFixed(1)) },
          { group: isSw ? 'Wastani Darasa' : 'Class Mean', score: Number(classOverallMean.toFixed(1)) },
          {
            group: isSw ? 'Wavulana' : 'Male Mean',
            score: maleN > 0 ? Number((maleSum / maleN).toFixed(1)) : 0,
          },
          {
            group: isSw ? 'Wasichana' : 'Female Mean',
            score: femaleN > 0 ? Number((femaleSum / femaleN).toFixed(1)) : 0,
          },
          { group: isSw ? 'Top 10%' : 'Top 10%', score: Number(topTenAvg.toFixed(1)) },
        ];

    // 8. Cohort Division / Grade Stacked Bar by Gender
    const cohortDistributionChart =
      settings?.educationLevel === 'Primary'
        ? (['A', 'B', 'C', 'D', 'E'] as const).map((g) => ({
            bucket: `Grd ${g}`,
            Male: gradeDistribution[g].Male,
            Female: gradeDistribution[g].Female,
          }))
        : (['I', 'II', 'III', 'IV', '0'] as const).map((d) => ({
            bucket: `Div ${d}`,
            Male: divisionDistribution[d].Male,
            Female: divisionDistribution[d].Female,
          }));

    // Compute consistency (standard deviation) & summary narrative stats
    const stdDev =
      validSubjects.length > 0
        ? Math.sqrt(
            validSubjects.reduce((acc, s) => acc + Math.pow(s.score - studentAverage, 2), 0) /
              validSubjects.length
          )
        : 0;
    const bestSubj = subjectRankedData[0];
    const weakestSubj = subjectRankedData[subjectRankedData.length - 1];
    const aboveClassCount = subjectComparisonData.filter((s) => s.variance >= 0).length;
    const distinctionCount = validSubjects.filter((s) => s.score >= 75 || s.grade === 'A').length;
    const passingCount = validSubjects.filter((s) => s.score >= 45).length;

    const prevExamAvg =
      examTrajectoryData.length >= 2 && currentExamIdx > 0
        ? examTrajectoryData[currentExamIdx - 1].studentAvg
        : null;
    const examDelta = prevExamAvg !== null ? studentAverage - prevExamAvg : null;

    return {
      validSubjects,
      subjectComparisonData,
      subjectRankedData,
      examTrajectoryData,
      multiSubjectTrendData,
      top4ShortKeys: top4Subjects.map((name) =>
        abbreviateSubject(name, settings?.subjectAbbreviations)
      ),
      gradePieData,
      bands,
      radialData,
      benchmarkData,
      cohortDistributionChart,
      classOverallMean,
      stdDev,
      bestSubj,
      weakestSubj,
      aboveClassCount,
      distinctionCount,
      passingCount,
      examDelta,
      prevExamName,
    };
  }, [
    subjectResults,
    allResults,
    allStudents,
    selectedYear,
    selectedExam,
    chronologicalExams,
    className,
    student.id,
    studentAverage,
    settings,
    hideCohort,
    isSw,
    gradeDistribution,
    divisionDistribution,
  ]);

  if (analytics.validSubjects.length === 0) {
    return null;
  }

  return (
    <section className="space-y-6 no-print">
      {/* Section Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-700 flex items-center gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" />
              {isSw
                ? 'UCHAMBUZI WA KINA WA KITAALUMA (DEEP ACADEMIC ANALYTICS)'
                : 'DEEP ACADEMIC PERFORMANCE ANALYTICS'}
            </p>
            <h3 className="text-lg sm:text-xl font-bold text-[#0B1736]">
              {isSw
                ? `Tathmini Kamili ya Ufaulu · ${student.name} (${selectedExam})`
                : `Comprehensive Performance Intelligence · ${student.name} (${selectedExam})`}
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1736] text-white text-xs font-bold tabular-nums self-start md:self-auto">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            {hideCohort ? '11' : '12'} {isSw ? 'Michoro ya Uchambuzi' : 'Analytical Charts'}
          </span>
        </div>

        {/* Detailed Multi-Paragraph Narrative Commentary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs sm:text-sm leading-relaxed text-slate-700">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h4 className="font-bold text-[#0B1736] flex items-center gap-1.5">
              <Award className="h-4 w-4 text-emerald-600" />
              {isSw ? '1. Msimamo Mkuu na Ulinganifu wa Darasa' : '1. Overall Academic Standing'}
            </h4>
            <p>
              {isSw ? (
                <>
                  Katika mtihani wa <strong>{selectedExam}</strong> ({selectedYear}),{' '}
                  <strong>{student.name}</strong> amepata jumla ya alama{' '}
                  <strong>{analytics.validSubjects.length > 0 ? studentTotal : 0}</strong> na wastani wa{' '}
                  <strong>{studentAverage.toFixed(2)}%</strong>, akishika nafasi ya{' '}
                  <strong>
                    {studentPosition} kati ya wanafunzi {classSize}
                  </strong>{' '}
                  darasani (
                  {settings?.educationLevel === 'Primary'
                    ? `Gredi ya Wastani: ${studentGrade}`
                    : `Division ${studentDivision} · Pointi ${studentPoints} · GPA ${studentGpa.toFixed(2)}`}
                  ).
                  {!hideCohort && (
                    <>
                      {' '}
                      Wastani wa darasa zima ni <strong>{analytics.classOverallMean.toFixed(1)}%</strong>, jambo
                      linaloonyesha kuwa mwanafunzi yuko{' '}
                      <strong>
                        {studentAverage >= analytics.classOverallMean
                          ? `juu kwa +${(studentAverage - analytics.classOverallMean).toFixed(1)}%`
                          : `chini kwa ${(studentAverage - analytics.classOverallMean).toFixed(1)}%`}
                      </strong>{' '}
                      dhidi ya wastani wa darasa.
                    </>
                  )}
                </>
              ) : (
                <>
                  In <strong>{selectedExam}</strong> ({selectedYear}), <strong>{student.name}</strong>{' '}
                  scored <strong>{studentTotal}</strong> total marks with a cumulative average of{' '}
                  <strong>{studentAverage.toFixed(2)}%</strong>, ranking{' '}
                  <strong>
                    {studentPosition} out of {classSize}
                  </strong>{' '}
                  students (
                  {settings?.educationLevel === 'Primary'
                    ? `Mean Grade: ${studentGrade}`
                    : `Division ${studentDivision} · ${studentPoints} Points · GPA ${studentGpa.toFixed(2)}`}
                  ).
                  {!hideCohort && (
                    <>
                      {' '}
                      Compared to the class mean of{' '}
                      <strong>{analytics.classOverallMean.toFixed(1)}%</strong>, the student stands{' '}
                      <strong>
                        {studentAverage >= analytics.classOverallMean
                          ? `+${(studentAverage - analytics.classOverallMean).toFixed(1)}% above`
                          : `${(studentAverage - analytics.classOverallMean).toFixed(1)}% below`}
                      </strong>{' '}
                      the cohort benchmark.
                    </>
                  )}
                </>
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h4 className="font-bold text-[#0B1736] flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-sky-600" />
              {isSw ? '2. Nguvu ya Masomo na Uthabiti' : '2. Subject Strengths & Consistency'}
            </h4>
            <p>
              {isSw ? (
                <>
                  Katika masomo <strong>{analytics.validSubjects.length}</strong> yaliyopimwa, masomo{' '}
                  <strong>{analytics.passingCount}</strong> yamevuka kiwango cha ufaulu wa 45%+ na masomo{' '}
                  <strong>{analytics.distinctionCount}</strong> yamefikia kiwango cha juu (75%+ au Gredi A).
                  Somo lililoongoza zaidi ni{' '}
                  <strong>
                    {analytics.bestSubj?.fullName} ({analytics.bestSubj?.studentScore}%)
                  </strong>
                  . Mkengeuko wa alama baina ya masomo (Standard Deviation) ni{' '}
                  <strong>{analytics.stdDev.toFixed(1)}</strong> —{' '}
                  {analytics.stdDev <= 10
                    ? 'kiwango tulivu kinachoonyesha uwiano mzuri wa uelewa katika masomo yote.'
                    : 'utofauti mkubwa baina ya masomo ya juu na ya chini; kuimarisha masomo ya chini kutapandisha wastani haraka.'}
                </>
              ) : (
                <>
                  Across <strong>{analytics.validSubjects.length}</strong> assessed subjects,{' '}
                  <strong>{analytics.passingCount}</strong> surpassed the 45% pass threshold and{' '}
                  <strong>{analytics.distinctionCount}</strong> achieved distinction level (75%+ or
                  Grade A). Top mastery was recorded in{' '}
                  <strong>
                    {analytics.bestSubj?.fullName} ({analytics.bestSubj?.studentScore}%)
                  </strong>
                  . Inter-subject score dispersion (Std Dev) is{' '}
                  <strong>{analytics.stdDev.toFixed(1)}</strong> —{' '}
                  {analytics.stdDev <= 10
                    ? 'indicating balanced and consistent academic focus across subjects.'
                    : 'showing significant spread between strongest and weakest subjects.'}
                </>
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h4 className="font-bold text-[#0B1736] flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              {isSw ? '3. Mwelekeo na Mpango wa Maboresho' : '3. Trajectory & Action Plan'}
            </h4>
            <p>
              {isSw ? (
                <>
                  {analytics.examDelta !== null ? (
                    <>
                      Ukilinganisha na mtihani uliotangulia (<strong>{analytics.prevExamName}</strong>),
                      wastani{' '}
                      <strong>
                        {analytics.examDelta >= 0
                          ? `umeongezeka kwa +${analytics.examDelta.toFixed(2)}%`
                          : `umeshuka kwa ${analytics.examDelta.toFixed(2)}%`}
                      </strong>
                      .{' '}
                    </>
                  ) : (
                    <>Huu ni mtihani wa awali uliorekodiwa katika mfululizo wa mwaka {selectedYear}. </>
                  )}
                  Somo linalohitaji kipaumbele cha haraka ni{' '}
                  <strong>
                    {analytics.weakestSubj?.fullName} ({analytics.weakestSubj?.studentScore}%)
                  </strong>
                  . Inashauriwa kutenga saa za ziada za mazoezi ya mitihani iliyopita na mapitio ya mada
                  ngumu na mwalimu wa somo hilo kabla ya mtihani ujao.
                </>
              ) : (
                <>
                  {analytics.examDelta !== null ? (
                    <>
                      Relative to the preceding examination (<strong>{analytics.prevExamName}</strong>),
                      the overall average{' '}
                      <strong>
                        {analytics.examDelta >= 0
                          ? `improved by +${analytics.examDelta.toFixed(2)}%`
                          : `declined by ${analytics.examDelta.toFixed(2)}%`}
                      </strong>
                      .{' '}
                    </>
                  ) : (
                    <>This serves as the baseline examination recorded for {selectedYear}. </>
                  )}
                  Immediate priority focus is advised in{' '}
                  <strong>
                    {analytics.weakestSubj?.fullName} ({analytics.weakestSubj?.studentScore}%)
                  </strong>
                  , targeting structured revision sessions and topic-by-topic past-paper drills.
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* 11-12 Analytical Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CHART 1: Grouped BarChart - Student vs Class Average / Target */}
        <ChartCard
          index={1}
          title={
            isSw
              ? hideCohort
                ? 'Alama za Mwanafunzi Dhidi ya Lengo la Distinction (75%)'
                : 'Alama za Mwanafunzi Dhidi ya Wastani wa Darasa kwa Kila Somo'
              : hideCohort
              ? 'Subject Scores vs Distinction Target (75%)'
              : 'Subject Score vs Class Cohort Average'
          }
          subtitle={isSw ? 'Mlinganisho wa Somo' : 'Grouped Bar'}
          explanation={
            isSw
              ? `Mchoro huu unalinganisha alama ya mwanafunzi kwenye kila somo dhidi ya ${
                  hideCohort ? 'kiwango lengwa cha 75%' : 'wastani wa darasa zima'
                }. Katika masomo ${analytics.aboveClassCount} kati ya ${analytics.validSubjects.length}, mwanafunzi amefikia au kupita kigezo hiki.`
              : `Compares individual subject scores against the ${
                  hideCohort ? '75% distinction benchmark' : 'exact class average'
                }. The student matched or exceeded this benchmark in ${analytics.aboveClassCount} of ${analytics.validSubjects.length} subjects.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.subjectComparisonData} margin={{ top: 10, right: 10, left: -16, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar
                dataKey="studentScore"
                name={isSw ? 'Alama Yako (%)' : 'Student Score (%)'}
                fill="#0B1736"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="classMean"
                name={hideCohort ? (isSw ? 'Lengo (75%)' : 'Target (75%)') : isSw ? 'Wastani wa Darasa' : 'Class Mean'}
                fill="#D4A843"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* CHART 2: RadarChart - Competency Balance Profile */}
        <ChartCard
          index={2}
          title={
            isSw
              ? 'Umbo la Umahiri wa Masomo Yote (Competency Radar)'
              : 'Multi-Subject Competency Balance Radar'
          }
          subtitle={isSw ? 'Uwiano wa Vipaji' : 'Radar Profile'}
          explanation={
            isSw
              ? `Mtandao huu unaonyesha uwiano wa ufaulu kwenye nyanja zote za masomo. Pembe zinazosogea nje zinaonyesha umahiri mkubwa kama ${analytics.bestSubj?.fullName}, ilhali pembe zilizoingia ndani zinaashiria uhitaji wa mazoezi zaidi.`
              : `Visualizes academic balance across every assessed discipline. Outer vertices mark high proficiency led by ${analytics.bestSubj?.fullName}, while inward vertices pinpoint subjects needing reinforcement.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={analytics.subjectComparisonData} outerRadius="72%">
              <PolarGrid stroke="#CBD5E1" />
              <PolarAngleAxis dataKey="name" tick={{ fontSize: 10, fill: '#334155' }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
              <Radar
                name={isSw ? 'Mwanafunzi' : 'Student'}
                dataKey="studentScore"
                stroke="#059669"
                fill="#059669"
                fillOpacity={0.35}
              />
              <Radar
                name={hideCohort ? (isSw ? 'Lengo' : 'Target') : isSw ? 'Wastani Darasa' : 'Class Mean'}
                dataKey="classMean"
                stroke="#0B1736"
                fill="#0B1736"
                fillOpacity={0.12}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* CHART 3: AreaChart - Chronological Exam Trajectory */}
        <ChartCard
          index={3}
          title={
            isSw
              ? `Mwenendo wa Ufaulu Toka Mtihani wa Kwanza Hadi wa Mwisho (${selectedYear})`
              : `Chronological Examination Trajectory (${selectedYear})`
          }
          subtitle={isSw ? 'Mfululizo wa Muda' : 'Time-Series Area'}
          explanation={
            isSw
              ? `Mchoro huu unafuatilia mabadiliko ya wastani wa alama kutoka mtihani wa kwanza kufanyika hadi wa sasa kwa mpangilio wa tarehe/muda wa ufaulu, ukionyesha mwelekeo halisi wa maendeleo ya mwanafunzi.`
              : `Tracks cumulative average movement from the earliest exam taken through the latest exam in strict chronological execution order.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={analytics.examTrajectoryData} margin={{ top: 10, right: 12, left: -16, bottom: 5 }}>
              <defs>
                <linearGradient id="studentTrajectoryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="step" tick={{ fontSize: 10, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Area
                type="monotone"
                dataKey="studentAvg"
                name={isSw ? 'Wastani wa Mwanafunzi' : 'Student Average'}
                stroke="#059669"
                strokeWidth={2.5}
                fill="url(#studentTrajectoryGrad)"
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
        </ChartCard>

        {/* CHART 4: Variance (+/-) BarChart */}
        <ChartCard
          index={4}
          title={
            isSw
              ? hideCohort
                ? 'Tofauti (+/-) ya Kila Somo Dhidi ya Wastani wa Mwanafunzi'
                : 'Tofauti (+/-) ya Alama Dhidi ya Wastani wa Darasa'
              : hideCohort
              ? 'Subject Variance (+/-) Around Personal Average'
              : 'Subject Variance (+/-) Relative to Class Average'
          }
          subtitle={isSw ? 'Ziada / Upungufu' : 'Deviation Analysis'}
          explanation={
            isSw
              ? `Kila nguzo chanya (juu ya 0) inaonyesha alama za ziada ambazo mwanafunzi amepata juu ya wastani, ilhali nguzo hasi (chini ya 0) inaonyesha pengo linalopaswa kuzibwa kwenye somo husika.`
              : `Positive bars above zero indicate surplus marks achieved above the reference mean, while negative bars identify exact point deficits to recover.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.subjectComparisonData} margin={{ top: 10, right: 10, left: -16, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <ReferenceLine y={0} stroke="#0F172A" strokeWidth={1.5} />
              <Bar dataKey="variance" name={isSw ? 'Tofauti (%)' : 'Variance (%)'} radius={[4, 4, 0, 0]}>
                {analytics.subjectComparisonData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.variance >= 0 ? '#059669' : '#DC2626'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* CHART 5: Donut PieChart - Grade Share Breakdown */}
        <ChartCard
          index={5}
          title={isSw ? 'Mgawanyo wa Gredi Zilizopatikana (Grade Mix)' : 'Student Grade Composition Share'}
          subtitle={isSw ? 'Asilimia ya Gredi' : 'Donut Share'}
          explanation={
            isSw
              ? `Mchoro huu unagawa masomo yote ${analytics.validSubjects.length} kulingana na gredi zilizopatikana (${analytics.gradePieData
                  .map((g) => `${g.grade}: ${g.value}`)
                  .join(', ')}). Kuongeza gredi A na B huboresha daraja la jumla moja kwa moja.`
              : `Breaks down all ${analytics.validSubjects.length} assessed subjects by achieved letter grade (${analytics.gradePieData
                  .map((g) => `${g.grade}: ${g.value}`)
                  .join(', ')}). Shifting C/D subjects into B/A lifts aggregate points directly.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={analytics.gradePieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={82}
                paddingAngle={3}
                label={({ name, value }) => `${name} (${value})`}
              >
                {analytics.gradePieData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* CHART 6: ComposedChart - Student vs Class Topper vs Previous Exam */}
        <ChartCard
          index={6}
          title={
            isSw
              ? hideCohort
                ? 'Ulinganisho wa Mtihani wa Sasa Dhidi ya Mtihani Uliopita & Lengo'
                : 'Mwanafunzi Dhidi ya Alama ya Juu Darasani & Mtihani Uliopita'
              : hideCohort
              ? 'Current Score vs Previous Exam & Excellence Ceiling'
              : 'Student vs Class Highest Score & Previous Exam'
          }
          subtitle={isSw ? 'Ulinganisho wa Kilele' : 'Composed Benchmark'}
          explanation={
            isSw
              ? `Unaonyesha umbali kati ya alama za sasa za mwanafunzi, matokeo yake ya mtihani uliotangulia, na ${
                  hideCohort ? 'kiwango cha juu (85%)' : 'mwanafunzi aliyeongoza darasani kwenye kila somo'
                }.`
              : `Measures current exam mastery against prior performance and the ${
                  hideCohort ? '85% excellence ceiling' : 'highest classroom scorer per subject'
                }.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={analytics.subjectComparisonData} margin={{ top: 10, right: 10, left: -16, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="studentScore" name={isSw ? 'Alama ya Sasa' : 'Current Score'} fill="#0284C7" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="prevScore" name={isSw ? 'Mtihani Uliopita' : 'Previous Exam'} stroke="#D97706" strokeWidth={2} />
              <Line
                type="monotone"
                dataKey="classTop"
                name={hideCohort ? (isSw ? 'Kilele (85%)' : 'Ceiling (85%)') : isSw ? 'Kilele Darasani' : 'Class Topper'}
                stroke="#059669"
                strokeWidth={2}
                strokeDasharray="4 4"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* CHART 7: Horizontal BarChart - Subject Priority Ladder */}
        <ChartCard
          index={7}
          title={
            isSw
              ? 'Orodha ya Masomo Toka La Juu Zaidi Hadi La Chini (Subject Ranking)'
              : 'Subject Mastery Ladder (Highest to Lowest)'
          }
          subtitle={isSw ? 'Mpangilio wa Ubora' : 'Horizontal Rank'}
          explanation={
            isSw
              ? `Masomo yamepangwa kuanzia somo bora zaidi (${analytics.bestSubj?.fullName} - ${analytics.bestSubj?.studentScore}%) hadi somo la mwisho (${analytics.weakestSubj?.fullName} - ${analytics.weakestSubj?.studentScore}%), ili kurahisisha mgawanyo wa ratiba ya kujisomea.`
              : `Ranks subjects from highest strength (${analytics.bestSubj?.fullName} at ${analytics.bestSubj?.studentScore}%) to lowest (${analytics.weakestSubj?.fullName} at ${analytics.weakestSubj?.studentScore}%) to guide study-time allocation.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={analytics.subjectRankedData}
              layout="vertical"
              margin={{ top: 5, right: 16, left: 10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#475569' }} />
              <YAxis dataKey="name" type="category" width={62} tick={{ fontSize: 10, fill: '#0F172A' }} />
              <Tooltip />
              <Bar dataKey="studentScore" name={isSw ? 'Alama (%)' : 'Score (%)'} radius={[0, 4, 4, 0]}>
                {analytics.subjectRankedData.map((entry, idx) => (
                  <Cell
                    key={idx}
                    fill={
                      entry.studentScore >= 75
                        ? '#059669'
                        : entry.studentScore >= 55
                        ? '#0284C7'
                        : entry.studentScore >= 40
                        ? '#D97706'
                        : '#DC2626'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* CHART 8: Score Bands Histogram */}
        <ChartCard
          index={8}
          title={
            isSw
              ? 'Mkusanyiko wa Alama Kwenye Makundi ya Ufaulu (Score Bands)'
              : 'Proficiency Score Band Distribution'
          }
          subtitle={isSw ? 'Mgawanyo wa Madaraja' : 'Histogram'}
          explanation={
            isSw
              ? `Unaonyesha idadi ya masomo ya mwanafunzi yaliyoangukia katika kila kundi la alama (0–29 hadi 80–100)${
                  hideCohort ? '' : ' ukilinganisha na uwiano wa matokeo ya darasa'
                }. Kadri masomo mengi yanavyohamia upande wa kulia (65–100), ndivyo ufaulu unavyozidi kuimarika.`
              : `Shows how many subjects fall within each mastery bracket from 0–29 up to 80–100. Concentration on the right side (65–100) reflects elite academic readiness.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.bands} margin={{ top: 10, right: 10, left: -16, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar
                dataKey="studentCount"
                name={isSw ? 'Masomo ya Mwanafunzi' : 'Student Subjects'}
                fill="#0B1736"
                radius={[4, 4, 0, 0]}
              />
              {!hideCohort && (
                <Bar
                  dataKey="peerPct"
                  name={isSw ? 'Uwiano wa Darasa' : 'Class Norm Scale'}
                  fill="#94A3B8"
                  radius={[4, 4, 0, 0]}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* CHART 9: RadialBarChart - Mastery Radial Rings */}
        <ChartCard
          index={9}
          title={
            isSw
              ? 'Kiwango cha Umahiri (%) Kwenye Masomo Makuu (Mastery Gauge)'
              : 'Core Academic Mastery Radial Gauge'
          }
          subtitle={isSw ? 'Vipimo vya Kasi' : 'Radial Rings'}
          explanation={
            isSw
              ? `Pete za duara zinapima kiwango cha utimilifu wa alama (0–100%) kuanzia wastani wa jumla (${studentAverage.toFixed(
                  1
                )}%) hadi masomo matano yanayoongoza.`
              : `Concentric mastery gauges measuring percentage completion out of 100% for the student's cumulative average (${studentAverage.toFixed(
                  1
                )}%) alongside the top five subjects.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              cx="50%"
              cy="52%"
              innerRadius="20%"
              outerRadius="92%"
              barSize={12}
              data={analytics.radialData}
            >
              <RadialBar background dataKey="score" cornerRadius={6} />
              <Tooltip />
              <Legend iconSize={10} wrapperStyle={{ fontSize: '10px' }} />
            </RadialBarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* CHART 10: Stacked BarChart - Achieved vs Gap to Grade A (80%) */}
        <ChartCard
          index={10}
          title={
            isSw
              ? 'Alama Iliyopatikana Dhidi ya Pengo la Kufikia Gredi A (80%)'
              : 'Achieved Mastery vs Remaining Gap to Grade A (80%)'
          }
          subtitle={isSw ? 'Malengo ya Gredi A' : 'Target Gap'}
          explanation={
            isSw
              ? `Mchoro huu unaonyesha ni alama ngapi zimebaki kwenye kila somo ili kufikia kiwango cha Gredi A (80%). Masomo yenye pengo dogo (mfano chini ya alama 10) ni rahisi kupandishwa haraka.`
              : `Quantifies exact marks remaining per subject to reach the 80% Grade A threshold. Subjects with narrow gaps represent quick-win grade upgrades.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.subjectComparisonData} margin={{ top: 10, right: 10, left: -16, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar
                dataKey="achievedPct"
                stackId="a"
                name={isSw ? 'Alama Iliyopatikana' : 'Achieved Score'}
                fill="#059669"
              />
              <Bar
                dataKey="gapToA"
                stackId="a"
                name={isSw ? 'Pengo Kufika 80%' : 'Gap to 80%'}
                fill="#FDE68A"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* CHART 11: Multi-Subject LineChart Across Chronological Exams */}
        <ChartCard
          index={11}
          title={
            isSw
              ? 'Mwenendo wa Masomo Makuu Katika Mitihani Yote Iliyofanyika'
              : 'Core Subjects Multi-Exam Progress Trend'
          }
          subtitle={isSw ? 'Mfuatano wa Masomo' : 'Multi-Line Trend'}
          explanation={
            isSw
              ? `Mistari hii inafuatilia mabadiliko ya alama kwa masomo vinara manne kwenye kila mtihani uliofanywa mwaka huu, kuonyesha kama mwanafunzi anapanda au kuyumba kwenye masomo hayo.`
              : `Plots historical score curves for four key subjects across chronological exams this year, highlighting sustained momentum or volatility.`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={analytics.multiSubjectTrendData} margin={{ top: 10, right: 12, left: -16, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="exam" tick={{ fontSize: 10, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              {analytics.top4ShortKeys.map((key, idx) => (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={RADIAL_PALETTE[idx % RADIAL_PALETTE.length]}
                  strokeWidth={2.2}
                  dot={{ r: 3.5 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* CHART 12: Cohort Benchmark / Gender Division Distribution */}
        {!hideCohort && (
          <ChartCard
            index={12}
            title={
              isSw
                ? `Mgawanyo wa ${
                    settings?.educationLevel === 'Primary' ? 'Gredi' : 'Madaraja'
                  } Darasani kwa Jinsia (Wavulana vs Wasichana)`
                : `Class ${
                    settings?.educationLevel === 'Primary' ? 'Grade' : 'Division'
                  } Distribution by Gender`
            }
            subtitle={isSw ? 'Taswira ya Darasa' : 'Cohort Gender Mix'}
            explanation={
              isSw
                ? `Mchoro huu unaonyesha usambazaji wa ufaulu wa darasa zima kwa wavulana na wasichana. Katika darasa hili la wanafunzi ${classSize}, wastani wa jumla ni ${analytics.classOverallMean.toFixed(
                    1
                  )}%.`
                : `Displays full-class cohort performance split by male and female candidates across all ${classSize} students (overall class average: ${analytics.classOverallMean.toFixed(
                    1
                  )}%).`
            }
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.cohortDistributionChart} margin={{ top: 10, right: 10, left: -16, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Male" name={isSw ? 'Wavulana' : 'Male'} stackId="g" fill="#0B1736" />
                <Bar
                  dataKey="Female"
                  name={isSw ? 'Wasichana' : 'Female'}
                  stackId="g"
                  fill="#D4A843"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {/* Extra Benchmark Strip Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h4 className="text-sm font-bold text-[#0B1736] flex items-center gap-2">
            <Compass className="h-4 w-4 text-amber-600" />
            {isSw
              ? 'Muhtasari wa Vigezo vya Ushindani Darasani'
              : 'Cohort Competitiveness Benchmarks'}
          </h4>
          <span className="text-xs text-slate-500">
            {selectedExam} · {selectedYear}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 pt-4">
          {analytics.benchmarkData.map((b) => (
            <div key={b.group} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-[11px] font-medium text-slate-500">{b.group}</p>
              <p className="text-lg font-mono font-bold text-[#0B1736] tabular-nums mt-0.5">
                {b.score}%
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
