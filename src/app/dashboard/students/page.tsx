'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useDatabase, useList, useObject, useUserProfile } from '@/firebase';
import { ref, update, push, serverTimestamp } from 'firebase/database';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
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
import { Loader2, Edit, Trash2, Printer, KeySquare, ClipboardCopy, User, List, FileText, AlertTriangle, UserX, Phone, UserMinus, FileDown, Check, Contact, ChevronDown } from 'lucide-react';
import type { SchoolSettings, Student, AuditLog, StudentResult } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import { EditStudentDialog } from './components/edit-student-dialog';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ModernStudentIdCard } from '@/components/modern-student-id-card';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';


const translations = {
  sw: {
    studentDetails: 'Taarifa za Mwanafunzi',
    filterByYear: 'Chuja kwa Mwaka',
    allYears: 'Miaka Yote',
    filterByClass: 'Chuja kwa Darasa',
    allClasses: 'Madarasa Yote',
    filterByStream: 'Chuja kwa Mkondo',
    allStreams: 'Mikondo Yote',
    noStream: 'Haina Mkondo',
    sortBy: 'Panga kwa...',
    alphabetical: 'Alfabeti (A-Z)',
    femaleFirst: 'Wasichana Kwanza',
    maleFirst: 'Wavulana Kwanza',
    searchByName: 'Tafuta kwa jina...',
    list: 'Orodha',
    details: 'Taarifa',
    studentListDesc: 'Orodha ya wanafunzi, jinsia na namba za simu.',
    copyNames: 'Nakili Majina',
    printList: 'Chapisha Orodha',
    studentList: 'Orodha ya Wanafunzi',
    year: 'Mwaka',
    class: 'Darasa',
    stream: 'Mkondo',
    studentNameHeader: 'Jina la Mwanafunzi',
    genderHeader: 'Jinsia',
    noStudentFound: 'Hakuna mwanafunzi anayeitwa "{searchTerm}".',
    genderNotSet: 'Haijachaguliwa',
    maleShort: 'ME',
    femaleShort: 'KE',
    studentDetailsDesc: 'Dhibiti taarifa za wanafunzi, tengeneza namba za mitihani, na chapisha.',
    generateExamNumbers: 'Tengeneza Namba',
    printDetails: 'Chapisha Taarifa',
    studentDetailsPrintHeader: 'Taarifa za Wanafunzi (Namba za Mitihani na Namba Siri)',
    examNumberHeader: 'Namba ya Mtihani',
    serialNumberHeader: 'Namba Siri',
    actionsHeader: 'Vitendo',
    notApplicable: 'N/A',
    confirmDeleteTitle: 'Una uhakika unataka kufuta?',
    confirmDeleteDesc: 'Kitendo hiki hakiwezi kutenduliwa. Hii itafuta kabisa taarifa za <b>{studentName}</b>.',
    cancel: 'Ghairi',
    delete: 'Futa',
    success: 'Imefanikiwa',
    studentDeleted: 'Mwanafunzi amefutwa.',
    error: 'Hitilafu',
    deleteFailed: 'Imeshindikana kufuta mwanafunzi.',
    examAndSerialNumbersGenerated: 'Namba za mitihani na Namba Siri zimetolewa kwa usahihi.',
    generationFailed: 'Imeshindikana kutengeneza namba za mitihani.',
    nothingToCopy: 'Hakuna mwanafunzi wa kunakili',
    listIsEmpty: 'Orodha ya sasa haina kitu.',
    copied: 'Yamenakiliwa!',
    namesCopied: 'Majina ya wanafunzi {count} yamenakiliwa.',
    copyFailed: 'Imeshindikana kunakili',
    copyFailedDesc: 'Imeshindikana kunakili majina.',
    genderUpdated: 'Jinsia imebadilishwa',
    genderNow: '{studentName} sasa ni {gender}.',
    genderUpdateFailed: 'Imeshindikana kubadili jinsia.',
    editStudent: 'Hariri Taarifa za Mwanafunzi',
    studentName: 'Jina la Mwanafunzi',
    parentPhoneNumber: 'Namba ya Simu ya Mzazi',
    gender: 'Jinsia',
    selectGender: 'Chagua Jinsia',
    male: 'Mwanaume',
    female: 'Mwanamke',
    nameTooShort: 'Jina ni fupi mno.',
    studentInfoUpdated: 'Taarifa za mwanafunzi zimesasishwa.',
    studentUpdateFailed: 'Imeshindikana kusasisha taarifa za mwanafunzi.',
    saveChanges: 'Hifadhi Mabadiliko',
    duplicateWarningTitle: 'Wanafunzi Wanaojirudia Wamegunduliwa',
    duplicateWarningDesc: 'Tafadhali kagua na ufute nakala zisizohitajika ili kuhakikisha usahihi wa data.',
    studentIdHeader: 'ID ya Mwanafunzi',
    deleteDuplicate: 'Futa Nakala',
    kept: 'Imebaki',
    filterByCombination: 'Chuja kwa Combination',
    allCombinations: 'Combination Zote',
    deleteAllFiltered: 'Futa Orodha Hii',
    confirmDeleteAllFiltered: 'Je, una uhakika unataka kufuta wanafunzi wote <b>{count}</b> walio kwenye orodha hii? Kitendo hiki hakiwezi kutenguliwa.',
    downloadPdf: 'Pakua PDF',
    exportExcel: 'Excel (XLSX)',
  },
  en: {
    studentDetails: 'Student Details',
    filterByYear: 'Filter by Year',
    allYears: 'All Years',
    filterByClass: 'Filter by Class',
    allClasses: 'All Classes',
    filterByStream: 'Filter by Stream',
    allStreams: 'All Streams',
    noStream: 'No Stream',
    sortBy: 'Sort by...',
    alphabetical: 'Alphabetical (A-Z)',
    femaleFirst: 'Female First',
    maleFirst: 'Male First',
    searchByName: 'Search by name...',
    list: 'List',
    details: 'Details',
    studentListDesc: 'List of students, their gender and phone numbers.',
    copyNames: 'Copy Names',
    printList: 'Print List',
    studentList: 'Student List',
    year: 'Year',
    class: 'Class',
    stream: 'Stream',
    studentNameHeader: 'Student Name',
    genderHeader: 'Gender',
    noStudentFound: 'No student found.',
    genderNotSet: 'Not Set',
    maleShort: 'M',
    femaleShort: 'F',
    studentDetailsDesc: 'Manage student information, generate exam numbers, and print.',
    generateExamNumbers: 'Generate Numbers',
    printDetails: 'Print Details',
    studentDetailsPrintHeader: 'Student Details (Exam Numbers and Serial Numbers)',
    examNumberHeader: 'Exam Number',
    serialNumberHeader: 'Serial Number',
    actionsHeader: 'Actions',
    notApplicable: 'N/A',
    confirmDeleteTitle: 'Are you sure you want to delete?',
    confirmDeleteDesc: 'This action cannot be undone. This will permanently delete the data for <b>{studentName}</b>.',
    cancel: 'Cancel',
    delete: 'Delete',
    success: 'Success',
    studentDeleted: 'Student deleted successfully.',
    error: 'Error',
    deleteFailed: 'Failed to delete student.',
    examAndSerialNumbersGenerated: 'Exam and Serial numbers generated correctly.',
    generationFailed: 'Failed to generate exam numbers.',
    nothingToCopy: 'No students to copy',
    listIsEmpty: 'The current list is empty.',
    copied: 'Copied!',
    namesCopied: '{count} student names have been copied.',
    copyFailed: 'Copy Failed',
    copyFailedDesc: 'Could not copy names.',
    genderUpdated: 'Gender Updated',
    genderNow: '{studentName} is now {gender}.',
    genderUpdateFailed: 'Failed to update gender.',
    editStudent: 'Edit Student Information',
    studentName: 'Student Name',
    parentPhoneNumber: "Parent's Phone Number",
    gender: 'Gender',
    selectGender: 'Select Gender',
    male: 'Male',
    female: 'Female',
    nameTooShort: 'Name is too short.',
    studentInfoUpdated: "Student's information updated.",
    studentUpdateFailed: "Failed to update student's information.",
    saveChanges: 'Save Changes',
    duplicateWarningTitle: 'Duplicate Students Detected',
    duplicateWarningDesc: 'Please review and delete unnecessary copies to ensure data integrity.',
    studentIdHeader: 'Student ID',
    deleteDuplicate: 'Delete Copy',
    kept: 'Kept',
    filterByCombination: 'Filter by Combination',
    allCombinations: 'All Combinations',
    deleteAllFiltered: 'Delete All Listed',
    confirmDeleteAllFiltered: 'Are you sure you want to delete all <b>{count}</b> students in this filtered list? This action cannot be undone.',
    downloadPdf: 'Download PDF',
    exportExcel: 'Excel (XLSX)',
  }
};


export default function StudentsPage() {
  const database = useDatabase();
  const { user, profile, loading: profileLoading } = useUserProfile();

  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedClass, setSelectedClass] = useState('all');
  const [selectedStream, setSelectedStream] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState('alpha');

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [idCardStudent, setIdCardStudent] = useState<Student | null>(null);
  const [expandedActionStudentId, setExpandedActionStudentId] = useState<string | null>(null);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const settingsRef = useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null),
    [database, profile]
  );
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);

  const studentsQuery = useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/students`) : null),
    [database, profile]
  );
  const { data: students, loading: studentsLoading } = useList<Student>(studentsQuery);

  const resultsQuery = useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/results`) : null),
    [database, profile]
  );
  const { data: allResults, loading: resultsLoading } = useList<StudentResult>(resultsQuery);

  const loading = profileLoading || settingsLoading || studentsLoading || resultsLoading;
  
  const isMbeziNative = user?.email === 'mbezi@gmail.com' || user?.email === 'mbez@gmail.com';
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
    if (lang === 'sw' && translations.sw[keyTyped]) {
        return translations.sw[keyTyped];
    }
    return (translations.en as any)[key] || key;
  };

  const logDeletion = async (action: string, details: string) => {
    if (!database || !profile) return;
    const auditRef = ref(database, 'auditLogs');
    const log: Omit<AuditLog, 'id'> = {
        userName: profile.name,
        userEmail: profile.email,
        userPhone: profile.phone || 'N/A',
        userRole: profile.role || 'teacher',
        schoolName: profile.schoolName,
        schoolId: profile.schoolId,
        action,
        details,
        timestamp: Date.now()
    };
    await push(auditRef, log);
  };

  const filteredClasses = useMemo(() => {
      return settings?.classes || [];
  }, [settings, level]);

  const duplicateGroups = useMemo(() => {
    if (!students) return [];
    const groups: { [key: string]: Student[] } = {};
    students.forEach(student => {
      const key = `${student.name.trim().toLowerCase()}|${student.class}|${student.year}|${student.stream || 'none'}`;
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(student);
    });
    return Object.values(groups).filter(group => group.length > 1);
  }, [students]);

  const sortedStudents = useMemo(() => {
    if (!students) return [];

    const studentsCopy = [...students];

    const getGenderSortValue = (gender: Student['gender'], order: 'femaleFirst' | 'maleFirst') => {
        if (order === 'femaleFirst') {
            if (gender === 'Female') return 1;
            if (gender === 'Male') return 2;
            return 3;
        } else { // maleFirst
            if (gender === 'Male') return 1;
            if (gender === 'Female') return 2;
            return 3;
        }
    }

    studentsCopy.sort((a, b) => {
        if (sortOrder === 'alpha') {
            return a.name.localeCompare(b.name);
        }

        if (sortOrder === 'femaleFirst' || sortOrder === 'maleFirst') {
            const genderSortA = getGenderSortValue(a.gender, sortOrder as 'femaleFirst' | 'maleFirst');
            const genderSortB = getGenderSortValue(b.gender, sortOrder as 'femaleFirst' | 'maleFirst');

            if (genderSortA !== genderSortB) {
                return genderSortA - genderSortB;
            }
        }
        
        return a.name.localeCompare(b.name);
    });

    return studentsCopy;
  }, [students, sortOrder]);

  const filteredStudents = useMemo(() => {
    if (!sortedStudents) return [];

    // Identify student IDs who belong to the selected context historically (via results)
    const historicalStudentIds = new Set<string>();
    if (allResults && selectedYear !== 'all') {
        allResults.forEach(r => {
            if (String(r.year) === selectedYear) {
                const classMatch = selectedClass === 'all' || r.class === selectedClass;
                const streamMatch = selectedStream === 'all' || (isALevel ? r.stream === selectedStream : (selectedStream === 'none' ? !r.stream : r.stream === selectedStream));
                if (classMatch && streamMatch) {
                    historicalStudentIds.add(r.studentId);
                }
            }
        });
    }

    return sortedStudents.filter(student => {
      const isCurrentlyInContext = (selectedYear === 'all' || String(student.year) === selectedYear) &&
                                   (selectedClass === 'all' || student.class === selectedClass) &&
                                   (selectedStream === 'all' || (isALevel ? student.stream === selectedStream : (selectedStream === 'none' ? !student.stream : student.stream === selectedStream)));
      
      const wasHistoricallyInContext = historicalStudentIds.has(student.id);
      
      const contextMatch = isCurrentlyInContext || wasHistoricallyInContext;
      const searchMatch = !searchTerm || student.name.toLowerCase().includes(searchTerm.toLowerCase());
      
      return contextMatch && searchMatch;
    });
  }, [sortedStudents, selectedYear, selectedClass, selectedStream, searchTerm, isALevel, allResults]);

  const classStreams = useMemo(() => {
    if (isALevel) return settings?.combinations || [];
    if (!selectedClass || selectedClass === 'all' || !settings) return settings?.streams || [];
    const classSettings = settings.classSettings?.[selectedClass];
    return classSettings?.streams?.length ? classSettings.streams : (settings.streams || []);
  }, [selectedClass, settings, isALevel]);
  
  const sortedYears = useMemo(() => {
      return settings?.years?.map(String).sort((a, b) => Number(b) - Number(a)) || [];
  }, [settings]);

  const handleEditClick = (student: Student) => {
    setStudentToEdit(student);
    setEditDialogOpen(true);
  };

  const handleDeleteStudent = async () => {
    if (!studentToDelete || !database || !profile?.schoolId) return;

    const updates: { [key: string]: null | undefined } = {};
    updates[`/schools/${profile.schoolId}/students/${studentToDelete.id}`] = null;
    
    if (studentToDelete.examId) {
        const encodedExamId = studentToDelete.examId.replace(/\./g, ',').replace(/\//g, '_');
        updates[`/examIdIndex/${encodedExamId}`] = null;
    }
    
    if (studentToDelete.serialNumber) {
        updates[`/serialNumberIndex/${studentToDelete.serialNumber}`] = null;
    }

    try {
        await update(ref(database), updates);
        await logDeletion("DELETE_STUDENT", `Alifuta mwanafunzi: ${studentToDelete.name} wa ${studentToDelete.class}`);
        toast({ title: t('success'), description: t('studentDeleted') });
        setStudentToDelete(null);
    } catch (error) {
        toast({ variant: "destructive", title: t('error'), description: t('deleteFailed') });
    }
  };

  const handleDeleteAllFiltered = async () => {
    if (!database || !profile?.schoolId || filteredStudents.length === 0) return;
    setIsBulkDeleting(true);

    const updates: { [key: string]: null | undefined } = {};
    const count = filteredStudents.length;
    
    filteredStudents.forEach(student => {
        updates[`/schools/${profile.schoolId}/students/${student.id}`] = null;
        if (student.examId) {
            const encodedExamId = student.examId.replace(/\./g, ',').replace(/\//g, '_');
            updates[`/examIdIndex/${encodedExamId}`] = null;
        }
        if (student.serialNumber) {
            updates[`/serialNumberIndex/${student.serialNumber}`] = null;
        }
    });

    try {
        await update(ref(database), updates);
        await logDeletion("DELETE_ALL_FILTERED_STUDENTS", `Alifuta kwa mkupuo wanafunzi ${count} wa ${selectedClass} (${selectedYear})`);
        toast({ title: t('success'), description: t('studentDeleted') });
        setIsBulkDeleteOpen(false);
    } catch (error) {
        toast({ variant: "destructive", title: t('error'), description: t('deleteFailed') });
    } finally {
        setIsBulkDeleting(false);
    }
  };
  
  const handleGenerateExamIds = async () => {
    if (!database || !profile?.schoolId || !students) return;
    setIsGenerating(true);

    const updates: { [key: string]: any } = {};
    const examPrefix = settings?.examIdPrefix ?? profile.schoolId;
    let studentCounter = 1;

    for (const student of filteredStudents) {
      // 1. Logic for Exam ID (Regenerates to maintain sequence)
      if (student.examId) {
        const oldEncodedExamId = student.examId.replace(/\./g, ',').replace(/\//g, '_');
        updates[`/examIdIndex/${oldEncodedExamId}`] = null;
      }

      const studentNumber = String(studentCounter++).padStart(4, '0');
      const examId = examPrefix ? `${examPrefix}/${studentNumber}` : studentNumber;
      updates[`/schools/${profile.schoolId}/students/${student.id}/examId`] = examId;
      
      const encodedExamId = examId.replace(/\./g, ',').replace(/\//g, '_');
      updates[`/examIdIndex/${encodedExamId}`] = {
        schoolId: profile.schoolId,
        studentId: student.id,
      };

      // 2. Logic for Serial Number (Don't change if it exists!)
      if (!student.serialNumber) {
          const serialNumber = Math.random().toString(36).substring(2, 8).toUpperCase();
          updates[`/schools/${profile.schoolId}/students/${student.id}/serialNumber`] = serialNumber;
          updates[`/serialNumberIndex/${serialNumber}`] = {
            schoolId: profile.schoolId,
            studentId: student.id,
          };
      }
    }

    try {
      await update(ref(database), updates);
      toast({ title: t('success'), description: t('examAndSerialNumbersGenerated'), variant: 'success' });
    } catch (err) {
      console.error(err);
      toast({ variant: "destructive", title: t('error'), description: t('generationFailed') });
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = () => {
      window.print();
  }

  const handleDownloadPDF = async () => {
    const input = document.getElementById('student-list-content-printable');
    if (!input) return;
    setIsDownloadingPdf(true);

    try {
        const canvas = await html2canvas(input, {
            scale: 2,
            useCORS: true,
            logging: false,
        });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const imgWidth = pdfWidth - 20;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
        pdf.save(`Orodha_Wanafunzi_${selectedClass}_${selectedYear}.pdf`);
    } catch (error) {
        console.error("PDF generation failed:", error);
    } finally {
        setIsDownloadingPdf(false);
    }
  };

  const handleExportExcel = () => {
    if (!filteredStudents.length) return;
    
    const data = filteredStudents.map((s, idx) => ({
        '#': idx + 1,
        [t('studentNameHeader')]: s.name,
        [t('genderHeader')]: s.gender || '-',
        [t('parentPhoneNumber')]: s.phone || '-',
        [t('examNumberHeader')]: s.examId || '-',
        [t('serialNumberHeader')]: s.serialNumber || '-'
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Wanafunzi");
    XLSX.writeFile(workbook, `Orodha_Wanafunzi_${selectedClass}_${selectedYear}.xlsx`);
  };
  
  const handleCopyNames = () => {
    if (filteredStudents.length === 0) {
        toast({
            variant: "destructive",
            title: t('nothingToCopy'),
            description: t('listIsEmpty'),
        });
        return;
    }
    const names = filteredStudents.map(student => student.name).join('\n');
    navigator.clipboard.writeText(names).then(() => {
        toast({
            title: t('copied'),
            description: t('namesCopied').replace('{count}', String(filteredStudents.length)),
        });
    }).catch(err => {
        console.error('Failed to copy names: ', err);
        toast({
            variant: "destructive",
            title: t('copied'),
            description: t('copyFailedDesc'),
        });
    });
  };

  const handleGenderToggle = async (student: Student) => {
    if (!database || !profile?.schoolId) return;
    const newGender = student.gender === 'Male' ? 'Female' : 'Male';
    const studentRef = ref(database, `schools/${profile.schoolId}/students/${student.id}`);
    try {
      await update(studentRef, { gender: newGender });
      toast({ title: t('genderUpdated'), description: t('genderNow').replace('{studentName}', student.name).replace('{gender}', newGender) });
    } catch (error) {
      toast({ variant: "destructive", title: t('error'), description: t('genderUpdateFailed') });
    }
  };

  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
        toast({ title: t('copied'), variant: 'success', duration: 2000 });
    }).catch(() => {
        toast({ variant: 'destructive', title: 'Copy Failed' });
    });
  };


  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <div className="w-full max-w-7xl mx-auto">
        <div className="no-print flex items-center">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
            {t('studentDetails')}
          </h1>
        </div>

        {duplicateGroups.length > 0 && (
          <Card className="necta-results-container mt-4 md:mt-8 border-destructive">
              <CardHeader>
                  <CardTitle className="necta-header flex items-center justify-center gap-2 text-destructive">
                      <AlertTriangle />
                      {t('duplicateWarningTitle')}
                  </CardTitle>
                  <CardDescription className="text-center text-destructive/80">
                      {t('duplicateWarningDesc')}
                  </CardDescription>
              </CardHeader>
              <CardContent>
                  <Accordion type="multiple" className="w-full">
                      {duplicateGroups.map((group, index) => (
                          <AccordionItem key={index} value={`item-${index}`} className="border-b-destructive/20 last:border-b-0">
                              <AccordionTrigger>
                                  {`${group[0].name} (${group[0].class} - ${group[0].year}) | Found ${group.length} times`}
                              </AccordionTrigger>
                              <AccordionContent>
                                  <Table>
                                      <TableHeader>
                                          <TableRow>
                                              <TableHead>{t('studentNameHeader')}</TableHead>
                                              <TableHead>{t('studentIdHeader')}</TableHead>
                                              <TableHead className="text-right">{t('actionsHeader')}</TableHead>
                                          </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                          {group.map((student, studentIndex) => (
                                              <TableRow key={student.id}>
                                                  <TableCell>{student.name}</TableCell>
                                                  <TableCell className="font-mono text-xs">{student.id}</TableCell>
                                                  <TableCell className="text-right">
                                                      {studentIndex > 0 ? (
                                                          <Button variant="destructive" size="sm" onClick={() => setStudentToDelete(student)}>
                                                              <UserX className="mr-2 h-4 w-4" />
                                                              {t('deleteDuplicate')}
                                                          </Button>
                                                      ) : (
                                                          <Badge variant="secondary">{t('kept')}</Badge>
                                                      )}
                                                  </TableCell>
                                              </TableRow>
                                          ))}
                                      </TableBody>
                                  </Table>
                              </AccordionContent>
                          </AccordionItem>
                      ))}
                  </Accordion>
              </CardContent>
          </Card>
        )}
        
         <div className="w-full necta-results-container bg-transparent p-0 pt-4 min-w-0 mt-4 md:mt-8">
          <div className="no-print grid grid-cols-2 md:grid-cols-4 gap-4 pb-4">
              <Select onValueChange={setSelectedYear} value={selectedYear}>
                  <SelectTrigger className="necta-input"><SelectValue placeholder={t('filterByYear')} /></SelectTrigger>
                  <SelectContent>
                      <SelectItem value="all">{t('allYears')}</SelectItem>
                      {sortedYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                  </SelectContent>
              </Select>
              <Select onValueChange={v => {setSelectedClass(v); setSelectedStream('all')}} value={selectedClass}>
                  <SelectTrigger className="necta-input"><SelectValue placeholder={t('filterByClass')} /></SelectTrigger>
                  <SelectContent>
                      <SelectItem value="all">{t('allClasses')}</SelectItem>
                      {filteredClasses.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
              </Select>
              <Select onValueChange={setSelectedStream} value={selectedStream} disabled={selectedClass === 'all'}>
                  <SelectTrigger className="necta-input">
                    <SelectValue placeholder={isALevel ? t('filterByCombination') : t('filterByStream')} />
                  </SelectTrigger>
                  <SelectContent>
                      <SelectItem value="all">{isALevel ? t('allCombinations') : t('allStreams')}</SelectItem>
                      {!isALevel && <SelectItem value="none">{t('noStream')}</SelectItem>}
                      {classStreams?.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
              </Select>
               <Select onValueChange={setSortOrder} value={sortOrder}>
                  <SelectTrigger className="necta-input"><SelectValue placeholder={t('sortBy')} /></SelectTrigger>
                  <SelectContent>
                      <SelectItem value="alpha">{t('alphabetical')}</SelectItem>
                      <SelectItem value="femaleFirst">{t('femaleFirst')}</SelectItem>
                      <SelectItem value="maleFirst">{t('maleFirst')}</SelectItem>
                  </SelectContent>
              </Select>
              <Input 
                  className="necta-input col-span-2 md:col-span-4"
                  placeholder={t('searchByName')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
              />
          </div>

          <Tabs defaultValue="list" className="w-full">
              <TabsList className="grid w-full grid-cols-2 no-print">
                  <TabsTrigger value="list"><List className="mr-2 h-4 w-4"/> {t('list')}</TabsTrigger>
                  <TabsTrigger value="details"><FileText className="mr-2 h-4 w-4"/> {t('details')}</TabsTrigger>
              </TabsList>

              <TabsContent value="list" className="pt-4">
                   <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 no-print gap-2">
                      <p className="text-sm text-sidebar-foreground">{t('studentListDesc')}</p>
                      <div className="flex gap-2 flex-wrap">
                          <Button className="necta-button" onClick={handleCopyNames}><ClipboardCopy className="mr-2 h-4 w-4" /> {t('copyNames')}</Button>
                          <Button className="necta-button" onClick={handleDownloadPDF} disabled={isDownloadingPdf}>
                            {isDownloadingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <FileDown className="mr-2 h-4 w-4" />} {t('downloadPdf')}
                          </Button>
                          <Button className="necta-button bg-green-700 hover:bg-green-800" onClick={handleExportExcel}><FileDown className="mr-2 h-4 w-4" /> {t('exportExcel')}</Button>
                          <Button className="necta-button" onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> {t('printList')}</Button>
                           <AlertDialog open={isBulkDeleteOpen} onOpenChange={setIsBulkDeleteOpen}>
                              <AlertDialogTrigger asChild>
                                  <Button variant="destructive" className="bg-red-700 hover:bg-red-800" disabled={filteredStudents.length === 0}>
                                      <UserMinus className="mr-2 h-4 w-4" />
                                      {t('deleteAllFiltered')}
                                  </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                  <AlertDialogHeader>
                                      <AlertDialogTitle>{t('confirmDeleteTitle')}</AlertDialogTitle>
                                      <AlertDialogDescription dangerouslySetInnerHTML={{ __html: t('confirmDeleteAllFiltered').replace('{count}', String(filteredStudents.length)) }} />
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                      <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                                      <AlertDialogAction onClick={handleDeleteAllFiltered} className="bg-destructive hover:bg-destructive/90" disabled={isBulkDeleting}>
                                          {isBulkDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : t('delete')}
                                      </AlertDialogAction>
                                  </AlertDialogFooter>
                              </AlertDialogContent>
                          </AlertDialog>
                      </div>
                  </div>
                   
                   <div id="student-list-content-printable">
                        {/* Official Institutional Header for Printing */}
                        <div className="hidden print-only w-full mb-8 border-b-4 border-double border-black pb-4">
                            <div className="flex items-center justify-between w-full">
                                <div className="w-20 h-20 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden bg-white">
                                    <img src="https://i.imgur.com/LMlW8DE.png" alt="Nation" className="w-full h-full object-contain p-2" crossOrigin="anonymous" />
                                </div>
                                <div className="flex-1 text-center px-4 flex flex-col gap-1">
                                    <h1 className="text-[14pt] font-black uppercase leading-tight tracking-tight text-black">THE UNITED REPUBLIC OF TANZANIA</h1>
                                    <h2 className="text-[18pt] font-black uppercase leading-tight text-[#4a148c] mt-1">{profile?.schoolName}</h2>
                                    <div className="flex justify-center my-1">
                                        <div className="border border-black px-8 py-1 inline-block">
                                            <h2 className="text-[12pt] font-black uppercase leading-tight text-black">{t('studentList').toUpperCase()}</h2>
                                        </div>
                                    </div>
                                    <p className="text-[11pt] font-bold uppercase leading-tight text-black">
                                        {selectedYear !== 'all' ? `YEAR: ${selectedYear} ` : ''}
                                        {selectedClass !== 'all' ? `| CLASS: ${selectedClass.toUpperCase()}` : ''}
                                        {selectedStream !== 'all' && selectedStream !== 'none' ? ` | ${isALevel ? 'COMBO' : 'STREAM'}: ${selectedStream.toUpperCase()}` : ''}
                                    </p>
                                </div>
                                <div className="w-20 h-20 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden bg-white">
                                    <img src={settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg'} alt="Logo" className="w-full h-full object-cover" crossOrigin="anonymous" />
                                </div>
                            </div>
                        </div>

                        {loading ? (
                            <div className="flex justify-center items-center h-40 no-print"> <Loader2 className="h-8 w-8 animate-spin" /> </div>
                        ) : (
                            <div className="overflow-x-auto bg-white rounded-lg border border-slate-200">
                                <table className="necta-table mt-0 w-full">
                                <thead>
                                    <TableRow>
                                    <TableHead className="w-10 whitespace-nowrap py-2 px-2 text-center">#</TableHead>
                                    <TableHead className="text-left whitespace-nowrap py-2 px-2.5">{t('studentNameHeader')}</TableHead>
                                    <TableHead className="text-center whitespace-nowrap py-2 px-2 w-14">{t('genderHeader')}</TableHead>
                                    <TableHead className="text-left whitespace-nowrap py-2 px-2.5">{t('parentPhoneNumber')}</TableHead>
                                    </TableRow>
                                </thead>
                                <tbody>
                                    {filteredStudents.length > 0 ? (
                                    filteredStudents.map((student, index) => (
                                        <TableRow key={student.id}>
                                        <TableCell className="py-1.5 px-2 text-[11px] font-mono tabular-nums whitespace-nowrap">{index + 1}</TableCell>
                                        <TableCell className="font-medium text-left py-1.5 px-2.5 whitespace-nowrap">
                                            <div className="flex items-center gap-2 whitespace-nowrap">
                                                <Avatar className="h-7 w-7 shrink-0 print:hidden">
                                                    {student.passportPhotoUrl && <AvatarImage src={student.passportPhotoUrl} alt={student.name} />}
                                                    <AvatarFallback className="text-[10px]">{student.name.charAt(0)}</AvatarFallback>
                                                </Avatar>
                                                <span className="font-bold uppercase text-xs whitespace-nowrap">{student.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center p-0 whitespace-nowrap">
                                            <div className="no-print">
                                                <Button variant="ghost" className="w-full h-8 px-2" onClick={() => handleGenderToggle(student)}>
                                                    {!student.gender ? (
                                                        <User className="h-4 w-4 text-muted-foreground mx-auto" />
                                                    ) : (
                                                        <span className={cn(
                                                            "font-semibold text-xs",
                                                            student.gender === 'Male' ? "text-blue-600" : "text-pink-600"
                                                        )}>
                                                            {student.gender === 'Male' ? t('maleShort') : t('femaleShort')}
                                                        </span>
                                                    )}
                                                </Button>
                                            </div>
                                            <div className="hidden print:block font-bold text-xs">
                                                {student.gender === 'Male' ? t('maleShort') : student.gender === 'Female' ? t('femaleShort') : '-'}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-left font-mono text-[11px] tabular-nums whitespace-nowrap py-1.5 px-2.5 text-slate-700">
                                            {student.phone || t('notApplicable')}
                                        </TableCell>
                                        </TableRow>
                                    ))
                                    ) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center"> {t('noStudentFound').replace('{searchTerm}', searchTerm)} </TableCell>
                                    </TableRow>
                                    )}
                                </tbody>
                                </table>
                            </div>
                        )}
                   </div>
              </TabsContent>
              
              <TabsContent value="details" className="pt-4">
                   <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 no-print gap-2">
                      <p className="text-sm text-sidebar-foreground">{t('studentDetailsDesc')}</p>
                      <div className="flex gap-2">
                          <Button className="necta-button" onClick={handleGenerateExamIds} disabled={isGenerating}>
                              {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <KeySquare className="mr-2 h-4 w-4" />}
                              {t('generateExamNumbers')}
                          </Button>
                           <Button className="necta-button" onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> {t('printDetails')}</Button>
                      </div>
                  </div>

                  <div id="student-details-printable-area">
                        {/* Official Institutional Header for Printing Details */}
                        <div className="hidden print-only w-full mb-8 border-b-4 border-double border-black pb-4">
                            <div className="flex items-center justify-between w-full">
                                <div className="w-20 h-20 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden bg-white">
                                    <img src="https://i.imgur.com/LMlW8DE.png" alt="Nation" className="w-full h-full object-contain p-2" crossOrigin="anonymous" />
                                </div>
                                <div className="flex-1 text-center px-4 flex flex-col gap-1">
                                    <h1 className="text-[14pt] font-black uppercase leading-tight tracking-tight text-black">THE UNITED REPUBLIC OF TANZANIA</h1>
                                    <h2 className="text-[18pt] font-black uppercase leading-tight text-[#4a148c] mt-1">{profile?.schoolName}</h2>
                                    <div className="flex justify-center my-1">
                                        <div className="border border-black px-8 py-1 inline-block">
                                            <h2 className="text-[12pt] font-black uppercase leading-tight text-black">{t('studentDetails').toUpperCase()}</h2>
                                        </div>
                                    </div>
                                    <p className="text-[11pt] font-bold uppercase leading-tight text-black">
                                        {selectedYear !== 'all' ? `YEAR: ${selectedYear} ` : ''}
                                        {selectedClass !== 'all' ? `| CLASS: ${selectedClass.toUpperCase()}` : ''}
                                        {selectedStream !== 'all' && selectedStream !== 'none' ? ` | ${isALevel ? 'COMBO' : 'STREAM'}: ${selectedStream.toUpperCase()}` : ''}
                                    </p>
                                </div>
                                <div className="w-20 h-20 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden bg-white">
                                    <img src={settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg'} alt="Logo" className="w-full h-full object-cover" crossOrigin="anonymous" />
                                </div>
                            </div>
                        </div>

                        {loading ? (
                            <div className="flex justify-center items-center h-40 no-print"> <Loader2 className="h-8 w-8 animate-spin" /> </div>
                        ) : (
                            <div className="overflow-x-auto bg-white rounded-lg border border-slate-200">
                                <table className="necta-table mt-0 w-full">
                                    <thead>
                                        <TableRow>
                                            <TableHead className="whitespace-nowrap py-2 px-2 text-center w-16">#</TableHead>
                                            <TableHead className="text-left whitespace-nowrap py-2 px-2.5">{t('studentNameHeader')}</TableHead>
                                            <TableHead className="whitespace-nowrap py-2 px-2 text-center">{t('examNumberHeader')}</TableHead>
                                            <TableHead className="whitespace-nowrap py-2 px-2 text-center">{t('serialNumberHeader')}</TableHead>
                                        </TableRow>
                                    </thead>
                                    <tbody>
                                        {filteredStudents.length > 0 ? (
                                        filteredStudents.map((student, index) => {
                                            const isExpanded = expandedActionStudentId === student.id;
                                            return (
                                            <React.Fragment key={student.id}>
                                            <TableRow>
                                                <TableCell className="py-1.5 px-1.5 whitespace-nowrap">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => setExpandedActionStudentId(isExpanded ? null : student.id)}
                                                            aria-expanded={isExpanded}
                                                            title={lang === 'sw' ? 'Vitendo: Kitambulisho, Hariri, Futa' : 'Actions: ID Card, Edit, Delete'}
                                                            className={cn(
                                                                "no-print inline-flex items-center justify-center h-7 w-7 rounded border transition-colors",
                                                                isExpanded
                                                                    ? "bg-[#0B1736] text-white border-[#0B1736]"
                                                                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                                                            )}
                                                        >
                                                            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-150", isExpanded && "rotate-180")} />
                                                        </button>
                                                        <span className="text-[11px] font-mono tabular-nums">{index + 1}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="font-medium text-left py-1.5 px-2.5 whitespace-nowrap">
                                                    <div className="flex items-center gap-2 whitespace-nowrap">
                                                        <Avatar className="h-7 w-7 shrink-0 print:hidden">
                                                            {student.passportPhotoUrl && <AvatarImage src={student.passportPhotoUrl} alt={student.name} />}
                                                            <AvatarFallback className="text-[10px]">{student.name.charAt(0)}</AvatarFallback>
                                                        </Avatar>
                                                        <div className="flex flex-col leading-tight whitespace-nowrap">
                                                            <span className="font-bold uppercase text-xs whitespace-nowrap">{student.name}</span>
                                                            <span className="text-[11px] font-mono tabular-nums text-muted-foreground print:hidden whitespace-nowrap">{student.phone || t('notApplicable')}</span>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="font-mono text-xs py-1.5 px-2 whitespace-nowrap">
                                                    <div className="flex items-center justify-center gap-1 whitespace-nowrap">
                                                        <span className="tabular-nums">{student.examId || t('notApplicable')}</span>
                                                        {student.examId && (
                                                            <Button 
                                                                variant="ghost" 
                                                                size="icon" 
                                                                className="h-6 w-6 no-print text-primary shrink-0" 
                                                                onClick={() => handleCopyToClipboard(student.examId!)}
                                                            >
                                                                <ClipboardCopy className="h-3 w-3" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="font-mono text-xs py-1.5 px-2 whitespace-nowrap">
                                                    <div className="flex items-center justify-center gap-1 whitespace-nowrap">
                                                        <span className="font-bold text-primary tabular-nums">{student.serialNumber || t('notApplicable')}</span>
                                                        {student.serialNumber && (
                                                            <Button 
                                                                variant="ghost" 
                                                                size="icon" 
                                                                className="h-6 w-6 no-print text-primary shrink-0" 
                                                                onClick={() => handleCopyToClipboard(student.serialNumber!)}
                                                            >
                                                                <ClipboardCopy className="h-3 w-3" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                            {isExpanded && (
                                                <TableRow key={`${student.id}-actions`} className="no-print bg-slate-50 border-b border-slate-300">
                                                    <TableCell colSpan={4} className="p-2 text-left bg-slate-50">
                                                        <div className="sticky left-2 w-fit max-w-[calc(100vw-3rem)] flex flex-wrap items-center gap-2">
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => setIdCardStudent(student)}
                                                                className="h-9 px-3 text-xs font-bold border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50"
                                                            >
                                                                <Contact className="h-3.5 w-3.5 mr-1.5" />
                                                                {lang === 'sw' ? 'Kitambulisho' : 'ID Card'}
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => handleEditClick(student)}
                                                                className="h-9 px-3 text-xs font-bold border-blue-200 bg-white text-blue-700 hover:bg-blue-50"
                                                            >
                                                                <Edit className="h-3.5 w-3.5 mr-1.5" />
                                                                {lang === 'sw' ? 'Hariri' : 'Edit'}
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => setStudentToDelete(student)}
                                                                className="h-9 px-3 text-xs font-bold border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                                                                {t('delete')}
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                            </React.Fragment>
                                            );
                                        })
                                        ) : (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center"> {t('noStudentFound').replace('{searchTerm}', searchTerm)} </TableCell>
                                        </TableRow>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                  </div>
              </TabsContent>
          </Tabs>
        </div>
        <AlertDialog open={!!studentToDelete} onOpenChange={(open) => !open && setStudentToDelete(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>{t('confirmDeleteTitle')}</AlertDialogTitle>
                <AlertDialogDescription dangerouslySetInnerHTML={{ __html: t('confirmDeleteDesc').replace('{studentName}', studentToDelete?.name || '') }} />
                </AlertDialogHeader>
                <AlertDialogFooter>
                <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteStudent} className="bg-destructive hover:bg-destructive/90">{t('delete')}</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        <EditStudentDialog 
          student={studentToEdit}
          schoolId={profile?.schoolId}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          onSuccess={() => {}}
          t={t}
          lang={lang as 'sw' | 'en'}
        />
        <Dialog open={!!idCardStudent} onOpenChange={(open) => !open && setIdCardStudent(null)}>
          <DialogContent className="max-w-4xl w-[96vw] max-h-[92vh] overflow-y-auto rounded-2xl p-3 sm:p-6">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-black uppercase text-base">
                <Contact className="h-5 w-5 text-indigo-600" />
                {lang === 'sw' ? 'Kitambulisho cha Kisasa cha Mwanafunzi' : 'Modern Student Identity Card'}
              </DialogTitle>
            </DialogHeader>
            {idCardStudent && (
              <div className="py-2">
                <ModernStudentIdCard
                  student={idCardStudent}
                  schoolName={profile?.schoolName || 'MRS SCHOOL'}
                  settings={settings || null}
                  lang={lang as 'sw' | 'en'}
                  onUpdatePhoto={
                    database && profile?.schoolId
                      ? async (croppedDataUrl: string) => {
                          await update(
                            ref(database, `schools/${profile.schoolId}/students/${idCardStudent.id}`),
                            { passportPhotoUrl: croppedDataUrl }
                          );
                          setIdCardStudent({ ...idCardStudent, passportPhotoUrl: croppedDataUrl });
                          toast({
                            variant: 'success',
                            title: lang === 'sw' ? 'Picha Imehifadhiwa' : 'Photo Saved',
                            description: lang === 'sw' ? 'Picha ya kitambulisho imepangwa na kuhifadhiwa.' : 'ID card photo cropped and saved.',
                          });
                        }
                      : undefined
                  }
                />
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </main>
  );
}
