'use client';

import { useState, useMemo, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  KeyRound, 
  Settings, 
  Calendar, 
  PenSquare, 
  Link as LinkIcon, 
  Loader2, 
  BookText, 
  LogOut, 
  Eye, 
  EyeOff, 
  Shield, 
  Plus, 
  Trash2, 
  KeySquare, 
  Languages, 
  Briefcase, 
  BarChart, 
  UserCheck, 
  UserX, 
  UserCog, 
  Inbox, 
  ShieldCheck, 
  Upload, 
  User, 
  Save, 
  FileOutput, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  Mail, 
  AlertTriangle, 
  Stamp, 
  GraduationCap, 
  Users, 
  Info, 
  Sliders, 
  CalendarRange, 
  RefreshCw, 
  BookCheck, 
  X,
  Hash,
  ListOrdered,
  CheckCircle2,
  ListFilter,
  MegaphoneOff,
  Sparkles,
  Globe,
  UserSquare2,
  ImageIcon
} from 'lucide-react';
import { useDatabase, useObject, useUserProfile, useList } from '@/firebase';
import { ref, type DatabaseReference, set, child, update, remove, push, get } from 'firebase/database';
import type { SchoolSettings, UserProfile, StudentResult, TeacherProfile, Subject, SchoolLeader, TransferLetter, Student } from '@/lib/types';
import { toast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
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
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { format } from 'date-fns';
import { Logo } from '@/components/logo';
import { SchoolPosterStudio } from '@/components/school-poster-studio';

const translations = {
    sw: {
      academicOfficeDashboard: 'Dashboard ya Ofisi ya Taaluma',
      logout: 'Toka',
      yearAndReports: 'Mwaka & Ripoti',
      systemAndData: 'Mfumo & Data',
      mainAdmin: 'Utawala Mkuu',
      resultsControl: 'Uthibiti wa Matokeo',
      leadership: 'Uongozi wa Shule',
      activeAcademicYears: 'Miaka ya Masomo Inayotumika',
      activeYearsDesc: 'Chagua miaka inayotumika kwa uingizaji wa data. Kama mmoja umechaguliwa, utafungiwa.',
      reportCustomization: 'Ubinafsishaji wa Ripoti',
      reportCustomizationDesc: 'Binafsisha tarehe, sahihi, na muonekano wa ripoti. Mabadiliko huhifadhiwa kiotomatiki.',
      schoolClosingDate: 'Tarehe ya Kufunga Shule',
      schoolOpeningDate: 'Tarehe ya Kufungua Shule',
      headteacherSignature: 'Sahihi ya Mwalimu Mkuu (Maandishi)',
      classTeacherSignature: 'Sahihi ya Mwalimu wa Darasa (Maandishi)',
      systemAndBranding: 'Mipangilio ya Mfumo na Chapa',
      systemAndBrandingDesc: 'Dhibiti nembo ya shule, washa/zima vipengele, na sasisha usalama.',
      schoolLogoUrl: 'URL ya Nembo ya Shule',
      schoolStampUrl: 'Picha ya Mhuri wa Shule',
      schoolStampSize: 'Ukubwa wa Mhuri (Pixels)',
      examIdPrefix: 'Namba ya Utambulisho wa Shule (Exam Prefix)',
      examIdPrefixDesc: 'Weka kiambishi awali maalum (mf. S001). Chagua mpangilio wa madarasa hapo chini, kisha bonyeza "SASISHA".',
      systemLanguage: 'Lugha ya Mfumo',
      systemLanguageDesc: 'Chagua lugha itakayotumika kwenye mfumo wote kwa shule yako.',
      kiswahili: 'Kiswahili',
      english: 'English',
      hideEdit: 'Ficha Kitufe cha Kuhariri Matokeo',
      hideEditDesc: 'Ficha kitufe cha "Hariri" kwenye jedwali la hali ya uingizaji matokeo (Enter Results).',
      hideSettings: 'Ficha Menyu ya Mipangilio',
      hideSettingsDesc: 'Ficha ukurasa wa Mipangilio kwenye menyu kuu.',
      academicOfficePassword: 'Nenosiri la Ofisi ya Taaluma',
      resultsCabinetPassword: 'Nenosiri la Benki ya Matokeo',
      enterNewPassword: 'Ingiza nenosiri jipya',
      savePassword: 'Hifadhi Nenosiri',
      reportHeaderCustomization: 'Ubinafsishaji vya Vichwa vya Ripoti',
      reportHeaderCustomizationDesc: 'Binafsisha vifupisho vya masomo kwenye ripoti na karatasi za matokeo. Mabadiliko huhifadhiwa kiotomatiki.',
      lockSchoolSystem: 'Funga Mfumo wa Shule',
      lockSchoolSystemDesc: 'Washa kipengele hiki ili kufunga mfumo kwa watumiaji wengine (k.m. wazazi) na kuonyesha ujumbe maalum.',
      lockSystem: 'Funga Mfumo',
      lockSystemDesc: 'Zuia watumiaji wengine wasione vipengele vya mfumo.',
      lockdownReason: 'Sababu ya Kufunga Mfumo',
      lockdownReasonPlaceholder: "Andika ujumbe utakaowaonekea watumiaji, k.m., 'Mfumo umefungwa kwa ajili ya matengenezo, utarejea hivi karibuni.'",
      manageNoticeBoard: 'Dhibiti Ubao wa Matangazo',
      manageNoticeBoardDesc: 'Weka matangazo yatakayoonekana kwenye dashboard kuu ya shule.',
      noticeTitle: 'Kichwa cha Tangazo',
      noticeDescription: 'Maelezeo ya Tangazo',
      noticePoints: 'Hoja za Tangazo',
      addPoint: 'Ongeza Hoja',
      noticeVisibility: 'Uonekano wa Tangazo',
      internalOnly: 'Ofisini Tu (Walimu & Mkuu)',
      publicToAll: 'Wote (Wazazi & Wanafunzi)',
      noticeBg: 'Picha ya Mandhari ya Tangazo',
      academicOfficeAccess: 'Ufikiaji wa Ofisi ya Taaluma',
      enterPasswordToProceed: 'Tafadhali ingiza nenosiri ili kuendelee.',
      passwordNotSet: 'Nenosiri halijawekwa. Tafadhali wasiliana na msimamizi.',
      incorrectPassword: 'Nenosiri si sahihi. Tafadhali jaribu tena.',
      useDefaultPassword: 'Tumia nenosiri la awali: ',
      goBack: 'Rudi Nyuma',
      enter: 'Ingia',
      lockAllResults: 'Funga Matokeo Yote',
      lockAllResultsDesc: 'Zuia wanafunzi na wazazi wote wasione matokeo yoyote. Ujumbe maalum utaonyeshwa.',
      lockAnnualReport: 'Funga Ripoti ya Mwaka',
      lockAnnualReportDesc: 'Zuia wanafunzi na wazazi wasione ripoti ya mwaka mzima mpaka hapo itakapotolewa rasmi.',
      hideClassPerformance: 'Ficha Uchambuzi wa Ufaulu wa Darasa',
      hideClassPerformanceDesc: 'Zuia wazazi na wanafunzi wasione jedwali la mgawanyo wa madaraja/gredi kwa darasa zima.',
      studentLandingSwitch: 'Mwanafunzi/Mzazi Akianza Afikie Dashboard Kwanza',
      studentLandingSwitchDesc: 'Ikiwa imezimwa (Chaguo-msingi), mzazi au mwanafunzi akiingia atafikia moja kwa moja kwenye Matokeo Yangu (My CA). Ikiwashwa, atafikia kwenye Dashboard kwanza.',
      perExamVisibility: 'Ruhusu Mitihani Maalum',
      perExamVisibilityDesc: 'Chagua ni mitihani ipi kwa kila darasa ndiyo itaonekana kwa wazazi/wanafunzi.',
      noExamsWithResults: 'Hakuna mitihani yenye matokeo kwa darasa hili bado.',
      teacherManagement: 'Usimamizi wa Walimu',
      teacherManagementDesc: 'Thibitisha, kataa, zuia na dhibiti walimu wote waliojisajili shuleni kwako.',
      pendingApproval: 'Wanasubiri Uthibitisho',
      activeTeachers: 'Walimu Waliothibitishwa',
      blockedTeachers: 'Walimu Waliozuiliwa',
      approve: 'Thibitisha',
      reject: 'Kataa',
      block: 'Zuia',
      unblock: 'Ondoa Kizuizi',
      viewAssignments: 'Tazama Majukumu',
      noPendingTeachers: 'Hakuna walimu wanaosubiri kuthibitishwa.',
      noActiveTeachers: 'Hakuna walimu waliothibitishwa.',
      noBlockedTeachers: 'Hakuna walimu waliozuiliwa.',
      teacherApproved: 'Mwalimu Amethibitishwa!',
      teacherRejected: 'Usajili wa Mwalimu Umekataliwa.',
      teacherBlocked: 'Mwalimu Amezuiliwa',
      teacherBlockedDesc: 'Mwalimu sasa amezuiliwa na hawezi kuingia kwenye mfumo.',
      teacherUnblocked: 'Mwalimu Ameruhusiwa!',
      teacherUnblockedDesc: 'Mwalimu sasa anaweza kuingia tena kwenye mfumo.',
      error: 'Hitilafu',
      restoreDefault: 'Rejesha Chaguomsingi',
      manageLeadership: 'Dhibiti Viongozi wa Shule',
      manageLeadershipDesc: 'Ongeza, hariri, na ondoa viongozi wa shule na picha zao.',
      leaderName: 'Jina la Kiongozi',
      leaderTitle: 'Cheo',
      leaderNamePlaceholder: 'David Malosha',
      leaderPhone: 'Namba ya Simu',
      leaderPhoto: 'Picha ya Kiongozi (Base64)',
      addLeader: 'Ongeza Kiongozi',
      saveLeadership: 'Hifadhi Uongozi',
      success: 'Imefanikiwa',
      transferRequests: 'Barua za Kuhama',
      noTransferRequests: 'Hakuna barua za kuhama kwa sasa.',
      processTransfer: 'Pangia Mwalimu Mpya',
      newTeacherName: 'Jina la Mwalimu Mpya',
      newTeacherEmail: 'Email ya Mwalimu Mpya',
      transferProcessed: 'Majukumu yamehamishwa kwa mwalimu mpya.',
      instructionTitle: 'HATUA MUHIMU ZA MAKABIDHIANO:',
      instructionDesc: 'Baada ya kubonyeza "Kamilisha Makabidhiano", mwalimu mpya akifika mwambie afungue ukurasa wa "Jisajili" (Register) na atumie Email ile ile uliyoiandika hapa. Mfumo utamtambua na kumpa masomo haya yenyewe.',
      studentPromotion: 'Upandishaji Madarasa',
      promoteStudents: 'Pandisha Wanafunzi',
      promotionDesc: 'Hamisha wanafunzi kwenda darasa la mbele. Data zote (gender, phone, photo, exam no) zitahamia salama isipokuwa matokeo ya nyuma ambayo yatabaki darasa la awali.',
      sourceYear: 'Mwaka wa Sasa',
      sourceClass: 'Darasa la Sasa',
      sourceStream: 'Mkondo wa Sasa',
      targetYear: 'Mwaka wa Kupanda',
      targetClass: 'Darasa la Kupanda',
      targetStream: 'Mkondo wa Kupanda',
      selectStudentsToPromote: 'Chagua Wanafunzi',
      promoteSelected: 'KAMILISHA UPANDISHAJI',
      promoting: 'Inapandisha...',
      promotionSuccess: 'Wanafunzi wamepandishwa darasa kwa mafanikio.',
      noStudentsToPromote: 'Hakuna wanafunzi waliopatikana kwa vigezo hivi.',
      allStreams: 'Mikondo Yote',
      noStream: 'Haina Mkondo',
      sameStream: 'Mkondo Ule Ule',
      updateGlobalExamIds: 'SASISHA NAMBA POTE',
      confirmUpdateExamIds: 'Je, una uhakika unataka kusasisha namba za mitihani za wanafunzi wote <b>{count}</b> kwa kutumia mpangilio uliochagua?',
      editAssignments: 'Badili Majukumu',
      assignmentsTitle: 'Majukumu ya Ufundishaji kwa: {name}',
      saveAssignments: 'Hifadhi Majukumu',
      noStreamLabel: 'Jumla (No Stream)',
      alreadyOccupied: 'Tayari lina mwalimu',
      cancel: 'Ghairi',
      transferSalutation: 'KWA MKUU WA SHULE,',
      transferRef: 'YAH: TAARIFA RASMI YA KUHAMA NA KUKABIDHI MAJUKUMU',
      transferBody: 'Mimi mwalimu {name} nimekuwa nikifundisha hapa kwa kipindi cha {period}. Ninakabidhi rasmi majukumu ya ufundishaji kwa masomo yafuatayo ili mwalimu mwingine apangiwe kuendelea pale nilipoishia:',
      startingNo: 'Namba ya Kuanzia',
      sequenceOrdering: 'Panga Mlolongo wa Namba (Sequence)',
      sequenceDesc: 'Gusa darasa/mchepuo kwa mpangilio unaoutaka ili kuanza kupewa namba (1, 2, 3...)',
      resetSequence: 'Anza Upya Mpangilio',
      sortingCriteria: 'Mpangilio wa Majina',
      alphabetical: 'Ki-Alfabeti (A-Z)',
      femaleFirst: 'Wasichana Kwanza',
      maleFirst: 'Wavulana Kwanza',
      hideDirector: 'Ficha Matangazo ya MRS (Kitaifa)',
      hideMotivation: 'Ficha Nukuu za Motisha',
      hideMotivationDesc: 'Zima nukuu za kila siku zisishitokeze kwenye dashboard.',
      hideSchoolNotice: 'Ficha Tangazo la Shule',
      hideSchoolNoticeDesc: 'Zima tangazo lisionekane kwenye dashboard ikiwa hutaki kutoa tangazo kwa sasa.',
      dashboardOrder: 'Mpangilio wa Dashibodi (Priority)',
      dashboardOrderDesc: 'Panga ni kipi kianze kuonekana kwa juu (1 = Kwanza kabisa).',
      orderNotice: 'Tangazo la Shule',
      orderDirector: 'Tangazo la MRS (Kitaifa)',
      orderMotivation: 'Nukuu za Motisha',
    },
    en: {
      academicOfficeDashboard: 'Academic Office Dashboard',
      logout: 'Logout',
      yearAndReports: 'Year & Reports',
      systemAndData: 'System & Data',
      mainAdmin: 'Administration',
      resultsControl: 'Results Control',
      leadership: 'School Leadership',
      activeAcademicYears: 'Active Academic Years',
      activeYearsDesc: 'Select which years are active for data entry. If only one is selected, it will be locked across the system.',
      reportCustomization: 'Report Customization',
      reportCustomizationDesc: 'Customize dates, signatures, and visibility of elements on reports. Changes save automatically.',
      schoolClosingDate: 'School Closing Date',
      schoolOpeningDate: 'School Opening Date',
      headteacherSignature: "Headteacher's Signature (Text)",
      classTeacherSignature: "Class Teacher's Signature (Text)",
      systemAndBranding: 'System & Branding Settings',
      systemAndBrandingDesc: 'Manage school logo, toggle features, and update security.',
      schoolLogoUrl: 'School Logo URL',
      schoolStampUrl: 'School Stamp Image',
      schoolStampSize: 'Stamp Size (Pixels)',
      examIdPrefix: 'School Identification Number (Exam Prefix)',
      examIdPrefixDesc: 'Set a custom prefix (e.g. S001). Click classes below to set ordering (1, 2, 3), then click "UPDATE".',
      systemLanguage: 'System Language',
      systemLanguageDesc: 'Choose the language to be used throughout the system for your school.',
      kiswahili: 'Kiswahili',
      english: 'English',
      hideEdit: 'Hide Result Edit Button',
      hideEditDesc: 'Hide the "Edit" button on the result entry status table (Enter Results).',
      hideSettings: 'Hide Settings Menu',
      hideSettingsDesc: 'Hide the Settings page from the main sidebar.',
      academicOfficePassword: 'Academic Office Password',
      resultsCabinetPassword: 'Bank of Results Password',
      enterNewPassword: 'Enter new password',
      savePassword: 'Save Password',
      reportHeaderCustomization: 'Report Header Customization',
      reportHeaderCustomizationDesc: 'Customize abbreviations for subject headers in reports and result sheets. Changes are saved automatically.',
      lockSchoolSystem: 'Lock School System',
      lockSchoolSystemDesc: 'Enable this feature to lock the system for other users (e.g., parents) and display a custom message.',
      lockSystem: 'Lock System',
      lockSystemDesc: 'Prevent other users from seeing system features.',
      lockdownReason: 'Reason for System Lockdown',
      lockdownReasonPlaceholder: "Write a message that will appear to users, e.g., 'The system is down for maintenance, it will be back soon.'",
      manageNoticeBoard: 'Manage Notice Board',
      manageNoticeBoardDesc: 'Set announcements that will appear on the main school dashboard.',
      noticeTitle: 'Announcement Title',
      noticeDescription: 'Announcement Description',
      noticePoints: 'Announcement Points',
      addPoint: 'Add Point',
      noticeVisibility: 'Notice Visibility',
      internalOnly: 'Internal (Teachers & Head)',
      publicToAll: 'Public (Parents & Students)',
      noticeBg: 'Notice Background Image',
      academicOfficeAccess: 'Academic Office Access',
      enterPasswordToProceed: 'Please enter the password to proceed.',
      passwordNotSet: 'Password is not set. Please contact an administrator.',
      incorrectPassword: 'Password is incorrect. Please try again.',
      useDefaultPassword: 'Use the default password: ',
      goBack: 'Go Back',
      enter: 'Enter',
      lockAllResults: 'Lock All Results',
      lockAllResultsDesc: 'Prevent all students and parents from seeing any results. A custom message will be shown.',
      lockAnnualReport: 'Lock Annual Report',
      lockAnnualReportDesc: 'Prevent students and parents from seeing the full year report until it is officially released.',
      hideClassPerformance: 'Hide Class Performance Analysis',
      hideClassPerformanceDesc: 'Prevent parents and students from seeing the grade/division distribution table for the entire class.',
      studentLandingSwitch: 'Student/Parent Login Lands on Dashboard First',
      studentLandingSwitchDesc: 'When OFF (Default), students and parents land directly on My CA upon login. When ON, they land on the main Student Dashboard first.',
      perExamVisibility: 'Per-Exam Visibility',
      perExamVisibilityDesc: 'Choose which exams for each class are visible to parents/students.',
      noExamsWithResults: 'No exams with results for this class yet.',
      teacherManagement: 'Teacher Management',
      teacherManagementDesc: 'Approve, reject, block, and manage all teachers registered to your school.',
      pendingApproval: 'Pending Approval',
      activeTeachers: 'Active Teachers',
      blockedTeachers: 'Blocked Teachers',
      approve: 'Approve',
      reject: 'Reject',
      block: 'Block',
      unblock: 'Unblock',
      viewAssignments: 'View Assignments',
      noPendingTeachers: 'No pending teachers to approve.',
      noActiveTeachers: 'There are no active teachers.',
      noBlockedTeachers: 'There are no blocked teachers.',
      teacherApproved: 'Teacher Approved!',
      teacherRejected: 'Teacher Registration Rejected.',
      teacherBlocked: 'Teacher Blocked',
      teacherBlockedDesc: 'The teacher has been blocked and cannot access the system.',
      teacherUnblocked: 'Teacher Unblocked!',
      teacherUnblockedDesc: 'The teacher can now access the system.',
      error: 'Error',
      restoreDefault: 'Restore Default',
      manageLeadership: 'Manage School Leadership',
      manageLeadershipDesc: 'Add, edit, and remove school leaders and their photos.',
      leaderName: 'Leader Name',
      leaderTitle: 'Title/Role',
      leaderPhone: 'Phone Number',
      leaderPhoto: 'Leader Photo (Base64)',
      addLeader: 'Add Leader',
      saveLeadership: 'Save Leadership',
      success: 'Success',
      transferRequests: 'Transfer Letters',
      noTransferRequests: 'No transfer requests at this time.',
      processTransfer: 'Assign New Teacher',
      newTeacherName: 'New Teacher Name',
      newTeacherEmail: 'New Teacher Email',
      transferProcessed: 'Assignments transferred to the new teacher.',
      instructionTitle: 'IMPORTANT HANDOVER STEPS:',
      instructionDesc: 'After clicking "Complete Handover", tell the new teacher to visit the "Register" page and use the EXACT email you entered here. The system will automatically recognize them and link these subjects.',
      studentPromotion: 'Student Promotion',
      promoteStudents: 'Promote Students',
      promotionDesc: 'Move students to the next class. All data (gender, phone, photo, exam no) will be preserved, while past results remain in the previous class records.',
      sourceYear: 'Current Year',
      sourceClass: 'Current Class',
      sourceStream: 'Current Stream',
      targetYear: 'Target Year',
      targetClass: 'Target Class',
      targetStream: 'Target Stream',
      selectStudentsToPromote: 'Select Students',
      promoteSelected: 'COMPLETE PROMOTION',
      promoting: 'Promoting...',
      promotionSuccess: 'Students promoted successfully.',
      noStudentsToPromote: 'No students found for these criteria.',
      allStreams: 'All Streams',
      noStream: 'No Stream',
      sameStream: 'Same Stream',
      updateGlobalExamIds: 'GENERATE ALL NUMBERS',
      confirmUpdateExamIds: 'Are you sure you want to update all <b>{count}</b> students with the new school identification sequence?',
      editAssignments: 'Manage Assignments',
      assignmentsTitle: 'Teaching Assignments for: {name}',
      saveAssignments: 'Save Assignments',
      noStreamLabel: 'General (No Stream)',
      alreadyOccupied: 'Already assigned',
      cancel: 'Cancel',
      transferSalutation: 'TO THE HEAD OF SCHOOL,',
      transferRef: 'REF: OFFICIAL NOTICE OF TRANSFER AND HANDOVER OF RESPONSIBILITIES',
      transferBody: 'I, teacher {name}, have been teaching at this station for a period of {period}. I officially hand over my teaching responsibilities for the following subjects so that another teacher can be assigned to continue from where I left off:',
      startingNo: 'Starting No.',
      sequenceOrdering: 'Ordering Sequence',
      sequenceDesc: 'Tap classes/combos in the order you want them numbered (1, 2, 3...)',
      resetSequence: 'Reset Ordering',
      sortingCriteria: 'Name Sorting Criteria',
      alphabetical: 'Alphabetical (A-Z)',
      femaleFirst: 'Female First',
      maleFirst: 'Male First',
      hideDirector: 'Hide MRS Broadcasts (National)',
      hideMotivation: 'Hide Motivation Quotes',
      hideMotivationDesc: 'Disable daily motivation quotes from appearing on the dashboard.',
      hideSchoolNotice: 'Hide School Announcement',
      hideSchoolNoticeDesc: 'Disable the school announcement from appearing on the dashboard.',
      dashboardOrder: 'Dashboard Display Order',
      dashboardOrderDesc: 'Set the priority of items (1 = Highest / Appears first).',
      orderNotice: 'School Announcement',
      orderDirector: 'MRS Broadcast (National)',
      orderMotivation: 'Motivation Quotes',
    }
};

const rebuildOccupiedSlots = (teachers: TeacherProfile[], schoolId: string) => {
    const slots: Record<string, string> = {};
    const sanitizeKey = (key: string) => key.replace(/[.#$[\]/]/g, '_');

    teachers.forEach(t => {
        if (t.schoolId === schoolId && t.assignments && !t.isPreRegistered && t.status === 'active') {
            Object.entries(t.assignments).forEach(([className, streams]) => {
                Object.entries(streams).forEach(([streamName, subjects]) => {
                    subjects.forEach(subject => {
                        const rawKey = `${className}|${streamName}|${subject}`;
                        const key = sanitizeKey(rawKey);
                        slots[key] = t.name;
                    });
                });
            });
        }
    });
    return slots;
};

function AssignmentManager({ teacher, settings, t, onSave, onCancel, occupiedSlots }: { teacher: TeacherProfile, settings: SchoolSettings, t: (key: string) => string, onSave: (assignments: TeacherProfile['assignments']) => void, onCancel: () => void, occupiedSlots: Map<string, string> }) {
    const [localAssignments, setLocalAssignments] = useState<TeacherProfile['assignments']>(teacher.assignments ? JSON.parse(JSON.stringify(teacher.assignments)) : {});
    const [isSaving, setIsSaving] = useState(false);

    const handleToggleSubject = (className: string, streamName: string, subjectName: string) => {
        setLocalAssignments(prev => {
            const next = { ...prev };
            if (!next[className]) next[className] = {};
            if (!next[className][streamName]) next[className][streamName] = [];
            const subjects = [...next[className][streamName]];
            const index = subjects.indexOf(subjectName);
            if (index > -1) subjects.splice(index, 1);
            else subjects.push(subjectName);
            
            if (subjects.length === 0) {
                delete next[className][streamName];
                if (Object.keys(next[className]).length === 0) delete next[className];
            } else {
                next[className][streamName] = subjects;
            }
            return next;
        });
    };

    const handleSave = async () => {
        setIsSaving(true);
        await onSave(localAssignments);
        setIsSaving(false);
    };

    return (
        <Card className="animate-in fade-in zoom-in-95 duration-300 border-2 border-primary/20 shadow-2xl rounded-[2rem] overflow-hidden bg-white">
            <CardHeader className="bg-slate-900 text-white p-6 border-b">
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-xl font-black uppercase tracking-tight">{t('assignmentsTitle').replace('{name}', teacher.name.toUpperCase())}</CardTitle>
                        <CardDescription className="text-slate-400 font-medium">{teacher.email}</CardDescription>
                    </div>
                    <Button variant="ghost" size="icon" onClick={onCancel} className="text-white hover:bg-white/10 rounded-full"><X className="h-6 w-6"/></Button>
                </div>
            </CardHeader>
            <CardContent className="p-6 max-h-[60vh] overflow-y-auto space-y-8">
                {settings.classes.map(className => {
                    const classSpecific = settings.classSettings?.[className];
                    const isALevel = settings.educationLevel === 'A-LEVEL';
                    const combinationSubjects = classSpecific?.combinationSubjects || settings.combinationSubjects || {};
                    const streams = Array.from(new Set(['_general', ...(isALevel ? (classSpecific?.combinations || settings.combinations || []) : (classSpecific?.streams || settings.streams || []))]));

                    return (
                        <div key={className} className="space-y-4">
                            <div className="flex items-center gap-2 border-b pb-1">
                                <GraduationCap className="h-5 w-5 text-primary" />
                                <h3 className="font-black text-base uppercase tracking-tight text-slate-800">{className}</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {streams.map(streamName => {
                                    let subjectsToDisplay: string[] = [];
                                    if (isALevel && streamName !== '_general') {
                                        const comboData = combinationSubjects[streamName];
                                        if (comboData) subjectsToDisplay = [...(comboData.core || []), ...(comboData.nonCore || [])];
                                        else subjectsToDisplay = (classSpecific?.subjects ?? settings.subjects || []).map(s => typeof s === 'string' ? s : s.name);
                                    } else {
                                        subjectsToDisplay = (classSpecific?.subjects ?? settings.subjects || []).map(s => typeof s === 'string' ? s : s.name);
                                    }

                                    return (
                                        <div key={streamName} className="p-4 border rounded-2xl bg-muted/5 space-y-3 shadow-inner">
                                            <p className="text-[10px] font-black uppercase text-primary tracking-widest mb-2">
                                                {streamName === '_general' ? t('noStreamLabel').toUpperCase() : streamName.toUpperCase()}
                                            </p>
                                            <div className="grid grid-cols-1 gap-2">
                                                {subjectsToDisplay.map(subjectName => {
                                                    const isChecked = localAssignments[className]?.[streamName]?.includes(subjectName);
                                                    const sanitizeKey = (key: string) => key.replace(/[.#$[\]/]/g, '_');
                                                    const slotKey = sanitizeKey(`${className}|${streamName}|${subjectName}`);
                                                    const occupyingTeacher = occupiedSlots.get(slotKey);
                                                    
                                                    return (
                                                        <div key={subjectName} className={cn(
                                                            "flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer",
                                                            isChecked ? "bg-primary/10 border-primary/30 shadow-sm" : 
                                                            occupyingTeacher ? "bg-red-50 border-red-100 opacity-60" : "bg-white border-slate-100 shadow-sm"
                                                        )} onClick={() => handleToggleSubject(className, streamName, subjectName)}>
                                                            <div className="flex items-center gap-3">
                                                                <Checkbox 
                                                                    id={`${className}-${streamName}-${subjectName}`} 
                                                                    checked={isChecked} 
                                                                    onCheckedChange={() => handleToggleSubject(className, streamName, subjectName)} 
                                                                    className="h-5 w-5"
                                                                />
                                                                <div className="flex flex-col leading-tight">
                                                                    <label className="text-xs font-black uppercase text-slate-700 cursor-pointer select-none">
                                                                        {subjectName}
                                                                    </label>
                                                                    {occupyingTeacher && occupyingTeacher !== teacher.name && (
                                                                        <span className="text-[8px] font-black text-red-600 uppercase tracking-tighter">
                                                                            {t('alreadyOccupied')}: {occupyingTeacher}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            {isChecked && <Badge className="text-[7px] font-black h-4 px-1.5 bg-green-600">SELECTED</Badge>}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </CardContent>
            <CardFooter className="p-6 border-t bg-muted/10 gap-3">
                <Button variant="outline" onClick={onCancel} className="flex-1 h-12 rounded-xl font-bold uppercase text-xs">CANCEL</Button>
                <Button onClick={handleSave} disabled={isSaving} className="flex-1 h-12 necta-button rounded-xl font-black uppercase tracking-widest text-xs shadow-xl shadow-primary/20">
                    {isSaving ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                    {t('saveAssignments')}
                </Button>
            </CardFooter>
        </Card>
    );
}

function PromotionManager({ t, profile, database, settings, allStudents }: { t: (key: string) => string, profile: UserProfile, database: any, settings: SchoolSettings, allStudents: Student[] | null }) {
    const [sourceYear, setSourceYear] = useState('');
    const [sourceClass, setSourceClass] = useState('');
    const [sourceStream, setSourceStream] = useState('all');
    const [targetYear, setTargetYear] = useState('');
    const [targetClass, setTargetClass] = useState('');
    const [targetStream, setTargetStream] = useState('same');
    const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
    const [isPromoting, setIsPromoting] = useState(false);

    const isALevel = settings.educationLevel === 'A-LEVEL';
    const isSw = settings.language !== 'en';

    const studentsToPromote = useMemo(() => {
        if (!allStudents || !sourceYear || !sourceClass) return [];
        return allStudents.filter(s => 
            String(s.year) === sourceYear && 
            s.class === sourceClass &&
            (sourceStream === 'all' || s.stream === sourceStream || (sourceStream === 'none' && !s.stream))
        ).sort((a,b) => a.name.localeCompare(b.name));
    }, [allStudents, sourceYear, sourceClass, sourceStream]);

    const availableYears = useMemo(() => {
        const setY = new Set((settings.years || []).map(Number));
        if (sourceYear && !isNaN(Number(sourceYear))) {
            setY.add(Number(sourceYear) + 1);
        }
        return Array.from(setY).sort((a, b) => b - a).map(String);
    }, [settings.years, sourceYear]);

    // Auto-suggest next year when sourceYear is chosen
    useEffect(() => {
        if (sourceYear && !targetYear) {
            setTargetYear(String(Number(sourceYear) + 1));
        }
    }, [sourceYear, targetYear]);

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedStudents(studentsToPromote.map(s => s.id));
        } else {
            setSelectedStudents([]);
        }
    };

    const handleToggleStudent = (id: string, checked: boolean) => {
        if (checked) {
            setSelectedStudents([...selectedStudents, id]);
        } else {
            setSelectedStudents(selectedStudents.filter(sid => sid !== id));
        }
    };

    const handlePromote = async () => {
        if (!database || !targetYear || !targetClass || selectedStudents.length === 0) {
            toast({ variant: 'destructive', title: t('error'), description: 'Please fill all promotion fields and select students.' });
            return;
        }
        if (sourceYear === targetYear && sourceClass === targetClass) {
            toast({
                variant: 'destructive',
                title: t('error'),
                description: isSw
                    ? 'Mwaka na darasa unalohamia haviwezi kuwa sawa na unalotoka. Chagua mwaka au darasa la mbele.'
                    : 'Target year and class cannot be identical to source year and class.',
            });
            return;
        }

        setIsPromoting(true);
        try {
            const updates: { [key: string]: any } = {};
            const targetYearNum = Number(targetYear);
            const sourceYearNum = Number(sourceYear);

            // Ensure targetYear exists in settings.years & settings.activeYears so past and new years remain selectable
            const existingYears = (settings.years || []).map(Number);
            if (!existingYears.includes(targetYearNum)) {
                updates[`schools/${profile.schoolId}/settings/years`] = Array.from(new Set([...existingYears, targetYearNum])).sort((a, b) => a - b);
            }
            const existingActive = (settings.activeYears || settings.years || []).map(Number);
            if (!existingActive.includes(targetYearNum)) {
                updates[`schools/${profile.schoolId}/settings/activeYears`] = Array.from(new Set([...existingActive, targetYearNum])).sort((a, b) => a - b);
            }

            selectedStudents.forEach(id => {
                const student = studentsToPromote.find(s => s.id === id);
                if (student) {
                    const studentRefPath = `schools/${profile.schoolId}/students/${id}`;
                    // Save immutable Academic History snapshot for sourceYear BEFORE moving to targetYear
                    updates[`${studentRefPath}/academicHistory/${sourceYear}`] = {
                        year: sourceYearNum,
                        class: student.class,
                        stream: student.stream || '',
                        examId: student.examId || '',
                        promotedAt: Date.now(),
                        promotedToYear: targetYearNum,
                        promotedToClass: targetClass,
                    };
                    updates[`${studentRefPath}/year`] = targetYearNum;
                    updates[`${studentRefPath}/class`] = targetClass;
                    if (targetStream !== 'same') {
                        updates[`${studentRefPath}/stream`] = targetStream === 'none' ? '' : targetStream;
                    }
                }
            });

            await update(ref(database), updates);
            toast({
                title: t('success'),
                description: isSw
                    ? `Wanafunzi ${selectedStudents.length} wamehamishwa kwenda ${targetClass} (${targetYear}). Historia na matokeo ya ${sourceYear} yamehifadhiwa salama.`
                    : `${selectedStudents.length} students promoted to ${targetClass} (${targetYear}) with ${sourceYear} history safely preserved.`,
                variant: 'success',
            });
            setSelectedStudents([]);
            setSourceYear('');
            setSourceClass('');
            setSourceStream('all');
            setTargetYear('');
            setTargetClass('');
            setTargetStream('same');
        } catch (error: any) {
            toast({ variant: 'destructive', title: t('error'), description: error.message });
        } finally {
            setIsPromoting(false);
        }
    };

    const sourceStreams = useMemo(() => {
        if (!sourceClass || !settings) return [];
        const classSettings = settings.classSettings?.[sourceClass];
        if (isALevel) return classSettings?.combinations || settings.combinations || [];
        return classSettings?.streams || settings.streams || [];
    }, [sourceClass, settings, isALevel]);

    const targetStreams = useMemo(() => {
        if (!targetClass || !settings) return [];
        const classSettings = settings.classSettings?.[targetClass];
        if (isALevel) return classSettings?.combinations || settings.combinations || [];
        return classSettings?.streams || settings.streams || [];
    }, [targetClass, settings, isALevel]);

    return (
        <Card className="necta-results-container p-0">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 necta-header">
                    <Users className="h-5 w-5"/> {t('studentPromotion')}
                </CardTitle>
                <CardDescription className="text-center">{t('promotionDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Scholarly 4-Step Safe Promotion Guide */}
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 sm:p-5 space-y-3">
                    <div className="flex items-center gap-2 text-indigo-900 font-bold text-xs sm:text-sm uppercase tracking-wide">
                        <ShieldCheck className="h-4 w-4 text-indigo-700 shrink-0" />
                        {isSw
                            ? 'Mbinu Bora na Hatua 4 za Kupandisha Madarasa Bila Kupoteza Data za Nyuma'
                            : 'Scholarly 4-Step Safe Promotion Guide (Zero Data Loss)'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs text-slate-700">
                        <div className="bg-white border border-indigo-100 rounded-lg p-3 space-y-1">
                            <p className="font-bold text-indigo-900">1. {isSw ? 'Hifadhi Benki (Bora Zaidi)' : 'Archive Snapshot'}</p>
                            <p className="leading-relaxed">
                                {isSw
                                    ? 'Kabla ya kuhamisha, unaweza kuhifadhi nakala ya mitihani ya mwaka unaotoka kwenye Bank of Results kwa kumbukumbu za kudumu.'
                                    : 'Before promoting, optionally archive finished exams in Bank of Results for permanent snapshots.'}
                            </p>
                        </div>
                        <div className="bg-white border border-indigo-100 rounded-lg p-3 space-y-1">
                            <p className="font-bold text-indigo-900">2. {isSw ? 'Chagua Unapotoka & Unapohamia' : 'Select Source & Target'}</p>
                            <p className="leading-relaxed">
                                {isSw
                                    ? 'Chagua Mwaka na Darasa la sasa kushoto, kisha chagua Mwaka mpya na Darasa linalofuata kulia (mf. 2025 Form 1 → 2026 Form 2).'
                                    : 'Choose Current Year/Class on the left and Target Year/Class on the right (e.g. 2025 Form 1 → 2026 Form 2).'}
                            </p>
                        </div>
                        <div className="bg-white border border-indigo-100 rounded-lg p-3 space-y-1">
                            <p className="font-bold text-indigo-900">3. {isSw ? 'Tiki Wanaopanda Pekee' : 'Tick Advancing Students'}</p>
                            <p className="leading-relaxed">
                                {isSw
                                    ? 'Chagua wanafunzi wanaopanda darasa. Wanaokariri au waliomaliza shule waache bila kutiki.'
                                    : 'Select advancing students only. Leave repeating or graduating students unchecked.'}
                            </p>
                        </div>
                        <div className="bg-white border border-indigo-100 rounded-lg p-3 space-y-1">
                            <p className="font-bold text-indigo-900">4. {isSw ? 'Historia Hubaki Salama' : 'History Stays Intact'}</p>
                            <p className="leading-relaxed">
                                {isSw
                                    ? 'Mfumo huhifadhi Academic History ya mwaka uliotoka; ukichagua mwaka huo wa zamani kwenye School Results au Students List, majina na alama zote zitaendelea kuonekana!'
                                    : 'The system records an immutable Academic History entry so past-year rosters and marks remain viewable in School Results and Students List.'}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Source Filters */}
                    <div className="space-y-4 p-4 border-2 border-dashed rounded-xl bg-muted/20">
                        <h4 className="font-black text-xs uppercase text-slate-500 tracking-widest flex items-center gap-2">
                            <ArrowLeft className="h-3 w-3" /> {t('sourceClass').toUpperCase()}
                        </h4>
                        <div className="grid grid-cols-3 gap-2">
                            <div className="space-y-1.5">
                                <Label className="text-[10px] font-bold uppercase">{t('sourceYear')}</Label>
                                <Select value={sourceYear} onValueChange={setSourceYear}>
                                    <SelectTrigger className="necta-input text-[10px] h-8"><SelectValue placeholder="Year" /></SelectTrigger>
                                    <SelectContent>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-[10px] font-bold uppercase">{t('sourceClass')}</Label>
                                <Select value={sourceClass} onValueChange={setSourceClass}>
                                    <SelectTrigger className="necta-input text-[10px] h-8"><SelectValue placeholder="Class" /></SelectTrigger>
                                    <SelectContent>{(settings.classes || []).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-[10px] font-bold uppercase">{t('sourceStream')}</Label>
                                <Select value={sourceStream} onValueChange={setSourceStream}>
                                    <SelectTrigger className="necta-input text-[10px] h-8"><SelectValue placeholder="Stream" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">{t('allStreams')}</SelectItem>
                                        <SelectItem value="none">{t('noStream')}</SelectItem>
                                        {sourceStreams.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    {/* Target Filters */}
                    <div className="space-y-4 p-4 border-2 border-indigo-100 rounded-xl bg-indigo-50/20">
                        <h4 className="font-black text-xs uppercase text-indigo-700 tracking-widest flex items-center gap-2">
                            <ArrowLeft className="h-3 w-3 rotate-180" /> {t('targetClass').toUpperCase()}
                        </h4>
                        <div className="grid grid-cols-3 gap-2">
                            <div className="space-y-1.5">
                                <Label className="text-[10px] font-bold uppercase">{t('targetYear')}</Label>
                                <Select value={targetYear} onValueChange={setTargetYear}>
                                    <SelectTrigger className="necta-input text-[10px] h-8"><SelectValue placeholder="Year" /></SelectTrigger>
                                    <SelectContent>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-[10px] font-bold uppercase">{t('targetClass')}</Label>
                                <Select value={targetClass} onValueChange={setTargetClass}>
                                    <SelectTrigger className="necta-input text-[10px] h-8"><SelectValue placeholder="Class" /></SelectTrigger>
                                    <SelectContent>{(settings.classes || []).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-[10px] font-bold uppercase">{t('targetStream')}</Label>
                                <Select value={targetStream} onValueChange={setTargetStream}>
                                    <SelectTrigger className="necta-input text-[10px] h-8"><SelectValue placeholder="Stream" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="same">{t('sameStream')}</SelectItem>
                                        <SelectItem value="none">{t('noStream')}</SelectItem>
                                        {targetStreams.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>
                </div>

                {studentsToPromote.length > 0 && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-500">
                        <Separator />
                        <div className="flex items-center justify-between px-2">
                            <h4 className="font-black text-xs uppercase tracking-widest">{t('selectStudentsToPromote')} ({studentsToPromote.length})</h4>
                            <div className="flex items-center gap-2">
                                <Checkbox 
                                    id="select-all" 
                                    checked={selectedStudents.length === studentsToPromote.length}
                                    onCheckedChange={handleSelectAll}
                                />
                                <Label htmlFor="select-all" className="text-xs font-bold cursor-pointer">SELECT ALL</Label>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 min-[500px]:grid-cols-2 md:grid-cols-3 gap-3">
                            {studentsToPromote.map(s => (
                                <div className={cn(
                                    "flex items-center gap-3 p-3 border rounded-xl transition-all",
                                    selectedStudents.includes(s.id) ? "bg-indigo-600 text-white border-indigo-700 shadow-md" : "bg-white hover:border-indigo-200"
                                )} key={s.id}>
                                    <Checkbox 
                                        id={s.id} 
                                        checked={selectedStudents.includes(s.id)} 
                                        onCheckedChange={(c) => handleToggleStudent(s.id, !!c)}
                                        className={cn(selectedStudents.includes(s.id) ? "border-white data-[state=checked]:bg-white data-[state=checked]:text-indigo-600" : "")}
                                    />
                                    <div className="min-w-0 flex-1">
                                        <Label htmlFor={s.id} className="text-xs font-bold uppercase cursor-pointer select-none truncate block">{s.name}</Label>
                                        <p className={cn("text-[8px] font-bold uppercase", selectedStudents.includes(s.id) ? "text-white/60" : "text-muted-foreground")}>{s.stream || 'No Stream'}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="pt-6">
                            <Button 
                                onClick={handlePromote} 
                                disabled={isPromoting || selectedStudents.length === 0}
                                className="w-full necta-button h-12 text-base font-black shadow-xl shadow-primary/20"
                            >
                                {isPromoting ? <Loader2 className="animate-spin h-5 w-5 mr-2" /> : <GraduationCap className="h-5 w-5 mr-2" />}
                                {t('promoteSelected')}
                            </Button>
                        </div>
                    </div>
                )}

                {sourceClass && sourceYear && studentsToPromote.length === 0 && (
                    <div className="text-center py-20 opacity-30">
                        <Users className="h-12 w-12 mx-auto mb-2" />
                        <p className="text-sm font-bold uppercase">{t('noStudentsToPromote')}</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

function TransferManager({ t, profile, database, transfers, loading, teachers }: { t: (key: string) => string, profile: UserProfile, database: any, transfers: TransferLetter[] | null, loading: boolean, teachers: TeacherProfile[] | null }) {
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [newTeacherInfo, setNewTeacherInfo] = useState({ name: '', email: '' });

    const handleReassign = async (letter: TransferLetter) => {
        if (!newTeacherInfo.name || !newTeacherInfo.email || !database) {
            toast({ variant: 'destructive', title: t('error'), description: 'Please fill new teacher details.' });
            return;
        }

        setProcessingId(letter.id);
        try {
            const newTeacherRef = ref(database, 'teachers');
            const newKey = push(newTeacherRef).key;
            if (newKey) {
                await set(child(newTeacherRef, newKey), {
                    name: newTeacherInfo.name,
                    email: newTeacherInfo.email.toLowerCase().trim(),
                    schoolId: profile.schoolId,
                    schoolName: profile.schoolName,
                    assignments: letter.assignments,
                    status: 'active', 
                    role: 'teacher',
                    educationLevel: profile.educationLevel,
                    createdAt: Date.now(),
                    phone: 'TBA',
                    isPreRegistered: true 
                });
            }

            await update(ref(database, `schools/${profile.schoolId}/transfers/${letter.id}`), { status: 'processed' });
            await update(ref(database, `teachers/${letter.teacherId}`), { status: 'blocked' });

            // Rebuild occupied slots
            if (teachers) {
                const slots = rebuildOccupiedSlots(teachers, profile.schoolId);
                await update(ref(database, `schools/${profile.schoolId}/details`), { occupiedSlots: slots });
            }

            toast({ title: t('success'), description: t('transferProcessed'), variant: 'success' });
            setProcessingId(null);
            setExpandedId(null);
            setNewTeacherInfo({ name: '', email: '' });
        } catch (error: any) {
            toast({ variant: 'destructive', title: t('error'), description: error.message });
            setProcessingId(null);
        }
    };

    if (loading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;

    const pendingTransfers = transfers?.filter(t => t.status === 'pending') || [];

    return (
        <Card className="necta-results-container p-0">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 necta-header">
                    <FileOutput className="h-5 w-5"/> {t('transferRequests')}
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {pendingTransfers.length > 0 ? (
                    pendingTransfers.map(letter => (
                        <div key={letter.id} className="border-2 rounded-xl overflow-hidden mb-4 bg-background">
                            <div 
                                className="p-4 bg-muted/20 flex justify-between items-center cursor-pointer hover:bg-muted/30 transition-colors"
                                onClick={() => setExpandedId(expandedId === letter.id ? null : letter.id)}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="bg-primary/10 p-2 rounded-full"><Mail className="h-4 w-4 text-primary"/></div>
                                    <div>
                                        <p className="font-black text-sm uppercase">{letter.teacherName}</p>
                                        <p className="text-[10px] text-muted-foreground uppercase">{format(new Date(letter.sentAt), 'dd/MM/yyyy HH:mm')}</p>
                                    </div>
                                </div>
                                {expandedId === letter.id ? <ChevronUp className="h-4 w-4"/> : <ChevronDown className="h-4 w-4"/>}
                            </div>

                            {expandedId === letter.id && (
                                <div className="p-6 space-y-6 animate-in slide-in-from-top-2 duration-300">
                                    <div className="p-8 border-2 border-slate-100 font-serif bg-white text-slate-900 shadow-inner">
                                        <div className="text-right mb-6">
                                            <p className="font-bold">{letter.teacherName}</p>
                                            <p>{format(new Date(letter.sentAt), 'dd MMMM yyyy')}</p>
                                        </div>
                                        <p className="font-bold">{t('transferSalutation')}</p>
                                        <p className="font-bold uppercase mb-4">{profile.schoolName},</p>
                                        <p className="font-bold underline uppercase mb-4">{t('transferRef')}</p>
                                        <p className="leading-relaxed">{t('transferBody').replace('{name}', letter.teacherName).replace('{period}', letter.teachingPeriod)}</p>
                                        <ul className="mt-4 space-y-1 list-disc pl-5 font-bold text-blue-900">
                                            {Object.entries(letter.assignments).map(([c, s]) => (
                                                Object.entries(s).map(([st, sub]) => (
                                                    <li key={`${c}-${st}`}>{c} ({st === '_general' ? 'General' : st}): {(sub as string[]).join(', ')}</li>
                                                ))
                                            ))}
                                        </ul>
                                        <p className="mt-6">Nawasilisha / Yours faithfully.</p>
                                        <div className="mt-8 border-t pt-4">
                                            <p className="italic text-xs">Digitally Signed via MRS</p>
                                        </div>
                                    </div>

                                    <div className="space-y-4 bg-blue-50/50 p-6 rounded-xl border-2 border-blue-200">
                                        <div className="flex items-center gap-2 text-blue-800">
                                            <Shield className="h-5 w-5" />
                                            <h4 className="font-black uppercase text-sm">{t('instructionTitle')}</h4>
                                        </div>
                                        <p className="text-xs text-blue-900 font-medium leading-relaxed">
                                            {t('instructionDesc')}
                                        </p>
                                        
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                            <div className="space-y-1.5">
                                                <Label className="text-[10px] font-bold uppercase">{t('newTeacherName')}</Label>
                                                <input 
                                                    placeholder="David Malosha" 
                                                    value={newTeacherInfo.name} 
                                                    onChange={e => setNewTeacherInfo({...newTeacherInfo, name: e.target.value})}
                                                    className="necta-input h-9 bg-white w-full border rounded px-2"
                                                />
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="text-[10px] font-bold uppercase">{t('newTeacherEmail')}</Label>
                                                <input 
                                                    placeholder="mwalimumpya@gmail.com" 
                                                    value={newTeacherInfo.email} 
                                                    onChange={e => setNewTeacherInfo({...newTeacherInfo, email: e.target.value})}
                                                    className="necta-input h-9 bg-white w-full border rounded px-2"
                                                />
                                            </div>
                                        </div>
                                        <Button 
                                            className="w-full bg-green-700 hover:bg-green-800 text-white font-bold h-11 shadow-lg mt-2" 
                                            onClick={() => handleReassign(letter)}
                                            disabled={processingId === letter.id}
                                        >
                                            {processingId === letter.id ? <Loader2 className="animate-spin h-5 w-5 mr-2"/> : <Check className="h-5 w-5 mr-2"/>}
                                            {t('processTransfer').toUpperCase()}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))
                ) : (
                    <div className="text-center py-20 opacity-30">
                        <Users className="h-12 w-12 mx-auto mb-2" />
                        <p className="text-sm font-bold uppercase">{t('noTransferRequests')}</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

function HeaderSettingsCard({ settings, settingsRef, t }: { settings: SchoolSettings, settingsRef: DatabaseReference | null, t: (key: string) => string }) {
    
    const defaultAbbreviations: { [key: string]: string } = {
        'Hisabati': 'HBS', 'English': 'ENG', 'Sayansi na Teknolojia': 'S&T', 'Uraia na Maadili': 'U&M', 'Jiografia': 'JGF', 'Historia': 'HST', 'Stadi za Kazi': 'S/K', 'Kiswahili': 'KSW', 'Civics': 'CIV', 'History': 'HIST', 'Geography': 'GEO', 'English Language': 'ENGL', 'Basic Mathematics': 'B/MATH', 'Physics': 'PHY', 'Chemistry': 'CHEM', 'Biology': 'BIO', 'Book-Keeping': 'B/KEEP', 'Commerce': 'COMM', 'Additional Mathematics': 'ADD/MATH', 'General Studies': 'GS', 'Advanced Mathematics': 'A/MATH', 'English Language and Linguistics': 'LING', 'Economics': 'ECON', 'Accountancy': 'ACC',
    };

    const generateAbbreviation = (subject: string): string => {
        return defaultAbbreviations[subject] || subject.substring(0, 4).toUpperCase();
    }

    const handleAbbrChange = async (subject: string, value: string) => {
        if (!settingsRef) return;
        try {
            await set(child(settingsRef, `subjectAbbreviations/${subject}`), value);
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error', description: `Failed to update abbreviation: ${error.message}` });
        }
    };

    const sortedSubjects = useMemo(() => {
      if (!settings.subjects) return [];
      return [...settings.subjects].sort((a, b) => {
          const nameA = typeof a === 'string' ? a : a.name;
          const nameB = typeof b === 'string' ? b : b.name;
          return nameA.localeCompare(nameB);
      });
  }, [settings.subjects]);

    return (
        <Card className="necta-results-container p-0">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 necta-header">
                    <BookText className="h-5 w-5"/> {t('reportHeaderCustomization')}
                </CardTitle>
                <CardDescription className="text-center">
                    {t('reportHeaderCustomizationDesc')}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {sortedSubjects.map(subject => {
                        const subjectName = typeof subject === 'string' ? subject : subject.name;
                        return (
                            <div key={subjectName} className="space-y-1.5">
                                <Label htmlFor={`abbr-${subjectName}`}>{subjectName}</Label>
                                <Input 
                                    id={`abbr-${subjectName}`}
                                    className="necta-input"
                                    value={settings.subjectAbbreviations?.[subjectName] ?? generateAbbreviation(subjectName)}
                                    onChange={(e) => handleAbbrChange(subjectName, e.target.value)}
                                />
                            </div>
                        )
                    })}
                </div>
            </CardContent>
        </Card>
    );
}

function LeadershipManager({ settings, settingsRef, t }: { settings: SchoolSettings, settingsRef: DatabaseReference | null, t: (key: string) => string }) {
    const [leadership, setLeadership] = useState<SchoolLeader[]>(settings.leadership || []);
    const [isSaving, setIsSaving] = useState(false);

    const handleAddLeader = () => {
        const newLeader: SchoolLeader = {
            id: Math.random().toString(36).substring(2, 9),
            name: '',
            title: '',
            phone: '',
            photoUrl: ''
        };
        setLeadership([...leadership, newLeader]);
    };

    const handleRemoveLeader = (id: string) => {
        setLeadership(leadership.filter(l => l.id !== id));
    };

    const handleLeaderChange = (id: string, field: keyof SchoolLeader, value: string) => {
        setLeadership(leadership.map(l => l.id === id ? { ...l, [field]: value } : l));
    };

    const handlePhotoUpload = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                handleLeaderChange(id, 'photoUrl', reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSave = async () => {
        if (!settingsRef) return;
        setIsSaving(true);
        try {
            await set(child(settingsRef, 'leadership'), leadership);
            toast({ title: t('success'), description: t('saveLeadership'), variant: 'success' });
        } catch (error: any) {
            toast({ variant: 'destructive', title: t('error'), description: error.message });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Card className="necta-results-container p-0">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 necta-header">
                    <ShieldCheck className="h-5 w-5"/> {t('manageLeadership')}
                </CardTitle>
                <CardDescription className="text-center">
                    {t('manageLeadershipDesc')}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-4">
                    {leadership.map((leader, index) => (
                        <div key={leader.id} className="p-4 border rounded-xl bg-background/50 space-y-4 relative animate-in fade-in slide-in-from-top-2 duration-300">
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                className="absolute top-2 right-2 text-destructive"
                                onClick={() => handleRemoveLeader(leader.id)}
                            >
                                <Trash2 className="h-5 w-5" />
                            </Button>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>{t('leaderName')}</Label>
                                    <Input 
                                        className="necta-input" 
                                        value={leader.name} 
                                        onChange={(e) => handleLeaderChange(leader.id, 'name', e.target.value)} 
                                        placeholder="e.g. David Malosha"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>{t('leaderTitle')}</Label>
                                    <Input 
                                        className="necta-input" 
                                        value={leader.title} 
                                        onChange={(e) => handleLeaderChange(leader.id, 'title', e.target.value)} 
                                        placeholder="e.g. Headmaster"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>{t('leaderPhone')}</Label>
                                    <Input 
                                        className="necta-input" 
                                        value={leader.phone} 
                                        onChange={(e) => handleLeaderChange(leader.id, 'phone', e.target.value)} 
                                        placeholder="07..."
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>{t('leaderPhoto')}</Label>
                                    <div className="flex items-center gap-4">
                                        <div className="h-16 w-16 rounded-full overflow-hidden border-2 border-primary/20 bg-muted flex items-center justify-center shrink-0">
                                            {leader.photoUrl ? (
                                                <Image src={leader.photoUrl} alt="Preview" width={64} height={64} className="object-cover h-full w-full" />
                                            ) : (
                                                <User className="h-8 w-8 opacity-20" />
                                            )}
                                        </div>
                                        <div className="flex-grow">
                                            <Input 
                                                type="file" 
                                                accept="image/*" 
                                                onChange={(e) => handlePhotoUpload(leader.id, e)} 
                                                className="necta-input text-xs"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <Button variant="outline" onClick={handleAddLeader} className="w-full">
                        <Plus className="mr-2 h-4 w-4" /> {t('addLeader')}
                    </Button>
                    <Button onClick={handleSave} disabled={isSaving} className="necta-button w-full">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        {t('saveLeadership')}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

function AcademicDashboard({ settings, settingsRef, t, database, profile, allResults, allTeachers, transfers, transfersLoading, allStudents }: { settings: SchoolSettings, settingsRef: DatabaseReference | null, t: (key: string) => string, database: any, profile: any, allResults: StudentResult[] | null, allTeachers: TeacherProfile[] | null, transfers: TransferLetter[] | null, transfersLoading: boolean, allStudents: Student[] | null }) {
  const router = useRouter();
  
  const [updatingTeacherId, setUpdatingTeacherId] = useState<string | null>(null);
  const [isGeneratingIds, setIsGeneratingIds] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherProfile | null>(null);
  const [selectedSequenceOrder, setSelectedSequenceOrder] = useState<string[]>([]);
  const [idSortingCriteria, setIdSortingCriteria] = useState('alpha');

  // ALL HOOKS MUST BE CALLED BEFORE ANY CONDITIONAL RETURNS
  const schoolTeachers = useMemo(() => {
    if (!allTeachers || !profile?.schoolId) return [];
    return allTeachers.filter(t => t.schoolId === profile.schoolId && !(t as any).isPreRegistered);
  }, [allTeachers, profile?.schoolId]);

  const pendingTeachers = useMemo(() => schoolTeachers.filter(t => t.status === 'pending'), [schoolTeachers]);
  const activeTeachers = useMemo(() => schoolTeachers.filter(t => t.status === 'active'), [schoolTeachers]);
  const blockedTeachers = useMemo(() => schoolTeachers.filter(t => t.status === 'blocked'), [schoolTeachers]);

  const sequenceOptions = useMemo(() => {
    if (!settings) return [];
    const options: { id: string; label: string; subLabel?: string }[] = [];
    
    settings.classes.forEach(c => {
        if (settings.educationLevel === 'A-LEVEL') {
            const combos = settings.classSettings?.[c]?.combinations || settings.combinations || [];
            combos.forEach(combo => {
                options.push({ id: `${c}|${combo}`, label: c, subLabel: combo });
            });
            // Add option for none if students exist
            options.push({ id: `${c}|none`, label: c, subLabel: 'NONE' });
        } else {
            options.push({ id: c, label: c });
        }
    });
    return options;
  }, [settings]);

  const occupiedSlotsMap = useMemo(() => {
    const slots = new Map<string, string>();
    if (!allTeachers || !profile?.schoolId) return slots;
    const sanitizeKey = (key: string) => key.replace(/[.#$[\]/]/g, '_');

    allTeachers.forEach(t => {
        if (t.schoolId === profile.schoolId && t.status === 'active' && !t.isPreRegistered) {
            Object.entries(t.assignments || {}).forEach(([className, streams]) => {
                Object.entries(streams).forEach(([streamName, subjects]) => {
                    subjects.forEach(subject => {
                        const rawKey = `${className}|${streamName}|${subject}`;
                        const key = sanitizeKey(rawKey);
                        slots.set(key, t.name);
                    });
                });
            });
        }
    });
    return slots;
  }, [allTeachers, profile?.schoolId]);

  const handleLogout = () => {
    router.push('/dashboard');
  };

  const handleUpdate = async (key: string, value: any) => {
    if (!database || !profile?.schoolId) return;
    try {
        const schoolId = profile.schoolId;
        const updates: { [key: string]: any } = {};
        updates[`schools/${schoolId}/settings/${key}`] = value;
        if (key.startsWith('noticeBoard/')) updates[`schools/${schoolId}/settings/noticeBoard/createdAt`] = Date.now();
        
        const publicRootSettings = ['isSystemLocked', 'systemLockdownMessage', 'schoolLogoUrl', 'schoolStampUrl', 'schoolStampSize', 'hideDirectorAnnouncements', 'showModificationMessage', 'customModificationMessage', 'areResultsLocked', 'isAnnualReportLocked', 'hideClassPerformanceStats', 'studentLandingOnDashboard', 'startingNumber', 'hideMotivation', 'priorityNotice', 'priorityDirector', 'priorityMotivation', 'hideSchoolNotice'];
        const publicNestedSettings = ['language', 'visibleExams', 'noticeBoard', 'classSettings', 'combinationSubjects']; // Mirror combination subjects for teacher reg
        const rootKey = key.split('/')[0];
        if (publicRootSettings.includes(rootKey)) updates[`public-school-info/${schoolId}/${key}`] = value;
        else if (publicNestedSettings.includes(rootKey)) updates[`public-school-info/${schoolId}/settings/${key}`] = value;

        await update(ref(database), updates);
        toast({ title: t('success'), description: 'Settings updated.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: `Failed to update setting: ${error.message}` });
    }
  };

  const handleToggleSequence = (id: string) => {
      setSelectedSequenceOrder(prev => {
          if (prev.includes(id)) return prev.filter(i => i !== id);
          return [...prev, id];
      });
  };

  const handleGlobalReGenerateExamIds = async () => {
    if (!database || !profile?.schoolId || !allStudents) return;
    if (selectedSequenceOrder.length === 0) {
        toast({ variant: 'destructive', title: t('error'), description: 'Tafadhali panga mlolongo (Sequence) kwanza.' });
        return;
    }
    
    setIsGeneratingIds(true);

    const updates: { [key: string]: any } = {};
    const prefix = settings.examIdPrefix || profile.schoolId;
    let counter = parseInt(String(settings.startingNumber)) || 1;

    try {
        const studentsByContext: Record<string, Student[]> = {};
        
        // Group students by the sequence identifiers
        allStudents.forEach(s => {
            const contextId = settings.educationLevel === 'A-LEVEL' 
                ? `${s.class}|${s.stream || 'none'}`
                : s.class;
            
            if (!studentsByContext[contextId]) studentsByContext[contextId] = [];
            studentsByContext[contextId].push(s);
        });

        // 1. CLEAR OLD INDEXES FIRST (Safety)
        for (const student of allStudents) {
            if (student.examId) {
                const oldEncoded = student.examId.replace(/\./g, ',').replace(/\//g, '_');
                updates[`/examIdIndex/${oldEncoded}`] = null;
            }
        }

        // 2. GENERATE NEW IDs FOLLOWING SELECTED SEQUENCE & SORTING CRITERIA
        for (const contextId of selectedSequenceOrder) {
            const contextStudents = studentsByContext[contextId];
            if (!contextStudents) continue;

            // Sort within the group following criteria
            const sortedGroup = [...contextStudents].sort((a, b) => {
                if (idSortingCriteria === 'femaleFirst') {
                    const getRank = (g: string | undefined) => g === 'Female' ? 1 : g === 'Male' ? 2 : 3;
                    const diff = getRank(a.gender) - getRank(b.gender);
                    if (diff !== 0) return diff;
                } else if (idSortingCriteria === 'maleFirst') {
                    const getRank = (g: string | undefined) => g === 'Male' ? 1 : g === 'Female' ? 2 : 3;
                    const diff = getRank(a.gender) - getRank(b.gender);
                    if (diff !== 0) return diff;
                }
                return a.name.localeCompare(b.name);
            });

            for (const student of sortedGroup) {
                const newNumStr = String(counter++).padStart(4, '0');
                const newExamId = `${prefix}/${newNumStr}`;
                const studentPath = `schools/${profile.schoolId}/students/${student.id}`;
                
                updates[`${studentPath}/examId`] = newExamId;
                const newEncoded = newExamId.replace(/\./g, ',').replace(/\//g, '_');
                updates[`/examIdIndex/${newEncoded}`] = {
                    schoolId: profile.schoolId,
                    studentId: student.id,
                };
            }
        }

        await update(ref(database), updates);
        toast({ title: t('success'), description: "Exam numbers updated." });
    } catch (error: any) {
        toast({ variant: 'destructive', title: t('error'), description: error.message });
    } finally {
        setIsGeneratingIds(false);
    }
  };

  const handleStampUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        if (file.size > 1024 * 1024) { toast({ variant: 'destructive', title: 'File too large', description: 'Stamp image should be under 1MB.' }); return; }
        const reader = new FileReader();
        reader.onload = () => { handleUpdate('schoolStampUrl', reader.result as string); toast({ title: 'Stamp Saved!', variant: 'success' }); };
        reader.readAsDataURL(file);
    }
  };
  
  const handleActiveYearsChange = (year: number) => {
    if (!profile?.schoolId) return;
    const currentActiveYears = settings?.activeYears || [];
    const newActiveYears = currentActiveYears.includes(year) ? currentActiveYears.filter(y => y !== year) : [...currentActiveYears, year];
    handleUpdate('activeYears', newActiveYears);
  };

  const updateOccupiedSlots = async () => {
    if (!database || !profile?.schoolId || !allTeachers) return;
    const slots = rebuildOccupiedSlots(allTeachers, profile.schoolId);
    await update(ref(database, `schools/${profile.schoolId}/details`), { occupiedSlots: slots });
  };

  const handleApproveTeacher = async (teacherId: string) => {
        if (!database) return;
        setUpdatingTeacherId(teacherId);
        try {
            await update(ref(database, `teachers/${teacherId}`), { status: 'active' });
            await updateOccupiedSlots();
            toast({ title: t('teacherApproved'), variant: 'success' });
        } catch (error: any) {
            toast({ title: t('error'), description: error.message, variant: 'destructive' });
        } finally { setUpdatingTeacherId(null); }
    };

    const handleRejectTeacher = async (teacherId: string) => {
        if (!database) return;
        setUpdatingTeacherId(teacherId);
        try {
            await update(ref(database, `teachers/${teacherId}`), { status: 'blocked' });
            await updateOccupiedSlots();
            toast({ title: t('teacherRejected'), description: t('teacherBlockedDesc'), variant: 'destructive' });
        } catch (error: any) {
            toast({ title: t('error'), description: error.message, variant: 'destructive' });
        } finally { setUpdatingTeacherId(null); }
    };
    
    const handleBlockTeacher = async (teacherId: string) => {
        if (!database) return;
        setUpdatingTeacherId(teacherId);
        try {
            await update(ref(database, `teachers/${teacherId}`), { status: 'blocked' });
            await updateOccupiedSlots();
            toast({ title: t('teacherBlocked'), description: t('teacherBlockedDesc'), variant: 'destructive' });
        } catch (error: any) {
            toast({ title: t('error'), description: error.message, variant: 'destructive' });
        } finally { setUpdatingTeacherId(null); }
    };

    const handleUnblockTeacher = async (teacherId: string) => {
        if (!database) return;
        setUpdatingTeacherId(teacherId);
        try {
            await update(ref(database, `teachers/${teacherId}`), { status: 'active' });
            await updateOccupiedSlots();
            toast({ title: t('teacherUnblocked'), description: t('teacherUnblockedDesc'), variant: 'success' });
        } catch (error: any) {
            toast({ title: t('error'), description: error.message, variant: 'destructive' });
        } finally { setUpdatingTeacherId(null); }
    };

    const handleSaveTeacherAssignments = async (newAssignments: TeacherProfile['assignments']) => {
        if (!database || !editingTeacher?.id) return;
        try {
            await update(ref(database, `teachers/${editingTeacher.id}`), { assignments: newAssignments });
            if (allTeachers) {
                const updatedTeachers = allTeachers.map(t => t.id === editingTeacher.id ? { ...t, assignments: newAssignments } : t);
                const slots = rebuildOccupiedSlots(updatedTeachers, profile.schoolId);
                await update(ref(database, `schools/${profile.schoolId}/details`), { occupiedSlots: slots });
            }
            toast({ title: t('success'), variant: 'success' });
            setEditingTeacher(null);
        } catch (error: any) {
            toast({ variant: 'destructive', title: t('error'), description: error.message });
        }
    };

  if (editingTeacher) {
      return (
          <div className="max-w-4xl mx-auto py-10">
              <AssignmentManager 
                teacher={editingTeacher} 
                settings={settings} 
                t={t} 
                onSave={handleSaveTeacherAssignments} 
                onCancel={() => setEditingTeacher(null)}
                occupiedSlots={occupiedSlotsMap}
              />
          </div>
      );
  }

  return (
    <div className="w-full max-w-7xl mx-auto pb-20">
      <div className="flex items-center justify-between px-4 sm:px-0">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
          {t('academicOfficeDashboard')}
        </h1>
        <Button variant="outline" onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            {t('logout')}
        </Button>
      </div>
      
      <Tabs defaultValue="year_report" className="w-full mt-4 md:mt-8">
        <TabsList className="grid w-full grid-cols-7 h-auto bg-muted/20 p-1">
          <TabsTrigger value="year_report" className="py-2 flex flex-col items-center gap-1"><BookText className="h-5 w-5" /><span className="hidden md:inline text-[10px]">{t('yearAndReports')}</span></TabsTrigger>
          <TabsTrigger value="system_data" className="py-2 flex flex-col items-center gap-1"><Settings className="h-5 w-5" /><span className="hidden md:inline text-[10px]">{t('systemAndData')}</span></TabsTrigger>
          <TabsTrigger value="main_admin" className="py-2 flex flex-col items-center gap-1"><Briefcase className="h-5 w-5" /><span className="hidden md:inline text-[10px]">{t('mainAdmin')}</span></TabsTrigger>
          <TabsTrigger value="results_control" className="py-2 flex flex-col items-center gap-1"><BarChart className="h-5 w-5" /><span className="hidden md:inline text-[10px]">{t('resultsControl')}</span></TabsTrigger>
          <TabsTrigger value="leadership_team" className="py-2 flex flex-col items-center gap-1"><ShieldCheck className="h-5 w-5" /><span className="hidden md:inline text-[10px]">{t('leadership')}</span></TabsTrigger>
          <TabsTrigger value="student_promotion" className="py-2 flex flex-col items-center gap-1"><GraduationCap className="h-5 w-5" /><span className="hidden md:inline text-[10px]">{t('studentPromotion')}</span></TabsTrigger>
          <TabsTrigger value="transfer_requests" className="py-2 flex flex-col items-center gap-1 relative"><FileOutput className="h-5 w-5" /><span className="hidden md:inline text-[10px]">{t('transferRequests')}</span>{transfers && transfers.filter(t => t.status === 'pending').length > 0 && (<span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] text-white font-bold">{transfers.filter(t => t.status === 'pending').length}</span>)}</TabsTrigger>
        </TabsList>
        
        <TabsContent value="year_report">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
            <Card className="necta-results-container p-0"><CardHeader><CardTitle className="flex items-center gap-2 necta-header"><Calendar className="h-5 w-5"/> {t('activeAcademicYears')}</CardTitle><CardDescription className="text-center">{t('activeYearsDesc')}</CardDescription></CardHeader><CardContent className="space-y-3">{(settings.years || []).sort((a,b) => b-a).map(year => (<div key={year} className="flex items-center justify-between rounded-lg border p-3 shadow-sm necta-table tbody tr:nth-child(odd)"><Label htmlFor={`year-${year}`} className="font-medium text-lg">{year}</Label><Switch id={`year-${year}`} checked={(settings.activeYears || []).includes(year)} onCheckedChange={() => handleActiveYearsChange(year)} /></div>))}</CardContent></Card>
            <Card className="necta-results-container p-0"><CardHeader><CardTitle className="flex items-center gap-2 necta-header"><PenSquare className="h-5 w-5"/> {t('reportCustomization')}</CardTitle><CardDescription className="text-center">{t('reportCustomizationDesc')}</CardDescription></CardHeader><CardContent className="space-y-6"><div className="space-y-2"><Label htmlFor="closingDate">{t('schoolClosingDate')}</Label><Input id="closingDate" type="date" className="necta-input" value={settings.schoolClosingDate || ''} onChange={(e) => handleUpdate('schoolClosingDate', e.target.value)} /></div><div className="space-y-2"><Label htmlFor="openingDate">{t('schoolOpeningDate')}</Label><Input id="openingDate" type="date" className="necta-input" value={settings.schoolOpeningDate || ''} onChange={(e) => handleUpdate('schoolOpeningDate', e.target.value)} /></div><Separator /><div className="space-y-2"><Label htmlFor="headteacherSignature">{t('headteacherSignature')}</Label><Input id="headteacherSignature" className="necta-input" placeholder="e.g., J.K. Mwalimu" value={settings.headteacherSignature || ''} onChange={(e) => handleUpdate('headteacherSignature', e.target.value)} /></div><div className="space-y-2"><Label htmlFor="classTeacherSignature">{t('classTeacherSignature')}</Label><Input id="classTeacherSignature" className="necta-input" placeholder="e.g., A.B. Mwanafunzi" value={settings.classTeacherSignature || ''} onChange={(e) => handleUpdate('classTeacherSignature', e.target.value)} /></div></CardContent></Card>
          </div>
        </TabsContent>
        
        <TabsContent value="system_data">
           <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
              <Card className="necta-results-container p-0">
                  <CardHeader><CardTitle className="flex items-center gap-2 necta-header"><Settings className="h-5 w-5" /> {t('systemAndBranding')}</CardTitle><CardDescription className="text-center">{t('systemAndBrandingDesc')}</CardDescription></CardHeader>
                  <CardContent className="space-y-6">
                      <div className="space-y-2"><Label htmlFor="schoolLogoUrl" className="flex items-center gap-2"><LinkIcon className="h-4 w-4"/> {t('schoolLogoUrl')}</Label><Input id="schoolLogoUrl" className="necta-input" placeholder="https://example.com/logo.png" value={settings.schoolLogoUrl || ''} onChange={(e) => handleUpdate('schoolLogoUrl', e.target.value)} /></div>
                      
                      {settings.educationLevel === 'Primary' && (
                          <>
                              <Separator />
                              <div className="space-y-2">
                                  <Label htmlFor="systemLanguage" className="flex items-center gap-2"><Languages className="h-4 w-4"/> {t('systemLanguage')}</Label>
                                  <Select value={settings.language || 'sw'} onValueChange={(val) => handleUpdate('language', val)}>
                                      <SelectTrigger id="systemLanguage" className="necta-input">
                                          <SelectValue placeholder={t('english')} />
                                      </SelectTrigger>
                                      <SelectContent>
                                          <SelectItem value="sw">{t('kiswahili')}</SelectItem>
                                          <SelectItem value="en">{t('english')}</SelectItem>
                                      </SelectContent>
                                  </Select>
                                  <p className="text-[10px] text-muted-foreground italic font-medium">{t('systemLanguageDesc')}</p>
                              </div>
                          </>
                      )}

                      <Separator />
                      
                      <div className="space-y-6">
                        <Label htmlFor="examIdPrefix" className="flex items-center gap-2"><KeySquare className="h-4 w-4"/> {t('examIdPrefix')}</Label>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <div className="flex-1 space-y-1">
                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{t('examIdPrefix')}</Label>
                                <Input 
                                    id="examIdPrefix" 
                                    className="necta-input font-mono font-black h-11" 
                                    placeholder="e.g. S001" 
                                    value={settings.examIdPrefix || ''} 
                                    onChange={(e) => handleUpdate('examIdPrefix', e.target.value)} 
                                />
                            </div>
                            <div className="w-full sm:w-[120px] space-y-1">
                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{t('startingNo')}</Label>
                                <div className="relative">
                                    <Hash className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                                    <Input 
                                        type="number"
                                        value={settings.startingNumber ?? ''}
                                        onChange={(e) => handleUpdate('startingNumber', e.target.value)}
                                        className="necta-input text-center font-bold h-11 pl-6"
                                        placeholder="1"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3 bg-muted/20 p-4 rounded-2xl border-2 border-dashed">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
                                        <ListOrdered className="h-3 w-3" /> {t('sequenceOrdering')}
                                    </p>
                                    <p className="text-[9px] text-muted-foreground">{t('sequenceDesc')}</p>
                                </div>
                                <Button variant="ghost" size="sm" onClick={() => setSelectedSequenceOrder([])} className="h-7 text-[8px] font-black uppercase text-red-500 hover:text-red-700">
                                    {t('resetSequence')}
                                </Button>
                            </div>
                            
                            <div className="flex flex-wrap gap-2">
                                {sequenceOptions.map(opt => {
                                    const index = selectedSequenceOrder.indexOf(opt.id);
                                    const isActive = index !== -1;
                                    return (
                                        <button 
                                            key={opt.id}
                                            onClick={() => handleToggleSequence(opt.id)}
                                            className={cn(
                                                "h-10 px-4 rounded-xl border-2 transition-all flex items-center gap-2 relative",
                                                isActive ? "bg-indigo-600 border-indigo-700 text-white shadow-md scale-105" : "bg-white border-slate-200 text-slate-500 hover:border-indigo-300"
                                            )}
                                        >
                                            {isActive && (
                                                <Badge className="h-4 w-4 p-0 flex items-center justify-center bg-white text-indigo-700 font-black text-[9px] rounded-full">
                                                    {index + 1}
                                                </Badge>
                                            )}
                                            <div className="text-left leading-none">
                                                <p className="text-[10px] font-black uppercase">{opt.label}</p>
                                                {opt.subLabel && <p className={cn("text-[8px] font-bold mt-0.5", isActive ? "text-indigo-200" : "text-slate-400")}>{opt.subLabel}</p>}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-4 pt-4 border-t border-dashed">
                             <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase tracking-widest text-indigo-600 flex items-center gap-2">
                                    <ListFilter className="h-3.5 w-3.5" /> {t('sortingCriteria')}
                                </Label>
                                <Select value={idSortingCriteria} onValueChange={setIdSortingCriteria}>
                                    <SelectTrigger className="necta-input h-11 bg-white">
                                        <SelectValue placeholder={t('sortingCriteria')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="alpha">{t('alphabetical')}</SelectItem>
                                        <SelectItem value="femaleFirst">{t('femaleFirst')}</SelectItem>
                                        <SelectItem value="maleFirst">{t('maleFirst')}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black h-12 rounded-xl shadow-xl shadow-indigo-500/20" disabled={isGeneratingIds || !allStudents || selectedSequenceOrder.length === 0}>
                                        {isGeneratingIds ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                                        {t('updateGlobalExamIds')}
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="rounded-[2rem]">
                                    <AlertDialogHeader>
                                        <AlertDialogTitle className="font-black uppercase tracking-tight">{t('updateGlobalExamIds')}</AlertDialogTitle>
                                        <AlertDialogDescription dangerouslySetInnerHTML={{ __html: t('confirmUpdateExamIds').replace('{count}', String(allStudents?.length || 0)) }} />
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel className="rounded-full">{t('cancel')}</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleGlobalReGenerateExamIds} className="necta-button rounded-full">
                                            {t('success')}
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                        <p className="text-[10px] text-muted-foreground italic font-medium">{t('examIdPrefixDesc')}</p>
                      </div>

                      <Separator />

                      <div className="space-y-2"><Label htmlFor="schoolStamp" className="flex items-center gap-2"><Stamp className="h-4 w-4"/> {t('schoolStampUrl')}</Label><div className="flex items-center gap-4">{settings.schoolStampUrl ? (<div className="h-24 w-24 relative border-2 border-primary/20 rounded-full overflow-hidden"><Image src={settings.schoolStampUrl} alt="Stamp" fill className="object-cover" /></div>) : (<div className="h-24 w-24 border-2 border-dashed border-muted rounded-full flex items-center justify-center text-muted-foreground text-[10px] text-center p-1 font-bold">No Stamp</div>)}<div className="flex flex-col gap-2 flex-1"><Input id="schoolStamp" type="file" accept="image/*" className="necta-input text-xs" onChange={handleStampUpload} /><div className="space-y-2 mt-2"><Label className="text-[10px] font-bold uppercase flex items-center gap-2"><Sliders className="h-3 w-3" /> {t('schoolStampSize')}</Label><Slider defaultValue={[settings.schoolStampSize || 100]} max={200} min={50} step={1} onValueChange={(val) => handleUpdate('schoolStampSize', val[0])}/></div></div></div></div>
                  </CardContent>
              </Card>
              <HeaderSettingsCard settings={settings} settingsRef={settingsRef} t={t} />
           </div>
        </TabsContent>

        <TabsContent value="main_admin">
            <div className="space-y-6 mt-4">
                <SchoolPosterStudio
                  settings={settings}
                  settingsRef={settingsRef}
                  database={database}
                  schoolId={profile.schoolId}
                  schoolName={profile.schoolName || ''}
                  onUpdatePriority={handleUpdate}
                  t={t}
                />

                <Card className="necta-results-container p-0"><CardHeader><CardTitle className="flex items-center gap-2 necta-header"><Shield className="h-5 w-5" /> {t('lockSchoolSystem')}</CardTitle><CardDescription className="text-center">{t('lockSchoolSystemDesc')}</CardDescription></CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm necta-table tbody tr:nth-child(odd)"><div><Label htmlFor="lock-system" className="font-medium">{t('lockSystem')}</Label><p className="text-xs text-sidebar-foreground/80">{t('lockSystemDesc')}</p></div><Switch id="lock-system" checked={settings.isSystemLocked || false} onCheckedChange={(checked) => handleUpdate('isSystemLocked', checked)} /></div>
                  
                  <Separator />
                  
                  <div className="space-y-4">
                      <div className="flex items-center justify-between p-3 rounded-xl bg-red-50 border border-red-100">
                          <div>
                              <Label className="font-bold text-red-900 flex items-center gap-2"><MegaphoneOff className="h-4 w-4" /> {t('hideDirector')}</Label>
                          </div>
                          <Switch checked={settings.hideDirectorAnnouncements || false} onCheckedChange={v => handleUpdate('hideDirectorAnnouncements', v)} />
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-purple-50 border border-purple-100">
                          <div>
                              <Label className="font-bold text-purple-900 flex items-center gap-2"><Sparkles className="h-4 w-4" /> {t('hideMotivation')}</Label>
                              <p className="text-[9px] text-purple-700/60 font-medium">{t('hideMotivationDesc')}</p>
                          </div>
                          <Switch checked={settings.hideMotivation || false} onCheckedChange={v => handleUpdate('hideMotivation', v)} />
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                          <div>
                              <Label className="font-bold text-slate-800 flex items-center gap-2"><EyeOff className="h-4 w-4" /> {t('hideSchoolNotice')}</Label>
                              <p className="text-[9px] text-slate-500 font-medium">{t('hideSchoolNoticeDesc')}</p>
                          </div>
                          <Switch checked={settings.hideSchoolNotice || false} onCheckedChange={v => handleUpdate('hideSchoolNotice', v)} />
                      </div>
                  </div>
                </CardContent></Card>
            </div>
            <div className="mt-6">
              <Card className="necta-results-container p-0"><CardHeader><CardTitle className="flex items-center gap-2 necta-header"><UserCog className="h-5 w-5"/> {t('teacherManagement')}</CardTitle><CardDescription className="text-center">{t('teacherManagementDesc')}</CardDescription></CardHeader><CardContent className="space-y-4"><Accordion type="multiple" defaultValue={['pending', 'active']} className="w-full">
                <AccordionItem value="pending"><AccordionTrigger className="font-bold">{t('pendingApproval')} ({pendingTeachers.length})</AccordionTrigger><AccordionContent className="space-y-2">{pendingTeachers.length > 0 ? pendingTeachers.map(teacher => (<div key={teacher.id} className="border p-4 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"><div className="flex-1"><p className="font-bold">{teacher.name}</p><p className="text-sm text-muted-foreground">{teacher.email}</p></div><div className="flex gap-2 self-end sm:self-center"><Button size="sm" variant="outline" className="text-destructive" onClick={() => handleRejectTeacher(teacher.id!)} disabled={updatingTeacherId === teacher.id}>{updatingTeacherId === teacher.id ? <Loader2 className="animate-spin h-4 w-4"/> : t('reject')}</Button><Button size="sm" className="bg-green-600" onClick={() => handleApproveTeacher(teacher.id!)} disabled={updatingTeacherId === teacher.id}>{updatingTeacherId === teacher.id ? <Loader2 className="animate-spin h-4 w-4"/> : t('approve')}</Button></div></div>)) : <p className="text-center text-muted-foreground py-4">{t('noPendingTeachers')}</p>}</AccordionContent></AccordionItem>
                <AccordionItem value="active"><AccordionTrigger className="font-bold">{t('activeTeachers')} ({activeTeachers.length})</AccordionTrigger><AccordionContent className="space-y-2">{activeTeachers.length > 0 ? activeTeachers.map(teacher => (
                  <div key={teacher.id} className="border p-4 rounded-xl bg-background/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-black text-xs uppercase text-slate-800">{teacher.name}</p>
                        <Badge variant="secondary" className="text-[8px] h-4 font-black">ACTIVE</Badge>
                      </div>
                      <p className="text-[10px] text-muted-foreground uppercase font-mono">{teacher.email}</p>
                    </div>
                    <div className="flex gap-2 self-end sm:self-center">
                      <Button size="sm" variant="outline" className="h-8 text-[10px] font-black uppercase tracking-widest border-primary/20 text-primary hover:bg-primary/5 shadow-sm" onClick={() => setEditingTeacher(teacher)}>
                        <BookCheck className="mr-1 h-3.5 w-3.5"/>{t('editAssignments')}
                      </Button>
                      <Button size="sm" variant="ghost" className="h-8 text-[10px] font-black uppercase text-red-400 hover:text-red-600" onClick={() => handleBlockTeacher(teacher.id!)} disabled={updatingTeacherId === teacher.id}>{t('block')}</Button>
                    </div>
                  </div>
                )) : <p className="text-center text-muted-foreground py-4">{t('noActiveTeachers')}</p>}</AccordionContent></AccordionItem>
                <AccordionItem value="blocked"><AccordionTrigger className="font-bold">{t('blockedTeachers')} ({blockedTeachers.length})</AccordionTrigger><AccordionContent className="space-y-2">{blockedTeachers.length > 0 ? blockedTeachers.map(teacher => (<div key={teacher.id} className="border p-4 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 opacity-60 grayscale"><div className="flex-1"><p className="font-bold">{teacher.name}</p><p className="text-sm">{teacher.email}</p></div><div className="flex gap-2 self-end sm:self-center"><Button size="sm" className="bg-blue-600" onClick={() => handleUnblockTeacher(teacher.id!)} disabled={updatingTeacherId === teacher.id}>{t('unblock')}</Button></div></div>)) : <p className="text-center text-muted-foreground py-4">{t('noBlockedTeachers')}</p>}</AccordionContent></AccordionItem>
              </Accordion></CardContent></Card>
            </div>
        </TabsContent>

        <TabsContent value="results_control">
            <div className="space-y-6 mt-4">
              <Card className="necta-results-container p-0">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 necta-header">
                    <Shield className="h-5 w-5" /> {t('resultsControl')}
                  </CardTitle>
                  <CardDescription className="text-center">{t('lockAllResultsDesc')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm necta-table tbody tr:nth-child(odd)">
                        <div>
                            <Label htmlFor="lock-results" className="font-medium">{t('lockAllResults')}</Label>
                            <p className="text-xs text-muted-foreground">{t('lockAllResultsDesc')}</p>
                        </div>
                        <Switch id="lock-results" checked={settings.areResultsLocked || false} onCheckedChange={(val) => handleUpdate('areResultsLocked', val)} />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm necta-table tbody tr:nth-child(odd)">
                        <div>
                            <Label htmlFor="lock-annual" className="font-medium">{t('lockAnnualReport')}</Label>
                            <p className="text-xs text-muted-foreground">{t('lockAnnualReportDesc')}</p>
                        </div>
                        <Switch id="lock-annual" checked={settings.isAnnualReportLocked || false} onCheckedChange={(val) => handleUpdate('isAnnualReportLocked', val)} />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm necta-table tbody tr:nth-child(odd)">
                        <div>
                            <Label htmlFor="hide-performance" className="font-medium">{t('hideClassPerformance')}</Label>
                            <p className="text-xs text-muted-foreground">{t('hideClassPerformanceDesc')}</p>
                        </div>
                        <Switch id="hide-performance" checked={settings.hideClassPerformanceStats || false} onCheckedChange={(val) => handleUpdate('hideClassPerformanceStats', val)} />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm necta-table tbody tr:nth-child(odd)">
                        <div>
                            <Label htmlFor="hide-edit" className="font-medium">{t('hideEdit')}</Label>
                            <p className="text-xs text-muted-foreground">{t('hideEditDesc')}</p>
                        </div>
                        <Switch id="hide-edit" checked={settings.hideEditResultsButton || false} onCheckedChange={(val) => handleUpdate('hideEditResultsButton', val)} />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm necta-table tbody tr:nth-child(odd)">
                        <div className="pr-4">
                            <Label htmlFor="student-landing-dashboard" className="font-medium">{t('studentLandingSwitch')}</Label>
                            <p className="text-xs text-muted-foreground">{t('studentLandingSwitchDesc')}</p>
                        </div>
                        <Switch id="student-landing-dashboard" checked={settings.studentLandingOnDashboard || false} onCheckedChange={(val) => handleUpdate('studentLandingOnDashboard', val)} />
                    </div>
                </CardContent>
              </Card>

              <Card className="necta-results-container p-0">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 necta-header">
                    <Eye className="h-5 w-5" /> {t('perExamVisibility')}
                  </CardTitle>
                  <CardDescription className="text-center">{t('perExamVisibilityDesc')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Accordion type="multiple" className="w-full">
                        {settings.classes.map((className) => {
                            const classExams = (settings.classSettings?.[className]?.examTypes || settings.examTypes) || [];
                            const visibleExams = settings.visibleExams?.[className] || [];
                            
                            return (
                                <AccordionItem key={className} value={className}>
                                    <AccordionTrigger className="font-bold">{className}</AccordionTrigger>
                                    <AccordionContent>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-2">
                                            {classExams.map(exam => (
                                                <div key={exam} className="flex items-center space-x-2 p-2 border rounded-lg bg-background/50">
                                                    <Checkbox 
                                                        id={`vis-${className}-${exam}`} 
                                                        checked={visibleExams.includes(exam)}
                                                        onCheckedChange={(checked) => {
                                                            const newVisible = checked 
                                                                ? [...visibleExams, exam]
                                                                : visibleExams.filter(e => e !== exam);
                                                            handleUpdate(`visibleExams/${className}`, newVisible);
                                                        }}
                                                    />
                                                    <label htmlFor={`vis-${className}-${exam}`} className="text-xs font-medium leading-none cursor-pointer uppercase">{exam}</label>
                                                </div>
                                            ))}
                                            {classExams.length === 0 && <p className="text-xs text-muted-foreground italic col-span-full">{t('noExamsWithResults')}</p>}
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            );
                        })}
                    </Accordion>
                </CardContent>
              </Card>
            </div>
        </TabsContent>

        <TabsContent value="leadership_team"><div className="mt-4"><LeadershipManager settings={settings} settingsRef={settingsRef} t={t} /></div></TabsContent>
        <TabsContent value="student_promotion"><div className="mt-4"><PromotionManager t={t} profile={profile} database={database} settings={settings} allStudents={allStudents} /></div></TabsContent>
        <TabsContent value="transfer_requests"><div className="mt-4"><TransferManager t={t} profile={profile} database={database} transfers={transfers} loading={transfersLoading} teachers={allTeachers} /></div></TabsContent>
      </Tabs>
    </div>
  );
}

export default function AcademicOfficePage() {
  const { user, profile, loading: profileLoading } = useUserProfile();
  const database = useDatabase();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const settingsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null), [database, profile]);
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);
  const resultsQuery = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/results`) : null), [database, profile]);
  const { data: allResults, loading: resultsLoading } = useList<StudentResult>(resultsQuery);
  const teachersRef = useMemo(() => (database ? ref(database, 'teachers') : null), [database]);
  const { data: allTeachers, loading: teachersLoading } = useList<TeacherProfile>(teachersRef);
  const transfersQuery = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/transfers`) : null), [database, profile]);
  const { data: transfers, loading: transfersLoading } = useList<TransferLetter>(transfersQuery);
  const studentsQuery = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/students`) : null), [database, profile]);
  const { data: allStudents, loading: studentsLoading } = useList<Student>(studentsQuery);

  const loading = profileLoading || settingsLoading || resultsLoading || teachersLoading || transfersLoading || studentsLoading;
  
  const t = (key: string) => {
    const keyTyped = key as keyof typeof translations.en;
    if (settings?.educationLevel === 'O-LEVEL' || settings?.educationLevel === 'A-LEVEL') return translations.en[keyTyped] || key;
    const lang = settings?.language || 'sw';
    return lang === 'sw' ? (translations.sw[keyTyped] || translations.en[keyTyped] || key) : (translations.en[keyTyped] || key);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validPassword = settings?.academicOfficePassword || 'MRS';
    if (password.toLowerCase() === validPassword.toLowerCase()) setIsAuthenticated(true);
    else setError(t('incorrectPassword'));
  };

  if (loading) return <main className="flex flex-1 flex-col items-center justify-center p-4"><div className="animate-pulse-bright"><Logo showText={false} /></div></main>;

  if (isAuthenticated && settings && settingsRef) return <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}><AcademicDashboard settings={settings} settingsRef={settingsRef} t={t} database={database} profile={profile} allResults={allResults} allTeachers={allTeachers} transfers={transfers} transfersLoading={transfersLoading} allStudents={allStudents} /></main>;
  
  const isDefaultPassword = !settings?.academicOfficePassword || settings.academicOfficePassword === 'MRS';

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <div className="w-full max-w-md">
        <div className="necta-results-container p-6 text-center">
          <div className="flex justify-center mb-4"><KeyRound className="h-12 w-12 text-sidebar-foreground" /></div>
          <h1 className="text-xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground mb-2">{t('academicOfficeAccess')}</h1>
          <p className="text-sm text-muted-foreground mb-4">
              {t('enterPasswordToProceed')}
              {isDefaultPassword && (
                <span className="block mt-1 font-bold">
                    {t('useDefaultPassword')} <span className="text-primary">MRS</span>
                </span>
              )}
          </p>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="relative"><Input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('enterNewPassword')} className="necta-input text-center pr-10" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground">{showPassword ? <EyeOff /> : <Eye />}</button></div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex flex-col sm:flex-row gap-2 justify-center"><Button type="button" variant="outline" onClick={() => router.back()} className="w-full"><ArrowLeft className="mr-2 h-4 w-4" />{t('goBack')}</Button><Button type="submit" className="necta-button w-full">{t('enter')}</Button></div>
          </form>
        </div>
      </div>
    </main>
  );
}
