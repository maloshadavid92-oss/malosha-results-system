'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useDatabase, useObject, useList, useUserProfile } from '@/firebase';
import { ref, update, runTransaction, push, child, set } from 'firebase/database';
import { isStudentInYearContext } from '@/lib/student-history';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import type { SchoolSettings, Student, StudentResult, ReportCardMeta, Subject, Grade, Division } from '@/lib/types';
import { StudentReportCard } from './components/student-report-card';
import { Button } from '@/components/ui/button';
import { Printer, FileDown, SlidersHorizontal, Loader2, Sliders, Search, Plus, Trash2, Globe, Languages, Settings, LayoutPanelTop, BookOpenCheck, ChevronUp, ChevronDown } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { calculateGrade } from '@/lib/grading';
import { getDefaultDivisionScheme } from '@/lib/divisions';
import jspdf from 'jspdf';
import html2canvas from 'html2canvas';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { format } from 'date-fns';
import { Logo } from '@/components/logo';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export interface EditedReportData {
  characterGrades?: { [trait: string]: string };
  teacherComment?: string;
  headteacherComment?: string;
  requirements?: string;
}

const translations = {
  sw: {
    parentReports: 'Ripoti za Wazazi',
    selectCriteria: 'Chagua Vigezo vya Ripoti',
    selectCriteriaDesc: 'Chagua mwaka, darasa, na mtihani ili kutengeneza ripoti za wanafunzi.',
    selectYear: 'Chagua Mwaka',
    selectClass: 'Chagua Darasa',
    selectYearPlaceholder: 'Mwaka',
    selectClassPlaceholder: 'Darasa',
    selectStream: 'Chagua Mkondo',
    allStreams: 'Mikondo Yote',
    noStream: 'Haina Mkondo',
    selectExam: 'Chagua Mtihani',
    optionsAndActions: 'Chaguzi na Vitendo',
    showPosition: 'Onyesha Nafasi',
    hideEmptySubjects: 'Ficha Masomo Tupu',
    showStudentPhoto: 'Onyesha Picha ya Mwanafunzi',
    showCharacterTraits: 'Onyesha Tabia na Mwenendo',
    allTraitsToA: 'Weka Tabia Zote kuwa A',
    showDates: 'Onyesha Tarehe',
    showWhatsAppIcon: 'Onyesha Icon ya WhatsApp',
    sortByPoints: 'Panga kwa Points (A-Level)',
    editMode: 'Hali ya Kuhariri',
    searchPlaceholder: 'Tafuta ripoti kwa jina la mwanafunzi...',
    printAll: 'Chapisha Ripoti Zote',
    downloadPdf: 'Pakua Ripoti Zote (PDF)',
    noStudentFound: 'Hakuna mwanafunzi anayeitwa "{searchTerm}".',
    noResultsFound: 'Hakuna matokeo ya mwanafunzi yaliyopatikana kwa vigezo hivi.',
    pleaseSelectCriteria: 'Tafadhali chagua vigezo ili kutengeneza ripoti.',
    reportsWillBeDisplayed: 'Ripoti za mwanafunzi mmoja mmoja zitaonyeshwa hapa.',
    selectCombination: 'Chagua Combination',
    allCombinations: 'Combination Zote',
    editHeader: 'Hariri Kichwa cha Ripoti',
    manageTraits: 'Dhibiti Orodha ya Tabia',
    addTrait: 'Ongeza Tabia',
    traitPlaceholder: 'mf. Usafi, Bidii...',
    reportLanguage: 'Lugha ya Ripoti',
    showNames: 'Onyesha Majina ya Wanafunzi',
  },
  en: {
    parentReports: 'Parent Reports',
    selectCriteria: 'Select Criteria for Reports',
    selectCriteriaDesc: 'Select the year, class, and exam to generate individual student reports.',
    selectYear: 'Select Year',
    selectClass: 'Select Class',
    selectYearPlaceholder: 'Year',
    selectClassPlaceholder: 'Class',
    selectStream: 'Select Stream',
    allStreams: 'All Streams',
    noStream: 'No Stream',
    selectExam: 'Select Exam',
    optionsAndActions: 'Options & Actions',
    showPosition: 'Show Position',
    hideEmptySubjects: 'Hide Empty Subjects',
    showStudentPhoto: 'Show Student Photo',
    showCharacterTraits: 'Show Character Traits',
    allTraitsToA: 'Set All Traits to A',
    showDates: 'Show Dates',
    showWhatsAppIcon: 'Show WhatsApp Icon',
    sortByPoints: 'Sort by Points (A-Level)',
    editMode: 'Edit Mode',
    searchPlaceholder: 'Search for a report by student name...',
    printAll: 'Print All Reports',
    downloadPdf: 'Download All Reports (PDF)',
    noStudentFound: 'No student found named "{searchTerm}".',
    noResultsFound: 'No student results found for these criteria.',
    pleaseSelectCriteria: 'Please select criteria to generate reports.',
    reportsWillBeDisplayed: 'Individual student reports will be displayed here.',
    selectCombination: 'Select Combination',
    allCombinations: 'All Combinations',
    editHeader: 'Edit Report Header',
    manageTraits: 'Manage Character Traits',
    addTrait: 'Add Trait',
    traitPlaceholder: 'e.g. Discipline, Cleanness...',
    reportLanguage: 'Report Language',
    showNames: 'Show Student Names',
  }
};

export default function ReportsPage() {
  const { profile, loading: profileLoading } = useUserProfile();
  const database = useDatabase();

  const [year, setYear] = useState('');
  const [className, setClassName] = useState('');
  const [stream, setStream] = useState('all');
  const [examType, setExamType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isEditMode, setIsEditMode] = useState(false);
  const [showPosition, setShowPosition] = useState(true);
  const [showNames, setShowNames] = useState(true);
  const [hideEmptySubjects, setHideEmptySubjects] = useState(false);
  const [showStudentPhoto, setShowStudentPhoto] = useState(true);
  const [showCharacterTraits, setShowCharacterTraits] = useState(true);
  const [forceAllTraitsA, setForceAllTraitsA] = useState(false);
  const [showDates, setShowDates] = useState(true);
  const [showWhatsAppIcon, setShowWhatsAppIcon] = useState(true);
  const [sortByPoints, setSortByPoints] = useState(true);
  const [isHeaderEditMode, setIsHeaderEditMode] = useState(false);
  const [reportLanguage, setReportLanguage] = useState<'sw' | 'en'>('sw');
  
  const [newTrait, setNewTrait] = useState('');
  const [editedData, setEditedData] = useState<{[studentId: string]: EditedReportData}>({});
  const [isDownloading, setIsDownloading] = useState(false);
  
  const [headerLine1, setHeaderLine1] = useState('PRIME MINISTER\'S OFFICE - REGIONAL ADMINISTRATION AND LOCAL GOVERNMENT');
  const [headerLine2, setHeaderLine2] = useState('');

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
  
  const reportMetaQuery = useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/reportCardMeta`) : null),
    [database, profile]
  );
  const { data: allReportMeta, loading: metaLoading } = useList<ReportCardMeta>(reportMetaQuery);

  const loading = profileLoading || settingsLoading || studentsLoading || resultsLoading || metaLoading;

  useEffect(() => {
    if (settings && !year) {
        if (settings.educationLevel === 'O-LEVEL' || settings.educationLevel === 'A-LEVEL') {
            setReportLanguage('en');
        } else {
            setReportLanguage(settings.language || 'sw');
        }
    }
  }, [settings, year]);

  const t = useCallback((key: string) => {
    const keyTyped = key as keyof typeof translations.sw;
    return translations[reportLanguage][keyTyped] || translations.en[keyTyped] || key;
  }, [reportLanguage]);

  const isALevel = settings?.educationLevel === 'A-LEVEL';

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
      const selectionKey = `${year}-${className}-${stream}-${examType}-${reportLanguage}`;
      if (selectionKey !== prevSelectionKey.current && year && className && examType) {
          if (profile?.schoolName) setHeaderLine1(profile.schoolName);
          setHeaderLine2(`${t('parentReports').toUpperCase()} OF ${examType.toUpperCase()} - ${year}`);
          prevSelectionKey.current = selectionKey;
      }
  }, [profile?.schoolName, year, className, stream, examType, reportLanguage, t]);


  const classStreams = useMemo(() => {
    if (!className || !settings) return [];
    const classSettings = settings.classSettings?.[className];
    return classSettings?.streams?.length ? classSettings.streams : (settings.streams || []);
  }, [className, settings]);

  const availableExams = useMemo(() => {
      if (!settings) return [];
      const classSpecific = settings.classSettings?.[className];
      const exams = (classSpecific?.examTypes && classSpecific.examTypes.length > 0) ? classSpecific.examTypes : (settings.examTypes || []);
      const classHidden = classSpecific?.hiddenExams || [];
      const schoolHidden = settings.hiddenExams || [];
      return exams.filter(e => !classHidden.includes(e) && !schoolHidden.includes(e));
  }, [settings, className]);

  const handleAddTrait = async () => {
    if (!newTrait.trim() || !settingsRef) return;
    const currentTraits = settings?.characterTraits || ['Usafi', 'Uaminifu', 'Michezo', 'Nidhamu', 'Kazi', 'Utunzaji Mali', 'Uongozi'];
    if (currentTraits.includes(newTrait.trim())) return;
    
    try {
        await update(settingsRef, { characterTraits: [...currentTraits, newTrait.trim()] });
        setNewTrait('');
        toast({ title: 'Trait Added' });
    } catch (e) {
        toast({ variant: 'destructive', title: 'Failed to add trait' });
    }
  };

  const handleRemoveTrait = async (trait: string) => {
    if (!settingsRef) return;
    const currentTraits = settings?.characterTraits || ['Usafi', 'Uaminifu', 'Michezo', 'Nidhamu', 'Kazi', 'Utunzaji Mali', 'Uongozi'];
    try {
        await update(settingsRef, { characterTraits: currentTraits.filter(t => t !== trait) });
        toast({ title: t('success') });
    } catch (e) {
        toast({ variant: 'destructive', title: 'Failed to remove trait' });
    }
  };

  const { studentReports, classSize } = useMemo(() => {
    if (loading || !year || !className || !examType || !allStudents || !allResults || !settings) {
      return { studentReports: [], classSize: 0 };
    }

    const isPrimary = settings.educationLevel === 'Primary';
    const classSpecificSettings = settings.classSettings?.[className];
    const gradingScheme = (classSpecificSettings?.examGradingSchemes?.[examType]?.length ? classSpecificSettings.examGradingSchemes[examType] : (classSpecificSettings?.gradingScheme?.length ? classSpecificSettings.gradingScheme : settings.gradingScheme)) || [];
    const divisionScheme = (classSpecificSettings?.examDivisionSchemes?.[examType]?.length ? classSpecificSettings.examDivisionSchemes[examType] : (classSpecificSettings?.divisionScheme?.length ? classSpecificSettings.divisionScheme : settings.divisionScheme)) || getDefaultDivisionScheme(settings.educationLevel as any);

    const relevantResults = allResults.filter(r =>
      r.year === Number(year) &&
      r.class === className &&
      r.examType === examType
    );
    
    const studentsInClass = allStudents
      .filter(s => isStudentInYearContext(s, year, className, stream, settings.educationLevel === 'A-LEVEL', allResults).matches)
      .map(s => {
        const ctx = isStudentInYearContext(s, year, className, stream, settings.educationLevel === 'A-LEVEL', allResults);
        return { ...s, class: ctx.effectiveClass || s.class, stream: ctx.effectiveStream };
      });

    let reports = studentsInClass.map(student => {
      const studentResults = relevantResults.filter(r => r.studentId === student.id);
      
      let subjectsForStudent: Subject[] = [];
        if (settings.educationLevel === 'A-LEVEL') {
            const studentCombination = student.stream || stream;
            const comboSettings = settings.classSettings?.[student.class]?.combinationSubjects?.[studentCombination || ''] || settings.combinationSubjects?.[studentCombination || ''];
            if (comboSettings) {
                const allComboSubjectNames = [...(comboSettings.core || []), ...(comboSettings.nonCore || [])];
                subjectsForStudent = (settings.subjects || []).filter(s => {
                  const subjectName = typeof s === 'string' ? s : s.name;
                  return allComboSubjectNames.includes(subjectName);
                });
            } else {
                subjectsForStudent = classSpecificSettings?.subjects?.length ? classSpecificSettings.subjects : (settings.subjects || []);
            }
        } else {
            subjectsForStudent = classSpecificSettings?.subjects?.length ? classSpecificSettings.subjects : (settings.subjects || []);
        }
      
      const resultsBySubject: {[key: string]: { score: string; grade: string }} = {};
      
      subjectsForStudent.forEach(subject => {
        const subjectName = typeof subject === 'string' ? subject : subject.name;
        
        const sanitizedSub = subjectName.replace(/[.#$\[\]\/]/g, '_');
        const isAssigned = student.assignedSubjects?.[sanitizedSub] ?? true;
        if (!isAssigned) return;

        let finalScoreValue: string | null = null;
        let finalGradeValue: string | null = null;

        if (settings.educationLevel === 'A-LEVEL') {
            const p1Result = studentResults.find(r => r.subject === subjectName && r.paper === 'Paper 1');
            const p2Result = studentResults.find(r => r.subject === subjectName && r.paper === 'Paper 2');
            const pracResult = studentResults.find(r => r.subject === subjectName && r.paper === 'Practical');

            const s1 = (p1Result && p1Result.score && p1Result.score.trim() !== '-') ? parseFloat(String(p1Result.score).replace(/[a-zA-Z]/g, '')) : null;
            const s2 = (p2Result && p2Result.score && p2Result.score.trim() !== '-') ? parseFloat(String(p2Result.score).replace(/[a-zA-Z]/g, '')) : null;
            const sPr = (pracResult && pracResult.score && pracResult.score.trim() !== '-') ? parseFloat(String(pracResult.score).replace(/[a-zA-Z]/g, '')) : null;

            if (s1 !== null || s2 !== null || sPr !== null) {
                let obtained = 0;
                let weight = 0;
                if (s1 !== null) { obtained += s1; weight += 100; }
                if (s2 !== null) { obtained += s2; weight += 100; }
                if (sPr !== null) { obtained += sPr; weight += 50; }

                if (weight > 0) {
                    const perc = (obtained / weight) * 100;
                    finalScoreValue = String(Math.round(perc));
                    finalGradeValue = calculateGrade(finalScoreValue, gradingScheme);
                    resultsBySubject[subjectName] = { score: finalScoreValue, grade: finalGradeValue || '-' };
                }
            } else {
                const mainRes = studentResults.find(r => r.subject === subjectName && (!r.paper || r.paper === '' || r.paper === 'Main'));
                if (mainRes && mainRes.score && mainRes.score.trim() !== '-') {
                    const clean = String(mainRes.score).replace(/[a-zA-Z]/g, '');
                    resultsBySubject[subjectName] = { score: clean, grade: calculateGrade(clean, gradingScheme) };
                } else {
                    resultsBySubject[subjectName] = { score: '-', grade: '-' };
                }
            }
        } else {
            const result = studentResults.find(r => r.subject === subjectName && (!r.paper || r.paper === ''));
            if (result && result.score && result.score.trim() !== '-') {
                const cleanScore = String(result.score).replace(/[a-zA-Z]/g, '');
                resultsBySubject[subjectName] = { score: cleanScore, grade: calculateGrade(cleanScore, gradingScheme) };
            } else {
                resultsBySubject[subjectName] = { score: '-', grade: '-' };
            }
        }
      });

      const perfResults = Object.entries(resultsBySubject).filter(([name]) => {
          if (!isALevel) return true;
          const studentCombo = student.stream || stream;
          const comboData = classSpecificSettings?.combinationSubjects?.[studentCombo] || settings.combinationSubjects?.[studentCombo];
          return comboData?.core?.includes(name) ?? true;
      });

      const validScores = perfResults.map(([_, r]) => parseFloat(String(r.score).replace(/[a-zA-Z]/g, ''))).filter(s => !isNaN(s) && s >= 0);
      const total = validScores.reduce((sum, score) => sum + score, 0);
      const average = validScores.length > 0 ? total / validScores.length : 0;
      
      let grade = '-';
      if ((settings.educationLevel === 'Primary') && gradingScheme) {
          grade = calculateGrade(String(Math.round(average)), gradingScheme);
      }
      
      let points = 0, division = '-', gpa = 0;

      if (settings.educationLevel === 'A-LEVEL' && gradingScheme && divisionScheme) {
          const studentCombination = student.stream;
          const comboData = settings.classSettings?.[student.class]?.combinationSubjects?.[studentCombination || ''] || settings.combinationSubjects?.[studentCombination || ''];
          const coreSubjects = comboData?.core || [];
          const principalSubjectResults = Object.entries(resultsBySubject).filter(([subjectName, result]) => coreSubjects.includes(subjectName) && result.grade && result.grade !== '-');
          
          const subjectsToConsider = 3;
          if (principalSubjectResults.length < subjectsToConsider) {
              division = 'INC';
              points = principalSubjectResults.map(([_, result]) => gradingScheme.find(gs => gs.grade === result.grade)?.points).filter((p): p is number => p !== undefined).reduce((sum, p) => sum + p, 0);
          } else {
              const studentPointsList = principalSubjectResults.map(([_, result]) => gradingScheme.find(gs => gs.grade === result.grade)?.points).filter((p): p is number => p !== undefined).sort((a,b) => a-b);
              points = studentPointsList.slice(0, subjectsToConsider).reduce((sum, p) => sum + p, 0);
              const divInfo = divisionScheme.find(d => points >= d.minPoints && points <= d.maxPoints);
              division = divInfo ? String(divInfo.division) : '0';
          }
          gpa = points / subjectsToConsider;
      } else if (settings.educationLevel === 'O-LEVEL' && gradingScheme && divisionScheme) {
        const studentPointsList = Object.values(resultsBySubject)
          .map(r => gradingScheme.find(g => g.grade === r.grade)?.points)
          .filter((p): p is number => p !== undefined)
          .sort((a, b) => a - b);

        const subjectsToConsider = 7;
        if (studentPointsList.length < subjectsToConsider) {
            division = 'INC';
            points = studentPointsList.reduce((sum, p) => sum + p, 0);
        } else {
            points = studentPointsList.slice(0, subjectsToConsider).reduce((sum, p) => sum + p, 0);
            const divInfo = divisionScheme.find(d => points >= d.minPoints && points <= d.maxPoints);
            division = divInfo ? String(divInfo.division) : '0';
        }
        gpa = points / subjectsToConsider;
      } else if (isPrimary) {
        const studentPointsList = Object.values(resultsBySubject)
          .map(r => gradingScheme.find(g => g.grade === r.grade)?.points)
          .filter((p): p is number => p !== undefined);
        if (studentPointsList.length > 0) {
          gpa = studentPointsList.reduce((sum, p) => sum + p, 0) / studentPointsList.length;
        }
      }

      const meanGrade = calculateGrade(String(Math.round(average)), gradingScheme);

      return {
        student,
        position: 0,
        results: resultsBySubject,
        total: Math.round(total),
        average,
        points: settings.educationLevel === 'Primary' ? 0 : points,
        division,
        grade: meanGrade,
        gpa,
        rawResults: studentResults,
        subjectsForStudent: subjectsForStudent,
      };
    });

    reports.sort((a, b) => {
        const isAInc = a.division === 'INC';
        const isBInc = b.division === 'INC';
        if (isAInc && !isBInc) return 1;
        if (!isAInc && isBInc) return -1;
        if (isAInc && isBInc) return b.average - a.average;
        if (sortByPoints && !isPrimary) {
            if (a.points !== b.points) return a.points - b.points; 
            return b.average - a.average;
        }
        return b.average - a.average;
    });

    const reportsWithPosition = reports.reduce((acc, report, index) => {
        const position = (index > 0 && report.average === reports[index - 1].average && report.points === reports[index - 1].points)
            ? acc[index - 1].position
            : index + 1;
        acc.push({ ...report, position });
        return acc;
    }, []);
    
    const finalReportsSize = reportsWithPosition.length;

    let filteredReports = reportsWithPosition;
    if (searchTerm.trim()) {
      filteredReports = reportsWithPosition.filter(report =>
        report.student.name.toLowerCase().includes(searchTerm.toLowerCase().trim())
      );
    }
    
    return { 
        studentReports: filteredReports, 
        classSize: finalReportsSize
    };

  }, [loading, year, className, stream, examType, allStudents, allResults, settings, searchTerm, sortByPoints, isALevel, t, reportLanguage]);

  const showReports = year && className && examType;
  
  useEffect(() => {
    if (allReportMeta && showReports) {
      const newEditedData: { [studentId: string]: EditedReportData } = {};
      studentReports.forEach(report => {
        const metaId = `${report.student.id}_${year}_${examType.replace(/\s+/g, '_').replace(/[.#$\[\]/]/g, '_')}`;
        const meta = allReportMeta.find(m => m.id === metaId);
        if (meta) {
          newEditedData[report.student.id] = {
            characterGrades: meta.characterGrades,
            teacherComment: meta.teacherComment,
            headteacherComment: meta.headteacherComment,
            requirements: meta.requirements,
          };
        }
      });
      setEditedData(newEditedData);
    } else if (!showReports) {
      setEditedData({});
    }
  }, [allReportMeta, studentReports, year, examType, showReports]);


  const handleReportUpdate = useCallback((studentId: string, field: keyof EditedReportData, value: any) => {
    setEditedData(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value
      }
    }));

    if (!database || !profile?.schoolId || !year || !examType) return;
    
    const metaId = `${studentId}_${year}_${examType.replace(/\s+/g, '_').replace(/[.#$\[\]/]/g, '_')}`;
    const updates: Record<string, any> = {};
    updates[`schools/${profile.schoolId}/reportCardMeta/${metaId}/${field}`] = value;
    update(ref(database), updates).catch(console.error);
  }, [database, profile?.schoolId, year, examType]);

  const handlePrintAll = () => {
    window.print();
  }

  const handlePrintSingle = (studentId: string) => {
    const cardToPrintId = `report-card-${studentId}`;
    const cardElement = document.getElementById(cardToPrintId);
    if (!cardElement) return;

    const afterPrint = () => {
        document.body.classList.remove('printing-single');
        cardElement.classList.remove('card-to-print');
        window.removeEventListener('afterprint', afterPrint);
    }
    
    window.addEventListener('afterprint', afterPrint);
    document.body.classList.add('printing-single');
    cardElement.classList.add('card-to-print');
    
    setTimeout(() => window.print(), 100);
  };

  const handleDownloadPDF = async () => {
    if (!studentReports.length) return;
    setIsDownloading(true);
    
    try {
        const pdf = new jspdf('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();

        for (let i = 0; i < studentReports.length; i++) {
            const report = studentReports[i];
            const element = document.getElementById(`report-card-${report.student.id}`);
            if (!element) continue;

            const canvas = await html2canvas(element, { scale: 2, useCORS: true, logging: false });
            const imgData = canvas.toDataURL('image/png');
            const imgWidth = pdfWidth - 14; 
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            if (i > 0) pdf.addPage();
            pdf.addImage(imgData, 7, 7, imgWidth, imgHeight);
        }
        pdf.save(`Ripoti_${className}_${examType}_${year}.pdf`);
        toast({ variant: 'success', title: "Download Complete" });
    } catch (error) {
        console.error(error);
    } finally {
        setIsDownloading(false);
    }
  };

  if (loading) return <main className="flex flex-1 items-center justify-center min-h-[400px]"><div className="animate-pulse-bright"><Logo showText={false} /></div></main>;

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <div className="w-full max-w-7xl mx-auto space-y-6">
        <div className="no-print flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
            {t('parentReports')}
          </h1>
        </div>

        <div className="necta-results-container p-4 no-print border-2 border-primary/10">
          <h2 className="necta-header text-base sm:text-lg">{t('selectCriteria')}</h2>
          <p className="text-center text-xs mt-2 mb-6">{t('selectCriteriaDesc')}</p>
          
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
                <Select value={year} onValueChange={setYear} disabled={isYearLocked}>
                    <SelectTrigger className="necta-input"><SelectValue placeholder={t('selectYearPlaceholder')} /></SelectTrigger>
                    <SelectContent>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={className} onValueChange={c => { setClassName(c); setStream('all'); }} disabled={!year}>
                    <SelectTrigger className="necta-input"><SelectValue placeholder={t('selectClassPlaceholder')} /></SelectTrigger>
                    <SelectContent>{settings?.classes?.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={stream} onValueChange={setStream} disabled={!className}>
                    <SelectTrigger className="necta-input"><SelectValue placeholder={isALevel ? t('selectCombination') : t('selectStream')} /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{isALevel ? t('allCombinations') : t('allStreams')}</SelectItem>
                        {!isALevel && <SelectItem value="none">{t('noStream')}</SelectItem>}
                        {classStreams?.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                </Select>
                <Select value={examType} onValueChange={setExamType} disabled={!className}>
                    <SelectTrigger className="necta-input"><SelectValue placeholder={t('selectExam')} /></SelectTrigger>
                    <SelectContent>{availableExams.map(et => <SelectItem key={et} value={et}>{et}</SelectItem>)}</SelectContent>
                </Select>
          </div>
          
          {showReports && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4 border-t border-dashed border-[#90caf9] pt-6">
                    <Button className="necta-button h-11 px-8 font-black uppercase tracking-widest shadow-lg" onClick={handlePrintAll}>
                        <Printer className="mr-2 h-4 w-4" /> {t('printAll')}
                    </Button>
                    <Button className="necta-button bg-green-700 hover:bg-green-800 h-11 px-8 font-black uppercase tracking-widest shadow-lg" onClick={handleDownloadPDF} disabled={isDownloading}>
                        {isDownloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />} {t('downloadPdf')}
                    </Button>
              </div>
          )}
        </div>

        {showReports && (
            <Accordion type="single" collapsible className="w-full no-print">
                <AccordionItem value="options-panel" className="border-none">
                    <AccordionTrigger className="necta-results-container !p-4 bg-yellow-400 hover:bg-yellow-500 rounded-2xl hover:no-underline text-black shadow-xl shadow-yellow-500/10 transition-all font-black uppercase tracking-widest">
                        <div className="flex items-center gap-3">
                            <SlidersHorizontal className="h-5 w-5" />
                            {t('optionsAndActions')}
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className="pt-4">
                        <Card className="w-full border-2 border-indigo-100 bg-white shadow-2xl rounded-[2.5rem] overflow-hidden">
                            <CardHeader className="bg-indigo-600 text-white p-6">
                                <CardTitle className="flex items-center gap-3 text-lg uppercase font-black tracking-tight">
                                    <Settings className="h-6 w-6" /> Customization & Control Panel
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-8 space-y-10">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                                    <div className="space-y-6">
                                        <h3 className="text-xs font-black uppercase tracking-widest text-indigo-600 flex items-center gap-2 border-b-2 border-indigo-50 pb-2">
                                            <Languages className="h-4 w-4"/> 1. Report Configuration
                                        </h3>
                                        <div className="space-y-4 px-2">
                                            <div className="flex items-center justify-between bg-muted/20 p-3 rounded-xl">
                                                <Label htmlFor="lang-switch" className="text-xs font-bold flex items-center gap-2"><Globe className="h-3 w-3"/> {t('reportLanguage')}</Label>
                                                <div className="flex items-center gap-2">
                                                    <span className={cn("text-[9px] font-black", reportLanguage === 'sw' ? 'text-primary' : 'opacity-40')}>SW</span>
                                                    <Switch id="lang-switch" checked={reportLanguage === 'en'} onCheckedChange={v => setReportLanguage(v ? 'en' : 'sw')} />
                                                    <span className={cn("text-[9px] font-black", reportLanguage === 'en' ? 'text-primary' : 'opacity-40')}>EN</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between"><Label htmlFor="show-names-switch" className="text-xs font-bold">{t('showNames')}</Label><Switch id="show-names-switch" checked={showNames} onCheckedChange={setShowNames} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="show-position" className="text-xs font-bold">{t('showPosition')}</Label><Switch id="show-position" checked={showPosition} onCheckedChange={setShowPosition} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="edit-mode" className="text-xs font-black text-indigo-600 uppercase tracking-tighter">{t('editMode')}</Label><Switch id="edit-mode" checked={isEditMode} onCheckedChange={setIsEditMode} /></div>
                                        </div>
                                    </div>

                                    <div className="space-y-6">
                                        <h3 className="text-xs font-black uppercase tracking-widest text-indigo-600 flex items-center gap-2 border-b-2 border-indigo-50 pb-2">
                                            <LayoutPanelTop className="h-4 w-4"/> 2. Content & Elements
                                        </h3>
                                        <div className="space-y-4 px-2">
                                            <div className="flex items-center justify-between"><Label htmlFor="hide-empty" className="text-xs font-bold">{t('hideEmptySubjects')}</Label><Switch id="hide-empty" checked={hideEmptySubjects} onCheckedChange={setHideEmptySubjects} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="show-student-photo" className="text-xs font-bold">{t('showStudentPhoto')}</Label><Switch id="show-student-photo" checked={showStudentPhoto} onCheckedChange={setShowStudentPhoto} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="show-character-traits" className="text-xs font-bold">{t('showCharacterTraits')}</Label><Switch id="show-character-traits" checked={showCharacterTraits} onCheckedChange={setShowCharacterTraits} /></div>
                                            <div className="flex items-center justify-between p-2 bg-primary/5 rounded-lg border border-primary/10"><Label htmlFor="force-all-a" className="text-[10px] font-black text-primary uppercase">{t('allTraitsToA')}</Label><Switch id="force-all-a" checked={forceAllTraitsA} onCheckedChange={setForceAllTraitsA} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="show-dates" className="text-xs font-bold">{t('showDates')}</Label><Switch id="show-dates" checked={showDates} onCheckedChange={setShowDates} /></div>
                                            <div className="flex items-center justify-between"><Label htmlFor="show-whatsapp" className="text-xs font-bold">{t('showWhatsAppIcon')}</Label><Switch id="show-whatsapp" checked={showWhatsAppIcon} onCheckedChange={setShowWhatsAppIcon} /></div>
                                        </div>
                                    </div>

                                    <div className="space-y-6">
                                         <h3 className="text-xs font-black uppercase tracking-widest text-indigo-600 flex items-center gap-2 border-b-2 border-indigo-50 pb-2">
                                            <BookOpenCheck className="h-4 w-4"/> 3. Specialized Controls
                                        </h3>
                                        <div className="space-y-4 px-2">
                                            {isALevel && (
                                                <div className="flex items-center justify-between"><Label htmlFor="sort-by-points-report" className="text-xs font-bold text-primary">{t('sortByPoints')}</Label><Switch id="sort-by-points-report" checked={sortByPoints} onCheckedChange={setSortByPoints} /></div>
                                            )}
                                            <div className="flex items-center justify-between bg-muted/20 p-3 rounded-xl">
                                                <Label htmlFor="edit-header-mode" className="text-xs font-black uppercase text-indigo-900 uppercase">{t('editHeader')}</Label>
                                                <Switch id="edit-header-mode" checked={isHeaderEditMode} onCheckedChange={setIsHeaderEditMode} />
                                            </div>
                                            <Accordion type="single" collapsible className="w-full">
                                                <AccordionItem value="traits-manager" className="border-none">
                                                    <AccordionTrigger className="text-[11px] font-black uppercase tracking-widest text-primary p-3 bg-primary/5 rounded-xl hover:no-underline">
                                                        {t('manageTraits')}
                                                    </AccordionTrigger>
                                                    <AccordionContent className="pt-4 space-y-3">
                                                        <div className="flex gap-2">
                                                            <Input placeholder={t('traitPlaceholder')} value={newTrait} onChange={e => setNewTrait(e.target.value)} className="h-10 text-xs necta-input bg-white" />
                                                            <Button size="icon" onClick={handleAddTrait} className="h-10 w-10 shrink-0"><Plus className="h-4 w-4"/></Button>
                                                        </div>
                                                        <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-2 bg-white rounded-xl border-2 border-dashed">
                                                            {(settings?.characterTraits || ['Usafi', 'Uaminifu', 'Michezo', 'Nidhamu', 'Kazi', 'Utunzaji Mali', 'Uongozi']).map(trait => (
                                                                <Badge key={trait} variant="secondary" className="text-[10px] gap-2 px-3 py-1.5 font-bold">
                                                                    {trait}
                                                                    <Trash2 className="h-3 w-3 cursor-pointer text-destructive/60 hover:text-destructive" onClick={() => handleRemoveTrait(trait)} />
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    </AccordionContent>
                                                </AccordionItem>
                                            </Accordion>
                                        </div>
                                    </div>
                                </div>

                                {isHeaderEditMode && (
                                    <div className="mt-8 pt-8 border-t-2 border-dashed border-indigo-100">
                                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
                                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-indigo-600">Line 1 (School Name)</Label><Input value={headerLine1} onChange={e => setHeaderLine1(e.target.value)} className="necta-input h-10 bg-slate-50 font-bold uppercase" /></div>
                                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-indigo-600">Line 2 (Report Header)</Label><Input value={headerLine2} onChange={e => setHeaderLine2(e.target.value)} className="necta-input h-10 bg-slate-50 font-bold uppercase" /></div>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        )}

        {showReports && (
            <div className="no-print max-w-4xl mx-auto w-full relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    placeholder={t('searchPlaceholder')}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="necta-input pl-12 h-14 bg-white shadow-xl rounded-2xl text-lg font-bold"
                />
            </div>
        )}
        
        {showReports ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4" id="reports-container">
            {studentReports.length > 0 ? (
              studentReports.map(reportData => (
                <StudentReportCard
                  key={reportData.student.id}
                  reportData={reportData}
                  subjects={(settings?.subjects || []).map(s => typeof s === 'string' ? s : s.name)}
                  schoolName={headerLine1}
                  reportTitle={headerLine2}
                  examType={examType}
                  year={year}
                  settings={settings}
                  classSize={classSize}
                  isEditMode={isEditMode}
                  showNames={showNames}
                  editedData={editedData[reportData.student.id] || {}}
                  onUpdateData={(field, value) => handleReportUpdate(reportData.student.id, field, value)}
                  onPrintSingle={handlePrintSingle}
                  showPosition={showPosition}
                  hideEmptySubjects={hideEmptySubjects}
                  showPhoto={showStudentPhoto}
                  showCharacterTraits={showCharacterTraits}
                  forceAllTraitsA={forceAllTraitsA}
                  showDates={showDates}
                  showWhatsAppIcon={showWhatsAppIcon}
                  reportLanguage={reportLanguage}
                />
              ))
            ) : (
              <div className="md:col-span-2 necta-results-container flex flex-1 items-center justify-center min-h-[300px]">
                <div className="flex flex-col items-center gap-1 text-center opacity-40">
                   <Search className="h-16 w-16 mb-4" />
                  <h3 className="necta-header text-xl">
                    {searchTerm ? t('noStudentFound').replace('{searchTerm}', searchTerm) : t('noResultsFound')}
                  </h3>
                </div>
              </div>
            )}
          </div>
        ) : (
           <div className="necta-results-container flex flex-1 items-center justify-center min-h-[400px] border-4 border-dashed rounded-[3rem] bg-white/50">
              <div className="flex flex-col items-center gap-1 text-center opacity-30">
                <SlidersHorizontal className="h-20 w-20 mb-4 text-primary" />
                <h3 className="necta-header text-2xl font-black">
                  {t('pleaseSelectCriteria')}
                </h3>
                <p className="text-sm font-bold uppercase tracking-widest mt-2">
                  {t('reportsWillBeDisplayed')}
                </p>
              </div>
           </div>
        )}
      </div>
    </main>
  );
}
