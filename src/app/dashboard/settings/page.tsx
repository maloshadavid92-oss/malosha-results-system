'use client';

import { useDatabase, useObject, useUserProfile } from '@/firebase';
import { ref } from 'firebase/database';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, ArrowLeft, Eye, EyeOff, UserCog } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GeneralSettingsTab } from './components/general-settings-tab';
import { ClassSettingsTab } from './components/class-settings-tab';
import { AccountSettingsTab } from './components/account-settings-tab';
import type { SchoolSettings } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/logo';

const translations = {
  sw: {
    schoolSettings: 'Mipangilio ya Shule',
    generalSettings: 'Mipangilio ya Jumla',
    byClassSettings: 'Mipangilio ya Darasa',
    accountSettings: 'Akaunti na Shule',
    settingsAccess: 'Ufikiaji wa Mipangilio',
    settingsAccessDesc: 'Tafadhali ingiza nenosiri ili kudhibiti mipangilio ya shule.',
    useDefaultPassword: 'Tumia nenosiri: ',
    enterPassword: 'Ingiza nenosiri',
    goBack: 'Rudi Nyuma',
    enter: 'Ingia',
    incorrectPassword: 'Nenosiri si sahihi. Tafadhali jaribu tena.',
    settingsNotFound: 'Mipangilio haikupatikana',
    settingsNotFoundDesc: 'Imeshindikana kupakia mipangilio ya shule yako. Tafadhali wasiliana na usaidizi.',
    manageGeneralConfig: 'Dhibiti muundo wa jumla wa shule yako',
    manageGeneralConfigDesc: 'Bofya kwenye sehemu ili kupanua na kudhibiti mipangilio yake.',
    manageClasses: 'Dhibiti Madarasa',
    manageClassesDesc: 'Ongeza au ondoa madarasa kwa shule yako.',
    classesPlaceholder: 'k.m., Form 1',
    classes: 'madarasa',
    manageStreams: 'Dhibiti Mikondo',
    manageStreamsDesc: 'Ongeza au ondoa mikondo ya madarasa (k.m., A, B, Blue).',
    streamsPlaceholder: 'k.m., A',
    streams: 'mikondo',
    manageSubjects: 'Dhibiti Masomo',
    manageSubjectsDesc: 'Ongeza au ondoa masomo yanayotolewa.',
    subjectsPlaceholder: 'k.m., Kiswahili',
    subjects: 'masomo',
    manageExamTypes: 'Dhibiti Aina za Mitihani',
    manageExamTypesDesc: 'Ongeza au ondoa aina za mitihani.',
    examTypesPlaceholder: 'k.m., Mid-Term',
    examTypes: 'aina za mitihani',
    manageAcademicYears: 'Dhibiti Miaka ya Masomo',
    manageAcademicYearsDesc: 'Ongeza au ondoa miaka ya masomo.',
    yearsPlaceholder: 'k.m., 2025',
    years: 'miaka',
    viewGradingScheme: 'Tazama Mpangilio wa Gredi',
    gradingScheme: 'Mpangilio wa Gredi',
    gradingSchemeDesc: 'Huu ni mpangilio wa sasa wa gredi kwa kiwango cha {educationLevel}. Umezingatia muundo rasmi wa NECTA.',
    grade: 'Gredi',
    minScore: 'Alama ya Chini',
    maxScore: 'Alama ya Juu',
    points: 'Pointi',
    description: 'Maelezo',
    noGradingScheme: 'Hakuna mpangilio wa gredi kwa kiwango hiki cha elimu.',
    viewDivisionScheme: 'Tazama Mpangilio wa Madaraja',
    divisionScheme: 'Mpangilio wa Madaraja',
    divisionSchemeDesc: 'Huu ni mpangilio wa sasa wa madaraja kwa kiwango cha {educationLevel} kulingana na jumla ya pointi.',
    division: 'Daraja',
    minPoints: 'Pointi za Chini',
    maxPoints: 'Pointi za Juu',
    securitySettings: 'Mipangilio ya Usalama',
    manageSettingsPassword: 'Dhibiti Nenosiri la Mipangilio',
    manageSettingsPasswordDesc: 'Badilisha nenosiri linalotumika kufikia ukurasa huu wa mipangilio.',
    newSettingsPassword: 'Nenosiri Jipya la Mipangilio',
    enterNewPassword: 'Ingiza nenosiri jipya',
    save: 'Hifadhi',
    passwordCannotBeEmpty: 'Nenosiri haliwezi kuwa tupu.',
    settingsPasswordUpdated: 'Nenosiri la mipangilio limebadilishwa.',
    passwordUpdateFailed: 'Imeshindikana kubadilisha nenosiri.',
    success: 'Imefanikiwa',
    error: 'Hitilafu',
    add: 'Ongeza',
    noItemsAdded: 'Hakuna {itemTypeName} zilizoongezwa bado.',
    listUpdatedSuccess: 'Orodha ya {listName} imesasishwa.',
    listUpdatedError: 'Imeshindikana kusasisha {listName}: {errorMessage}',
    invalidYear: 'Mwaka Sio Sahihi',
    invalidYearDesc: 'Tafadhali ingiza mwaka sahihi.',
    duplicateItem: 'Kipengele Tayari Kipo',
    duplicateItemDesc: "'{item}' tayari kipo kwenye orodha.",
    configureClassSpecific: 'Sanidi Mipangilio Maalum ya Darasa',
    configureClassSpecificDesc1: 'Chagua darasa ili kusanidi masomo, mikondo, aina za mitihani, na mpangilio wa gredi.',
    configureClassSpecificDesc2: 'Kama hakuna mipangilio maalum itakayowekwa, mipangilio ya jumla ya shule itatumika.',
    selectClassToConfigure: 'Chagua darasa la kusanidi',
    settingsFor: 'Mipangilio ya {className}',
    manageSubjectsDesc: 'Ongeza au ondoa masomo mahususi kwa {className}.',
    manageStreamsDesc: 'Ongeza au ondoa mikondo mahususi kwa {className}.',
    manageExamTypesDesc: 'Ongeza au ondoa aina za mitihani mahususi kwa {className}.',
    manageGradingScheme: 'Dhibiti Mpangilio wa Gredi',
    manageGradingSchemeDesc: 'Unaweza kubadilisha mpangilio wa gredi kwa darasa lililochaguliwa hapa.',
    action: 'Kitendo',
    addGrade: 'Ongeza Gredi',
    saveChanges: 'Hifadhi Mabadiliko',
    gradingSchemeSuccess: 'Mpangilio wa gredi umesasishwa kwa {className}.',
    gradingSchemeUpdated: 'Mpangilio mkuu wa gredi umesasishwa.',
    gradingSchemeError: 'Imeshindikana kusasisha mpangilio wa gredi: {errorMessage}',
    manageDivisionScheme: 'Dhibiti Mpangilio wa Madaraja',
    manageDivisionSchemeDesc: 'Bainisha au rekebisha mpangilio wa madaraja kwa darasa hili mahususi.',
    addDivision: 'Ongeza Daraja',
    divisionSchemeSuccess: 'Mpangilio wa madaraja umesasishwa kwa {className}.',
    divisionSchemeUpdated: 'Mpangilio wa madaraja umesasishwa.',
    divisionSchemeError: 'Imeshindikana kusasisha mpangilio wa madaraja: {errorMessage}',
    confirmDeleteTitle: 'Una uhakika?',
    confirmDeleteDesc: 'Kitendo hiki hakiwezi kutenduliwa. Hii itafuta kabisa <b>{item}</b>.',
    delete: 'Futa',
    cancel: 'Ghairi',
    manageAutomatedComments: 'Dhibiti Maoni ya Kiotomatiki',
    manageAutomatedCommentsDesc: 'Weka maoni ya mwalimu na mkuu wa shule yatakayotokea kiotomatiki kulingana na gredi ya wastani ya mwanafunzi.',
    teacherComment: 'Maoni ya Mwalimu (Taaluma)',
    headteacherComment: 'Maoni ya Mkuu wa Shule',
  },
  en: {
    schoolSettings: 'School Settings',
    generalSettings: 'General Settings',
    byClassSettings: 'By Class Settings',
    accountSettings: 'Account & School',
    settingsAccess: 'Settings Access',
    settingsAccessDesc: 'Please enter the password to manage school settings.',
    useDefaultPassword: 'Use password: ',
    enterPassword: 'Enter password',
    goBack: 'Go Back',
    enter: 'Enter',
    incorrectPassword: 'Password is incorrect. Please try again.',
    settingsNotFound: 'Settings Not Found',
    settingsNotFoundDesc: 'Could not load your school\'s settings. Please contact support.',
    manageGeneralConfig: "Manage your school's general configuration",
    manageGeneralConfigDesc: 'Click on a section to expand and manage its settings.',
    manageClasses: 'Manage Classes',
    manageClassesDesc: 'Add or remove classes for your school.',
    classesPlaceholder: 'e.g., Form 1',
    classes: 'classes',
    manageStreams: 'Manage Streams',
    manageStreamsDesc: 'Add or remove class streams (e.g., A, B, Blue).',
    streamsPlaceholder: 'e.g., A',
    streams: 'streams',
    manageSubjects: 'Manage Subjects',
    manageSubjectsDesc: 'Add or remove subjects offered.',
    subjectsPlaceholder: 'e.g., Kiswahili',
    subjects: 'subjects',
    manageExamTypes: 'Manage Exam Types',
    manageExamTypesDesc: 'Add or remove types of exams.',
    examTypesPlaceholder: 'e.g., Mid-Term',
    examTypes: 'exam types',
    manageAcademicYears: 'Manage Academic Years',
    manageAcademicYearsDesc: 'Add or remove academic years.',
    yearsPlaceholder: 'e.g., 2025',
    years: 'years',
    viewGradingScheme: 'View Grading Scheme',
    gradingScheme: 'Grading Scheme',
    gradingSchemeDesc: "This is the current grading scheme for the {educationLevel} level. It's based on the official NECTA format.",
    grade: 'Grade',
    minScore: 'Min Score',
    maxScore: 'Max Score',
    points: 'Points',
    description: 'Description',
    noGradingScheme: 'No grading scheme found for this education level.',
    viewDivisionScheme: 'View Division Scheme',
    divisionScheme: 'Division Scheme',
    divisionSchemeDesc: 'This is the current division calculation scheme for the {educationLevel} level based on total points.',
    division: 'Division',
    minPoints: 'Min Points',
    maxPoints: 'Max Points',
    securitySettings: 'Security Settings',
    manageSettingsPassword: 'Manage Settings Password',
    manageSettingsPasswordDesc: 'Update the password used to access this settings page.',
    newSettingsPassword: 'New Settings Password',
    enterNewPassword: 'Enter a new password',
    save: 'Save',
    passwordCannotBeEmpty: 'Password cannot be empty.',
    settingsPasswordUpdated: 'Settings password updated.',
    passwordUpdateFailed: 'Failed to update password.',
    success: 'Success',
    error: 'Error',
    add: 'Add',
    noItemsAdded: 'No {itemTypeName} added yet.',
    listUpdatedSuccess: '{listName} list updated.',
    listUpdatedError: 'Failed to update {listName}: {errorMessage}',
    invalidYear: 'Invalid Year',
    invalidYearDesc: 'Please enter a valid year.',
    duplicateItem: 'Duplicate Item',
    duplicateItemDesc: "'{item}' already exists in the list.",
    configureClassSpecific: 'Configure Class-Specific Settings',
    configureClassSpecificDesc1: 'Select a class to configure its specific subjects, streams, exam types, and grading scheme.',
    configureClassSpecificDesc2: 'If no specific settings are provided, the general school settings will be used.',
    selectClassToConfigure: 'Select a class to configure',
    settingsFor: 'Settings for {className}',
    manageSubjectsDesc: 'Add or remove subjects specifically for {className}.',
    manageStreamsDesc: 'Add or remove streams specifically for {className}.',
    manageExamTypesDesc: 'Add or remove exam types specifically for {className}.',
    manageGradingScheme: 'Manage Grading Scheme',
    manageGradingSchemeDesc: 'You can modify the grading scheme for the selected class here.',
    action: 'Action',
    addGrade: 'Add Grade',
    saveChanges: 'Save Changes',
    gradingSchemeSuccess: 'Grading scheme updated for {className}.',
    gradingSchemeUpdated: 'The general grading scheme has been updated.',
    gradingSchemeError: 'Failed to update grading scheme: {errorMessage}',
    manageDivisionScheme: 'Manage Division Scheme',
    manageDivisionSchemeDesc: 'Define or adjust the division scheme for this specific class.',
    addDivision: 'Add Division',
    divisionSchemeSuccess: 'Division scheme updated for {className}.',
    divisionSchemeUpdated: 'Division scheme has been updated.',
    divisionSchemeError: 'Failed to update division scheme: {errorMessage}',
    confirmDeleteTitle: 'Are you sure?',
    confirmDeleteDesc: 'This action cannot be undone. This will permanently delete <b>{item}</b>.',
    delete: 'Delete',
    cancel: 'Cancel',
    manageAutomatedComments: 'Manage Automated Comments',
    manageAutomatedCommentsDesc: 'Set default comments for teachers and headteachers based on the student\'s final average grade.',
    teacherComment: 'Teacher\'s Comment (Academic)',
    headteacherComment: 'Headteacher\'s Comment',
  }
};


function SettingsDashboard({ settings, settingsRef, t, lang }: { settings: SchoolSettings, settingsRef: any, t: (key: string) => string, lang: 'sw' | 'en' }) {
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
          {t('schoolSettings')}
        </h1>
      </div>
      <Tabs defaultValue="general" className="w-full mt-4 md:mt-8">
        <TabsList className="grid w-full grid-cols-3 h-14 bg-muted/20 p-1">
          <TabsTrigger value="general" className="h-full">{t('generalSettings')}</TabsTrigger>
          <TabsTrigger value="by-class" className="h-full">{t('byClassSettings')}</TabsTrigger>
          <TabsTrigger value="account" className="h-full flex items-center gap-2">
            <UserCog className="h-4 w-4" />
            <span>{t('accountSettings')}</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="general">
            <GeneralSettingsTab settings={settings} settingsRef={settingsRef} t={t} lang={lang} />
        </TabsContent>
        <TabsContent value="by-class">
            <ClassSettingsTab settings={settings} settingsRef={settingsRef} t={t} lang={lang} />
        </TabsContent>
        <TabsContent value="account">
            <AccountSettingsTab settings={settings} t={t} />
        </TabsContent>
      </Tabs>
    </>
  )
}

export default function SettingsPage() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const database = useDatabase();
  const { user, profile, loading: profileLoading } = useUserProfile();

  const settingsRef = useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null),
    [database, profile]
  );
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);
  
  const loading = profileLoading || settingsLoading;

  const lang = useMemo(() => {
    if (settings && settings.educationLevel === 'Primary') {
      return settings.language || 'sw';
    }
    return 'en';
  }, [settings]);

  const t = (key: string) => {
    const keyTyped = key as keyof typeof translations.sw;
    return translations[lang as 'sw' | 'en'][keyTyped] || translations.en[keyTyped] || key;
  };
  
  const isDemoUser = user?.email === 'maloshadavid66@gmail.com';

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validPassword = isDemoUser ? '1340' : (settings?.settingsPassword || 'MRS');
    if (password.toLowerCase() === validPassword.toLowerCase()) {
      setIsAuthenticated(true);
      setError('');
    } else {
      setError(t('incorrectPassword'));
    }
  };


  if (loading) {
    return (
      <main className="flex flex-1 items-center justify-center p-4 md:p-8">
        <div className="animate-pulse-bright">
          <Logo />
        </div>
      </main>
    );
  }
  
  if (!settings) {
       return (
       <main className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm m-4 md:m-8">
            <div className="flex flex-col items-center gap-1 text-center">
              <h3 className="text-2xl font-bold tracking-tight">
                {t('settingsNotFound')}
              </h3>
              <p className="text-sm text-muted-foreground">
                {t('settingsNotFoundDesc')}
              </p>
            </div>
       </main>
    )
  }
  
  if (isAuthenticated) {
      return (
        <main className="flex flex-1 items-center justify-center p-4 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
          <div className="w-full max-w-5xl">
            <SettingsDashboard settings={settings} settingsRef={settingsRef} t={t} lang={lang}/>
          </div>
        </main>
      );
  }
  
  const isDefaultPassword = !settings?.settingsPassword || settings.settingsPassword.toLowerCase() === 'mrs';

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <div className="w-full max-w-md">
        <div className="necta-results-container p-6 text-center">
           <div className="flex justify-center mb-4">
            <KeyRound className="h-12 w-12 text-sidebar-foreground" />
          </div>
          <h1 className="text-xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground mb-2">
            {t('settingsAccess')}
          </h1>
          <p className="text-sm text-sidebar-foreground/80 mb-4">
            {t('settingsAccessDesc')}
            {isDemoUser ? (
              <> Nenosiri ni <span className="font-bold">1340</span></>
            ) : isDefaultPassword && (
              <> {t('useDefaultPassword')}<span className="font-bold">MRS</span></>
            )}
          </p>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('enterPassword')}
                className="necta-input text-center pr-10"
              />
              <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"
              >
                  {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <Button type="button" variant="outline" onClick={() => router.back()} className="w-full">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    {t('goBack')}
                </Button>
                <Button type="submit" className="necta-button w-full">
                    {t('enter')}
                </Button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
