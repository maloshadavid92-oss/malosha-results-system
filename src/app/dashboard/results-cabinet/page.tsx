'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useDatabase, useObject, useList, useUserProfile } from '@/firebase';
import { ref, push, remove, serverTimestamp, update } from 'firebase/database';
import { useRouter } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import type { SchoolSettings, Student, StudentResult, ResultsCabinetFile, StudentReport, Subject, Grade, Division, AuditLog } from '@/lib/types';
import { Loader2, KeyRound, ArrowLeft, Eye, EyeOff, FolderArchive, Save, FolderOpen, Trash2, Printer, X, FileDown, FileSpreadsheet, CheckCircle2, ListChecks, Award, Users, History, Clock, Search, FolderKanban, Layers } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { calculateGrade } from '@/lib/grading';
import html2canvas from 'html2canvas';
import jspdf from 'jspdf';
import { getDefaultDivisionScheme } from '@/lib/divisions';
import { Logo } from '@/components/logo';
import * as XLSX from 'xlsx';

const translations = {
  sw: {
    resultsCabinet: 'Bank of Results',
    resultsBankDesc: 'Hifadhi picha za matokeo kwa ajili ya kumbukumbu za kudumu (Results Bank Archiving).',
    depositTitle: 'Hifadhi Matokeo Mapya (Bank Deposit)',
    archiveTitle: 'Faili za Benki (Archive)',
    year: 'Mwaka',
    class: 'Darasa',
    exam: 'Mtihani',
    save: 'Hifadhi',
    noItems: 'Benki ya matokeo haina kitu.',
    regist: 'REG',
    sat: 'SAT',
    absent: 'ABS',
    incomplete: 'INC',
    divPerCombo: 'DIVISION PERFORMANCE PER COMBINATION',
    overallSummary: 'OVERALL ATTENDANCE & PERFORMANCE SUMMARY',
    subjectPerformance: 'SUBJECTS PERFORMANCE SUMMARY',
    total: 'Total',
    male: 'Male',
    female: 'Female',
  },
  en: {
    resultsCabinet: 'Bank of Results',
    resultsBankDesc: 'Archive permanent result snapshots for long-term records.',
    depositTitle: 'New Bank Deposit',
    archiveTitle: 'Results Archive',
    year: 'Year',
    class: 'Class',
    exam: 'Exam',
    save: 'Save',
    noItems: 'The results bank is empty.',
    regist: 'REG',
    sat: 'SAT',
    absent: 'ABS',
    incomplete: 'INC',
    divPerCombo: 'DIVISION PERFORMANCE PER COMBINATION',
    overallSummary: 'OVERALL ATTENDANCE & PERFORMANCE SUMMARY',
    subjectPerformance: 'SUBJECTS PERFORMANCE SUMMARY',
    total: 'Total',
    male: 'Male',
    female: 'Female',
  }
};

export default function ResultsCabinetPage() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const { profile, loading: profileLoading } = useUserProfile();
  const database = useDatabase();

  const settingsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null), [database, profile]);
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);
  
  const loading = profileLoading || settingsLoading;

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validPassword = settings?.resultsCabinetPassword || 'MRS';
    if (password.toLowerCase() === validPassword.toLowerCase()) {
      setIsAuthenticated(true);
      setError('');
    } else {
      setError('Nenosiri si sahihi. Tafadhali jaribu tena.');
    }
  };

  const lang = settings?.educationLevel === 'Primary' ? (settings.language || 'sw') : 'en';
  const t = (key: string) => {
    const keyTyped = key as keyof typeof translations.sw;
    return translations[lang as 'sw' | 'en'][keyTyped] || translations.en[keyTyped] || key;
  };

  if (loading) {
    return (
     <main className="flex flex-1 items-center justify-center p-4 min-h-[400px]">
       <div className="animate-pulse-bright"><Logo showText={false} /></div>
     </main>
   );
 }

  if (!isAuthenticated) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
        <div className="w-full max-w-md">
          <div className="necta-results-container p-6 text-center bg-white shadow-2xl rounded-[2.5rem] border-2 border-primary/10">
             <div className="flex justify-center mb-4">
              <KeyRound className="h-12 w-12 text-primary" />
            </div>
            <h1 className="text-xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground mb-2">
              Ufikiaji wa Benki ya Matokeo
            </h1>
            <p className="text-sm text-muted-foreground mb-6">
              Tafadhali ingiza nenosiri ili kuendelee.
            </p>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingiza nenosiri"
                  className="necta-input text-center pr-10 h-12 rounded-2xl"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground">
                    {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {error && <p className="text-sm text-destructive font-bold">{error}</p>}
              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                  <Button type="button" variant="outline" onClick={() => router.back()} className="flex-1 h-11 rounded-xl">
                      <ArrowLeft className="mr-2 h-4 w-4" /> Rudi Nyuma
                  </Button>
                  <Button type="submit" className="necta-button flex-1 h-11 rounded-xl shadow-lg">Ingia</Button>
              </div>
            </form>
          </div>
        </div>
      </main>
    );
  }

  if (settings && profile) {
      return <CabinetDashboard settings={settings} profile={profile} database={database} t={t} />;
  }
  
  return null;
}

function CabinetDashboard({ settings, profile, database, t }: { settings: SchoolSettings, profile: any, database: any, t: any }) {
  const [year, setYear] = useState('');
  const [className, setClassName] = useState('');
  const [stream, setStream] = useState('all');
  const [examType, setExamType] = useState('__ALL__');
  const [isSaving, setIsSaving] = useState(false);
  const [selectedFile, setSelectedFile] = useState<ResultsCabinetFile | null>(null);
  const [fileToDelete, setFileToDelete] = useState<ResultsCabinetFile | null>(null);

  // Academic Filing Cabinet Search & Filter State
  const [filterYear, setFilterYear] = useState('all');
  const [filterClass, setFilterClass] = useState('all');
  const [filterExam, setFilterExam] = useState('all');
  const [cabinetSearch, setCabinetSearch] = useState('');

  const studentsQuery = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/students`) : null), [database, profile]);
  const { data: allStudents, loading: studentsLoading } = useList<Student>(studentsQuery);
  const resultsQuery = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/results`) : null), [database, profile]);
  const { data: allResults, loading: resultsLoading } = useList<StudentResult>(resultsQuery);
  const cabinetQuery = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/resultsCabinet`) : null), [database, profile]);
  const { data: cabinetFiles, loading: cabinetLoading } = useList<ResultsCabinetFile>(cabinetQuery);
  
  const loading = studentsLoading || resultsLoading || cabinetLoading;

  const isALevel = settings?.educationLevel === 'A-LEVEL';

  const availableYears = useMemo(() => {
    if (!settings) return [];
    return (settings.activeYears || settings.years || []).map(String).sort((a,b) => Number(b) - Number(a));
  }, [settings]);

  const classStreams = useMemo(() => {
    if (isALevel) return settings.combinations || [];
    if (!className || className === 'all' || !settings) return settings.streams || [];
    return (settings.classSettings?.[className]?.streams || settings.streams || []);
  }, [className, settings, isALevel]);

  const availableExams = useMemo(() => {
      if (!settings) return [];
      const classSpecific = settings.classSettings?.[className];
      const configured = (classSpecific?.examTypes && classSpecific.examTypes.length > 0) ? classSpecific.examTypes : (settings.examTypes || []);
      const classHidden = classSpecific?.hiddenExams || [];
      const schoolHidden = settings.hiddenExams || [];
      const visibleConfigured = configured.filter(e => !classHidden.includes(e) && !schoolHidden.includes(e));

      if (!year || !className || !allResults) return visibleConfigured;
      const recordedExams = Array.from(
        new Set(
          allResults
            .filter(r => String(r.year) === year && r.class === className)
            .map(r => r.examType)
            .filter(Boolean)
        )
      );
      return Array.from(new Set([...visibleConfigured, ...recordedExams]));
  }, [settings, className, year, allResults]);

  // Live readiness overview for batch/single archiving when Year & Class are selected
  const examReadinessList = useMemo(() => {
    if (!year || !className || !allResults) return [];
    const targetExams = examType === '__ALL__' ? availableExams : availableExams.filter(e => e === examType);
    return targetExams.map(ex => {
      const hasResults = allResults.some(
        r => String(r.year) === year && r.class === className && r.examType === ex
      );
      const alreadyArchived = Boolean(
        cabinetFiles?.some(
          f => f.year === Number(year) && f.className === className && f.stream === stream && f.examType === ex
        )
      );
      return { examType: ex, hasResults, alreadyArchived };
    });
  }, [year, className, stream, examType, availableExams, allResults, cabinetFiles]);

  const logActivity = async (action: string, details: string) => {
    if (!database || !profile) return;
    const auditRef = ref(database, 'auditLogs');
    const log: Omit<AuditLog, 'id'> = {
        userName: profile.name || 'Anonymous',
        userEmail: profile.email || 'N/A',
        userPhone: profile.phone || 'N/A',
        userRole: 'admin',
        schoolName: profile.schoolName || 'Unknown School',
        schoolId: profile.schoolId,
        action,
        details,
        timestamp: Date.now()
    };
    await push(auditRef, log);
  };

  const generateReportDataForExam = (targetExam: string) => {
    const classSpecificSettings = settings.classSettings?.[className];
    const rawSubjects = classSpecificSettings?.subjects?.length ? classSpecificSettings.subjects : (settings.subjects || []);
    const gradingScheme = (classSpecificSettings?.gradingScheme?.length ? classSpecificSettings.gradingScheme : settings.gradingScheme) || [];
    const divisionScheme = (classSpecificSettings?.divisionScheme?.length ? classSpecificSettings.divisionScheme : settings.divisionScheme) || getDefaultDivisionScheme(settings.educationLevel as 'Primary' | 'O-LEVEL' | 'A-LEVEL');

    const studentsInClass = (allStudents || []).filter(s => String(s.year) === year && s.class === className && (stream === 'all' || s.stream === stream || (stream === 'none' && !s.stream)));
    const relevantResults = (allResults || []).filter(r => r.year === Number(year) && r.class === className && r.examType === targetExam);
    
    let subjectsForArchive: string[] = [];
    if (isALevel && stream !== 'all' && stream !== 'none') {
        const comboData = classSpecificSettings?.combinationSubjects?.[stream] || settings.combinationSubjects?.[stream];
        if (comboData) {
            subjectsForArchive = Array.from(new Set([...(comboData.core || []), ...(comboData.nonCore || [])]));
        } else {
            subjectsForArchive = rawSubjects.map(s => typeof s === 'string' ? s : s.name);
        }
    } else {
        subjectsForArchive = rawSubjects.map(s => typeof s === 'string' ? s : s.name);
    }

    let reports: Omit<StudentReport, 'position'>[] = studentsInClass.map(student => {
      const studentResults = relevantResults.filter(r => r.studentId === student.id);
      const resultsBySubject: StudentReport['results'] = {};
      
      subjectsForArchive.forEach(subjectName => {
        const sanitizedSub = subjectName.replace(/[.#$\[\]]/g, '_');
        const isAssigned = student.assignedSubjects?.[sanitizedSub] ?? true;

        if (!isAssigned) {
            resultsBySubject[subjectName] = { score: '', grade: '' };
            return;
        }

        let finalScoreValue: string | null = null;
        let finalGradeValue: string | null = null;

        const mainRes = studentResults.find(r => r.subject === subjectName && (!r.paper || r.paper === '' || r.paper === 'Main'));
        
        if (mainRes && mainRes.score && mainRes.score.trim() !== '-') {
            finalScoreValue = String(mainRes.score).replace(/[a-zA-Z]/g, '');
            finalGradeValue = mainRes.grade;
        } else if (isALevel) {
            const p1 = studentResults.find(r => r.subject === subjectName && r.paper === 'Paper 1');
            const p2 = studentResults.find(r => r.subject === subjectName && r.paper === 'Paper 2');
            const prac = studentResults.find(r => r.subject === subjectName && r.paper === 'Practical');

            const s1 = p1 && !isNaN(parseFloat(String(p1.score).replace(/[a-zA-Z]/g, ''))) ? parseFloat(String(p1.score).replace(/[a-zA-Z]/g, '')) : null;
            const s2 = p2 && !isNaN(parseFloat(String(p2.score).replace(/[a-zA-Z]/g, ''))) ? parseFloat(String(p2.score).replace(/[a-zA-Z]/g, '')) : null;
            const sPr = prac && !isNaN(parseFloat(String(prac.score).replace(/[a-zA-Z]/g, ''))) ? parseFloat(String(prac.score).replace(/[a-zA-Z]/g, '')) : null;

            if (s1 !== null || s2 !== null || sPr !== null) {
                let theoryAvg = 0;
                let theoryMax = 0;
                if (s1 !== null && s2 !== null) { theoryAvg = (s1 + s2) / 2; theoryMax = 100; }
                else if (s1 !== null) { theoryAvg = s1; theoryMax = 100; }
                else if (s2 !== null) { theoryAvg = s2; theoryMax = 100; }
                
                const practicalScore = sPr ?? 0;
                const practicalMax = sPr !== null ? 50 : 0;

                const totalObtained = theoryAvg + practicalScore;
                const totalMax = theoryMax + practicalMax;

                if (totalMax > 0) {
                    const perc = (totalObtained / totalMax) * 100;
                    finalScoreValue = String(Math.round(perc));
                    finalGradeValue = calculateGrade(finalScoreValue, gradingScheme);
                }
            }
        }

        resultsBySubject[subjectName] = { 
            score: finalScoreValue ?? '-', 
            grade: finalGradeValue ?? '-' 
        };
      });

      const validScores = Object.entries(resultsBySubject)
          .filter(([sub]) => {
              const sanitized = sub.replace(/[.#$[\]\/]/g, '_');
              return student.assignedSubjects?.[sanitized] ?? true;
          })
          .map(([_, r]) => Number(r.score))
          .filter(s => !isNaN(s) && s >= 0);

      const total = validScores.reduce((sum, score) => sum + score, 0);
      const average = validScores.length > 0 ? total / validScores.length : 0;
      
      let grade = '-';
      if (settings.educationLevel === 'Primary' && gradingScheme) {
          grade = calculateGrade(String(Math.round(average)), gradingScheme);
      }

      let points = 0, division = '-';
      if (settings.educationLevel === 'A-LEVEL' && gradingScheme) {
          const comboName = student.stream || stream;
          const comboData = settings.classSettings?.[student.class]?.combinationSubjects?.[comboName || ''] || settings.combinationSubjects?.[comboName || ''];
          const core = comboData?.core || [];
          const principalResults = Object.entries(resultsBySubject).filter(([sub, res]) => core.includes(sub) && res.grade && res.grade !== '-');
          if (principalResults.length < 3) { 
              division = 'INC'; 
              points = principalResults.map(([_, r]) => gradingScheme.find(g => g.grade === r.grade)?.points).filter((p): p is number => p !== undefined).reduce((s,p)=>s+p,0); 
          } else { 
              const pts = principalResults.map(([_, r]) => gradingScheme.find(g => g.grade === r.grade)?.points).filter((p): p is number => p !== undefined).sort((a,b)=>a-b); 
              points = pts.slice(0,3).reduce((s,p)=>s+p,0); 
              const divInfo = (divisionScheme || []).find(d => points >= d.minPoints && points <= d.maxPoints); 
              division = divInfo ? divInfo.division : '0'; 
          }
      } else if (settings.educationLevel === 'O-LEVEL' && gradingScheme) {
        const assignedStudentPoints = Object.entries(resultsBySubject)
          .filter(([sub]) => {
            const sanitized = sub.replace(/[.#$[\]\/]/g, '_');
            return student.assignedSubjects?.[sanitized] ?? true;
          })
          .map(([_, r]) => gradingScheme.find(g => g.grade === r.grade)?.points)
          .filter((p): p is number => p !== undefined)
          .sort((a, b) => a - b);

        if (assignedStudentPoints.length < 7) { 
            division = 'INC'; 
            points = assignedStudentPoints.reduce((s,p)=>s+p,0); 
        } else { 
            points = assignedStudentPoints.slice(0, 7).reduce((sum, p) => sum + p, 0); 
            const divInfo = divisionScheme.find(d => points >= d.minPoints && points <= d.maxPoints); 
            division = divInfo ? String(divInfo.division) : '0'; 
        }
      }

      return { 
          studentId: student.id || '', 
          studentName: student.name || '', 
          examId: student.examId || '', 
          gender: student.gender || '-', 
          results: resultsBySubject, 
          total: total || 0, 
          average: average || 0, 
          points: points || 0, 
          division: division || '-', 
          grade: grade || '-',
          stream: student.stream || 'N/A',
          assignedSubjects: student.assignedSubjects
      };
    });

    reports.sort((a, b) => b.average - a.average);
    const studentReportsWithPosition = reports.reduce<StudentReport[]>((acc, report, index) => {
        const position = (index > 0 && report.average === acc[index - 1]?.average) ? acc[index - 1].position : index + 1;
        acc.push({ ...report, position });
        return acc;
    }, []);

    return { studentReports: studentReportsWithPosition, tableHeaders: subjectsForArchive, gradingSchemeSnapshot: gradingScheme };
  };

  const handleSaveToCabinet = async () => {
    if (!year || !className || !profile?.schoolId || !database) {
        toast({ variant: 'destructive', title: 'Jaza Vigezo', description: 'Tafadhali chagua mwaka na darasa kwanza.' });
        return;
    }

    const examsToArchive = examType === '__ALL__' ? availableExams : [examType];
    if (examsToArchive.length === 0) {
        toast({ variant: 'destructive', title: 'Hakuna Mitihani', description: 'Hakuna mitihani iliyopatikana kwa darasa na mwaka huu.' });
        return;
    }

    setIsSaving(true);
    let savedCount = 0;
    let skippedExistingCount = 0;
    let emptyDataCount = 0;

    try {
        const cabinetRef = ref(database, `schools/${profile.schoolId}/resultsCabinet`);
        const baseTs = Date.now();

        for (let i = 0; i < examsToArchive.length; i++) {
            const targetExam = examsToArchive[i];
            if (!targetExam) continue;

            const alreadyExists = cabinetFiles?.some(
                f => f.year === Number(year) && f.className === className && f.stream === stream && f.examType === targetExam
            );
            if (alreadyExists) {
                skippedExistingCount++;
                continue;
            }

            const hasAnyExamResult = (allResults || []).some(
                r => r.year === Number(year) && r.class === className && r.examType === targetExam
            );
            if (!hasAnyExamResult) {
                emptyDataCount++;
                continue;
            }

            const { studentReports, tableHeaders, gradingSchemeSnapshot } = generateReportDataForExam(targetExam);
            if (studentReports.length === 0) {
                emptyDataCount++;
                continue;
            }

            const sanitizedReports = studentReports.map(report => {
                const cleanResults: any = {};
                Object.entries(report.results).forEach(([sub, res]) => {
                    const safeKey = sub.replace(/[.#$[\]\/]/g, '_');
                    cleanResults[safeKey] = {
                        score: res.score || '-',
                        grade: res.grade || '-'
                    };
                });

                return {
                    studentId: report.studentId || '',
                    studentName: report.studentName || '',
                    examId: report.examId || '',
                    gender: report.gender || '-',
                    grade: report.grade || '-',
                    division: report.division || '-',
                    results: cleanResults,
                    position: report.position || 0,
                    total: report.total || 0,
                    average: report.average || 0,
                    points: report.points || 0,
                    stream: report.stream || 'N/A',
                    assignedSubjects: report.assignedSubjects || {}
                };
            });

            const fileName = `${targetExam} - ${className} (${stream === 'all' ? 'All' : stream}) - ${year}`;
            const newFile: Omit<ResultsCabinetFile, 'id'> = {
                fileName,
                createdAt: baseTs + i,
                year: Number(year),
                className: className || '',
                stream: stream || '',
                examType: targetExam,
                subjects: tableHeaders.map(s => s.replace(/[.#$[\]\/]/g, '_')),
                resultsSnapshot: sanitizedReports,
                gradingSchemeSnapshot: gradingSchemeSnapshot
            };

            await push(cabinetRef, newFile);
            savedCount++;
        }

        if (savedCount > 0) {
            await logActivity(
                "ARCHIVE_RESULTS",
                `Alihifadhi mafile ${savedCount} ya matokeo kwa ${className} (${year})`
            );
            toast({
                title: `Mafile ${savedCount} Yamehifadhiwa!`,
                description:
                    skippedExistingCount > 0
                        ? `Mitihani ${savedCount} imehifadhiwa kama mafile tofauti (${skippedExistingCount} ilikuwepo tayari).`
                        : `Matokeo yote yamehifadhiwa kama mafile tofauti kwenye kabati la ${className} (${year}).`,
                variant: 'success',
            });
            setFilterYear(year);
            setFilterClass(className);
            setYear('');
            setClassName('');
            setStream('all');
            setExamType('__ALL__');
        } else if (skippedExistingCount > 0) {
            toast({
                variant: 'destructive',
                title: 'Tayari Yapo Kwenye Kabati',
                description: `Mafile ya mitihani iliyochaguliwa tayari yamehifadhiwa kwenye kabati.`,
            });
        } else {
            toast({
                variant: 'destructive',
                title: 'Hakuna Data ya Matokeo',
                description: `Hakuna alama za wanafunzi zilizopatikana kwa ${className} (${year}).`,
            });
        }
    } catch (err: any) {
        console.error("Save Error:", err);
        toast({ variant: 'destructive', title: 'Hitilafu', description: err.message || 'Imeshindikana kuhifadhi mafile.' });
    } finally {
        setIsSaving(false);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    if (!database || !profile?.schoolId || !fileToDelete) return;
    const fileRef = ref(database, `schools/${profile.schoolId}/resultsCabinet/${fileId}`);
    try {
        const fileName = fileToDelete.fileName;
        await remove(fileRef);
        await logActivity("DELETE_CABINET_FILE", `Alifuta faili la matokeo: ${fileName}`);
        toast({ title: 'Faili Limefutwa', variant: 'destructive'});
        setFileToDelete(null);
    } catch(err) {
        toast({ variant: 'destructive', title: 'Hitilafu', description: 'Imeshindikana kufuta faili.' });
    }
  };

  const getSubjectAbbreviation = useCallback((subject: string): string => {
      if (settings?.subjectAbbreviations && typeof settings.subjectAbbreviations[subject] === 'string') return settings.subjectAbbreviations[subject];
      return subject.substring(0, 4).toUpperCase();
  }, [settings]);

  // Unique Cabinet Filter Facets
  const cabinetFilterFacets = useMemo(() => {
    const files = cabinetFiles || [];
    const years = Array.from(new Set(files.map(f => String(f.year)))).sort((a, b) => Number(b) - Number(a));
    const classes = Array.from(new Set(files.map(f => f.className))).sort();
    const exams = Array.from(new Set(files.map(f => f.examType))).sort();
    return { years, classes, exams };
  }, [cabinetFiles]);

  // Filtered & Grouped Cabinet Drawers (by Year -> Class)
  const filteredCabinetFiles = useMemo(() => {
    const q = cabinetSearch.trim().toLowerCase();
    return [...(cabinetFiles || [])]
      .filter(f => {
        if (filterYear !== 'all' && String(f.year) !== filterYear) return false;
        if (filterClass !== 'all' && f.className !== filterClass) return false;
        if (filterExam !== 'all' && f.examType !== filterExam) return false;
        if (q) {
          const hay = `${f.fileName} ${f.examType} ${f.className} ${f.year} ${f.stream}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.year - a.year) || a.className.localeCompare(b.className) || (b.createdAt - a.createdAt));
  }, [cabinetFiles, filterYear, filterClass, filterExam, cabinetSearch]);

  const groupedDrawers = useMemo(() => {
    const drawers = new Map<string, { key: string; year: number; className: string; files: ResultsCabinetFile[] }>();
    filteredCabinetFiles.forEach(file => {
      const key = `${file.year}__${file.className}`;
      if (!drawers.has(key)) {
        drawers.set(key, { key, year: file.year, className: file.className, files: [] });
      }
      drawers.get(key)!.files.push(file);
    });
    return Array.from(drawers.values());
  }, [filteredCabinetFiles]);

  if (selectedFile) {
    return <CabinetFileViewer file={selectedFile} onBack={() => setSelectedFile(null)} profile={profile} settings={settings} getSubjectAbbreviation={getSubjectAbbreviation} t={t} />;
  }

  const readyToSaveCount = examReadinessList.filter(item => item.hasResults && !item.alreadyArchived).length;

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
        <div className="w-full max-w-7xl mx-auto space-y-6">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground uppercase">{t('resultsCabinet')}</h1>
              <p className="text-muted-foreground text-sm font-medium">{t('resultsBankDesc')}</p>
            </div>

            {/* Batch & Single Deposit Cabinet Drawer Creator */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="bg-[#0B1736] text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                        <Save className="h-5 w-5 text-amber-400" />
                        <div>
                            <h2 className="text-sm sm:text-base font-bold uppercase tracking-wide">{t('depositTitle')}</h2>
                            <p className="text-[11px] text-slate-300">Chagua mwaka na darasa kuhifadhi mitihani yote kwa pamoja kama mafile tofauti, au chagua mtihani mmoja.</p>
                        </div>
                    </div>
                </div>

                <div className="p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <Select value={year} onValueChange={setYear}>
                            <SelectTrigger className="bg-white border-slate-300 h-11 font-semibold"><SelectValue placeholder={t('year')} /></SelectTrigger>
                            <SelectContent>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                        </Select>

                        <Select value={className} onValueChange={c => { setClassName(c); setStream('all'); setExamType('__ALL__'); }} disabled={!year}>
                            <SelectTrigger className="bg-white border-slate-300 h-11 font-semibold"><SelectValue placeholder={t('class')} /></SelectTrigger>
                            <SelectContent>{settings.classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                        </Select>

                        <Select value={stream} onValueChange={setStream} disabled={!className}>
                            <SelectTrigger className="bg-white border-slate-300 h-11 font-semibold"><SelectValue placeholder={isALevel ? "Combination" : "Mkondo"} /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">{isALevel ? "Combination Zote" : "Mikondo Yote"}</SelectItem>
                                {!isALevel && <SelectItem value="none">Haina Mkondo</SelectItem>}
                                {classStreams.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                            </SelectContent>
                        </Select>

                        <Select value={examType} onValueChange={setExamType} disabled={!className}>
                            <SelectTrigger className="bg-white border-slate-300 h-11 font-semibold"><SelectValue placeholder={t('exam')} /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="__ALL__">Mitihani Yote ({availableExams.length})</SelectItem>
                                {availableExams.map(et => <SelectItem key={et} value={et}>{et}</SelectItem>)}
                            </SelectContent>
                        </Select>

                        <Button
                            onClick={handleSaveToCabinet}
                            disabled={isSaving || loading || !year || !className || readyToSaveCount === 0}
                            className="bg-[#0B1736] hover:bg-[#142552] text-white h-11 font-bold text-xs uppercase tracking-wide"
                        >
                            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Layers className="mr-2 h-4 w-4 text-amber-400" />}
                            {examType === '__ALL__'
                              ? `Hifadhi Yote (${readyToSaveCount})`
                              : t('save')}
                        </Button>
                    </div>

                    {/* Live Preview Strip showing which exam files will be generated */}
                    {year && className && examReadinessList.length > 0 && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                          <span>Hali ya Mitihani ya {className} ({year})</span>
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {readyToSaveCount} Tayari Kuhifadhiwa
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                          {examReadinessList.map(item => (
                            <div
                              key={item.examType}
                              className={cn(
                                "px-3 py-2 rounded-md border text-xs flex items-center justify-between gap-2 bg-white",
                                item.alreadyArchived
                                  ? "border-emerald-200 text-emerald-800"
                                  : item.hasResults
                                  ? "border-indigo-200 text-[#0B1736]"
                                  : "border-slate-200 text-slate-400 opacity-75"
                              )}
                            >
                              <span className="font-bold uppercase truncate">{item.examType}</span>
                              <span className="text-[10px] font-semibold shrink-0">
                                {item.alreadyArchived ? 'Ipo Tayari' : item.hasResults ? 'Tayari' : 'Haina Data'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
            </div>

            {/* Modern Academic Filing Cabinet */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                 <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                            <FolderKanban className="h-5 w-5 text-[#0B1736]" />
                            <div>
                                <h2 className="text-base sm:text-lg font-bold uppercase tracking-tight text-[#0B1736]">
                                    Kabati la Kitaalumu la Matokeo
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Tafuta faili lolote kwa mwaka husika, darasa husika na aina ya mtihani
                                </p>
                            </div>
                        </div>
                        <span className="text-xs font-mono font-bold text-[#0B1736] tabular-nums">
                            {filteredCabinetFiles.length} / {cabinetFiles?.length || 0} Mafile
                        </span>
                    </div>

                    {/* Quick Year Drawers Tabs */}
                    {cabinetFilterFacets.years.length > 0 && (
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        <button
                          type="button"
                          onClick={() => setFilterYear('all')}
                          className={cn(
                            "px-3.5 py-1.5 rounded-md text-xs font-bold border whitespace-nowrap transition-colors min-h-[36px]",
                            filterYear === 'all'
                              ? "bg-[#0B1736] text-white border-[#0B1736]"
                              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                          )}
                        >
                          Miaka Yote
                        </button>
                        {cabinetFilterFacets.years.map(y => (
                          <button
                            key={y}
                            type="button"
                            onClick={() => setFilterYear(y)}
                            className={cn(
                              "px-3.5 py-1.5 rounded-md text-xs font-mono font-bold border whitespace-nowrap transition-colors min-h-[36px]",
                              filterYear === y
                                ? "bg-[#0B1736] text-white border-[#0B1736]"
                                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                            )}
                          >
                            Droo {y}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Cabinet Multi-Filter Search Bar */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <div className="relative">
                            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <Input
                                value={cabinetSearch}
                                onChange={e => setCabinetSearch(e.target.value)}
                                placeholder="Tafuta jina la faili, mtihani..."
                                className="pl-9 bg-white border-slate-300 h-10 text-xs"
                            />
                        </div>
                        <Select value={filterYear} onValueChange={setFilterYear}>
                            <SelectTrigger className="bg-white border-slate-300 h-10 text-xs font-semibold">
                                <SelectValue placeholder="Mwaka Husika" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Miaka Yote</SelectItem>
                                {cabinetFilterFacets.years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Select value={filterClass} onValueChange={setFilterClass}>
                            <SelectTrigger className="bg-white border-slate-300 h-10 text-xs font-semibold">
                                <SelectValue placeholder="Darasa Husika" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Madarasa Yote</SelectItem>
                                {cabinetFilterFacets.classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Select value={filterExam} onValueChange={setFilterExam}>
                            <SelectTrigger className="bg-white border-slate-300 h-10 text-xs font-semibold">
                                <SelectValue placeholder="Aina ya Mtihani" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Mitihani Yote</SelectItem>
                                {cabinetFilterFacets.exams.map(ex => <SelectItem key={ex} value={ex}>{ex}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                 </div>

                 <div className="p-4 sm:p-6">
                    {cabinetLoading ? (
                        <div className="flex justify-center p-16"><div className="animate-pulse-bright"><Logo showText={false} /></div></div>
                    ) : groupedDrawers.length > 0 ? (
                        <div className="space-y-6">
                            {groupedDrawers.map(drawer => (
                                <section key={drawer.key} className="space-y-3">
                                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                                        <div className="flex items-center gap-2">
                                            <FolderArchive className="h-4 w-4 text-[#0B1736]" />
                                            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0B1736]">
                                                Kabati {drawer.year} · {drawer.className}
                                            </h3>
                                        </div>
                                        <span className="text-[11px] font-mono font-semibold text-slate-500 tabular-nums">
                                            {drawer.files.length} {drawer.files.length === 1 ? 'Faili' : 'Mafile'}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {drawer.files.map(file => (
                                            <div
                                                key={file.id}
                                                className="group rounded-lg border border-slate-200 bg-white hover:border-[#0B1736]/40 hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
                                            >
                                                <div>
                                                    {/* Academic File Folder Top Spine */}
                                                    <div className="h-1.5 w-full bg-gradient-to-r from-[#0B1736] to-amber-500" />
                                                    <div className="p-4 space-y-2.5">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="min-w-0">
                                                                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 truncate">
                                                                    {file.examType}
                                                                </p>
                                                                <h4 className="font-bold text-sm text-slate-900 uppercase leading-snug line-clamp-2 mt-0.5">
                                                                    {file.fileName}
                                                                </h4>
                                                            </div>
                                                            <div className="h-9 w-9 rounded-md bg-slate-100 text-[#0B1736] flex items-center justify-center shrink-0">
                                                                <FolderOpen className="h-4 w-4" />
                                                            </div>
                                                        </div>

                                                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 font-medium">
                                                            <span>{file.className}</span>
                                                            <span aria-hidden="true">·</span>
                                                            <span className="font-mono tabular-nums">{file.year}</span>
                                                            <span aria-hidden="true">·</span>
                                                            <span className="font-mono tabular-nums">
                                                                {file.resultsSnapshot?.length || 0} Wanafunzi
                                                            </span>
                                                        </div>

                                                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono tabular-nums">
                                                            <History className="h-3 w-3 shrink-0" />
                                                            <span>{format(new Date(file.createdAt), 'dd MMM yyyy, HH:mm')}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center gap-2">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => setSelectedFile(file)}
                                                        className="flex-1 h-9 font-bold uppercase text-xs bg-white border-slate-300 text-[#0B1736] hover:bg-[#0B1736] hover:text-white transition-colors"
                                                    >
                                                        <FolderOpen className="mr-1.5 h-3.5 w-3.5"/> Fungua Faili
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => setFileToDelete(file)}
                                                        className="h-9 w-9 text-destructive hover:bg-red-50"
                                                        title="Futa Faili"
                                                    >
                                                        <Trash2 className="h-4 w-4"/>
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-20 border border-dashed border-slate-300 rounded-lg bg-slate-50 flex flex-col items-center gap-3">
                            <FolderArchive className="h-12 w-12 text-slate-300" />
                            <p className="font-bold text-sm text-slate-600">
                                {(cabinetFiles?.length || 0) > 0
                                  ? 'Hakuna faili linalolingana na vichujio ulivyochagua.'
                                  : t('noItems')}
                            </p>
                        </div>
                    )}
                 </div>
            </div>
        </div>
        <AlertDialog open={!!fileToDelete} onOpenChange={(open) => !open && setFileToDelete(null)}>
            <AlertDialogContent className="rounded-xl">
                <AlertDialogHeader>
                    <AlertDialogTitle className="font-bold uppercase tracking-tight">Futa Faili Hili?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Huwezi kutengua kitendo hiki. Hii itafuta kabisa picha na data ya matokeo ya <strong>{fileToDelete?.fileName}</strong> kutoka kwenye benki.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2">
                    <AlertDialogCancel className="font-bold">Ghairi</AlertDialogCancel>
                    <AlertDialogAction onClick={() => handleDeleteFile(fileToDelete!.id)} className="bg-destructive hover:bg-destructive/90 font-bold">
                        Futa Pote
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </main>
  );
}

function CabinetFileViewer({ file, onBack, profile, settings, getSubjectAbbreviation, t }: { file: ResultsCabinetFile, onBack: () => void, profile: any, settings: SchoolSettings, getSubjectAbbreviation: (s: string) => string, t: any }) {
    const [isExportingExcel, setIsExportingExcel] = useState(false);
    const isPrimary = settings.educationLevel === 'Primary';
    const isALevel = settings.educationLevel === 'A-LEVEL';
    const isTeacher = profile?.role === 'teacher';

    const { summary, subjectAnalysis, combinationStats, blocks, divKeys, useGradesForSummary } = useMemo(() => {
        const gradingScheme = file.gradingSchemeSnapshot || settings.gradingScheme || [];
        const classSpecific = settings.classSettings?.[file.className];

        const attendance = [
            { gender: 'Male', reg: 0, sat: 0, abs: 0, inc: 0, divisions: {} as any },
            { gender: 'Female', reg: 0, sat: 0, abs: 0, inc: 0, divisions: {} as any },
            { gender: 'Total', reg: 0, sat: 0, abs: 0, inc: 0, divisions: {} as any }
        ];
        
        const useGradesForSummary = isPrimary || isTeacher;
        const divKeys = useGradesForSummary ? gradingScheme.map(gs => gs.grade).sort() : ['I', 'II', 'III', 'IV', '0'];
        attendance.forEach(row => divKeys.forEach(k => row.divisions[k] = 0));

        const subMap: Record<string, any> = {};
        file.subjects.forEach(s => {
            subMap[s] = { name: s.replace(/_/g, '.'), reg: 0, sat: 0, abs: 0, pass: 0, fail: 0, totalPoints: 0, totalScore: 0, grades: {} };
            gradingScheme.forEach(gs => subMap[s].grades[gs.grade] = 0);
        });

        const comboMap: Record<string, any> = {};
        const blocks: any[] = [];

        file.resultsSnapshot.forEach(r => {
            const gender = r.gender === 'Female' ? 'Female' : 'Male';
            const targetRow = r.gender === 'Female' ? attendance[1] : attendance[0];
            const totalRow = attendance[2];

            const resultsBySubject = r.results || {};
            const assignedMap = r.assignedSubjects || {};

            [targetRow, totalRow].forEach(row => {
                row.reg++;
                const hasAnyResult = Object.entries(resultsBySubject).some(([sub, res]) => {
                    const sanitized = sub.replace(/[.#$[\]\/]/g, '_');
                    const isAssigned = assignedMap[sanitized] ?? true;
                    return isAssigned && res.score !== '-' && res.score !== '';
                });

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

            const combo = r.stream || 'N/A';
            if (!comboMap[combo]) {
                comboMap[combo] = { name: combo, reg: 0, sat: 0, absent: 0, inc: 0, divisions: {} };
                ['I', 'II', 'III', 'IV', '0'].forEach(k => comboMap[combo].divisions[k] = 0);
            }
            comboMap[combo].reg++;
            
            const hasAnyResultForCombo = Object.entries(resultsBySubject).some(([sub, res]) => {
                const sanitized = sub.replace(/[.#$[\]\/]/g, '_');
                const isAssigned = assignedMap[sanitized] ?? true;
                return isAssigned && res.score !== '-' && res.score !== '';
            });

            if (!hasAnyResultForCombo) comboMap[combo].absent++;
            else {
                comboMap[combo].sat++;
                if (r.division === 'INC') comboMap[combo].inc++;
                else if (comboMap[combo].divisions[r.division] !== undefined) comboMap[combo].divisions[r.division]++;
            }

            file.subjects.forEach(sKey => {
                const sanitizedKey = sKey.replace(/[.#$[\]\/]/g, '_');
                const isAssigned = assignedMap[sanitizedKey] ?? true;
                
                if (!isAssigned) return;

                const subRes = resultsBySubject[sKey];
                subMap[sKey].reg++;
                if (subRes && subRes.score !== '-' && subRes.grade) {
                    subMap[sKey].sat++;
                    const score = parseFloat(subRes.score);
                    if (!isNaN(score)) subMap[sKey].totalScore += score;
                    if (subMap[sKey].grades[subRes.grade] !== undefined) subMap[sKey].grades[subRes.grade]++;
                    
                    const g = (subRes.grade || '-').toUpperCase();
                    if (g !== '-') {
                        const pt = g === 'A' ? 1 : g === 'B' ? 2 : g === 'C' ? 3 : g === 'D' ? 4 : 5;
                        subMap[sKey].totalPoints += pt;
                    }

                    const isFail = gradingScheme.find(gs => gs.grade === subRes.grade)?.description.toLowerCase().includes('fail');
                    if (isFail) subMap[sKey].fail++; else subMap[sKey].pass++;
                } else {
                    subMap[sKey].abs++;
                }
            });
        });

        if (isALevel) {
            const uniqueCombos = Array.from(new Set(file.resultsSnapshot.map(r => r.stream || 'N/A'))).sort();
            const combosToProcess = file.stream === 'all' ? uniqueCombos : [file.stream];
            
            combosToProcess.forEach(combo => {
                const comboReports = file.resultsSnapshot.filter(r => (r.stream || 'N/A') === combo).sort((a,b) => b.average - a.average);
                if (comboReports.length === 0) return;
                
                const cData = classSpecific?.combinationSubjects?.[combo] || settings.combinationSubjects?.[combo];
                const comboHeaders = file.subjects.filter(sKey => {
                    const sName = sKey.replace(/_/g, '.');
                    return cData ? ([...(cData.core || []), ...(cData.nonCore || [])].includes(sName)) : true;
                });

                blocks.push({
                    name: combo,
                    headers: comboHeaders,
                    reports: comboReports
                });
            });
        } else {
            blocks.push({
                name: file.stream === 'all' ? 'All Students' : file.stream,
                headers: file.subjects,
                reports: file.resultsSnapshot.sort((a,b) => b.average - a.average)
            });
        }

        const finalSubjectAnalysis = file.subjects.map(sKey => {
            const d = subMap[sKey];
            const avg = d.sat > 0 ? d.totalScore / d.sat : 0;
            return {
                ...d,
                avg,
                gpa: d.sat > 0 ? d.totalPoints / d.sat : 0,
                competency: calculateGrade(String(Math.round(avg)), gradingScheme),
                passPercent: d.sat > 0 ? ((d.pass / d.sat) * 100).toFixed(1) : '0.0'
            };
        }).sort((a, b) => {
            if (a.gpa === 0 && b.gpa !== 0) return 1;
            if (a.gpa !== 0 && b.gpa === 0) return -1;
            if (a.gpa !== b.gpa) return a.gpa - b.gpa;
            return b.avg - a.avg;
        });

        return { 
            summary: { attendance, divKeys, gradingScheme },
            subjectAnalysis: finalSubjectAnalysis,
            combinationStats: Object.values(comboMap),
            blocks,
            divKeys,
            useGradesForSummary
        };
    }, [file, isPrimary, isTeacher, settings]);

    const handleExportExcel = () => {
        setIsExportingExcel(true);
        try {
            const data = file.resultsSnapshot.map(report => {
                const row: any = {
                    'POS': report.position,
                    'STUDENT NAME': report.studentName,
                    'SEX': report.gender.charAt(0),
                    'ID': report.examId || '-',
                    'COMB': report.stream || '-'
                };
                file.subjects.forEach(subject => {
                    const res = report.results[subject];
                    const sanitized = subject.replace(/[.#$[\]\/]/g, '_');
                    const isAssigned = (report as any).assignedSubjects?.[sanitized] ?? true;
                    if (!isAssigned) {
                        row[getSubjectAbbreviation(subject.replace(/_/g, '.')).toUpperCase()] = '';
                    } else {
                        row[getSubjectAbbreviation(subject.replace(/_/g, '.')).toUpperCase()] = (res && res.score !== '-') ? `${res.score}${res.grade}` : '-';
                    }
                });
                row['TOT'] = report.total;
                row['AVG'] = report.average.toFixed(1);
                if (!isPrimary) row['POINTS'] = report.points;
                row[isPrimary ? 'GRADE' : 'DIVISION'] = isPrimary ? (report.grade || '-') : report.division;
                return row;
            });
            const worksheet = XLSX.utils.json_to_sheet(data);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Results");
            XLSX.writeFile(workbook, `Archive_${file.fileName.replace(/\s+/g, '_')}.xlsx`);
            toast({ title: 'Export Success', variant: 'success' });
        } catch (e) { toast({ variant: 'destructive', title: 'Export Failed' }); } finally { setIsExportingExcel(false); }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-center no-print gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="outline" onClick={onBack} className="rounded-full shadow-md"><ArrowLeft className="mr-2 h-4 w-4"/> Rudi</Button>
                    <div className="flex flex-col">
                        <h1 className="text-xl font-black uppercase tracking-tight text-slate-800 leading-none">{file.fileName}</h1>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">Archived on {format(new Date(file.createdAt), 'dd MMMM yyyy')}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" className="necta-button bg-green-700 hover:bg-green-800 h-10 px-6 rounded-full font-black text-xs shadow-lg" onClick={handleExportExcel} disabled={isExportingExcel}>
                       {isExportingExcel ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <FileSpreadsheet className="mr-2 h-4 w-4" />} EXCEL (XLSX)
                    </Button>
                    <Button className="necta-button h-10 px-8 rounded-full font-black text-xs shadow-lg" onClick={() => window.print()}>
                       <Printer className="mr-2 h-4 w-4" /> CHAPISHA FAILI
                    </Button>
                </div>
            </div>

            <div id="results-viewer-content" className="necta-results-container p-4 sm:p-10 bg-white shadow-2xl rounded-sm border-2 border-black/5 animate-in fade-in duration-500 overflow-hidden">
                <div className="hidden print-only w-full mb-8 border-b-4 border-double border-black pb-4 bg-white">
                    <div className="flex items-center justify-between w-full bg-white">
                        <div className="w-24 h-24 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden bg-white">
                            <img src="https://i.imgur.com/LMlW8DE.png" alt="Nation" className="w-full h-full object-contain p-2" crossOrigin="anonymous" />
                        </div>
                        <div className="flex-1 text-center px-4 flex flex-col gap-1 bg-white">
                            <h1 className="text-[14pt] font-black uppercase leading-tight tracking-tight text-black">THE UNITED REPUBLIC OF TANZANIA</h1>
                            <h3 className="text-[18pt] font-black uppercase leading-tight text-[#4a148c] mt-1">{profile.schoolName}</h3>
                            <div className="flex justify-center my-1 bg-white">
                                <div className="border border-black px-8 py-1 inline-block bg-white">
                                    <h2 className="text-[12pt] font-black uppercase leading-tight text-black">ARCHIVED RESULTS BANK: {file.examType}</h2>
                                </div>
                            </div>
                            <p className="text-[11pt] font-bold uppercase leading-tight text-black">CLASS: {file.className.toUpperCase()} {file.stream !== 'all' && file.stream !== 'none' ? `- ${file.stream.toUpperCase()}` : ''} | YEAR: {file.year}</p>
                        </div>
                        <div className="w-24 h-24 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden bg-white">
                            <img src={settings.schoolLogoUrl || "https://i.imgur.com/2zHHfrt.jpeg"} alt="Logo" className="w-full h-full object-cover" crossOrigin="anonymous" />
                        </div>
                    </div>
                </div>

                <div className="mb-10 space-y-6 flex flex-col items-center">
                    <div className="w-full max-w-[750px]">
                        <div className="flex items-center gap-2 mb-2 border-b-2 border-black pb-1">
                            <ListChecks className="h-5 w-5" />
                            <h4 className="font-black text-[9pt] uppercase tracking-tight">Top Performance Summary</h4>
                        </div>
                        <table className="necta-table font-serif border-[1.5pt] border-black w-full text-[10pt]">
                            <thead>
                                <tr className="bg-slate-100 border-black">
                                    <th className="border-black border font-black text-left px-2">GENDER</th>
                                    {divKeys.map(k => <th key={k} className="border-black border font-black">{k}</th>)}
                                    {!useGradesForSummary && <th className="border-black border font-black text-red-600">INC</th>}
                                    <th className="border-black border font-black text-red-600">ABS</th>
                                    <th className="border-black border font-black bg-slate-200">TOTAL</th>
                                </tr>
                            </thead>
                            <tbody>
                                {summary.attendance.map((row, i) => (
                                    <tr key={i} className={cn("border-black", row.gender === 'Total' ? "bg-slate-100 font-black" : "")}>
                                        <td className="border-black border px-2 font-black uppercase">{row.gender}</td>
                                        {divKeys.map(k => <td key={k} className="border-black border text-center font-bold">{row.divisions[k] || 0}</td>)}
                                        {!useGradesForSummary && <td className="border-black border text-center text-red-600 font-bold">{row.inc}</td>}
                                        <td className="border-black border text-center text-red-600 font-bold">{row.abs}</td>
                                        <td className={cn("border-black border text-center font-black", row.gender === 'Total' ? "bg-slate-200" : "")}>{row.reg}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="overflow-x-auto print:overflow-visible space-y-0">
                    {blocks.map((block, idx) => (
                        <div key={idx} className="print:break-inside-auto">
                            <div className="bg-slate-200 border-x-[1.5pt] border-t-[1.5pt] border-black p-2 font-black text-[10pt] uppercase text-left">
                                RESULTS FOR {block.name}
                            </div>
                            <Table className="necta-table font-serif border-black border-[1.5pt] mt-0 w-full min-w-full">
                                <TableHeader>
                                    <TableRow className="bg-slate-100">
                                        <TableHead className="w-10 border-black border text-[9pt] font-black text-center">POS</TableHead>
                                        <TableHead className="whitespace-nowrap border-black border text-[9pt] font-black text-left">FULL NAME</TableHead>
                                        <TableHead className="w-10 text-center border-black border text-[9pt] font-black">SEX</TableHead>
                                        {block.headers.map((sub: string) => (
                                            <TableHead key={sub} className="uppercase text-center border-black border text-[9pt] font-black">
                                                {getSubjectAbbreviation(sub.replace(/_/g, '.'))}
                                            </TableHead>
                                        ))}
                                        <TableHead className="w-14 border-black border text-[9pt] font-black text-center">TOT</TableHead>
                                        <TableHead className="w-14 border-black border text-[9pt] font-black text-center">AVG</TableHead>
                                        {!isPrimary && !isTeacher && <TableHead className="w-14 border-black border text-[9pt] font-black text-center">PNTS</TableHead>}
                                        <TableHead className="w-14 border-black border text-[9pt] font-black text-center">{isPrimary || isTeacher ? 'GRD' : 'DIV'}</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {block.reports.map((report: any, rIdx: number) => (
                                        <TableRow key={report.studentId} className={cn("border-black print:break-inside-avoid", (rIdx + 1) % 2 === 0 ? "bg-cyan-50" : "bg-white")}>
                                            <TableCell className="font-bold border-black border text-[9pt] text-center">{rIdx + 1}</TableCell>
                                            <TableCell className="whitespace-nowrap uppercase font-bold border-black border text-[9pt] text-left">{report.studentName}</TableCell>
                                            <TableCell className="text-center border-black border text-[9pt]">{report.gender.charAt(0)}</TableCell>
                                            {block.headers.map((subject: string) => {
                                                const sanitized = subject.replace(/[.#$[\]\/]/g, '_');
                                                const isAssigned = report.assignedSubjects?.[sanitized] ?? true;
                                                if (!isAssigned) return <TableCell key={subject} className="border-black border text-[9pt] text-center"></TableCell>;
                                                
                                                const res = report.results[subject];
                                                return <TableCell key={subject} className="border-black border text-[9pt] text-center">{res ? `${res.score}${res.grade}` : '-'}</TableCell>;
                                            })}
                                            <TableCell className="font-bold border-black border text-[9pt] text-center">{report.total}</TableCell>
                                            <TableCell className="font-bold border-black border text-[9pt] text-center">{report.average.toFixed(1)}</TableCell>
                                            {!isPrimary && !isTeacher && <TableCell className="font-bold border-black border text-[9pt] text-center">{report.points}</TableCell>}
                                            <TableCell className="font-black border-black border text-[9pt] text-center">{isPrimary || isTeacher ? report.grade : report.division}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    ))}
                </div>

                <div className="space-y-12 mt-12 bg-white">
                    {isALevel && combinationStats.length > 0 && (
                        <div className="print-section">
                            <h3 className="font-black text-[10pt] uppercase mb-2 border-b-2 border-black pb-1 text-slate-900">
                                {t('divPerCombo')}
                            </h3>
                            <table className="necta-table font-serif border-[1.5pt] border-black w-full text-[9pt]">
                                <thead>
                                    <tr className="bg-slate-100">
                                        <th className="border-black border text-left px-2">COMB</th>
                                        <th className="border-black border">REG</th>
                                        <th className="border-black border">SAT</th>
                                        <th className="border-black border">ABS</th>
                                        {['I', 'II', 'III', 'IV', '0'].map(k => <th key={k} className="border-black border">{k}</th>)}
                                        <th className="border-black border">{t('incomplete')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {combinationStats.map((stat, i) => (
                                        <tr key={i} className={i % 2 !== 0 ? "bg-cyan-50" : ""}>
                                            <td className="border-black border px-2 font-black">{stat.name}</td>
                                            <td className="border-black border text-center">{stat.reg}</td>
                                            <td className="border-black border text-center">{stat.sat}</td>
                                            <td className="border-black border text-center">{stat.absent}</td>
                                            {['I', 'II', 'III', 'IV', '0'].map(k => (
                                                <td key={k} className="border-black border text-center">{stat.divisions[k] || 0}</td>
                                            ))}
                                            <td className="border-black border text-center">{stat.inc}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <div className="print-section">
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
                                    {summary.attendance.map((row, i) => (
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

                    <div className="print-section">
                        <h3 className="font-black text-[10pt] uppercase mb-2 border-b-2 border-black pb-1 text-slate-900">
                            {t('subjectPerformance')}
                        </h3>
                        <div className="overflow-x-auto">
                            <table className="necta-table font-serif border-[1.5pt] border-black text-[8.5pt] w-full">
                                <thead>
                                    <tr className="bg-slate-100">
                                        <th className="border-black border px-1 font-black">CODE</th>
                                        <th className="border-black border text-left px-2 font-black">SUBJECT</th>
                                        <th className="border-black border font-black">REG</th>
                                        <th className="border-black border font-black">SAT</th>
                                        {summary.gradingScheme.map(gs => <th key={gs.grade} className="border-black border font-black">{gs.grade}</th>)}
                                        <th className="border-black border font-black">GPA</th>
                                        <th className="border-black border font-black">AVG%</th>
                                        <th className="border-black border font-black">RANK</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {subjectAnalysis.map((row, i) => (
                                        <tr key={i} className={i % 2 !== 0 ? "bg-cyan-50" : ""}>
                                            <td className="border-black border text-center font-bold">{getSubjectAbbreviation(row.name)}</td>
                                            <td className="border-black border text-left px-2 uppercase font-bold">{row.name}</td>
                                            <td className="border-black border text-center">{row.reg}</td>
                                            <td className="border-black border text-center">{row.sat}</td>
                                            {summary.gradingScheme.map(gs => (
                                                <td key={gs.grade} className="border-black border text-center">{row.grades[gs.grade] || 0}</td>
                                            ))}
                                            <td className="border-black border text-center font-black">{row.gpa.toFixed(4)}</td>
                                            <td className="border-black border text-center font-black">{row.avg.toFixed(1)}</td>
                                            <td className="border-black border text-center font-black">{i + 1}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="hidden print-only p-12 mt-10">
                        <div className="grid grid-cols-2 gap-32 bg-white">
                            <div className="text-center border-t-2 border-black pt-3">
                                <p className="font-signature text-2xl text-primary">{profile.name}</p>
                                <p className="font-black text-[10px] uppercase">Academic Master / Controller</p>
                                <p className="text-[8px] opacity-40">Verified on {format(new Date(file.createdAt), 'dd/MM/yyyy')}</p>
                            </div>
                            <div className="text-center border-t-2 border-black pt-3">
                                <p className="font-signature text-2xl text-primary">{settings.headteacherSignature || '............................'}</p>
                                <p className="font-black text-[10px] uppercase">Headteacher's Confirmation</p>
                                <p className="text-[8px] opacity-40">Digital Seal: MRS-BANK-{file.createdAt}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    body { background: white !important; }
                    .sidebar-inset, main { padding: 0 !important; margin: 0 !important; background: white !important; }
                    #results-viewer-content { border: none !important; box-shadow: none !important; width: 100% !important; padding: 0 !important; }
                    .no-print { display: none !important; }
                    .print-only { display: block !important; }
                    .necta-table { border: 2px solid black !important; table-layout: auto !important; width: 100% !important; }
                    .necta-table th, .necta-table td { border: 1px solid black !important; padding: 4px !important; color: black !important; font-size: 9pt !important; }
                    .necta-table thead th { background: #f1f5f9 !important; -webkit-print-color-adjust: exact; }
                }
            `}} />
        </div>
    );
}
