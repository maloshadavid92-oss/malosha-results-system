'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useDatabase, useList, useObject, useUserProfile } from '@/firebase';
import { ref, update, push, serverTimestamp, child, set, remove } from 'firebase/database';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Loader2, Save, Pencil, Search, Upload, Trash2, Info, CheckCircle2, AlertTriangle, ShieldCheck, ListFilter, XCircle, FileSpreadsheet, BookCheck } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import type { SchoolSettings, Student, StudentResult, Grade, TeacherProfile, Subject, Paper, AuditLog } from '@/lib/types';
import { calculateGrade } from '@/lib/grading';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/logo';
import { EditAssignmentsView } from '../../components/edit-assignments-view';

const translations = {
  sw: {
    resultEntryPanel: 'Jopo la Kuingiza Matokeo',
    resultEntryDesc: 'Chagua darasa na mtihani, kisha chagua somo ili kuingiza au kuhariri alama.',
    selectYear: 'Chagua Mwaka',
    selectClass: 'Chagua Darasa',
    selectStream: 'Chagua Mkondo / Combo',
    allStreams: 'Mikondo Yote',
    noStream: 'Haina Mkondo',
    selectExam: 'Chagua Mtihani',
    filledSubjects: 'Masomo Yaliyojazwa / Yanaendelea',
    subject: 'Somo',
    status: 'Hali',
    action: 'Kitendo',
    completed: 'Imekamilika',
    filled: '{count}/{total} wamejaziwa',
    edit: 'Hariri',
    noFilledSubjects: 'Hakuna masomo yaliyojazwa.',
    pendingSubjects: 'Masomo Ambayo Bado',
    enterMarks: 'Jaza Alama',
    allSubjectsFilled: 'Masomo yote yamejazwa.',
    enteringMarksFor: 'Anaingiza Alama za: {subject}',
    studentName: 'Jina la Mwanafunzi',
    score: 'Alama (e.g. 78 au -)',
    grade: 'Gredi',
    filledStatus: 'Amejaziwa',
    pendingStatus: 'Bado',
    saveChanges: 'Hifadhi Mabadiliko ya {subject}',
    selectSubjectPrompt: 'Chagua somo kutoka kwenye mojawapo ya majedwali hapo juu ili uanze kuingiza au kuhariri alama.',
    noChanges: 'Hakuna mabadiliko mapya.',
    pleaseMakeChanges: 'Tafadhali fanya mabadiliko kabla ya kuhifadhi.',
    nothingToSave: 'Hakuna cha Kuhifadhi',
    enterValidMarks: 'Weka alama halali kabla ya kujaribu kuhifadhi.',
    success: 'Imefanikiwa',
    resultsSaved: 'Matokeo ya somo la {subject} yamehifadhiwa.',
    error: 'Hitilafu',
    failedToSave: 'Imeshindikana kuhifadhi matokeo.',
    enterScorePlaceholder: 'Weka alama',
    searchByNamePlaceholder: 'Tafuta mwanafunzi...',
    selectCombination: 'Chagua Combination',
    allCombinations: 'Combination Zote',
    selectPaper: 'Chagua Aina ya Uingizaji',
    uploadScoreSheet: 'Pakia Excel Masomo Yote',
    processingExcel: 'Inachakata Excel...',
    uploadComplete: 'Upakiaji Umekamilika',
    deleteAllResults: 'Futa Matokeo Yote',
    confirmDeleteAllResults: 'Je, una uhakika unataka kufuta matokeo yote ya somo la <b>{subject}</b> kwa mtihani huu? Kitendo hiki hakiwezi kutenguliwa.',
    cancel: 'Ghairi',
    delete: 'Futa',
    uploadInstructions: 'MAELEKEZO YA KUPAKIA KUTOKA EXCEL (TAFADHALI SOMA)',
    resStep1: '1. Safu ya Kwanza (Column A): Iwe na MAJINA YA WANAFUNZI kama yalivyo kwenye mfumo.',
    resStep2: '2. Safu Nyingine: Vichwa vya habari (Headers) viwe ni MAJINA YA MASOMO (mf. English, Mathematics).',
    resStep3: '3. Mpangilio: Mfumo utatambua masomo yote yaliyopo kwenye faili kiotomatiki na kuyapakia kwa mpigo.',
    resStep4: '4. Herufi: Mfumo unatambua herufi kubwa au ndogo (mf. "KISWAHILI" au "kiswahili" ni sawa).',
    resStep5: '5. Alama: Jaza namba pekee, au deshi (-) kwa mwanafunzi aliyekosa mtihani.',
    overallProgress: 'Maendeleo ya Uingizaji',
    notAllowedInExam: 'Somo hili limefungwa kwa aina hii ya mtihani na utawala wa shule.',
    coreSubject: 'Core',
    additionalSubject: 'Non-Core',
    paperContext: 'Karatasi: {paper}',
    subjectView: 'Mchepuo: {combo}',
    noSubjectsForPaper: 'Hakuna masomo yenye karatasi ya {paper} kwenye mchepuo huu.',
    sortBy: 'Panga kwa...',
    alphabetical: 'Alfabeti (A-Z)',
    femaleFirst: 'Wasichana Kwanza',
    maleFirst: 'Wavulana Kwanza',
    sortByExamNumber: 'Namba ya Mtihani (0001...)',
    uploadRefused: 'Upakiaji Umekataliwa',
    uploadRefusedDesc: 'Somo la {subject} tayari lina alama kwenye mfumo. Huwezi kupandisha Excel juu ya alama zilizopo.',
    editAssignments: 'Badili Majukumu',
    assignmentsDescription: 'Badili masomo unayofundisha kwa kila mkondo.',
    saveChangesBtn: 'Hifadhi Mabadiliko',
    noStreamLabel: 'Jumla (No Stream)',
    alreadyOccupied: 'Tayari lina mwalimu',
    cancelBtn: 'Ghairi',
    invalidPracticalScore: 'Practical za A-Level mwisho ni alama 50.',
    invalidScoreGeneral: 'Alama za mtihani mwisho ni 100. Huwezi kuingiza alama inayozidi hapo.',
    everythingSynced: 'Matokeo haya tayari yanafanana na yale yaliyopo kwenye mfumo.',
  },
  en: {
    resultEntryPanel: 'Result Entry Panel',
    resultEntryDesc: 'Select class and exam, then choose a subject to edit scores.',
    selectYear: 'Select Year',
    selectClass: 'Select Class',
    selectStream: 'Select Stream / Combination',
    allStreams: 'All Streams',
    noStream: 'No Stream',
    selectExam: 'Select Exam',
    filledSubjects: 'Filled / In-Progress Subjects',
    subject: 'Subject',
    status: 'Status',
    action: 'Action',
    completed: 'Completed',
    filled: '{count}/{total} filled',
    edit: 'Edit',
    noFilledSubjects: 'No filled subjects.',
    pendingSubjects: 'Pending Subjects',
    enterMarks: 'Enter Marks',
    allSubjectsFilled: 'All subjects are filled.',
    enteringMarksFor: 'Entering Marks for: {subject}',
    studentName: 'Student Name',
    score: 'Score (e.g. 78 or -)',
    grade: 'Grade',
    filledStatus: 'Filled',
    pendingStatus: 'Pending',
    saveChanges: 'Save Changes for {subject}',
    selectSubjectPrompt: 'Select a subject to start entering marks.',
    noChanges: 'No Changes',
    pleaseMakeChanges: 'Please make changes before saving.',
    nothingToSave: 'Nothing to Save',
    enterValidMarks: 'Enter valid marks.',
    success: 'Success',
    resultsSaved: 'Results for {subject} saved.',
    error: 'Error',
    failedToSave: 'Failed to save results.',
    enterScorePlaceholder: 'Enter score',
    searchByNamePlaceholder: 'Search student...',
    selectCombination: 'Select Combination',
    allCombinations: 'All Combinations',
    selectPaper: 'Select Entry Mode',
    uploadScoreSheet: 'Upload Excel (All Subjects)',
    processingExcel: 'Processing...',
    uploadComplete: 'Upload Complete',
    deleteAllResults: 'Delete All Results',
    confirmDeleteAllResults: 'Are you sure you want to delete all results for <b>{subject}</b> in this exam? This action cannot be undone.',
    cancel: 'Cancel',
    delete: 'Delete',
    uploadInstructions: 'EXCEL UPLOAD INSTRUCTIONS (PLEASE READ)',
    resStep1: '1. First Column (Column A): Student names exactly as they appear in the system.',
    resStep2: '2. Other Columns: Headers must be SUBJECT NAMES (e.g., Physics, History).',
    resStep3: '3. Bulk Action: The system will automatically detect and upload all subjects found in the file at once.',
    resStep4: '4. Case Sensitivity: Matching is case-insensitive (e.g., "HISTORY" matches "history").',
    resStep5: '5. Scores: Enter numbers only. Use a dash (-) for absent students.',
    overallProgress: 'Entry Progress',
    notAllowedInExam: 'This subject is disabled for this exam type by school admin.',
    coreSubject: 'Core',
    additionalSubject: 'Non-Core',
    paperContext: 'Paper: {paper}',
    subjectView: 'Combo: {combo}',
    noSubjectsForPaper: 'No subjects with {paper} found in this combination.',
    sortBy: 'Sort by...',
    alphabetical: 'Alphabetical',
    femaleFirst: 'Female First',
    maleFirst: 'Male First',
    sortByExamNumber: 'Sort by Exam Number',
    uploadRefused: 'Upload Refused',
    uploadRefusedDesc: 'Subject {subject} already has scores in the system. You cannot upload Excel over existing data.',
    editAssignments: 'Edit Assignments',
    assignmentsDescription: 'Modify your teaching subjects for each stream.',
    saveChangesBtn: 'Save Changes',
    noStreamLabel: 'General (No Stream)',
    alreadyOccupied: 'Already assigned',
    cancelBtn: 'Cancel',
    invalidPracticalScore: 'A-Level Practical scores cannot exceed 50 marks.',
    invalidScoreGeneral: 'Examination scores cannot exceed 100. Any value above this is invalid.',
    everythingSynced: 'These results already match the records in the system.',
  }
};

type SubjectStatus = {
  subject: Subject;
  displayName: string;
  isCompleted: boolean;
  statusText: string;
  percentage: number;
  isCore: boolean;
};

const paperTypes = [
  { label: 'Core (Papers) / Common Subjects', value: 'Main' },
  { label: 'Paper 1', value: 'Paper 1' },
  { label: 'Paper 2', value: 'Paper 2' },
  { label: 'Practical', value: 'Practical' },
];

function ProgressRing({ percentage, size = 40, strokeWidth = 4 }: { percentage: number, size?: number, strokeWidth?: number }) {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

    return (
        <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="transform -rotate-90">
                <circle stroke="currentColor" strokeWidth={strokeWidth} fill="transparent" r={radius} cx={size / 2} cy={size / 2} className="text-muted/30" />
                <circle stroke="currentColor" strokeWidth={strokeWidth} strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" fill="transparent" r={radius} cx={size / 2} cy={size / 2} className={cn("transition-all duration-500 ease-out", percentage >= 100 ? "text-green-500" : "text-primary")} />
            </svg>
            <span className="absolute text-[9px] font-black">{Math.round(Math.min(100, percentage))}%</span>
        </div>
    );
}

function TableContent(list: SubjectStatus[], onSelect: (s: Subject) => void, t: any, hideEditButton: boolean, isALevel: boolean) {
    return (
        <><TableHeader><TableRow><TableHead className="text-left font-black">{t('subject').toUpperCase()}</TableHead><TableHead className="w-[140px] text-center font-black">{t('status').toUpperCase()}</TableHead>{!hideEditButton && <TableHead className="w-[100px] text-center font-black">{t('action').toUpperCase()}</TableHead>}</TableRow></TableHeader><TableBody>{list.map(s => (<TableRow key={s.displayName}><TableCell className="text-left font-bold text-xs uppercase"><div className="flex items-center gap-2">{s.displayName}{isALevel && (s.isCore ? <Badge className="text-[7px] h-3 px-1 bg-indigo-600">CORE</Badge> : <Badge variant="outline" className="text-[7px] h-3 px-1 text-amber-600 border-amber-200 bg-amber-50">ADD</Badge>)}</div></TableCell><TableCell className="p-1"><div className="flex items-center gap-2 px-2"><div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden"><div className={cn("h-full transition-all duration-1000", s.isCompleted ? "bg-green-500" : "bg-primary")} style={{ width: `${Math.min(100, s.percentage)}%` }}/></div><span className="text-[10px] font-black whitespace-nowrap">{Math.round(Math.min(100, s.percentage))}%</span></div></TableCell>{!hideEditButton && <TableCell><Button size="sm" onClick={() => onSelect(s.subject)} className="necta-button h-8 w-full"><Pencil className="mr-2 h-3 w-3" />{t('edit')}</Button></TableCell>}</TableRow>))}</TableBody></>
    );
}

export function InteractiveResultEntry() {
  const database = useDatabase();
  const { user, profile, loading: profileLoading } = useUserProfile();

  const [year, setYear] = useState('');
  const [className, setClassName] = useState('');
  const [stream, setStream] = useState('all');
  const [examType, setExamType] = useState('');
  const [sortOrder, setSortOrder] = useState('alpha');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPaper, setSelectedPaper] = useState('Main');
  const [subject, setSubject] = useState<Subject | null>(null);
  const [marks, setMarks] = useState<{ [studentId: string]: { score: string; grade: string } }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const [isEditingAssignments, setIsEditingAssignments] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const settingsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null), [database, profile]);
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);

  const studentsQuery = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/students`) : null), [database, profile]);
  const { data: allStudents, loading: studentsLoading } = useList<Student>(studentsQuery);

  const resultsQuery = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/results`) : null), [database, profile]);
  const { data: allResults, loading: resultsLoading } = useList<StudentResult>(resultsQuery);

  const loading = profileLoading || settingsLoading || studentsLoading || resultsLoading;

  const isAdmin = useMemo(() => profile?.role === 'admin' || profile?.role === 'director' || profile?.isImpersonating, [profile]);
  const hideEditForTeacher = useMemo(() => !!settings?.hideEditResultsButton && !isAdmin, [settings, isAdmin]);

  const level = settings?.educationLevel?.trim().toUpperCase() || '';
  const isMbeziNative = user?.email === 'mbezi@gmail.com' || user?.email === 'mbez@gmail.com';
  const currentViewLevel = isMbeziNative ? 'O-LEVEL' : level;
  const isALevel = currentViewLevel === 'A-LEVEL';

  const lang = useMemo(() => (currentViewLevel === 'Primary' ? (settings?.language || 'sw') : 'en'), [settings, currentViewLevel]);
  const t = (key: string) => {
    const keyTyped = key as keyof typeof translations.sw;
    if (isALevel || level === 'O-LEVEL') return (translations.en as any)[keyTyped] || key;
    if (lang === 'sw') return (translations.sw as any)[keyTyped] || (translations.en as any)[keyTyped] || key;
    return (translations.en as any)[keyTyped] || key;
  };

  const availableClasses = useMemo(() => {
      let classes: string[] = [];
      const teacherAssignments = profile?.role === 'teacher' ? (profile as TeacherProfile).assignments : null;
      if (teacherAssignments) classes = Object.keys(teacherAssignments).sort((a, b) => a.localeCompare(b));
      else classes = settings?.classes || [];
      return classes;
  }, [settings, profile]);

  const classStreams = useMemo(() => {
    if (!className || !settings) return [];
    if (isALevel) return settings?.combinations || [];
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

  const baseSubjects = useMemo((): Subject[] => {
    if (!settings || !className) return [];
    const sName = (s: Subject) => typeof s === 'string' ? s : s.name;

    let list: Subject[] = (settings.classSettings?.[className]?.subjects || settings.subjects || []).map(s => typeof s === 'string' ? { name: s, papers: [] } : s);
    
    if (isALevel) {
        if (selectedPaper === 'Main') {
            list = list.filter(s => {
                const hasPapers = s.papers && s.papers.length > 0;
                if (!hasPapers) return true;
                if (currentCombinationData) return !currentCombinationData.core?.includes(s.name);
                return false;
            });
        } else {
            list = list.filter(s => s.papers?.some(p => p.name === selectedPaper));
        }
        
        if (stream !== 'all' && stream !== 'none' && currentCombinationData) {
            const relevant = new Set([...(currentCombinationData.core || []), ...(currentCombinationData.nonCore || [])]);
            list = list.filter(s => relevant.has(s.name));
        }
    }

    if (profile?.role === 'teacher') {
        const classAss = (profile as TeacherProfile).assignments?.[className];
        if (classAss) {
            const allowed = new Set<string>();
            if (stream === 'all') {
                Object.values(classAss).forEach(subs => subs.forEach(s => allowed.add(s)));
            } else {
                const streamKey = stream === 'none' ? '_general' : stream;
                (classAss[streamKey] || []).forEach(s => allowed.add(s));
                if (streamKey !== '_general') {
                    (classAss['_general'] || []).forEach(s => allowed.add(s));
                }
            }
            list = list.filter(s => allowed.has(sName(s)));
        } else list = [];
    }
    return list;
  }, [className, stream, settings, isALevel, selectedPaper, profile, currentCombinationData]);

  const filteredStudents = useMemo(() => {
    if (!allStudents || !year || !className || !subject) return [];
    const sName = typeof subject === 'string' ? subject : subject.name;
    const sanitizedSub = sName.replace(/[.#$\[\]\/]/g, '_');
    
    const base = allStudents.filter(s => 
      String(s.year) === year && 
      s.class === className && 
      (stream === 'all' || s.stream === stream || (stream === 'none' && !s.stream)) &&
      (s.assignedSubjects?.[sanitizedSub] ?? true)
    );

    const sorted = base.sort((a, b) => {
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

        const getRank = (g: any) => sortOrder === 'femaleFirst' ? (g==='Female'?1:g==='Male'?2:3) : (g==='Male'?1:g==='Female'?2:3);
        const rA = getRank(a.gender), rB = getRank(b.gender);
        return rA !== rB ? rA - rB : a.name.localeCompare(b.name);
    });

    if (!searchTerm.trim()) return sorted;
    return sorted.filter(s => s.name.toLowerCase().includes(searchTerm.trim().toLowerCase()));
  }, [allStudents, year, className, stream, sortOrder, searchTerm, subject]);

  const activeSubjectProgress = useMemo(() => {
    if (!subject || filteredStudents.length === 0) return 0;
    const sName = typeof subject === 'string' ? subject : subject.name;
    const paperName = isALevel && selectedPaper !== 'Main' ? selectedPaper : '';
    
    let filledCount = 0;
    filteredStudents.forEach(s => {
        const localMark = marks[s.id]?.score;
        if (localMark !== undefined && localMark.trim() !== '') {
            filledCount++;
        } else if (localMark === undefined) {
            const existing = allResults?.find(r => 
                r.studentId === s.id && 
                r.subject === sName && 
                (r.paper || '') === (paperName || '') && 
                r.examType === examType && 
                r.year === Number(year) &&
                r.class === className
            );
            if (existing && existing.score && existing.score.trim() !== '') {
                filledCount++;
            }
        }
    });
    
    const percentage = (filledCount / filteredStudents.length) * 100;
    return Math.min(100, percentage);
  }, [subject, filteredStudents, marks, allResults, year, examType, isALevel, selectedPaper, className]);

  const availableYears = useMemo(() => {
    if (!settings) return [];
    return (settings.activeYears && settings.activeYears.length > 0) ? settings.activeYears.map(String).sort((a,b) => Number(b) - Number(a)) : settings.years?.map(String).sort((a,b) => Number(b) - Number(a)) || [];
  }, [settings]);

  const isYearLocked = availableYears.length === 1;
  useEffect(() => { if (isYearLocked) setYear(availableYears[0]); }, [isYearLocked, availableYears]);

  const resultsBySubjectMap = useMemo(() => {
    const map = new Map<string, { studentIds: Set<string> }>();
    if (!allResults || !year || !examType || !className) return map;
    allResults.filter(r => r.year === Number(year) && r.examType === examType && r.class === className && (stream === 'all' || r.stream === stream || (stream === 'none' && !r.stream))).forEach(r => {
      const key = `${r.subject}|${r.paper || ''}`;
      if (!map.has(key)) map.set(key, { studentIds: new Set() });
      if (r.score && r.score.trim() !== '') map.get(key)!.studentIds.add(r.studentId);
    });
    return map;
  }, [allResults, year, className, stream, examType]);

  const subjectStatuses = useMemo(() => {
    if (!settings || !className || !year || !examType || !allStudents) return { filled: [], pending: [] };
    const filled: SubjectStatus[] = [];
    const pending: SubjectStatus[] = [];
    
    baseSubjects.forEach((sub) => {
      const sName = typeof sub === 'string' ? sub : sub.name;
      const sanitizedSub = sName.replace(/[.#$\[\]\/]/g, '_');
      
      const takingStudents = allStudents.filter(s => 
        String(s.year) === year && 
        s.class === className && 
        (stream === 'all' || s.stream === stream || (stream === 'none' && !s.stream)) && 
        (s.assignedSubjects?.[sanitizedSub] ?? true)
      );
      
      if (takingStudents.length === 0) return;

      const paperName = isALevel && selectedPaper !== 'Main' ? selectedPaper : '';
      const entry = resultsBySubjectMap.get(`${sName}|${paperName}`);
      let count = entry ? entry.studentIds.size : 0;
      
      const percentage = Math.min(100, (count / takingStudents.length) * 100);
      const isCompleted = count >= takingStudents.length;
      const isCore = isALevel && currentCombinationData ? (currentCombinationData.core || []).includes(sName) : false;
      const status: SubjectStatus = { subject: sub, displayName: sName, isCompleted, statusText: '', percentage, isCore };
      if (count > 0) filled.push(status); else pending.push(status);
    });
    return { filled, pending };
  }, [settings, allStudents, year, className, examType, selectedPaper, isALevel, baseSubjects, resultsBySubjectMap, currentCombinationData, stream]);

  const handleScoreChange = (studentId: string, score: string) => {
    const numScore = parseFloat(score);
    if (isALevel && selectedPaper === 'Practical' && !isNaN(numScore) && numScore > 50) {
        toast({ variant: 'destructive', title: t('error'), description: t('invalidPracticalScore') });
        return; 
    }
    if (!isNaN(numScore) && numScore > 100) {
        toast({ variant: 'destructive', title: t('error'), description: t('invalidScoreGeneral') });
        return;
    }
    const gradingScheme = settings?.classSettings?.[className]?.gradingScheme || settings?.gradingScheme || [];
    const grade = calculateGrade(score, gradingScheme);
    setMarks(prev => ({ ...prev, [studentId]: { score, grade } }));
  };

  const handleSaveResults = async () => {
    if (!database || !profile?.schoolId || !subject) return;
    setIsSaving(true);
    const updates: { [key: string]: any } = {};
    const timestamp = serverTimestamp();
    const sName = typeof subject === 'string' ? subject : subject.name;
    const paperName = isALevel && selectedPaper !== 'Main' ? selectedPaper : '';
    
    let hasInvalid = false;
    let invalidMsg = '';

    Object.entries(marks).forEach(([studentId, m]) => {
        if (m.score.trim() === '') return;
        const numScore = parseFloat(m.score);
        if (isALevel && selectedPaper === 'Practical' && !isNaN(numScore) && numScore > 50) { hasInvalid = true; invalidMsg = t('invalidPracticalScore'); return; }
        if (!isNaN(numScore) && numScore > 100) { hasInvalid = true; invalidMsg = t('invalidScoreGeneral'); return; }

        const student = allStudents?.find(s => s.id === studentId);
        const resultData = { studentId, studentName: student?.name || '', gender: student?.gender || '', class: className, stream: student?.stream || '', examType, year: Number(year), subject: sName, paper: paperName, score: m.score, grade: m.grade, updatedAt: timestamp };
        const existing = allResults?.find(r => r.studentId === studentId && r.subject === sName && (r.paper || '') === (paperName || '') && r.examType === examType && r.year === Number(year) && r.class === className);
        if (existing?.id) updates[`/schools/${profile.schoolId}/results/${existing.id}`] = { ...existing, ...resultData };
        else { const key = push(child(ref(database), `schools/${profile.schoolId}/results`)).key; if (key) updates[`/schools/${profile.schoolId}/results/${key}`] = { ...resultData, createdAt: timestamp }; }
    });

    if (hasInvalid) { toast({ variant: 'destructive', title: t('error'), description: invalidMsg }); setIsSaving(false); return; }

    try { await update(ref(database), updates); toast({ title: t('success') }); setMarks({}); setSubject(null); }
    catch (err) { toast({ variant: 'destructive', title: t('error') }); } finally { setIsSaving(false); }
  };

  const handleSelectSubject = (s: Subject) => {
    setSubject(s);
    setMarks({});
    setSearchTerm('');
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number, studentId: string) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        const nextInput = document.getElementById(`score-input-${index + 1}`);
        if (nextInput) (nextInput as HTMLInputElement).focus();
    }
  };

  const handleBulkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !database || !profile?.schoolId || !allStudents || !year || !className || !examType) return;
    
    setIsBulkUploading(true);
    const reader = new FileReader();
    reader.onload = (evt) => {
        try {
            const bstr = evt.target?.result;
            const wb = XLSX.read(bstr, { type: 'binary' });
            const ws = wb.Sheets[wb.SheetNames[0]];
            const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
            
            if (data.length < 2) { setIsBulkUploading(false); return; }
            
            const headers = (data[0] || []).map(h => String(h).trim().toLowerCase());
            const studentListForClass = allStudents.filter(s => String(s.year) === year && s.class === className);
            
            // Strategic Keywords to IGNORE
            const ignoreKeywords = ['average', 'wastani', 'total', 'jumla', 'points', 'pnts', 'division', 'div', 'grade', 'grd', 'rank', 'pos'];

            const subjectIndices: Record<string, number> = {};
            baseSubjects.forEach(s => {
                const sName = typeof s === 'string' ? s : s.name;
                const normalizedSName = sName.toLowerCase();
                const idx = headers.findIndex(h => h === normalizedSName);
                // Ensure we don't pick up common metrics even if named like a subject
                if (idx !== -1 && !ignoreKeywords.some(kw => normalizedSName.includes(kw))) {
                    subjectIndices[sName] = idx;
                }
            });

            const updates: Record<string, any> = {};
            const timestamp = serverTimestamp();
            const paperName = isALevel && selectedPaper !== 'Main' ? selectedPaper : '';
            const gradingScheme = settings?.classSettings?.[className]?.gradingScheme || settings?.gradingScheme || [];
            
            let matchCount = 0;
            let resultCount = 0;
            let invalidCount = 0;
            let identicalCount = 0;

            for (let i = 1; i < data.length; i++) {
                const row = data[i];
                const rawName = String(row[0] || '').trim().toLowerCase();
                if (!rawName) continue;

                const student = studentListForClass.find(s => s.name.toLowerCase().trim() === rawName);
                if (student) {
                    matchCount++;
                    Object.entries(subjectIndices).forEach(([sName, colIdx]) => {
                        const rawScore = String(row[colIdx] ?? '').trim();
                        if (rawScore !== '') {
                            const numScore = parseFloat(rawScore);
                            const isAboveMaxPractical = isALevel && paperName === 'Practical' && !isNaN(numScore) && numScore > 50;
                            const isAboveMaxGeneral = !isNaN(numScore) && numScore > 100;

                            if (isAboveMaxPractical || isAboveMaxGeneral) { invalidCount++; return; }

                            // DELTA CHECK: Compare with existing results
                            const existing = allResults?.find(r => 
                                r.studentId === student.id && 
                                r.subject === sName && 
                                (r.paper || '') === (paperName || '') && 
                                r.examType === examType && 
                                r.year === Number(year) &&
                                r.class === className
                            );

                            if (existing && existing.score === rawScore) {
                                identicalCount++;
                                return; // Skip if exactly the same
                            }

                            const grade = calculateGrade(rawScore, gradingScheme);
                            const resultData = { studentId: student.id, studentName: student.name, gender: student.gender || '', class: className, stream: student.stream || '', examType, year: Number(year), subject: sName, paper: paperName, score: rawScore, grade, updatedAt: timestamp };
                            
                            if (existing?.id) {
                                updates[`/schools/${profile.schoolId}/results/${existing.id}`] = { ...existing, ...resultData };
                            } else {
                                const key = push(child(ref(database), `schools/${profile.schoolId}/results`)).key;
                                if (key) updates[`/schools/${profile.schoolId}/results/${key}`] = { ...resultData, createdAt: timestamp };
                            }
                            resultCount++;
                        }
                    });
                }
            }
            
            if (Object.keys(updates).length > 0) {
                update(ref(database), updates).then(() => {
                    let desc = `Updated ${resultCount} marks. ${identicalCount} matched current records.`;
                    if (invalidCount > 0) desc += ` ${invalidCount} invalid scores ignored.`;
                    toast({ title: t('uploadComplete'), description: desc, variant: 'success' });
                    setSubject(null);
                }).catch(e => toast({ variant: 'destructive', title: t('error'), description: 'Failed to save results.' }));
            } else {
                if (identicalCount > 0) {
                    toast({ title: 'Kila kitu kipo sawa', description: t('everythingSynced'), variant: 'default' });
                } else {
                    toast({ variant: 'destructive', title: 'No Data Found', description: 'Hakuna majina au masomo yaliyolingana kwenye file hili.' });
                }
            }
        } catch (err) { toast({ variant: 'destructive', title: 'Error', description: 'Failed to process Excel file.' }); } finally { setIsBulkUploading(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
    };
    reader.readAsBinaryString(file);
  };

  const handleClearAllMarks = () => { setMarks({}); toast({ title: 'Alama zimesafishwa.' }); };

  const handleDeleteSubjectResults = async () => {
    if (!database || !profile?.schoolId || !subject || !allResults) return;
    setIsSaving(true);
    const sName = typeof subject === 'string' ? subject : subject.name;
    const paperName = isALevel && selectedPaper !== 'Main' ? selectedPaper : '';
    const updates: Record<string, null> = {};
    const relevant = allResults.filter(r => r.subject === sName && (r.paper || '') === (paperName || '') && r.examType === examType && r.year === Number(year) && r.class === className);
    relevant.forEach(r => { updates[`/schools/${profile.schoolId}/results/${r.id}`] = null; });
    try { await update(ref(database), updates); toast({ title: 'Matokeo Yamefutwa', variant: 'destructive' }); setMarks({}); setSubject(null); }
    catch (e) { toast({ variant: 'destructive', title: 'Error' }); } finally { setIsSaving(false); }
  };

  if (isEditingAssignments && profile && profile.role === 'teacher' && settings) {
    return (
        <div className="animate-in fade-in duration-500">
            <EditAssignmentsView profile={profile as TeacherProfile} settings={settings} onClose={() => setIsEditingAssignments(false)} t={t} />
        </div>
    );
  }

  return (
    <div className="necta-results-container min-w-0">
        <h2 className="necta-header text-lg sm:text-xl">{t('resultEntryPanel')}</h2>
        <p className="text-center text-xs mt-2 mb-6">{t('resultEntryDesc')}</p>
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Select value={year} onValueChange={v => { setYear(v); setSubject(null); }} disabled={isYearLocked}><SelectTrigger className="necta-input"><SelectValue placeholder={t('selectYear')} /></SelectTrigger><SelectContent>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent></Select>
                <Select value={className} onValueChange={v => { setClassName(v); setSubject(null); }} disabled={!year}><SelectTrigger className="necta-input"><SelectValue placeholder={t('selectClass')} /></SelectTrigger><SelectContent>{availableClasses.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
                <Select value={stream} onValueChange={v => { setStream(v); setSubject(null); }} disabled={!className}><SelectTrigger className="necta-input"><SelectValue placeholder={t('selectStream')} /></SelectTrigger><SelectContent><SelectItem value="all">{t('allStreams')}</SelectItem>{!isALevel && <SelectItem value="none">{t('noStream')}</SelectItem>}{classStreams?.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
                <Select value={examType} onValueChange={v => { setExamType(v); setSubject(null); }} disabled={!className}><SelectTrigger className="necta-input"><SelectValue placeholder={t('selectExam')} /></SelectTrigger><SelectContent>{availableExams.map(et => <SelectItem key={et} value={et}>{et}</SelectItem>)}</SelectContent></Select>
            </div>

            {year && className && examType && (
                <div className="space-y-6 animate-in fade-in duration-500">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <h3 className="font-black text-sm uppercase text-slate-500 tracking-widest">{t('overallProgress')}</h3>
                        {profile?.role === 'teacher' && <Button variant="outline" size="sm" onClick={() => setIsEditingAssignments(true)} className="h-9 px-6 rounded-xl border-2 border-primary/20 text-primary font-black uppercase text-[10px] tracking-widest shadow-sm hover:bg-primary/5 transition-all"><BookCheck className="mr-2 h-4 w-4" /> {t('editAssignments')}</Button>}
                    </div>

                    {!hideEditForTeacher && (
                        <Card className="border-dashed border-primary bg-primary/5 p-4 rounded-[2rem] shadow-sm no-print">
                            <div className="flex flex-col gap-4">
                                <Accordion type="single" collapsible className="w-full">
                                    <AccordionItem value="instructions" className="border-none">
                                        <AccordionTrigger className="hover:no-underline py-0"><div className="flex items-center gap-2 text-primary font-black uppercase text-xs md:text-sm"><Info className="h-5 w-5" /> {t('uploadInstructions')}</div></AccordionTrigger>
                                        <AccordionContent className="pt-4 space-y-2 text-sm text-blue-900 font-medium leading-relaxed"><p>{t('resStep1')}</p><p>{t('resStep2')}</p><p>{t('resStep3')}</p><p>{t('resStep4')}</p><p className="font-black text-red-700 pt-2 border-t border-red-200 mt-2">{t('resStep5')}</p></AccordionContent>
                                    </AccordionItem>
                                </Accordion>
                                <div className="flex items-center gap-4">
                                    <input type="file" ref={fileInputRef} accept=".xlsx, .xls, .csv" className="hidden" onChange={handleBulkUpload} disabled={isBulkUploading} />
                                    <Button variant="outline" className="w-full border-dashed border-primary/40 font-bold h-12 rounded-xl bg-white shadow-lg" onClick={() => fileInputRef.current?.click()} disabled={isBulkUploading}>{isBulkUploading ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <Upload className="h-4 w-4 mr-2" />} {t('uploadScoreSheet')}</Button>
                                </div>
                            </div>
                        </Card>
                    )}

                    {isALevel && <div className="max-w-md mx-auto"><Label className="text-[10px] font-black uppercase text-indigo-600 mb-1 block">{t('selectPaper')}</Label><Select value={selectedPaper} onValueChange={v => { setSelectedPaper(v); setSubject(null); }}><SelectTrigger className="necta-input h-11"><SelectValue /></SelectTrigger><SelectContent>{paperTypes.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent></Select></div>}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2"><h3 className="necta-header text-base mb-2">{t('filledSubjects')}</h3>{subjectStatuses.filled.length > 0 ? <Table className="necta-table">{TableContent(subjectStatuses.filled, handleSelectSubject, t, hideEditForTeacher, isALevel)}</Table> : <div className="text-center py-10 border border-dashed rounded-lg text-muted-foreground">{t('noFilledSubjects')}</div>}</div>
                        <div className="space-y-2"><h3 className="necta-header text-base mb-2">{t('pendingSubjects')}</h3>{subjectStatuses.pending.length > 0 ? <Table className="necta-table">{TableContent(subjectStatuses.pending, handleSelectSubject, t, hideEditForTeacher, isALevel)}</Table> : <div className="text-center py-10 border border-dashed rounded-lg text-muted-foreground">{t('allSubjectsFilled')}</div>}</div>
                    </div>
                </div>
            )}

            {subject && !hideEditForTeacher && (
                <div className="mt-8 pt-8 border-t-4 border-double border-primary/20 animate-in slide-in-from-bottom-4 duration-500">
                    <div className="flex flex-col lg:flex-row justify-between items-center mb-6 gap-6 bg-primary/5 p-6 rounded-2xl border border-primary/10">
                        <div className="flex items-center gap-4"><ProgressRing percentage={activeSubjectProgress} size={60} strokeWidth={6} /><div><h3 className="font-black text-xl text-primary uppercase">{typeof subject === 'string' ? subject : subject.name}</h3><p className="text-[10px] font-bold text-muted-foreground uppercase">{t('overallProgress')}</p></div></div>
                        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                            <Select value={sortOrder} onValueChange={setSortOrder}><SelectTrigger className="necta-input h-11 w-full sm:w-48 bg-white"><ListFilter className="mr-2 h-4 w-4 opacity-50" /><SelectValue placeholder={t('sortBy')} /></SelectTrigger><SelectContent><SelectItem value="alpha">{t('alphabetical')}</SelectItem><SelectItem value="examNumber">{t('sortByExamNumber')}</SelectItem><SelectItem value="femaleFirst">{t('femaleFirst')}</SelectItem><SelectItem value="maleFirst">{t('maleFirst')}</SelectItem></SelectContent></Select>
                            <div className="relative flex-1 lg:w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/><Input placeholder={t('searchByNamePlaceholder')} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 h-11 necta-input bg-white w-full"/></div>
                            <div className="flex gap-2 w-full lg:w-auto">
                                <AlertDialog><AlertDialogTrigger asChild><Button variant="destructive" className="h-11 rounded-xl shadow-lg border-2 border-red-200 px-4 shrink-0"><Trash2 className="h-5 w-5" /></Button></AlertDialogTrigger><AlertDialogContent className="rounded-[2rem]"><AlertDialogHeader><AlertDialogTitle className="font-black uppercase">{t('deleteAllResults')}</AlertDialogTitle><AlertDialogDescription dangerouslySetInnerHTML={{ __html: t('confirmDeleteAllResults').replace('{subject}', typeof subject === 'string' ? subject : subject.name) }} /></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel className="rounded-full font-bold">{t('cancel')}</AlertDialogCancel><AlertDialogAction onClick={handleDeleteSubjectResults} className="bg-destructive hover:bg-destructive/90 rounded-full font-bold">{t('delete')}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
                                <Button onClick={handleSaveResults} disabled={isSaving || Object.keys(marks).length === 0} className="necta-button h-11 px-8 flex-1 shadow-lg font-black uppercase">{isSaving ? <Loader2 className="animate-spin h-4 w-4 mr-2"/> : <Save className="h-4 w-4 mr-2"/>}{t('saveChanges').replace('{subject}', '')}</Button>
                            </div>
                        </div>
                    </div>
                    <div className="border rounded-xl overflow-hidden shadow-sm">
                        <Table className="necta-table mt-0">
                            <TableHeader><TableRow className="bg-primary/5"><TableHead className="w-[50px] font-black">#</TableHead><TableHead className="font-black text-left">{t('studentName').toUpperCase()}</TableHead><TableHead className="w-[120px] font-black text-center">{t('score').toUpperCase()}</TableHead><TableHead className="w-[80px] text-center font-black">{t('grade').toUpperCase()}</TableHead><TableHead className="w-[100px] text-center font-black">{t('status').toUpperCase()}</TableHead></TableRow></TableHeader>
                            <TableBody>{filteredStudents.map((s, i) => { 
                                const ex = allResults?.find(r => r.studentId === s.id && r.subject === (typeof subject === 'string' ? subject : subject.name) && (r.paper || '') === (isALevel && selectedPaper !== 'Main' ? selectedPaper : '') && r.examType === examType && r.year === Number(year) && r.class === className); 
                                const cur = marks[s.id]?.score ?? ex?.score ?? ''; 
                                const grd = marks[s.id]?.grade ?? ex?.grade ?? ''; 
                                const isFilled = cur.trim() !== '';
                                const isInvalidPractical = isALevel && selectedPaper === 'Practical' && parseFloat(cur) > 50;
                                const isInvalidGeneral = !isInvalidPractical && parseFloat(cur) > 100;
                                return (
                                    <TableRow key={s.id} className={cn(isFilled ? "bg-green-50/30" : "", (isInvalidPractical || isInvalidGeneral) ? "bg-red-50" : "")}>
                                        <TableCell className="font-bold opacity-30">{i + 1}</TableCell>
                                        <TableCell className="text-left"><div className="flex flex-col"><span className={cn("font-bold uppercase text-xs", isFilled ? "text-slate-900" : "text-slate-500")}>{s.name}</span>{sortOrder === 'examNumber' && <span className="text-[10px] font-mono font-black text-primary mt-0.5">{s.examId || '-'}</span>}</div></TableCell>
                                        <TableCell><Input id={`score-input-${i}`} value={cur} onChange={e => handleScoreChange(s.id, e.target.value)} onKeyDown={(e) => handleKeyDown(e, i, s.id)} placeholder="--" className={cn("necta-input h-10 text-center font-black text-lg bg-white", (isInvalidPractical || isInvalidGeneral) ? "border-red-500 text-red-600 focus:ring-red-500" : "")} inputMode="decimal"/></TableCell>
                                        <TableCell className="text-center"><Badge variant={grd === 'F' ? 'destructive' : 'default'} className="h-7 min-w-8 justify-center">{grd}</Badge></TableCell>
                                        <TableCell className="text-center">{isInvalidPractical ? <Badge variant="destructive" className="text-[7px] font-black h-5 uppercase">INVALID ({'>'}50)</Badge> : isInvalidGeneral ? <Badge variant="destructive" className="text-[7px] font-black h-5 uppercase">INVALID ({'>'}100)</Badge> : isFilled ? <Badge variant="success" className="bg-green-600 text-white text-[10px] font-black h-6"><CheckCircle2 className="h-3 w-3 mr-1" /> {t('filledStatus')}</Badge> : <Badge variant="secondary" className="text-[10px] font-black h-6">{t('pendingStatus')}</Badge>}</TableCell>
                                    </TableRow>
                                ); 
                            })}</TableBody>
                        </Table>
                    </div>
                </div>
            )}
        </div>
    </div>
  );
}
