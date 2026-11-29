'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useDatabase, useObject, useList, useUserProfile } from '@/firebase';
import { ref, update } from 'firebase/database';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import type { SchoolSettings, Student, StudentResult, Subject, Grade, Division } from '@/lib/types';
import { Loader2, Check, CheckCheck, Send, MessageSquare, FileText, Search, Sparkles, Building, PencilLine, LayoutPanelTop, BookOpen, SlidersHorizontal, ArrowUpDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { calculateGrade } from '@/lib/grading';
import { getDefaultDivisionScheme } from '@/lib/divisions';
import { Logo } from '@/components/logo';

const translations = {
  sw: {
    parentMessaging: 'Ujumbe kwa Mzazi',
    selectCriteriaForMessaging: 'Chagua Vigezo vya Kutuma Ujumbe',
    selectClassToPrepareSms: 'Chagua darasa ili kuandaa SMS kwa wazazi.',
    resultsMessage: 'Ujumbe wa Matokeo',
    customMessage: 'Ujumbe Maalum',
    selectExamType: 'Chagua Aina ya Mtihani',
    studentName: 'Jina la Mwanafunzi',
    parentPhoneNumber: "Namba ya Simu ya Mzazi",
    sendSms: 'Tuma SMS',
    status: 'Hali',
    noStudents: 'Hakuna wanafunzi.',
    notYet: 'Bado',
    sent: 'Imetumwa',
    sentXTimes: 'Imetumwa {count}x',
    selectExamToSeeStudents: 'Chagua aina ya mtihani ili kuona wanafunzi.',
    selectMessageType: 'Chagua Aina ya Ujumbe',
    editMessageHere: 'Hariri Ujumbe Hapa',
    feesReminder: 'Habari mzazi wa {{jina_la_mwanafunzi}}, tunakukumbusha kuhusu malipo ya ada ya shule. Tafadhali kamilisha malipo kabla ya tarehe ya mwisho.',
    meetingAnnouncement: 'Habari mzazi wa {{jina_la_mwanafunzi}}, tunapenda kukukaribisha kwenye kikao cha wazazi kitakachofanyika shuleni.',
    otherMessage: 'Habari mzazi wa {{jina_la_mwanafunzi}}, ',
    sendMessageIndividually: 'Tuma Ujumbe kwa Mwanafunzi Mmoja Mmoja',
    pleaseSelectYearAndClass: 'Tafadhali chagua Mwaka na Darasa ili kuendelee.',
    messagingToolsWillAppear: 'Zana za kutuma ujumbe zitaonekana hapa.',
    enterPhoneNumberPlaceholder: 'Weka namba (itahifadhiwa kiotomatiki)',
    phoneSaved: 'Namba Imehifadhiwa',
    phoneSavedDesc: 'Namba ya {studentName} imehifadhiwa.',
    phoneRemoved: 'Namba Imeondolewa',
    phoneRemovedDesc: 'Namba ya simu ya {studentName} imeondolewa.',
    errorSavingPhone: 'Imeshindikana kuhifadhi namba ya simu.',
    missingNumber: 'Namba Haipo',
    enterPhoneNumberFirst: 'Tafadhali weka namba ya simu kwanza.',
    noDataToSend: 'Hakuna Data',
    noResultsData: 'Hakuna matokeo ya kutuma kwa mwanafunzi huyu.',
    messageMissing: 'Ujumbe Haupo',
    writeOrSelectMessage: 'Tafadhali andika au chagua ujumbe kwanza.',
    noNumberForThisStudent: 'Tafadhali weka namba ya simu kwa mwanafunzi huyu kwanza.',
    selectYear: 'Chagua Mwaka',
    selectClass: 'Chagua Darasa',
    selectStream: 'Chagua Mkondo',
    allStreams: 'Mikondo Yote',
    noStream: 'Haina Mkondo',
    send: 'Tuma',
    writeYourMessagePlaceholder: 'Andika ujumbe wako hapa...',
    noNumber: 'Namba haipo',
    selectCombination: 'Chagua Combination',
    allCombinations: 'Combination Zote',
    searchByName: 'Tafuta mwanafunzi...',
    professionalFormat: 'Professional Mode',
    proFormatDesc: 'Washa kwa muundo rasmi wa safu mbili za masomo na bila Link.',
    editSchoolName: 'Badili Jina la Shule',
    schoolNamePlaceholder: 'Andika jina la shule kwenye SMS hapa...',
    sortByPoints: 'Panga kwa Points (A-Level)',
    sortByPointsDesc: 'Panga kwa points (points chache kwanza), kisha wastani.',
  },
  en: {
    parentMessaging: 'Parent Messaging',
    selectCriteriaForMessaging: 'Select Criteria for Messaging',
    selectClassToPrepareSms: 'Select class to prepare SMS for parents.',
    resultsMessage: 'Results Message',
    customMessage: 'Custom Message',
    selectExamType: 'Select Exam Type',
    studentName: 'Student Name',
    parentPhoneNumber: "Parent's Phone Number",
    sendSms: 'Send SMS',
    status: 'Status',
    noStudents: 'No students.',
    notYet: 'Not Yet',
    sent: 'Sent',
    sentXTimes: 'Sent {count}x',
    selectExamToSeeStudents: 'Select an exam type to see students.',
    selectMessageType: 'Select Message Type',
    editMessageHere: 'Edit Message Here',
    feesReminder: 'Dear parent of {{jina_la_mwanafunzi}}, this is a reminder regarding school fees payment. Please complete the deadline.',
    meetingAnnouncement: 'Dear parent of {{jina_la_mwanafunzi}}, we would like to invite you to a parent-teacher meeting at the school.',
    otherMessage: 'Dear parent of {{jina_la_mwanafunzi}}, ',
    sendMessageIndividually: 'Send Message Individually',
    pleaseSelectYearAndClass: 'Please select Year and Class to continue.',
    messagingToolsWillAppear: 'The messaging tools will appear here.',
    enterPhoneNumberPlaceholder: 'Enter number (auto-saves)',
    phoneSaved: 'Number Saved',
    phoneSavedDesc: 'The number for {studentName} has been saved.',
    phoneRemoved: 'Number Removed',
    phoneRemovedDesc: 'The phone number for {studentName} has been removed.',
    errorSavingPhone: 'Failed to save phone number.',
    missingNumber: 'Missing Number',
    enterPhoneNumberFirst: 'Please enter a phone number first.',
    noDataToSend: 'No Data to Send',
    noResultsData: 'No results data to send for this student.',
    messageMissing: 'Message Missing',
    writeOrSelectMessage: 'Please write or select a message first.',
    noNumberForThisStudent: 'Please enter a phone number for this student first.',
    selectYear: 'Select Year',
    selectClass: 'Select Class',
    selectStream: 'Select Stream',
    allStreams: 'All Streams',
    noStream: 'No Stream',
    send: 'Send',
    writeYourMessagePlaceholder: 'Write your message here...',
    noNumber: 'No number',
    selectCombination: 'Select Combination',
    allCombinations: 'All Combinations',
    searchByName: 'Search student...',
    professionalFormat: 'Professional Mode',
    proFormatDesc: 'Enable for the two-column subject layout without links.',
    editSchoolName: 'Edit School Name',
    schoolNamePlaceholder: 'Enter school name for SMS...',
    sortByPoints: 'Sort by Points (A-Level)',
    sortByPointsDesc: 'Sort by points (lowest first), then by average.',
  }
};

function ResultsMessagingTab({ settings, allStudents, allResults, profile, year, className, stream, searchTerm, phoneNumbers, setPhoneNumbers, loading, t, lang, useProfessionalFormat, setUseProfessionalFormat, sortByPoints, setSortByPoints }: any) {
    const [examType, setExamType] = useState('');
    const [sentStatuses, setSentStatuses] = useState<{ [studentId: string]: number }>({});
    const [isEditingSchoolName, setIsEditingSchoolName] = useState(false);
    const [customSchoolName, setCustomSchoolName] = useState(profile?.schoolName || '');
    const database = useDatabase();

    const isPrimary = settings?.educationLevel === 'Primary';
    const isALevel = settings?.educationLevel === 'A-LEVEL';

    const handlePhoneInputChange = (studentId: string, value: string) => {
        setPhoneNumbers((prev: any) => ({ ...prev, [studentId]: value }));
    };

    const handleSavePhone = async (studentId: string) => {
        if (!database || !profile?.schoolId || !allStudents) return;
        const student = allStudents.find((s: any) => s.id === studentId);
        const newPhoneNumber = phoneNumbers[studentId] || '';
        if (student && (student.phone || '') === newPhoneNumber) return;
        try {
            await update(ref(database, `schools/${profile.schoolId}/students/${studentId}`), { phone: newPhoneNumber });
            toast({ title: newPhoneNumber ? t('phoneSaved') : t('phoneRemoved') });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error' });
        }
    };
    
    const getSubjectAbbreviation = useCallback((subject: any): string => {
        const subjectName = typeof subject === 'string' ? subject : subject.name;
        if (settings?.subjectAbbreviations?.[subjectName]) return settings.subjectAbbreviations[subjectName];
        const defaults: Record<string, string> = { 'Hisabati': 'HBS', 'English': 'ENG', 'Sayansi na Teknolojia': 'S&T', 'Uraia na Maadili': 'U&M', 'Jiografia': 'JGF', 'Historia': 'HST', 'Stadi za Kazi': 'S/K', 'Kiswahili': 'KSW', 'Civics': 'CIV', 'History': 'HIST', 'Geography': 'GEO', 'Physics': 'PHY', 'Chemistry': 'CHEM', 'Biology': 'BIOS', 'English Language': 'ENGL', 'Basic Mathematics': 'MATH', 'Commerce': 'COMM', 'Book-Keeping': 'BK/P' };
        return defaults[subjectName] || subjectName.substring(0, 4).toUpperCase();
    }, [settings]);
    
    const { studentSmsData, filteredStudents } = useMemo(() => {
        if (loading || !settings || !allStudents || !allResults || !year || !className || !examType) return { studentSmsData: {}, filteredStudents: [] };
        
        const classSpecific = settings.classSettings?.[className];
        const subjectsForClass = (classSpecific?.subjects?.length ? classSpecific.subjects : (settings.subjects || []));
        const gradingScheme = (classSpecific?.examGradingSchemes?.[examType]?.length ? classSpecific.examGradingSchemes[examType] : (classSpecific?.gradingScheme?.length ? classSpecific.gradingScheme : settings.gradingScheme)) || [];
        const divisionScheme = (classSpecific?.examDivisionSchemes?.[examType]?.length ? classSpecific.examDivisionSchemes[examType] : (classSpecific?.divisionScheme?.length ? classSpecific.divisionScheme : settings.divisionScheme)) || getDefaultDivisionScheme(settings.educationLevel);
        
        const studentsInClass = allStudents.filter(s => String(s.year) === year && s.class === className && (stream === 'all' || s.stream === stream || (stream === 'none' && !s.stream)));
        const relevantResults = allResults.filter(r => r.year === Number(year) && r.class === className && r.examType === examType);
        
        let reports = studentsInClass.map(student => {
            const studentResults = relevantResults.filter(r => r.studentId === student.id);
            const resultsBySubject: any = {};
            
            const subjectsForThisStudent = subjectsForClass.filter(s => {
                const sName = typeof s === 'string' ? s : s.name;
                const sanitizedSub = sName.replace(/[.#$\[\]\/]/g, '_');
                return student.assignedSubjects?.[sanitizedSub] ?? true;
            });

            subjectsForThisStudent.forEach(subject => {
                const subjectName = typeof subject === 'string' ? subject : subject.name;
                
                // Aggregation logic for A-Level papers
                if (isALevel) {
                    const p1Result = studentResults.find(r => r.subject === subjectName && r.paper === 'Paper 1');
                    const p2Result = studentResults.find(r => r.subject === subjectName && r.paper === 'Paper 2');
                    const pracResult = studentResults.find(r => r.subject === subjectName && r.paper === 'Practical');

                    const s1 = (p1Result && p1Result.score && p1Result.score.trim() !== '-') ? parseFloat(String(p1Result.score).replace(/[a-zA-Z]/g, '')) : null;
                    const s2 = (p2Result && p2Result.score && p2Result.score.trim() !== '-') ? parseFloat(String(p2Result.score).replace(/[a-zA-Z]/g, '')) : null;
                    const sPr = (pracResult && pracResult.score && pracResult.score.trim() !== '-') ? parseFloat(String(pracResult.score).replace(/[a-zA-Z]/g, '')) : null;

                    if (s1 !== null || s2 !== null || sPr !== null) {
                        let totalObtained = 0;
                        let totalPossible = 0;
                        if (s1 !== null && s2 !== null && sPr !== null) { totalObtained = s1 + s2 + sPr; totalPossible = 250; }
                        else if (s1 !== null && s2 !== null) { totalObtained = s1 + s2; totalPossible = 200; }
                        else if ((s1 !== null || s2 !== null) && sPr !== null) { totalObtained = (s1 ?? s2 ?? 0) + sPr; totalPossible = 150; }
                        else { totalObtained = s1 ?? s2 ?? sPr ?? 0; totalPossible = sPr !== null ? 50 : 100; }

                        if (totalPossible > 0) {
                            const finalPerc = Math.round((totalObtained / totalPossible) * 100);
                            resultsBySubject[subjectName] = { score: String(finalPerc), grade: calculateGrade(String(finalPerc), gradingScheme) };
                        } else {
                            resultsBySubject[subjectName] = { score: '-', grade: '-' };
                        }
                    } else {
                        // Fallback to Main result if papers not found
                        const mainRes = studentResults.find(r => r.subject === subjectName && (!r.paper || r.paper === '' || r.paper === 'Main'));
                        if (mainRes && mainRes.score && mainRes.score.trim() !== '-') {
                            const clean = String(mainRes.score).replace(/[a-zA-Z]/g, '');
                            resultsBySubject[subjectName] = { score: clean, grade: calculateGrade(clean, gradingScheme) };
                        } else {
                            resultsBySubject[subjectName] = { score: '-', grade: '-' };
                        }
                    }
                } else {
                    // O-Level / Primary logic
                    const result = studentResults.find(r => r.subject === subjectName && (!r.paper || r.paper === '' || r.paper === 'Main'));
                    if (result && result.score && result.score.trim() !== '-') {
                        const cleanScore = String(result.score).replace(/[a-zA-Z]/g, '');
                        resultsBySubject[subjectName] = { score: cleanScore, grade: calculateGrade(cleanScore, gradingScheme) };
                    } else {
                        resultsBySubject[subjectName] = { score: '-', grade: '-' };
                    }
                }
            });

            const studentCombo = student.stream || stream;
            const comboData = classSpecific?.combinationSubjects?.[studentCombo] || settings.combinationSubjects?.[studentCombo];
            const coreList = comboData?.core || [];

            const perfEntries = Object.entries(resultsBySubject).filter(([name]) => {
                if (!isALevel) return true;
                return coreList.includes(name);
            });

            const valid = perfEntries.map(([_, r]) => parseFloat((r as any).score)).filter(s => !isNaN(s));
            const total = valid.reduce((sum, s) => sum + s, 0);
            const average = valid.length > 0 ? total / valid.length : 0;
            const meanGrade = calculateGrade(String(Math.round(average)), gradingScheme);
            
            let pts = 0, div = '-', gpa = 0;
            const subjectsToConsider = isALevel ? 3 : 7;
            if (!isPrimary) {
                const ptsList = perfEntries.map(([_, r]) => gradingScheme.find(gs => gs.grade === (r as any).grade)?.points).filter((p): p is number => p !== undefined).sort((a,b) => a-b);
                if (ptsList.length >= subjectsToConsider) {
                    pts = ptsList.slice(0, subjectsToConsider).reduce((s, p) => s + p, 0);
                    const divInfo = divisionScheme.find(d => pts >= d.minPoints && pts <= d.maxPoints);
                    div = divInfo ? String(divInfo.division) : '0';
                    gpa = pts / subjectsToConsider;
                } else div = 'INC';
            } else {
                const ptsList = Object.values(resultsBySubject).map(r => gradingScheme.find(g => g.grade === (r as any).grade)?.points).filter((p): p is number => p !== undefined);
                if (ptsList.length > 0) {
                  gpa = ptsList.reduce((s, p) => s + p, 0) / ptsList.length;
                }
            }
            return { student, total, average, resultsBySubject, points: pts, division: div, grade: meanGrade, gpa };
        });

        reports.sort((a, b) => {
            const isAInc = a.division === 'INC';
            const isBInc = b.division === 'INC';
            if (isALevel && sortByPoints) {
                if (isAInc && !isBInc) return 1;
                if (!isAInc && isBInc) return -1;
                if (a.points !== b.points) return a.points - b.points; 
                return b.average - a.average; 
            }
            return b.average - a.average;
        });

        const reportsWithPosition = reports.reduce((acc, report, index) => {
            const position = (index > 0 && report.average === reports[index - 1].average && report.points === reports[index - 1].points) ? acc[index - 1].position : index + 1;
            acc.push({ ...report, position });
            return acc;
        }, [] as any[]);

        const smsData: Record<string, { message: string }> = {};
        reportsWithPosition.forEach((report) => {
            const { student, average, position, total, resultsBySubject, division, points, grade, gpa } = report;
            const schoolNameTitle = (customSchoolName || profile.schoolName || "MRS").toUpperCase();
            const adminPhone = profile.phone || "";
            const loginLink = `https://malosha-results-system-mrs.web.app/student-login?serial=${student.serialNumber || ''}`;
            const classAndStream = `${student.class.toUpperCase()}${student.stream ? ` - ${student.stream.toUpperCase()}` : ''}`;
            
            let msg = '';
            msg += `${schoolNameTitle}\n`;
            msg += `${examType.toUpperCase()} - ${classAndStream}\n`;
            msg += `Jina: ${student.name.toUpperCase()}\n`;
            msg += `Matokeo:\n`;
            
            const entries = Object.keys(resultsBySubject).map(sName => {
                const r = resultsBySubject[sName];
                if (!r || r.score === '-' || r.score === '') return null;
                const subDef = subjectsForClass.find(s => (typeof s === 'string' ? s : s.name) === sName);
                const abbr = getSubjectAbbreviation(subDef).toUpperCase();
                const scoreOnly = String(r.score).replace(/[a-zA-Z]/g, '');
                return `${abbr} ${scoreOnly}${r.grade}`;
            }).filter((s): s is string => s !== null);

            if (useProfessionalFormat) {
                let resultLines = [];
                for (let i = 0; i < entries.length; i += 2) {
                    if (i + 1 < entries.length) {
                        resultLines.push(`${entries[i]} | ${entries[i+1]}`);
                    } else {
                        resultLines.push(entries[i]);
                    }
                }
                msg += resultLines.join('\n') + '\n';
            } else {
                msg += entries.join(' | ') + '\n';
            }

            if (isPrimary) {
                msg += `Daraja: ${grade} | Nafasi: ${position}/${reportsWithPosition.length}\n`;
            } else {
                msg += `Daraja: ${division} | Nafasi: ${position}/${reportsWithPosition.length}\n`;
            }
            msg += `Wastani: ${average.toFixed(2)}% | GPA: ${gpa.toFixed(4)}\n`;
            if (!isPrimary) {
                msg += `Points: ${points} | Jumla: ${Math.round(total)}\n`;
            } else {
                msg += `Jumla: ${Math.round(total)}\n`;
            }

            if (!useProfessionalFormat) {
                msg += `Tazama Ripoti: ${loginLink}\n`;
            }

            msg += `Mawasiliano: ${adminPhone}\n`;
            msg += `(Mtaaluma)\n`;
            msg += `Asante.`;
            
            smsData[student.id] = { message: msg };
        });

        return { 
          studentSmsData: smsData, 
          filteredStudents: studentsInClass.filter(s => !searchTerm || s.name.toLowerCase().includes(searchTerm.toLowerCase())).sort((a,b) => {
            const reportA = reportsWithPosition.find(r => r.student.id === a.id);
            const reportB = reportsWithPosition.find(r => r.student.id === b.id);
            return (reportA?.position || 0) - (reportB?.position || 0);
          })
        };
    }, [loading, settings, allStudents, allResults, profile, year, className, stream, examType, searchTerm, getSubjectAbbreviation, customSchoolName, sortByPoints, isALevel, isPrimary, useProfessionalFormat]);

    const handleSendSms = (studentId: string) => {
        const phoneNumber = phoneNumbers[studentId];
        if (!phoneNumber) { toast({ variant: 'destructive', title: t('missingNumber') }); return; }
        const sms = studentSmsData[studentId];
        if (!sms) { toast({ variant: 'destructive', title: t('noDataToSend') }); return; }
        window.location.href = `sms:${phoneNumber}?body=${encodeURIComponent(sms.message)}`;
        setSentStatuses(prev => ({ ...prev, [studentId]: (prev[studentId] || 0) + 1 }));
    };

    const availableExams = useMemo(() => {
        if (!settings) return [];
        const classSpecific = settings.classSettings?.[className];
        const exams = (classSpecific?.examTypes && classSpecific.examTypes.length > 0) ? classSpecific.examTypes : (settings.examTypes || []);
        const classHidden = classSpecific?.hiddenExams || [];
        const schoolHidden = settings.hiddenExams || [];
        return exams.filter(e => !classHidden.includes(e) && !schoolHidden.includes(e));
    }, [settings, className]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 bg-white p-6 rounded-[2rem] border-2 border-primary/5 shadow-sm no-print">
                <div className="max-w-xs w-full">
                    <Label className="text-[10px] font-black uppercase text-slate-500 mb-1.5 block">{t('selectExamType')}</Label>
                    <Select value={examType} onValueChange={setExamType} disabled={!className}>
                        <SelectTrigger className="necta-input h-11"><SelectValue placeholder={t('selectExamType')} /></SelectTrigger>
                        <SelectContent>{availableExams.map((et: string) => <SelectItem key={et} value={et}>{et}</SelectItem>)}</SelectContent>
                    </Select>
                </div>
                <div className="flex flex-wrap items-center gap-6">
                    {isALevel && (
                        <div className="flex items-center gap-3 p-3 bg-indigo-50 border border-indigo-100 rounded-2xl">
                            <ArrowUpDown className="h-5 w-5 text-indigo-600" />
                            <div className="flex flex-col">
                                <Label htmlFor="sort-by-points-toggle" className="text-xs font-black uppercase text-indigo-700 leading-none mb-1">{t('sortByPoints')}</Label>
                                <Switch id="sort-by-points-toggle" checked={sortByPoints} onCheckedChange={(val) => setSortByPoints(val)} className="scale-75 origin-left" />
                            </div>
                        </div>
                    )}
                    <div className="flex items-center gap-3 p-3 bg-primary/5 border border-primary/10 rounded-2xl">
                        <SlidersHorizontal className="h-5 w-5 text-primary" />
                        <div className="flex flex-col">
                            <Label htmlFor="pro-format-toggle" className="text-xs font-black uppercase text-primary leading-none mb-1">{t('professionalFormat')}</Label>
                            <Switch id="pro-format-toggle" checked={useProfessionalFormat} onCheckedChange={(val) => setUseProfessionalFormat(val)} className="scale-75 origin-left" />
                        </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                        <Building className="h-5 w-5 text-slate-600" />
                        <div className="flex flex-col">
                            <Label htmlFor="edit-school-name-toggle" className="text-xs font-black uppercase text-slate-700 leading-none mb-1">{t('editSchoolName')}</Label>
                            <Switch id="edit-school-name-toggle" checked={isEditingSchoolName} onCheckedChange={(val) => setIsEditingSchoolName(val)} className="scale-75 origin-left" />
                        </div>
                        {isEditingSchoolName && <Input value={customSchoolName} onChange={e => setCustomSchoolName(e.target.value)} className="h-9 necta-input bg-white w-48 uppercase font-bold text-[10px]" />}
                    </div>
                </div>
            </div>
            {year && className && examType ? (
                <div className="overflow-x-auto necta-results-container p-0 border-2 border-primary/5 rounded-[2.5rem] bg-white overflow-hidden shadow-xl">
                    <Table className="necta-table mt-0">
                        <TableHeader><TableRow className="bg-muted/50"><TableHead className="w-[50px] font-black uppercase text-[10px] text-center">#</TableHead><TableHead className="text-left font-black uppercase text-[10px]">{t('studentName')}</TableHead><TableHead className="text-left font-black uppercase text-[10px]">{t('parentPhoneNumber')}</TableHead><TableHead className="text-center font-black uppercase text-[10px]">{t('sendSms')}</TableHead><TableHead className="text-center font-black uppercase text-[10px]">{t('status')}</TableHead></TableRow></TableHeader>
                        <TableBody>{filteredStudents.map((student: any, index: number) => (
                            <TableRow key={student.id} className="hover:bg-muted/30 transition-colors">
                                <TableCell className="text-center font-bold opacity-40">{index + 1}</TableCell>
                                <TableCell className="font-bold text-xs uppercase text-slate-800"><div>{student.name}</div><div className="text-[10px] text-muted-foreground font-medium opacity-60">{phoneNumbers[student.id] || t('noNumber')}</div></TableCell>
                                <TableCell className="text-left"><div className="flex items-center gap-2"><Input placeholder={t('enterPhoneNumberPlaceholder')} value={phoneNumbers[student.id] || ''} onChange={(e) => handlePhoneInputChange(student.id, e.target.value)} onBlur={() => handleSavePhone(student.id)} className="necta-input h-9 text-xs" /><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleSavePhone(student.id)}><Check className="h-4 w-4"/></Button></div></TableCell>
                                <TableCell className="text-center"><Button className="necta-button h-9 px-6 rounded-full font-black text-[10px] uppercase" onClick={() => handleSendSms(student.id)} disabled={!phoneNumbers[student.id]}><Send className="mr-2 h-3.5 w-3.5"/> {t('send')}</Button></TableCell>
                                <TableCell className="text-center">{(sentStatuses[student.id] || 0) > 0 ? <Badge variant="success" className="bg-green-600"><Check className="mr-2 h-4 w-4" />{t('sent')}</Badge> : <Badge variant="secondary">{t('notYet')}</Badge>}</TableCell>
                            </TableRow>
                        ))}</TableBody>
                    </Table>
                </div>
            ) : <div className="necta-results-container flex flex-1 items-center justify-center min-h-[300px] border-4 border-dashed rounded-[3rem] bg-white/50 opacity-30 text-center"><h3 className="necta-header text-xl">{t('selectExamToSeeStudents')}</h3></div>}
        </div>
    );
}

function CustomMessagingTab({ allStudents, year, className, stream, searchTerm, phoneNumbers, setPhoneNumbers, t }: any) {
    const [customMessage, setCustomMessage] = useState('');
    const [sentStatuses, setSentStatuses] = useState<{ [studentId: string]: number }>({});
    const database = useDatabase();
    const { profile } = useUserProfile();

    const filteredStudents = useMemo(() => {
        if (!allStudents || !year || !className) return [];
        return allStudents.filter((s: any) => 
            String(s.year) === year && 
            s.class === className && 
            (stream === 'all' || s.stream === stream || (stream === 'none' && !s.stream)) &&
            (!searchTerm || s.name.toLowerCase().includes(searchTerm.toLowerCase()))
        ).sort((a: any, b: any) => a.name.localeCompare(b.name));
    }, [allStudents, year, className, stream, searchTerm]);

    const handlePhoneInputChange = (studentId: string, value: string) => {
        setPhoneNumbers((prev: any) => ({ ...prev, [studentId]: value }));
    };

    const handleSavePhone = async (studentId: string) => {
        if (!database || !profile?.schoolId || !allStudents) return;
        const student = allStudents.find((s: any) => s.id === studentId);
        const newPhoneNumber = phoneNumbers[studentId] || '';
        if (student && (student.phone || '') === newPhoneNumber) return;
        try {
            await update(ref(database, `schools/${profile.schoolId}/students/${studentId}`), { phone: newPhoneNumber });
            toast({ title: newPhoneNumber ? t('phoneSaved') : t('phoneRemoved') });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error' });
        }
    };

    const handleSendCustomSms = (student: Student) => {
        const phoneNumber = phoneNumbers[student.id];
        if (!phoneNumber) { toast({ variant: 'destructive', title: t('missingNumber') }); return; }
        if (!customMessage.trim()) { toast({ variant: 'destructive', title: t('messageMissing') }); return; }
        
        const finalMsg = customMessage.replace(/{{jina_la_mwanafunzi}}/g, student.name.toUpperCase());
        window.location.href = `sms:${phoneNumber}?body=${encodeURIComponent(finalMsg)}`;
        setSentStatuses(prev => ({ ...prev, [student.id]: (prev[student.id] || 0) + 1 }));
    };

    const applyTemplate = (templateKey: string) => {
        setCustomMessage(t(templateKey));
    };

    return (
        <div className="space-y-6">
            <div className="bg-white p-8 rounded-[2rem] border-2 border-primary/5 shadow-xl space-y-6 no-print">
                <div className="flex items-center justify-between">
                    <Label className="text-xs font-black uppercase text-slate-500 tracking-widest">{t('editMessageHere')}</Label>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => applyTemplate('feesReminder')} className="h-8 text-[9px] font-black uppercase rounded-full">ADA (FEES)</Button>
                        <Button variant="outline" size="sm" onClick={() => applyTemplate('meetingAnnouncement')} className="h-8 text-[9px] font-black uppercase rounded-full">KIKAO (MEETING)</Button>
                        <Button variant="outline" size="sm" onClick={() => applyTemplate('otherMessage')} className="h-8 text-[9px] font-black uppercase rounded-full">NYINGINE (OTHER)</Button>
                    </div>
                </div>
                <Textarea 
                    placeholder={t('writeYourMessagePlaceholder')}
                    value={customMessage}
                    onChange={e => setCustomMessage(e.target.value)}
                    className="min-h-[120px] necta-input text-sm font-medium bg-slate-50/50 rounded-2xl resize-none py-3"
                />
                <p className="text-[10px] text-muted-foreground italic font-medium">Use <b>{"{{jina_la_mwanafunzi}}"}</b> to insert the student's name automatically.</p>
            </div>

            <div className="overflow-x-auto necta-results-container p-0 border-2 border-primary/5 rounded-[2.5rem] bg-white overflow-hidden shadow-xl">
                <Table className="necta-table mt-0">
                    <TableHeader><TableRow className="bg-muted/50"><TableHead className="w-[50px] font-black uppercase text-[10px] text-center">#</TableHead><TableHead className="text-left font-black uppercase text-[10px]">{t('studentName')}</TableHead><TableHead className="text-left font-black uppercase text-[10px]">{t('parentPhoneNumber')}</TableHead><TableHead className="text-center font-black uppercase text-[10px]">{t('sendSms')}</TableHead><TableHead className="text-center font-black uppercase text-[10px]">{t('status')}</TableHead></TableRow></TableHeader>
                    <TableBody>{filteredStudents.map((student: any, index: number) => (
                        <TableRow key={student.id} className="hover:bg-muted/30 transition-colors">
                            <TableCell className="text-center font-bold opacity-40">{index + 1}</TableCell>
                            <TableCell className="font-bold text-xs uppercase text-slate-800"><div>{student.name}</div><div className="text-[10px] text-muted-foreground font-medium opacity-60">{phoneNumbers[student.id] || t('noNumber')}</div></TableCell>
                            <TableCell className="text-left"><div className="flex items-center gap-2"><Input placeholder={t('enterPhoneNumberPlaceholder')} value={phoneNumbers[student.id] || ''} onChange={(e) => handlePhoneInputChange(student.id, e.target.value)} onBlur={() => handleSavePhone(student.id)} className="necta-input h-9 text-xs" /><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleSavePhone(student.id)}><Check className="h-4 w-4"/></Button></div></TableCell>
                            <TableCell className="text-center"><Button className="necta-button h-9 px-6 rounded-full font-black text-[10px] uppercase" onClick={() => handleSendCustomSms(student)} disabled={!phoneNumbers[student.id] || !customMessage.trim()}><Send className="mr-2 h-3.5 w-3.5"/> {t('send')}</Button></TableCell>
                            <TableCell className="text-center">{(sentStatuses[student.id] || 0) > 0 ? <Badge variant="success" className="bg-green-600"><Check className="mr-2 h-4 w-4" />{t('sent')}</Badge> : <Badge variant="secondary">{t('notYet')}</Badge>}</TableCell>
                        </TableRow>
                    ))}</TableBody>
                </Table>
            </div>
        </div>
    );
}

export default function MessagingPage() {
  const { profile, loading: profileLoading } = useUserProfile();
  const database = useDatabase();
  const [year, setYear] = useState('');
  const [className, setClassName] = useState('');
  const [stream, setStream] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [useProfessionalFormat, setUseProfessionalFormat] = useState(false);
  const [sortByPoints, setSortByPoints] = useState(true);
  const [phoneNumbers, setPhoneNumbers] = useState<Record<string, string>>({});
  const [messageType, setMessageType] = useState('results');

  const settingsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null), [database, profile]);
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);
  const studentsQuery = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/students`) : null), [database, profile]);
  const { data: allStudents, loading: studentsLoading } = useList<Student>(studentsQuery);
  const resultsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/results`) : null), [database, profile]);
  const { data: allResults, loading: resultsLoading } = useList<StudentResult>(resultsRef);

  const loading = profileLoading || settingsLoading || studentsLoading || resultsLoading;

  useEffect(() => { if (allStudents) { const phones: any = {}; allStudents.forEach(s => phones[s.id] = s.phone || ''); setPhoneNumbers(phones); } }, [allStudents]);
  
  const lang = settings?.educationLevel === 'Primary' ? (settings.language || 'sw') : 'en';
  const t = (key: string) => (translations[lang as 'sw'|'en'] as any)[key] || (translations.en as any)[key] || key;

  const availableYears = useMemo(() => (settings?.activeYears?.length ? settings.activeYears.map(String) : settings?.years?.map(String) || []).sort((a,b) => Number(b)-Number(a)), [settings]);
  const isYearLocked = availableYears.length === 1;
  useEffect(() => { if (isYearLocked) setYear(availableYears[0]); }, [isYearLocked, availableYears]);

  const isALevel = settings?.educationLevel === 'A-LEVEL';

  const classStreams = useMemo(() => {
    if (!className || !settings) return [];
    const isALevel = settings.educationLevel === 'A-LEVEL';
    const classSettings = settings.classSettings?.[className];
    
    if (isALevel) {
      return classSettings?.combinations?.length 
        ? classSettings.combinations 
        : (settings.combinations || []);
    }
    
    return classSettings?.streams?.length 
      ? classSettings.streams 
      : (settings.streams || []);
  }, [className, settings]);

  if (loading) return <main className="flex flex-1 items-center justify-center min-h-[400px]"><div className="animate-pulse-bright"><Logo showText={false} /></div></main>;

  return (
    <main className="flex flex-1 flex-col gap-4 p-2 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <div className="w-full max-w-7xl mx-auto space-y-6">
        <h1 className="text-xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground uppercase no-print px-2">{t('parentMessaging')}</h1>
        
        <div className="no-print space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4 px-2">
                <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">{t('selectYear')}</Label>
                    <Select value={year} onValueChange={setYear} disabled={isYearLocked}>
                        <SelectTrigger className="bg-white border-none shadow-sm h-11 text-xs md:text-sm">
                            <SelectValue placeholder={t('selectYear')} />
                        </SelectTrigger>
                        <SelectContent>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                    </Select>
                </div>
                <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">{t('selectClass')}</Label>
                    <Select value={className} onValueChange={c => { setClassName(c); setStream('all'); }} disabled={!year}>
                        <SelectTrigger className="bg-white border-none shadow-sm h-11 text-xs md:text-sm">
                            <SelectValue placeholder={t('selectClass')} />
                        </SelectTrigger>
                        <SelectContent>{(settings?.classes || []).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                </div>
                <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">{isALevel ? t('selectCombination') : t('selectStream')}</Label>
                    <Select value={stream} onValueChange={setStream} disabled={!className}>
                        <SelectTrigger className="bg-white border-none shadow-sm h-11 text-xs md:text-sm">
                            <SelectValue placeholder={isALevel ? t('selectCombination') : t('selectStream')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{isALevel ? t('allCombinations') : t('allStreams')}</SelectItem>
                            {!isALevel && <SelectItem value="none">{t('noStream')}</SelectItem>}
                            {classStreams?.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">{t('searchByName')}</Label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground opacity-30" />
                        <Input placeholder={t('searchByName')} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="bg-white border-none shadow-sm pl-10 h-11 text-xs md:text-sm" />
                    </div>
                </div>
            </div>
        </div>

        {year && className ? (
            <Tabs value={messageType} onValueChange={setMessageType} className="w-full">
                <TabsList className="grid w-full grid-cols-2 h-14 bg-muted/20 p-1 mb-6 no-print">
                    <TabsTrigger value="results" className="h-full font-black text-xs uppercase gap-2"><BookOpen className="h-4 w-4" /> {t('resultsMessage')}</TabsTrigger>
                    <TabsTrigger value="custom" className="h-full font-black text-xs uppercase gap-2"><MessageSquare className="h-4 w-4" /> {t('customMessage')}</TabsTrigger>
                </TabsList>
                <TabsContent value="results">
                    <ResultsMessagingTab settings={settings} allStudents={allStudents} allResults={allResults} profile={profile} year={year} className={className} stream={stream} searchTerm={searchTerm} phoneNumbers={phoneNumbers} setPhoneNumbers={setPhoneNumbers} loading={loading} t={t} lang={lang} useProfessionalFormat={useProfessionalFormat} setUseProfessionalFormat={setUseProfessionalFormat} sortByPoints={sortByPoints} setSortByPoints={setSortByPoints} />
                </TabsContent>
                <TabsContent value="custom">
                    <CustomMessagingTab allStudents={allStudents} year={year} className={className} stream={stream} searchTerm={searchTerm} phoneNumbers={phoneNumbers} setPhoneNumbers={setPhoneNumbers} t={t} />
                </TabsContent>
            </Tabs>
        ) : <div className="necta-results-container flex flex-1 items-center justify-center min-h-[400px] border-4 border-dashed rounded-[3rem] bg-white/50 opacity-30 text-center"><h3 className="necta-header text-2xl font-black uppercase">{t('pleaseSelectYearAndClass')}</h3></div>}
      </div>
    </main>
  );
}
