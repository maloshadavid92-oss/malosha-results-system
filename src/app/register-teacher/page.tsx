
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useMemo, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { useAuth, useDatabase, useList, useObject } from '@/firebase';
import { ref, set, remove, update } from 'firebase/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Mail, Lock, User, Phone, Eye, EyeOff, ArrowLeft, CheckCircle2, ShieldCheck, GraduationCap } from 'lucide-react';
import { educationLevels } from '@/lib/data';
import type { TeacherProfile, UserProfile, PublicSchoolInfo, Subject, SchoolSettings } from '@/lib/types';
import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const translations = {
  sw: {
    title: 'Jisajili Kama Mwalimu wa Somo',
    subtitle: 'Jaza fomu ili kuanza.',
    fullName: 'Jina Kamili',
    fullNamePlaceholder: 'John Doe',
    phoneNumber: 'Namba ya Simu',
    phoneNumberPlaceholder: '07...',
    phoneDesc: 'Hakikisha namba inapatikana.',
    teachingLevel: 'Ngazi ya Elimu Unayofundisha',
    selectLevel: 'Chagua Ngazi',
    yourSchool: 'Shule Yako',
    loadingSchools: 'Inapakia shule...',
    selectSchool: 'Chagua Shule',
    noSchoolsForLevel: 'Hakuna shule kwa ngazi hii.',
    selectLevelFirst: 'Chagua ngazi kwanza.',
    assignmentsTitle: 'Chagua Madarasa, Mikondo, na Masomo Unayofundisha',
    streamLabel: 'Mkondo {stream}',
    noStreamLabel: 'Jumla (Hakuna Mkondo)',
    email: 'Jina la Utumiaji (Barua Pepe)',
    emailPlaceholder: 'you@example.com',
    password: 'Nenosiri',
    passwordPlaceholder: 'Tengeneza nenosiri',
    backToHome: 'Rudi Mwanzo',
    register: 'Jisajili',
    emailRequired: 'Barua pepe inahitajika',
    passwordRequired: 'Nenosiri linahitajika (angalau herufi 6)',
    registrationFailed: 'Usajili Umeshindikana',
    emailInUse: 'Barua pepe hii tayari inatumika na mwalimu mwingine.',
    handoverDetected: 'TUMEKUTAMBUA!',
    handoverDesc: 'Email yako imeshpangiwa masomo yote na Mkuu wa Shule. Huna haja ya kuchagua kitu, weka password na kamilisha usajili wako hapa chini.',
    standardSuccessTitle: 'Usajili Umepokelewa',
    standardSuccessDesc: 'Akaunti yako imetengenezwa. Tafadhali subiri Mkuu wa Shule akuidhinishe ili uweze kuingia.',
    handoverSuccessTitle: 'Usajili Umekamilika',
    handoverSuccessDesc: 'Umefanikiwa kujiunga. Sasa unaweza kuingia na kuendelea na masomo uliyopangiwa.',
    alreadyOccupied: 'Tayari lina mwalimu',
  },
  en: {
    title: 'Register as a Subject Teacher',
    subtitle: 'Fill the form to get started.',
    fullName: 'Full Name',
    fullNamePlaceholder: 'John Doe',
    phoneNumber: 'Phone Number',
    phoneNumberPlaceholder: '07...',
    phoneDesc: 'Ensure the number is active.',
    teachingLevel: 'Teaching Education Level',
    selectLevel: 'Select Level',
    yourSchool: 'Your School',
    loadingSchools: 'Loading schools...',
    selectSchool: 'Select School',
    noSchoolsForLevel: 'No schools for this level.',
    selectLevelFirst: 'Select level first.',
    assignmentsTitle: 'Select Classes, Streams, and Subjects You Teach',
    streamLabel: 'Stream {stream}',
    noStreamLabel: 'General (No Stream)',
    email: 'Username (Email)',
    emailPlaceholder: 'you@example.com',
    password: 'Password',
    passwordPlaceholder: 'Create a password',
    backToHome: 'Back to Home',
    register: 'Register',
    emailRequired: 'Email is required',
    passwordRequired: 'Password is required (at least 6 characters)',
    registrationFailed: 'Registration Failed',
    emailInUse: 'This email is already registered to another teacher.',
    handoverDetected: 'RECOGNIZED!',
    handoverDesc: 'Your email has pre-assigned subjects from the Headmaster. No need to select anything, just set your password and complete the registration below.',
    standardSuccessTitle: 'Registration Received',
    standardSuccessDesc: 'Your account has been created. Please wait for the Headmaster to approve you before you can sign in.',
    handoverSuccessTitle: 'Registration Complete',
    handoverSuccessDesc: 'You have successfully joined. You can now sign in and continue with your assignments.',
    alreadyOccupied: 'Already assigned',
  }
};

type FormValues = {
  name: string;
  educationLevel: string;
  schoolId: string;
  phone: string;
  email: string;
  password: string;
  assignments: {
    [className: string]: {
      [streamName: string]: string[];
    }
  }
};

export default function RegisterTeacherPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lang, setLang] = useState<'sw' | 'en'>('sw');
  const [preRegisteredData, setPreRegisteredData] = useState<any>(null);
  
  const auth = useAuth();
  const database = useDatabase();
  const router = useRouter();
  const { toast } = useToast();

  const schoolsQuery = useMemo(() => (database ? ref(database, 'public-school-info') : null), [database]);
  const { data: schools, loading: schoolsLoading } = useList<PublicSchoolInfo>(schoolsQuery);
  
  const teachersRef = useMemo(() => (database ? ref(database, 'teachers') : null), [database]);
  const { data: allTeachers, loading: teachersLoading } = useList<TeacherProfile>(teachersRef);
  
  const form = useForm<FormValues>({
    defaultValues: {
      name: '',
      educationLevel: '',
      schoolId: '',
      phone: '',
      email: '',
      password: '',
      assignments: {},
    },
  });

  const selectedLevel = form.watch('educationLevel');
  const selectedSchoolId = form.watch('schoolId');
  const watchedEmail = form.watch('email');
  const isALevel = selectedLevel === 'A-LEVEL';

  const t = (key: keyof typeof translations.sw) => {
    return translations[lang][key] || translations.en[key];
  }

  const fullSchoolRef = useMemo(() => (database && selectedSchoolId ? ref(database, `schools/${selectedSchoolId}`) : null), [database, selectedSchoolId]);
  const { data: fullSchoolData } = useObject<any>(fullSchoolRef);

  useEffect(() => {
    if (watchedEmail && watchedEmail.includes('@') && allTeachers) {
      const match = allTeachers.find(t => t.email.toLowerCase().trim() === watchedEmail.toLowerCase().trim() && (t as any).isPreRegistered);
      if (match) {
        setPreRegisteredData(match);
        form.setValue('name', match.name);
        form.setValue('educationLevel', match.educationLevel);
        form.setValue('schoolId', match.schoolId);
        form.setValue('assignments', match.assignments || {});
        toast({
            title: t('handoverDetected'),
            description: t('handoverDesc'),
            duration: 10000,
        });
      } else {
        setPreRegisteredData(null);
      }
    }
  }, [watchedEmail, allTeachers, form, toast, t]);

  const occupiedSlots = useMemo(() => {
    const slots = new Map<string, string>();
    if (!allTeachers || !selectedSchoolId) return slots;
    
    allTeachers.forEach(teacher => {
        if (teacher.schoolId === selectedSchoolId && teacher.status === 'active' && !teacher.isPreRegistered) {
            if (teacher.assignments) {
                Object.entries(teacher.assignments).forEach(([className, streams]) => {
                    Object.entries(streams).forEach(([streamName, subjects]) => {
                        if (Array.isArray(subjects)) {
                            subjects.forEach(subject => {
                                const key = `${className}|${streamName}|${subject}`;
                                slots.set(key, teacher.name);
                            });
                        }
                    });
                });
            }
        }
    });
    return slots;
  }, [allTeachers, selectedSchoolId]);

  const filteredSchools = useMemo(() => {
    if (!schools || !selectedLevel) return [];
    return schools.filter(school => school.educationLevel === selectedLevel);
  }, [schools, selectedLevel]);

  const selectedSchool = useMemo(() => schools?.find(s => s.id === selectedSchoolId), [schools, selectedSchoolId]);

  useEffect(() => {
    if (selectedSchool) {
        if (selectedSchool.educationLevel === 'O-LEVEL' || selectedSchool.educationLevel === 'A-LEVEL') {
            setLang('en');
        } else if (selectedSchool.settings?.language) {
            setLang(selectedSchool.settings.language as 'sw' | 'en');
        } else {
            setLang('sw');
        }
    } else {
        setLang('sw');
    }
  }, [selectedSchool]);

  const handleSignUp = async (data: FormValues) => {
    if (!auth || !database) return;
    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, data.email.toLowerCase().trim(), data.password);
      const user = userCredential.user;

      const assignmentsToUse = preRegisteredData ? preRegisteredData.assignments : data.assignments;
      
      const cleanedAssignments: { [key: string]: { [key: string]: string[] } } = {};
      if (assignmentsToUse) {
          for (const className in assignmentsToUse) {
              const classAssignments = assignmentsToUse[className];
              const cleanedStreams: { [key: string]: string[] } = {};
              let hasSubjectsInClass = false;
              for (const streamName in classAssignments) {
                  const subjects = classAssignments[streamName];
                  if (subjects && subjects.length > 0) {
                      cleanedStreams[streamName] = subjects;
                      hasSubjectsInClass = true;
                  }
              }
              if (hasSubjectsInClass) cleanedAssignments[className] = cleanedStreams;
          }
      }
      
      const initialStatus = preRegisteredData ? 'active' : 'pending';

      const profileData = {
        name: data.name,
        schoolId: data.schoolId,
        schoolName: selectedSchool?.name || preRegisteredData?.schoolName || '',
        phone: data.phone,
        educationLevel: data.educationLevel,
        email: data.email.toLowerCase().trim(),
        assignments: cleanedAssignments,
        role: 'teacher',
        status: initialStatus, 
        createdAt: Date.now()
      };

      const teacherProfileRef = ref(database, 'teachers/' + user.uid);
      await set(teacherProfileRef, profileData);
      
      if (preRegisteredData) {
          await remove(ref(database, `teachers/${preRegisteredData.id}`));
      }

      toast({
          title: initialStatus === 'active' ? t('handoverSuccessTitle') : t('standardSuccessTitle'),
          description: initialStatus === 'active' ? t('handoverSuccessDesc') : t('standardSuccessDesc'),
          variant: 'success'
      });

      await signOut(auth);
      router.push('/login'); 

    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('registrationFailed'),
        description: error.code === 'auth/email-already-in-use' ? t('emailInUse') : error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-background p-4">
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <Image
          src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwxfHxzY2hvb2wlMjBsaWJyYXJ5fGVufDB8fHx8MTc3MTM4MjAwNnww&ixlib=rb-4.1.0&q=80&w=1080"
          alt="School background"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-primary/80" />
      </div>

      <div className="relative z-10 w-full max-w-2xl space-y-6">
        <div className="text-center text-white">
          <h1 className="text-3xl font-bold">{t('title')}</h1>
          <p className="text-sm text-primary-foreground/80">{t('subtitle')}</p>
        </div>

        <form onSubmit={form.handleSubmit(handleSignUp)} className="space-y-4 rounded-lg bg-card p-6 shadow-lg max-h-[80vh] overflow-y-auto">
            {preRegisteredData && (
                <Card className="bg-green-50 border-2 border-green-500 p-6 rounded-xl animate-in zoom-in duration-300 mb-4">
                    <div className="flex items-center gap-3 text-green-800">
                        <CheckCircle2 className="h-8 w-8 text-green-600 shrink-0" />
                        <div>
                            <p className="font-black text-lg uppercase leading-none">{t('handoverDetected')}</p>
                            <p className="text-xs font-bold text-green-700 mt-1">{t('handoverDesc')}</p>
                        </div>
                    </div>
                </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-sm font-medium">{t('email')}</label>
                     <div className="relative">
                       <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                       <Input type="email" placeholder={t('emailPlaceholder')} {...form.register('email', { required: t('emailRequired') })} className="pl-10" />
                    </div>
                </div>
                <div className="space-y-1">
                    <label className="text-sm font-medium">{t('fullName')}</label>
                    <div className="relative">
                        <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                        <Input placeholder={t('fullNamePlaceholder')} {...form.register('name', { required: true })} className="pl-10" />
                    </div>
                </div>
                <div className="space-y-1">
                    <label className="text-sm font-medium">{t('phoneNumber')}</label>
                    <div className="relative">
                        <Phone className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                        <Input type="tel" placeholder={t('phoneNumberPlaceholder')} {...form.register('phone', { required: true })} className="pl-10" />
                    </div>
                </div>
                <div className="space-y-1">
                    <label className="text-sm font-medium">{t('password')}</label>
                    <div className="relative">
                        <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                        <Input type={showPassword ? 'text' : 'password'} placeholder={t('passwordPlaceholder')} {...form.register('password', { required: t('passwordRequired'), minLength: 6 })} className="pl-10" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2">
                            {showPassword ? <EyeOff className="h-5 w-5 text-muted-foreground" /> : <Eye className="h-5 w-5 text-muted-foreground" />}
                        </button>
                    </div>
                </div>
                {!preRegisteredData && (
                    <>
                        <div className="space-y-1">
                            <label className="text-sm font-medium">{t('teachingLevel')}</label>
                            <Controller
                                control={form.control}
                                name="educationLevel"
                                rules={{ required: true }}
                                render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <SelectTrigger><SelectValue placeholder={t('selectLevel')} /></SelectTrigger>
                                        <SelectContent>
                                            {educationLevels.map((level) => <SelectItem key={level} value={level}>{level}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-medium">{t('yourSchool')}</label>
                            <Controller
                                control={form.control}
                                name="schoolId"
                                rules={{ required: true }}
                                render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value} disabled={schoolsLoading || !selectedLevel}>
                                        <SelectTrigger>
                                            <SelectValue placeholder={schoolsLoading ? t('loadingSchools') : t('selectSchool')} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {filteredSchools.length > 0 ? (
                                                filteredSchools.map((school) => <SelectItem key={school.id} value={school.id}>{school.name}</SelectItem>)
                                            ) : (
                                                <div className="p-2 text-center text-sm text-muted-foreground">
                                                    {selectedLevel ? t('noSchoolsForLevel') : t('selectLevelFirst')}
                                                </div>
                                            )}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>
                    </>
                )}
            </div>

            {fullSchoolData?.settings && !preRegisteredData && (
                 <div className="space-y-2 pt-4 border-t">
                    <label className="text-sm font-medium">{t('assignmentsTitle')}</label>
                    <Accordion type="multiple" className="w-full">
                        {(fullSchoolData.settings.classes || []).map((className: string) => {
                            const schoolSettings = fullSchoolData.settings as SchoolSettings;
                            const classSpecificSettings = schoolSettings.classSettings?.[className];
                            const combinationSubjects = classSpecificSettings?.combinationSubjects || schoolSettings.combinationSubjects || {};
                            
                            let definedStreams: string[] = isALevel ? (classSpecificSettings?.combinations ?? schoolSettings.combinations ?? []) : (classSpecificSettings?.streams ?? schoolSettings.streams ?? []);
                            const streams = Array.from(new Set(['_general', ...definedStreams]));

                            return (
                                <AccordionItem key={className} value={className}>
                                    <AccordionTrigger className="font-bold">{className}</AccordionTrigger>
                                    <AccordionContent>
                                        <div className="space-y-4">
                                            {streams.map(stream => {
                                                const streamKey = stream;
                                                const streamLabel = stream === '_general' ? t('noStreamLabel') : `${isALevel ? '' : t('streamLabel').replace('{stream}', '')} ${stream}`;
                                                
                                                let subjectsToDisplay: string[] = [];
                                                if (isALevel && stream !== '_general') {
                                                    const comboData = combinationSubjects[stream];
                                                    if (comboData) {
                                                        subjectsToDisplay = [...(comboData.core || []), ...(comboData.nonCore || [])];
                                                    } else {
                                                        subjectsToDisplay = (classSpecificSettings?.subjects ?? schoolSettings.subjects || []).map(s => typeof s === 'string' ? s : s.name);
                                                    }
                                                } else {
                                                    subjectsToDisplay = (classSpecificSettings?.subjects ?? schoolSettings.subjects || []).map(s => typeof s === 'string' ? s : s.name);
                                                }

                                                return (
                                                    <div key={streamKey} className="p-4 border rounded-2xl bg-muted/5 space-y-3">
                                                        <h4 className="font-black text-[10px] text-primary uppercase tracking-widest leading-none mb-1">{streamLabel}</h4>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-2">
                                                            {(subjectsToDisplay || []).map(subjectName => {
                                                                const slotKey = `${className}|${streamKey}|${subjectName}`;
                                                                const occupyingTeacher = occupiedSlots.get(slotKey);
                                                                
                                                                return (
                                                                <div key={subjectName} className={cn(
                                                                    "flex items-start space-x-2 p-2 rounded-lg border transition-all",
                                                                    occupyingTeacher ? "opacity-60 bg-muted/20 border-muted" : "bg-white border-slate-100 shadow-sm hover:border-primary/20"
                                                                )}>
                                                                    <Controller
                                                                        name={`assignments.${className}.${streamKey}`}
                                                                        control={form.control}
                                                                        render={({ field }) => (
                                                                            <Checkbox
                                                                                id={`${className}-${streamKey}-${subjectName}`}
                                                                                disabled={!!occupyingTeacher}
                                                                                checked={field.value?.includes(subjectName)}
                                                                                onCheckedChange={(checked) => {
                                                                                    const currentSubjects = field.value || [];
                                                                                    const newSubjects = checked ? [...currentSubjects, subjectName] : currentSubjects.filter(s => s !== subjectName);
                                                                                    field.onChange(newSubjects);
                                                                                }}
                                                                                className="mt-1"
                                                                            />
                                                                        )}
                                                                    />
                                                                    <div className="flex flex-col leading-tight">
                                                                        <label htmlFor={`${className}-${streamKey}-${subjectName}`} className={cn(
                                                                            "text-xs cursor-pointer font-black uppercase select-none",
                                                                            occupyingTeacher ? "text-muted-foreground" : "text-slate-800"
                                                                        )}>
                                                                            {subjectName}
                                                                        </label>
                                                                        {occupyingTeacher && (
                                                                            <span className="text-[8px] text-destructive font-black uppercase tracking-tighter">
                                                                                {t('alreadyOccupied')}: {occupyingTeacher}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )})}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            );
                        })}
                    </Accordion>
                </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button type="button" variant="outline" className="w-full" onClick={() => router.push('/')}>
                  <ArrowLeft className="mr-2 h-4 w-4" /> {t('backToHome')}
              </Button>
              <Button type="submit" className="w-full text-base font-black uppercase tracking-widest necta-button" disabled={loading || teachersLoading || schoolsLoading}>
                  {(loading || teachersLoading || schoolsLoading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {t('register')}
              </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
