'use client';

import { useMemo, useState, useEffect } from 'react';
import { useDatabase, useList, useObject } from '@/firebase';
import { ref } from 'firebase/database';
import { getStudentHistoricalEnrollment } from '@/lib/student-history';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Printer, FileDown, Loader2, Users, TrendingUp, Award, LayoutDashboard, Activity, Target, ShieldCheck, Sparkles, Star, ListChecks, GraduationCap, AlertTriangle, Info, UserCheck, BarChart2, PieChart as PieChartIcon, AreaChart as AreaChartIcon, ListOrdered } from 'lucide-react';
import type { SchoolSettings, Student, StudentResult, TeacherProfile, Subject, Grade, Division } from '@/lib/types';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { getDefaultDivisionScheme } from '@/lib/divisions';
import { calculateGrade } from '@/lib/grading';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell, CartesianGrid, LineChart, Line, AreaChart, Area } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { Logo } from '@/components/logo';

interface SchoolWideAnalysisReportProps {
    schoolId: string | undefined;
    profile: TeacherProfile | any;
    year: string;
    examType: string;
    hideEmptySubjects: boolean;
    hideTopBottomLists: boolean;
    isLandscape?: boolean;
    isHeaderEditMode?: boolean;
    t: (key: string) => string;
    lang: 'sw' | 'en';
}

type StudentReport = {
  position: number;
  studentId: string;
  studentName: string;
  className: string;
  gender: string;
  results: { [subject: string]: { score: string; grade: string } };
  total: number;
  average: number;
  points: number;
  division: string;
  grade?: string;
  stream?: string;
};

type SubjectPerformance = {
    name: string;
    rank: number;
    average: number;
    gpa: number;
    grades: { [grade: string]: number };
    passed: number;
    failed: number;
    maleAverage: number;
    femaleAverage: number;
    teacherName?: string;
}

// Custom Colors Matching the Provided Image
const CHART_COLORS = ['#1a2e35', '#6b21a8', '#c22026', '#d68a2d', '#cccccc', '#4f46e5', '#06b6d4', '#10b981'];

function PyramidChart({ data, t }: { data: any[], t: any }) {
    return (
        <div className="w-full flex flex-col items-center py-10 bg-white rounded-[2.5rem] border-2 border-slate-100 shadow-xl overflow-hidden relative">
            <h3 className="text-xl font-black uppercase text-slate-800 mb-10 tracking-tight border-b-2 border-primary pb-1">National Performance Pyramid</h3>
            
            <div className="flex flex-col lg:flex-row items-center justify-center gap-12 w-full max-w-5xl px-6">
                {/* Left Side: Badges */}
                <div className="flex flex-col gap-10 w-full lg:w-1/4">
                    {data.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-end gap-3 group translate-x-4">
                            <div 
                                className="h-10 px-5 rounded-full flex items-center justify-center font-black text-white shadow-lg transition-transform group-hover:scale-110"
                                style={{ backgroundColor: item.color }}
                            >
                                {item.percent}%
                            </div>
                            <div className="h-0.5 w-12 border-t-2 border-dotted border-slate-300"></div>
                        </div>
                    ))}
                </div>

                {/* Center: The Pyramid */}
                <div className="relative w-full max-w-[350px] aspect-[4/5] flex items-center justify-center">
                    <svg viewBox="0 0 400 500" className="w-full h-full drop-shadow-2xl">
                        {/* Layer 1 (Top) */}
                        <path d="M200 20 L275 130 L125 130 Z" fill={data[0].color} className="transition-all hover:opacity-90" />
                        <text x="200" y="95" textAnchor="middle" fill="white" className="text-xl font-black select-none pointer-events-none">01</text>
                        
                        {/* Layer 2 */}
                        <path d="M125 130 L275 130 L320 230 L80 230 Z" fill={data[1].color} className="transition-all hover:opacity-90" />
                        <text x="200" y="195" textAnchor="middle" fill="white" className="text-xl font-black select-none pointer-events-none">02</text>

                        {/* Layer 3 */}
                        <path d="M80 230 L320 230 L365 340 L35 340 Z" fill={data[2].color} className="transition-all hover:opacity-90" />
                        <text x="200" y="305" textAnchor="middle" fill="white" className="text-xl font-black select-none pointer-events-none">03</text>

                        {/* Layer 4 (Bottom) */}
                        <path d="M35 340 L365 340 L400 480 L0 480 Z" fill={data[3].color} className="transition-all hover:opacity-90" />
                        <text x="200" y="435" textAnchor="middle" fill="white" className="text-xl font-black select-none pointer-events-none">04</text>
                    </svg>
                </div>

                {/* Right Side: Captions */}
                <div className="flex flex-col gap-8 w-full lg:w-1/3">
                    {data.map((item, idx) => (
                        <div key={idx} className="space-y-1 text-left border-l-4 pl-4 transition-all hover:border-slate-400" style={{ borderColor: item.color }}>
                            <h5 className="font-black text-sm uppercase text-slate-800">{item.label}</h5>
                            <p className="text-[11px] font-medium text-slate-500 leading-tight italic">{item.desc}</p>
                            <Badge variant="outline" className="mt-1 h-5 text-[9px] font-black uppercase tracking-widest">{item.value} Students</Badge>
                        </div>
                    ))}
                </div>
            </div>

            <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none">
                <Logo showText={false} className="scale-[5]" />
            </div>
        </div>
    );
}

export function SchoolWideAnalysisReport({ schoolId, profile, year, examType, hideEmptySubjects, hideTopBottomLists, isLandscape, isHeaderEditMode, t, lang }: SchoolWideAnalysisReportProps) {
    const database = useDatabase();
    const [isExporting, setIsExporting] = useState(false);
    
    const [headerLine1, setHeaderLine1] = useState('');
    const [headerLine2, setHeaderLine2] = useState('');

    const settingsRef = useMemo(() => (database && schoolId ? ref(database, `schools/${schoolId}/settings`) : null), [database, schoolId]);
    const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);

    const studentsQuery = useMemo(() => (database && schoolId ? ref(database, `schools/${schoolId}/students`) : null), [database, schoolId]);
    const { data: allStudents, loading: studentsLoading } = useList<Student>(studentsQuery);

    const resultsQuery = useMemo(() => (database && schoolId ? ref(database, `schools/${schoolId}/results`) : null), [database, schoolId]);
    const { data: allResults, loading: resultsLoading } = useList<StudentResult>(resultsQuery);

    const teachersRef = useMemo(() => (database ? ref(database, 'teachers') : null), [database]);
    const { data: allTeachers, loading: teachersLoading } = useList<TeacherProfile>(teachersRef);

    const loading = settingsLoading || studentsLoading || resultsLoading || teachersLoading;
    const logoUrl = settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg';

    useEffect(() => {
        if (profile?.schoolName) setHeaderLine1(profile.schoolName);
        if (year && examType) {
            setHeaderLine2(t('analysisReportHeader').replace('{examType}', examType.toUpperCase()).replace('{year}', year));
        }
    }, [profile?.schoolName, year, examType, lang, t]);

    const handleDownloadPDF = async () => {
        setIsExporting(true);
        const input = document.getElementById('school-analysis-report-content');
        if (!input) { setIsExporting(false); return; }
        try {
            const canvas = await html2canvas(input, { scale: 2, useCORS: true, logging: false, windowWidth: input.scrollWidth + 100 });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const ratio = pdfWidth / ((canvas.width * 25.4) / 96);
            const imgHeight = ((canvas.height * 25.4) / 96) * ratio;
            let heightLeft = imgHeight, position = 0;
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
            heightLeft -= pdfHeight;
            while (heightLeft > 0) { position -= pdfHeight; pdf.addPage(); pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight); heightLeft -= pdfHeight; }
            pdf.save(`Uchambuzi-Shule-${examType}-${year}.pdf`);
        } catch (error) { console.error("PDF generation failed:", error); } finally { setIsExporting(false); }
    };

    const trendData = useMemo(() => {
        if (loading || !allResults || !settings || !allStudents) return [];
        const years = (settings.activeYears?.length ? settings.activeYears : settings.years) || [];
        
        return years.sort().map(y => {
            const yearResults = allResults.filter(r => r.year === y && r.examType === examType);
            const yearStudents = allStudents.filter(s => Boolean(getStudentHistoricalEnrollment(s, y, allResults)));
            const studentIds = new Set(yearStudents.map(s => s.id));
            const relevant = yearResults.filter(r => studentIds.has(r.studentId));

            const calculateAvg = (resList: any[]) => {
                const valid = resList.map(r => parseFloat(r.score)).filter(s => !isNaN(s));
                return valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : 0;
            };

            const boysResults = relevant.filter(r => yearStudents.find(s => s.id === r.studentId)?.gender === 'Male');
            const girlsResults = relevant.filter(r => yearStudents.find(s => s.id === r.studentId)?.gender === 'Female');

            return {
                year: y,
                "Overall": parseFloat(calculateAvg(relevant).toFixed(1)),
                "Boys": parseFloat(calculateAvg(boysResults).toFixed(1)),
                "Girls": parseFloat(calculateAvg(girlsResults).toFixed(1))
            };
        }).filter(d => d.Overall > 0);
    }, [allResults, settings, examType, allStudents, loading]);

    const analysisData = useMemo(() => {
        if (loading || !allStudents || !allResults || !settings) return null;
        
        const yearInt = Number(year);
        const isPrimary = settings.educationLevel === 'Primary';
        const studentsForYear = allStudents
            .map(s => {
                const hist = getStudentHistoricalEnrollment(s, year, allResults);
                return hist ? { ...s, class: hist.class, stream: hist.stream } : null;
            })
            .filter((s): s is Student => s !== null);
        const contextIds = new Set(studentsForYear.map(s => s.id));
        const relevantResults = allResults.filter(r => r.year === yearInt && String(r.examType).trim() === String(examType).trim() && contextIds.has(r.studentId));

        if (relevantResults.length === 0) return null;

        const divisionCounts = { 'I': { Male: 0, Female: 0, Total: 0 }, 'II': { Male: 0, Female: 0, Total: 0 }, 'III': { Male: 0, Female: 0, Total: 0 }, 'IV': { Male: 0, Female: 0, Total: 0 }, '0': { Male: 0, Female: 0, Total: 0 }, 'ABS': { Male: 0, Female: 0, Total: 0 }, 'INC': { Male: 0, Female: 0, Total: 0 } };
        const gradeCounts = { 'A': { Male: 0, Female: 0, Total: 0 }, 'B': { Male: 0, Female: 0, Total: 0 }, 'C': { Male: 0, Female: 0, Total: 0 }, 'D': { Male: 0, Female: 0, Total: 0 }, 'E': { Male: 0, Female: 0, Total: 0 }, 'F': { Male: 0, Female: 0, Total: 0 }, 'S': { Male: 0, Female: 0, Total: 0 }, 'ABS': { Male: 0, Female: 0, Total: 0 } };

        const totalGradesDistribution: Record<string, { Male: number, Female: number, Total: number }> = {};
        settings.gradingScheme.forEach(gs => { totalGradesDistribution[gs.grade] = { Male: 0, Female: 0, Total: 0 }; });

        const studentReports: Omit<StudentReport, 'position'>[] = studentsForYear.map(student => {
            const studentResults = relevantResults.filter(r => r.studentId === student.id);
            const sex = student.gender === 'Female' ? 'Female' : 'Male';
            const classSpecific = settings.classSettings?.[student.class];
            const gradingScheme = (classSpecific?.examGradingSchemes?.[examType]?.length ? classSpecific.examGradingSchemes[examType] : (classSpecific?.gradingScheme?.length ? classSpecific.gradingScheme : settings.gradingScheme)) || [];
            const divisionScheme = (classSpecific?.examDivisionSchemes?.[examType]?.length ? classSpecific.examDivisionSchemes[examType] : (classSpecific?.divisionScheme?.length ? classSpecific.divisionScheme : settings.divisionScheme)) || getDefaultDivisionScheme(settings.educationLevel as any);
            let subjectsForClass: Subject[] = (classSpecific?.subjects || settings.subjects || []).map(s => typeof s === 'string' ? { name: s, papers: [] } : s);
            
            if (profile?.role === 'teacher' && profile?.assignments?.[student.class]) {
                const classAss = profile.assignments[student.class];
                const subsSet = new Set<string>();
                Object.values(classAss).forEach((subs: any) => subs.forEach((s: string) => subsSet.add(s)));
                subjectsForClass = subjectsForClass.filter(s => subsSet.has(s.name));
            }

            const resultsBySubject: StudentReport['results'] = {};
            subjectsForClass.forEach(sub => {
                const sanitized = sub.name.replace(/[.#$\[\]\/]/g, '_');
                const isAssigned = student.assignedSubjects?.[sanitized] ?? true;
                if (!isAssigned) { resultsBySubject[sub.name] = { score: '-', grade: '-' }; return; }
                let finalScoreValue: string | null = null, finalGradeValue: string | null = null;
                const mainRes = studentResults.find(r => r.subject === sub.name && (!r.paper || r.paper === '' || r.paper === 'Main'));
                if (mainRes && mainRes.score && mainRes.score.trim() !== '-') {
                    finalScoreValue = String(mainRes.score).replace(/[a-zA-Z]/g, '');
                    finalGradeValue = mainRes.grade;
                } else if (settings.educationLevel === 'A-LEVEL') {
                    const p1 = studentResults.find(r => r.subject === sub.name && r.paper === 'Paper 1');
                    const p2 = studentResults.find(r => r.subject === sub.name && r.paper === 'Paper 2');
                    const pr = studentResults.find(r => r.subject === sub.name && r.paper === 'Practical');
                    const s1 = (p1 && p1.score && p1.score !== '-') ? parseFloat(String(p1.score).replace(/[a-zA-Z]/g, '')) : null;
                    const s2 = (p2 && p2.score && p2.score !== '-') ? parseFloat(String(p2.score).replace(/[a-zA-Z]/g, '')) : null;
                    const sPr = (pr && pr.score && pr.score !== '-') ? parseFloat(String(pr.score).replace(/[a-zA-Z]/g, '')) : null;
                    if (s1 !== null || s2 !== null || sPr !== null) {
                        let obtained = 0, weight = 0;
                        if (s1 !== null) { obtained += s1; weight += 100; }
                        if (s2 !== null) { obtained += s2; weight += 100; }
                        if (sPr !== null) { obtained += sPr; weight += 50; }
                        if (weight > 0) {
                            const perc = (obtained / weight) * 100;
                            finalScoreValue = String(Math.round(perc));
                            finalGradeValue = calculateGrade(finalScoreValue, gradingScheme);
                        }
                    }
                }
                resultsBySubject[sub.name] = { score: finalScoreValue ?? '-', grade: finalGradeValue ?? '-' };

                if (finalGradeValue && totalGradesDistribution[finalGradeValue]) {
                    totalGradesDistribution[finalGradeValue].Total++;
                    totalGradesDistribution[finalGradeValue][sex]++;
                }
            });

            const comboName = student.stream || 'N/A';
            const comboData = classSpecific?.combinationSubjects?.[comboName] || settings.combinationSubjects?.[comboName];
            const coreSubjects = comboData?.core || [];

            const perfEntries = Object.entries(resultsBySubject).filter(([name]) => {
                if (settings.educationLevel !== 'A-LEVEL') return true;
                return coreSubjects.includes(name);
            });

            const validScores = perfEntries.map(([_, r]) => parseFloat((r as any).score)).filter(s => !isNaN(s));
            const total = validScores.reduce((sum, s) => sum + s, 0);
            const average = validScores.length > 0 ? total / validScores.length : 0;
            
            let points = 0, division = '-';
            let finalGrade = '-';

            if (isPrimary || profile?.role === 'teacher') {
                finalGrade = calculateGrade(String(Math.round(average)), gradingScheme);
                if (validScores.length > 0) {
                    if (gradeCounts[finalGrade as keyof typeof gradeCounts]) { gradeCounts[finalGrade as keyof typeof gradeCounts].Total++; gradeCounts[finalGrade as keyof typeof gradeCounts][sex]++; }
                } else { 
                    if (gradeCounts['F']) { gradeCounts['F'].Total++; gradeCounts['F'][sex]++; }
                }
            } else {
                const ptsList = perfEntries.map(([_, r]) => gradingScheme.find(gs => gs.grade === (r as any).grade)?.points).filter((p): p is number => p !== undefined).sort((a, b) => a - b);
                const count = settings.educationLevel === 'A-LEVEL' ? 3 : 7;
                if (validScores.length === 0) { division = 'ABS'; divisionCounts['ABS'].Total++; divisionCounts['ABS'][sex]++; }
                else if (ptsList.length < count) { division = 'INC'; divisionCounts['INC'].Total++; divisionCounts['INC'][sex]++; points = ptsList.reduce((s, p) => s + p, 0); }
                else { 
                    points = ptsList.slice(0, count).reduce((sum, p) => sum + p, 0);
                    const divInfo = divisionScheme.find(d => points >= d.minPoints && points <= d.maxPoints);
                    division = divInfo ? String(divInfo.division) : '0';
                    if (divisionCounts[division as keyof typeof divisionCounts]) { divisionCounts[division as keyof typeof divisionCounts].Total++; divisionCounts[division as keyof typeof divisionCounts][sex]++; }
                }
            }
            return { studentId: student.id, studentName: student.name, className: student.class, gender: sex, results: resultsBySubject, total: Math.round(total), average, points, division, grade: finalGrade };
        });
        
        // Sorting Logic: Rank valid students first, push 0/ABS to bottom.
        studentReports.sort((a, b) => {
            const getSortRank = (rep: Omit<StudentReport, 'position'>) => {
                if (rep.division === 'ABS' || rep.average === 0) return 3;
                if (rep.division === 'INC') return 2;
                return 1;
            };
            const rankA = getSortRank(a);
            const rankB = getSortRank(b);
            if (rankA !== rankB) return rankA - rankB;

            if (!isPrimary && profile?.role !== 'teacher') { 
                if (a.points > 0 && b.points > 0 && a.points !== b.points) return a.points - b.points; 
            }
            return b.average - a.average;
        });

        const reportsWithPosition = studentReports.reduce<StudentReport[]>((acc, report, index) => { const position = (index > 0 && report.average === acc[index - 1]?.average && report.points === acc[index - 1]?.points) ? acc[index - 1].position : index + 1; acc.push({ ...report, position }); return acc; }, []);
        const tookExam = reportsWithPosition.filter(r => r.total > 0 || Object.values(r.results).some(res => res.score !== '-'));
        if (tookExam.length === 0) return null;
        
        const schoolAverage = tookExam.reduce((acc, r) => acc + r.average, 0) / tookExam.length;
        const failingGrades = settings.gradingScheme.filter(gs => gs.description?.toLowerCase().includes('fail')).map(gs => gs.grade);

        let subjectsForAnalysisList = (settings.subjects || []).map(s => typeof s === 'string' ? { name: s, papers: [] } : s);
        if (profile?.role === 'teacher' && profile?.assignments) {
            const allAssigned = new Set<string>();
            Object.values(profile.assignments).forEach((classAss: any) => Object.values(classAss).forEach((subs: any) => subs.forEach((s: string) => allAssigned.add(s))));
            subjectsForAnalysisList = subjectsForAnalysisList.filter(s => allAssigned.has(s.name));
        }

        if (hideEmptySubjects) {
            subjectsForAnalysisList = subjectsForAnalysisList.filter(sub => relevantResults.some(r => r.subject === sub.name && r.score && r.score.trim() !== '' && r.score.trim() !== '-'));
        }

        const subjectPerformances: SubjectPerformance[] = subjectsForAnalysisList.map(sub => {
            const sName = sub.name;
            const sanitized = sName.replace(/[.#$\[\]\/]/g, '_');
            const assigned = reportsWithPosition.filter(r => {
                const s = studentsForYear.find(std => std.id === r.studentId);
                return s?.assignedSubjects?.[sanitized] ?? true;
            });
            const subR = assigned.map(r => ({ ...r.results[sName], gender: r.gender }));
            const valid = subR.map(r => parseFloat(r.score)).filter(s => !isNaN(s));
            const males = subR.filter(r => r.gender === 'Male').map(r => parseFloat(r.score)).filter(s => !isNaN(s));
            const females = subR.filter(r => r.gender === 'Female').map(r => parseFloat(r.score)).filter(s => !isNaN(s));
            const gsArr: Record<string, number> = {};
            settings.gradingScheme.forEach(sch => gsArr[sch.grade] = 0);
            let tP = 0, cWP = 0, p = 0, f = 0;
            subR.forEach(r => { 
                if (r && r.score !== '-' && r.grade) { 
                    if (gsArr[r.grade] !== undefined) gsArr[r.grade]++; 
                    const g = (r.grade || '-').toUpperCase();
                    const pt = g === 'A' ? 1 : g === 'B' ? 2 : g === 'C' ? 3 : g === 'D' ? 4 : g === 'E' ? 5 : g === 'S' ? 6 : 7;
                    if (pt > 0) { tP += pt; cWP++; }
                    if (failingGrades.includes(r.grade)) f++; else p++; 
                } 
            });

            const assignedTeacher = (allTeachers || []).find(t => {
                if (t.schoolId !== schoolId) return false;
                return Object.values(t.assignments || {}).some(classAss => 
                    Object.values(classAss).some(subs => subs.includes(sName))
                );
            });

            return { name: sName, rank: 0, average: valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : 0, gpa: cWP > 0 ? tP / cWP : 0, grades: gsArr, passed: p, failed: f, maleAverage: males.length > 0 ? males.reduce((a, b) => a + b, 0) / males.length : 0, femaleAverage: females.length > 0 ? females.reduce((a, b) => a + b, 0) / females.length : 0, teacherName: assignedTeacher?.name };
        }).sort((a, b) => {
            if (a.gpa === 0 && b.gpa !== 0) return 1;
            if (a.gpa !== 0 && b.gpa === 0) return -1;
            if (a.gpa !== b.gpa) return a.gpa - b.gpa;
            return b.average - a.average;
        }).map((perf, i) => ({ ...perf, rank: i + 1 }));

        const classesWithResults = Array.from(new Set(relevantResults.map(r => r.class))).sort();
        const classPerformance = classesWithResults.map(cN => {
            const classR = reportsWithPosition.filter(r => r.className === cN);
            const regCount = studentsForYear.filter(s => s.class === cN).length;
            
            const divKeys = isPrimary ? ['A', 'B', 'C', 'D', 'E'] : ['I', 'II', 'III', 'IV', '0'];
            const classDivCounts: Record<string, number> = {};
            divKeys.forEach(k => classDivCounts[k] = 0);
            
            let classTotalPoints = 0;
            let classStudentsSat = 0;
            let classPassed = 0;

            classR.forEach(r => {
                if (r.total > 0 || Object.values(r.results).some(res => res.score !== '-')) {
                    classStudentsSat++;
                    const key = isPrimary ? (r.grade || '-') : (r.division || '-');
                    if (classDivCounts[key] !== undefined) classDivCounts[key]++;
                    
                    // Simple GPA proxy: 1=A/I, 5=E/0
                    const pt = isPrimary ? (r.grade === 'A' ? 1 : r.grade === 'B' ? 2 : r.grade === 'C' ? 3 : r.grade === 'D' ? 4 : 5) 
                                       : (r.division === 'I' ? 1 : r.division === 'II' ? 2 : r.division === 'III' ? 3 : r.division === 'IV' ? 4 : 5);
                    classTotalPoints += pt;
                    
                    const isPass = isPrimary ? !['E', 'F'].includes(r.grade!) : !['0', 'INC', 'ABS'].includes(r.division);
                    if (isPass) classPassed++;
                }
            });

            return { 
                className: cN, 
                reg: regCount, 
                sat: classStudentsSat, 
                abs: regCount - classStudentsSat,
                avg: classR.length > 0 ? classR.reduce((a,r)=>a+r.average,0)/classR.length : 0, 
                gpa: classStudentsSat > 0 ? classTotalPoints / classStudentsSat : 0,
                divCounts: classDivCounts,
                passRate: classStudentsSat > 0 ? (classPassed / classStudentsSat) * 100 : 0,
                top: classR[0]?.studentName || 'N/A' 
            };
        }).sort((a,b)=>b.avg-a.avg);
        
        let totalPts = 0, subsCounted = 0;
        subjectPerformances.forEach(sp => { if (sp.gpa > 0) { totalPts += sp.gpa; subsCounted++; } });

        const schoolGpa = subsCounted > 0 ? (totalPts / subsCounted) : 0;

        return { 
            attendanceSummary: { reg: studentsForYear.length, sat: tookExam.length, abs: studentsForYear.length - tookExam.length, schoolAvg: schoolAverage.toFixed(2), schoolGpa: schoolGpa.toFixed(4), schoolGrade: calculateGrade(String(Math.round(schoolAverage)), settings.gradingScheme), totalPassed: tookExam.filter(r => !['F', 'E', '0', 'INC', 'S', 'ABS'].includes(isPrimary || profile?.role === 'teacher' ? r.grade! : r.division)).length }, 
            subjectPerformances, 
            classPerformance, 
            top10: reportsWithPosition.slice(0, 10),
            bottom10: [...tookExam].sort((a,b) => b.position - a.position).slice(0, 10).reverse().slice(0, 10),
            gradeDistribution: gradeCounts, 
            divisionDistribution: divisionCounts,
            totalGradesDistribution,
            bestSubject: subjectPerformances[0],
            worstSubject: subjectPerformances[subjectPerformances.length - 1]
        };
    }, [loading, allStudents, allResults, settings, year, examType, profile, hideEmptySubjects, allTeachers, schoolId, t]);

    const pyramidData = useMemo(() => {
        if (!analysisData) return [];
        const isPrimary = settings?.educationLevel === 'Primary' || profile?.role === 'teacher';
        
        if (isPrimary) {
            const a = analysisData.gradeDistribution['A']?.Total || 0;
            const b = analysisData.gradeDistribution['B']?.Total || 0;
            const c = analysisData.gradeDistribution['C']?.Total || 0;
            const d = (analysisData.gradeDistribution['D']?.Total || 0) + (analysisData.gradeDistribution['E']?.Total || 0);
            const total = a + b + c + d || 1;
            return [
                { label: 'GRADE A', value: a, percent: Math.round((a/total)*100), color: '#ffb100', desc: 'Outstanding performance showing mastery.' },
                { label: 'GRADE B', value: b, percent: Math.round((b/total)*100), color: '#e4322a', desc: 'Very good performance with solid understanding.' },
                { label: 'GRADE C', value: c, percent: Math.round((c/total)*100), color: '#00818a', desc: 'Average performance, potential for improvement.' },
                { label: 'GRADE D & E', value: d, percent: Math.round((d/total)*100), color: '#74a12e', desc: 'Below average, intensive effort required.' }
            ];
        } else {
            const d1 = analysisData.divisionDistribution['I']?.Total || 0;
            const d2 = analysisData.divisionDistribution['II']?.Total || 0;
            const d3 = analysisData.divisionDistribution['III']?.Total || 0;
            const d4 = (analysisData.divisionDistribution['IV']?.Total || 0) + (analysisData.divisionDistribution['0']?.Total || 0);
            const total = d1 + d2 + d3 + d4 || 1;
            return [
                { label: 'DIVISION I', value: d1, percent: Math.round((d1/total)*100), color: '#ffb100', desc: 'Top tier candidates with distinction.' },
                { label: 'DIVISION II', value: d2, percent: Math.round((d2/total)*100), color: '#e4322a', desc: 'Meritorious performance across core subjects.' },
                { label: 'DIVISION III', value: d3, percent: Math.round((d3/total)*100), color: '#00818a', desc: 'Credit pass, meeting standard requirements.' },
                { label: 'DIVISION IV & 0', value: d4, percent: Math.round((d4/total)*100), color: '#74a12e', desc: 'Pass/Fail category, significant improvement needed.' }
            ];
        }
    }, [analysisData, settings, profile]);

    const spectrumData = useMemo(() => {
        if (!analysisData) return [];
        return Object.entries(analysisData.totalGradesDistribution)
            .filter(([_, data]) => data.Total > 0)
            .map(([grade, data]) => ({ name: grade, value: data.Total }));
    }, [analysisData]);

    if (loading) return <Skeleton className="h-[800px] w-full mt-4" />;
    if (!analysisData) return <div className="necta-results-container flex flex-1 items-center justify-center min-h-[400px] w-full"><div className="text-center space-y-2"><h3 className="necta-header text-xl">{t('noDataFound')}</h3></div></div>;
    
    const { attendanceSummary, subjectPerformances, classPerformance, top10, bottom10, gradeDistribution, divisionDistribution, totalGradesDistribution, bestSubject, worstSubject } = analysisData;
    const isPrimary = settings?.educationLevel === 'Primary';
    const divKeys = isPrimary ? ['A', 'B', 'C', 'D', 'E'] : ['I', 'II', 'III', 'IV', '0'];

    return (
        <div className="necta-results-container w-full p-2 md:p-6" id="school-analysis-report">
            <div className="flex flex-col sm:flex-row justify-end gap-3 mb-6 no-print">
                <Button className="necta-button h-11 px-8 rounded-full font-black uppercase tracking-widest text-[10px]" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4"/> {t('printAnalysis')}</Button>
                <Button className="necta-button bg-[#4a148c] h-11 px-8 rounded-full font-black uppercase tracking-widest text-[10px]" onClick={handleDownloadPDF} disabled={isExporting}>
                    {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />} {t('downloadPdf')}
                </Button>
            </div>
            
            <div id="school-analysis-report-content" className="bg-white rounded-2xl md:rounded-3xl overflow-hidden shadow-2xl w-full">
                {isHeaderEditMode && (
                    <div className="no-print p-6 bg-slate-50 border-b-2 border-dashed border-slate-200 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1"><Label className="text-[10px] font-black uppercase text-indigo-600">School Name</Label><Input value={headerLine1} onChange={e => setHeaderLine1(e.target.value)} className="necta-input bg-white h-10 font-bold uppercase" /></div>
                            <div className="space-y-1"><Label className="text-[10px] font-black uppercase text-indigo-600">Report Header</Label><Input value={headerLine2} onChange={e => setHeaderLine2(e.target.value)} className="necta-input bg-white h-10 font-bold uppercase" /></div>
                        </div>
                    </div>
                )}

                <div className="hidden print-only w-full mb-8 border-b-4 border-double border-black pb-4"><div className="flex items-center justify-between w-full"><div className="w-20 h-20 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden"><img src="https://i.imgur.com/LMlW8DE.png" className="w-full h-full object-contain p-2" crossOrigin="anonymous" /></div><div className="flex-1 text-center"><h1 className="text-[14pt] font-black uppercase text-black">THE UNITED REPUBLIC OF TANZANIA</h1><h3 className="text-[18pt] font-black uppercase text-[#4a148c]">{headerLine1}</h3><div className="border border-black px-8 py-1 inline-block"><h2 className="text-[12pt] font-black text-black">{headerLine2}</h2></div><p className="text-[11pt] font-bold text-black uppercase mt-1">WHOLE SCHOOL ANALYSIS</p></div><div className="w-20 h-20 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden"><img src={logoUrl} className="w-full h-full object-cover" crossOrigin="anonymous" /></div></div></div>

                <div className="space-y-10 p-2 md:p-10 w-full">
                    <div className="print-section flex flex-col items-center w-full">
                        <h3 className="font-black text-sm uppercase mb-4 text-center border-b-2 border-slate-900 pb-1 flex items-center gap-2"><LayoutDashboard className="h-4 w-4" /> ATTENDANCE & PERFORMANCE SUMMARY</h3>
                        <div className="w-full overflow-x-auto border-2 border-slate-100 rounded-2xl shadow-sm">
                            <table className="necta-table mt-0 font-serif">
                                <thead>
                                    <tr className="bg-slate-900 text-white">
                                        <th className="font-black text-white">REG</th>
                                        <th className="font-black text-white">SAT</th>
                                        <th className="font-black text-white text-red-400">ABS</th>
                                        <th className="font-black text-white">AVRG%</th>
                                        <th className="font-black text-white">PASSED</th>
                                        <th className="font-black text-white">GRADE/DIV</th>
                                        <th className="font-black text-white">SCHOOL GPA</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="font-black text-lg bg-slate-50">
                                        <td>{attendanceSummary.reg}</td>
                                        <td>{attendanceSummary.sat}</td>
                                        <td className="text-red-600">{attendanceSummary.abs}</td>
                                        <td className="text-primary">{attendanceSummary.schoolAvg}%</td>
                                        <td className="text-emerald-600">{attendanceSummary.totalPassed} / {attendanceSummary.sat}</td>
                                        <td>{attendanceSummary.schoolGrade}</td>
                                        <td className="text-orange-600">{attendanceSummary.schoolGpa}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full no-print-break">
                        <Card className="bg-emerald-50 border-2 border-emerald-500 rounded-[2rem] overflow-hidden shadow-lg transition-transform hover:scale-[1.01]">
                            <CardContent className="p-6 flex items-center gap-5">
                                <div className="p-4 bg-emerald-500 rounded-3xl text-white shadow-xl shadow-emerald-200"><Star className="h-8 w-8" /></div>
                                <div className="space-y-1">
                                    <Badge className="bg-emerald-600 text-white font-black text-[9px] uppercase tracking-[0.2em] mb-1">BEST PERFORMING SUBJECT</Badge>
                                    <h4 className="text-xl font-black text-emerald-900 uppercase leading-none">{bestSubject?.name}</h4>
                                    <p className="text-sm font-bold text-emerald-700">Wastani: {bestSubject?.average.toFixed(2)}% | GPA: {bestSubject?.gpa.toFixed(4)}</p>
                                    {bestSubject?.teacherName && <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1 flex items-center gap-1.5"><UserCheck className="h-3 w-3" /> Tr. {bestSubject.teacherName}</p>}
                                </div>
                            </CardContent>
                        </Card>
                        <Card className="bg-red-50 border-2 border-red-500 rounded-[2rem] overflow-hidden shadow-lg transition-transform hover:scale-[1.01]">
                            <CardContent className="p-6 flex items-center gap-5">
                                <div className="p-4 bg-red-500 rounded-3xl text-white shadow-xl shadow-red-200"><AlertTriangle className="h-8 w-8" /></div>
                                <div className="space-y-1">
                                    <Badge className="bg-red-600 text-white font-black text-[9px] uppercase tracking-[0.2em] mb-1">NEEDS IMPROVEMENT</Badge>
                                    <h4 className="text-xl font-black text-red-900 uppercase leading-none">{worstSubject?.name}</h4>
                                    <p className="text-sm font-bold text-red-700">Wastani: {worstSubject?.average.toFixed(2)}% | GPA: {worstSubject?.gpa.toFixed(4)}</p>
                                    {worstSubject?.teacherName && <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1 flex items-center gap-1.5"><UserCheck className="h-3 w-3" /> Tr. {worstSubject.teacherName}</p>}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="print-section w-full">
                        <div className="flex items-center gap-2 mb-4 border-b-2 border-slate-900 pb-1"><GraduationCap className="h-5 w-5 text-indigo-600" /><h3 className="necta-header !text-left text-sm font-black uppercase">{t('classPerformanceAnalysis')}</h3></div>
                        <div className="overflow-x-auto border-2 border-slate-100 rounded-2xl md:rounded-3xl shadow-sm">
                            <table className="necta-table mt-0">
                                <thead>
                                    <tr className="bg-slate-900 text-white">
                                        <th className="text-white w-10">#</th>
                                        <th className="text-white text-left">CLASS</th>
                                        <th className="text-white">SAT</th>
                                        {divKeys.map(k => <th key={k} className="text-white w-10">{k}</th>)}
                                        <th className="text-white">AVG%</th>
                                        <th className="text-white">GPA</th>
                                        <th className="text-white">PASS%</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {classPerformance.map((p, i) => (
                                        <tr key={p.className} className={cn("hover:bg-muted/10 transition-colors", i % 2 !== 0 ? "bg-slate-50" : "bg-white")}>
                                            <td className="font-bold">{i + 1}</td>
                                            <td className="font-black uppercase text-xs text-left">{p.className}</td>
                                            <td className="font-bold">{p.sat}</td>
                                            {divKeys.map(k => (
                                                <td key={k} className={cn("font-black", p.divCounts[k] > 0 ? "text-slate-900" : "text-slate-300")}>
                                                    {p.divCounts[k]}
                                                </td>
                                            ))}
                                            <td className="font-black text-indigo-700">{p.avg.toFixed(1)}%</td>
                                            <td className="font-black text-orange-600">{p.gpa.toFixed(4)}</td>
                                            <td className="font-black text-emerald-600">{p.passRate.toFixed(1)}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 w-full">
                        <div className="print-section flex flex-col items-center w-full">
                            <h3 className="font-black text-sm uppercase mb-4 text-center border-b-2 border-slate-900 pb-1 flex items-center gap-2"><ListChecks className="h-4 w-4" />{settings?.educationLevel === 'Primary' || profile?.role === 'teacher' ? 'GRADE DISTRIBUTION' : 'DIVISION DISTRIBUTION'}</h3>
                            <div className="w-full overflow-x-auto border-2 border-slate-100 rounded-2xl">
                                <table className="necta-table mt-0">
                                    <thead><tr className="bg-slate-900"><th className="text-white">#{settings?.educationLevel === 'Primary' || profile?.role === 'teacher' ? 'GRADE' : 'DIVISION'}</th><th className="text-white">{t('male')}</th><th className="text-white">{t('female')}</th><th className="font-bold text-white">{t('total')}</th></tr></thead>
                                    <tbody>
                                        {settings?.educationLevel === 'Primary' || profile?.role === 'teacher' ? (['A', 'B', 'C', 'D', 'E'] as const).map(g => { const data = (gradeDistribution as any)[g]; if (!data) return null; return (<tr key={g} className="hover:bg-muted/30"><td className="font-bold">{g}</td><td>{data.Male}</td><td>{data.Female}</td><td className="font-black text-primary">{data.Total}</td></tr>); })
                                        : (['I', 'II', 'III', 'IV', '0'] as const).map(d => { const data = (divisionDistribution as any)[d]; if (!data) return null; return (<tr key={d} className="hover:bg-muted/30"><td className="font-bold">{d}</td><td>{data.Male}</td><td>{data.Female}</td><td className="font-black text-primary">{data.Total}</td></tr>); })}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="print-section flex flex-col items-center w-full">
                            <h3 className="font-black text-sm uppercase mb-4 text-center border-b-2 border-slate-900 pb-1 flex items-center gap-2"><BarChart2 className="h-4 w-4" /> TOTAL GRADE COUNT (ALL SUBJECTS)</h3>
                            <div className="w-full overflow-x-auto border-2 border-slate-100 rounded-2xl">
                                <table className="necta-table mt-0 font-serif">
                                    <thead><tr className="bg-slate-700"><th className="font-black text-white">GRADE</th><th className="text-white">MALE</th><th className="text-white">FEMALE</th><th className="font-bold text-white">TOTAL</th></tr></thead>
                                    <tbody>
                                        {(['A', 'B', 'C', 'D', 'E', 'S', 'F'] as const).map(grade => {
                                            const data = (totalGradesDistribution as any)[grade];
                                            if (!data) return null;
                                            return (
                                                <tr key={grade} className="hover:bg-muted/30">
                                                    <td className="font-bold">{grade}</td>
                                                    <td>{data.Male}</td>
                                                    <td>{data.Female}</td>
                                                    <td className="font-black text-indigo-600">{data.Total}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <div className="print-section w-full">
                        <div className="flex items-center gap-2 mb-4 border-b-2 border-slate-900 pb-1"><Award className="h-5 w-5 text-indigo-600" /><h3 className="necta-header !text-left text-sm font-black">{t('subjectPerformanceEvaluation')}</h3></div>
                        <div className="overflow-x-auto border-2 border-slate-100 rounded-2xl md:rounded-3xl">
                            <table className="necta-table mt-0">
                                <thead><tr className="bg-slate-900"><th className="text-white w-10">Rank</th><th className="text-left text-white">Subject</th><th className="text-white">Average</th><th className="text-white">GPA</th>{settings.gradingScheme.map(g => <th key={g.grade} className="text-white">{g.grade}</th>)}<th className="text-white">Pass</th><th className="text-white">Fail</th></tr></thead>
                                <tbody>{subjectPerformances.map((s, idx) => (<tr key={s.name} className="hover:bg-muted/10 transition-colors"><td>{idx + 1}</td><td className="font-black text-left uppercase text-xs"><div>{s.name}</div>{s.teacherName && <div className="text-[8px] text-slate-400 font-bold tracking-widest mt-0.5"><UserCheck className="h-2 w-2 inline mr-1" />{s.teacherName}</div>}</td><td>{s.average.toFixed(2)}</td><td>{s.gpa.toFixed(4)}</td>{settings.gradingScheme.map(g => <td key={g.grade}>{s.grades[g.grade] || 0}</td>)}<td className="font-bold text-emerald-600">{s.passed}</td><td className="font-bold text-red-600">{s.failed}</td></tr>))}</tbody>
                            </table>
                        </div>
                    </div>

                    {!hideTopBottomLists && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 w-full">
                            <div className="print-section">
                                <h3 className="necta-header !text-left text-sm font-black mb-4 flex items-center gap-2 text-emerald-700"><Sparkles className="h-5 w-5" /> {t('top10Students')}</h3>
                                <div className="border-2 border-emerald-100 rounded-2xl md:rounded-3xl overflow-hidden bg-emerald-50/10">
                                    <table className="necta-table mt-0">
                                        <thead><tr className="bg-emerald-600 text-white"><th>#</th><th className="text-left">{t('studentName')}</th><th>TOT</th><th>AVG%</th>{settings.educationLevel !== 'Primary' && <th>PNTS</th>}<th>DIV</th></tr></thead>
                                        <tbody>
                                            {top10.map(s => (
                                                <tr key={s.studentId} className="hover:bg-emerald-50 transition-colors"><td>{s.position}</td><td className="text-left uppercase font-black text-xs">{s.studentName}</td><td className="text-xs font-bold">{s.total}</td><td className="text-xs font-black text-emerald-700">{s.average.toFixed(2)}%</td>{settings.educationLevel !== 'Primary' && <td className="text-xs font-bold text-indigo-700">{s.points}</td>}<td className="text-xs font-black uppercase">{(settings?.educationLevel === 'Primary' || profile?.role === 'teacher') ? s.grade : s.division}</td></tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div className="print-section">
                                <h3 className="necta-header !text-left text-sm font-black mb-4 flex items-center gap-2 text-red-700"><AlertTriangle className="h-5 w-5" /> {t('bottom10Students')}</h3>
                                <div className="border-2 border-red-100 rounded-2xl md:rounded-3xl overflow-hidden bg-red-50/10">
                                    <table className="necta-table mt-0">
                                        <thead><tr className="bg-red-600 text-white"><th>#</th><th className="text-left">{t('studentName')}</th><th>TOT</th><th>AVG%</th>{settings.educationLevel !== 'Primary' && <th>PNTS</th>}<th>DIV</th></tr></thead>
                                        <tbody>
                                            {bottom10.map(s => (
                                                <tr key={s.studentId} className="hover:bg-red-50 transition-colors"><td>{s.position}</td><td className="text-left uppercase font-black text-xs">{s.studentName}</td><td className="text-xs font-bold">{s.total}</td><td className="text-xs font-black text-red-700">{s.average.toFixed(2)}%</td>{settings.educationLevel !== 'Primary' && <td className="text-xs font-bold text-indigo-700">{s.points}</td>}<td className="text-xs font-black uppercase">{(settings?.educationLevel === 'Primary' || profile?.role === 'teacher') ? s.grade : s.division}</td></tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="space-y-10 w-full no-print">
                        <Card className="rounded-[2.5rem] border-2 border-slate-100 shadow-xl overflow-hidden">
                            <CardHeader className="bg-slate-50 border-b">
                                <CardTitle className="text-base font-black uppercase flex items-center gap-2 text-slate-800">
                                    <TrendingUp className="h-5 w-5 text-indigo-600" /> Academic Performance Trend (Yearly)
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-8 h-[400px]">
                                <ChartContainer config={{}} className="h-full w-full">
                                    <LineChart data={trendData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="0" vertical={false} stroke="#e5e7eb" />
                                        <XAxis dataKey="year" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} domain={[0, 100]} />
                                        <Tooltip content={<ChartTooltipContent />} />
                                        <Legend verticalAlign="bottom" height={36} iconType="circle" />
                                        <Line name="Overall" type="monotone" dataKey="Overall" stroke="#4472c4" strokeWidth={3} dot={{ r: 6, fill: '#4472c4' }} activeDot={{ r: 8 }} />
                                        <Line name="Boys" type="monotone" dataKey="Boys" stroke="#ed7d31" strokeWidth={3} dot={{ r: 6, fill: '#ed7d31' }} activeDot={{ r: 8 }} />
                                        <Line name="Girls" type="monotone" dataKey="Girls" stroke="#a5a5a5" strokeWidth={3} dot={{ r: 6, fill: '#a5a5a5' }} activeDot={{ r: 8 }} />
                                    </LineChart>
                                </ChartContainer>
                            </CardContent>
                        </Card>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <Card className="rounded-[2.5rem] border-2 border-slate-100 shadow-xl overflow-hidden">
                                <CardHeader className="bg-slate-50 border-b">
                                    <CardTitle className="text-base font-black uppercase flex items-center gap-2 text-slate-800">
                                        <PieChartIcon className="h-5 w-5 text-emerald-600" /> Grade Spectrum Overview
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-8 h-[500px] flex items-center justify-center relative">
                                    <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none z-10">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Grades</p>
                                        <p className="text-lg font-black text-slate-900 uppercase tracking-tighter">Spectrum</p>
                                    </div>
                                    <ChartContainer config={{}} className="h-full w-full">
                                        <PieChart>
                                            <Pie
                                                data={spectrumData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={110}
                                                outerRadius={160}
                                                paddingAngle={4}
                                                cornerRadius={8}
                                                labelLine={true}
                                                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                                fill="#8884d8"
                                                dataKey="value"
                                            >
                                                {spectrumData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} stroke="white" strokeWidth={2} />
                                                ))}
                                            </Pie>
                                            <Tooltip content={<ChartTooltipContent />} />
                                            <Legend verticalAlign="bottom" height={36}/>
                                        </PieChart>
                                    </ChartContainer>
                                </CardContent>
                            </Card>

                            <div className="w-full">
                                <PyramidChart data={pyramidData} t={t} />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
