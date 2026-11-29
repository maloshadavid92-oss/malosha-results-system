'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDatabase, useObject } from '@/firebase';
import { ref } from 'firebase/database';
import { Building, Phone, Mail, Info, AlertTriangle, Printer, Loader2 } from 'lucide-react';
import Image from 'next/image';
import type { SchoolSettings } from '@/lib/types';
import { useStudentSession } from '@/hooks/use-student-session';

const translations = {
  sw: {
    joiningInstruction: 'Maelekezo ya Kujiunga',
    printInstruction: 'Chapisha Maelekezo',
    schoolMotto: 'Kauli Mbiu: "We are aiming at excellence" – "Elimu bora ni mali"',
    importantInfo: 'MAELEZO MUHIMU',
    academicsAndAttendance: 'Masomo na Mahudhurio',
    food: 'Chakula',
    disciplineAndLanguage: 'Nidhamu na Lugha',
    seriousOffenses: 'MAKOSA MAZITO (Yaweza Kumwachisha Shule)',
  },
  en: {
    joiningInstruction: 'Joining Instruction',
    printInstruction: 'Print Instruction',
    schoolMotto: 'Our motto: "We are aiming at excellence"',
    importantInfo: 'IMPORTANT INFORMATION',
    academicsAndAttendance: 'Academics & Attendance',
    food: 'Food',
    disciplineAndLanguage: 'Discipline & Language',
    seriousOffenses: 'SERIOUS OFFENSES (May lead to expulsion)',
  }
}

export default function JoiningInstructionPage() {
  const { session, loading: sessionLoading } = useStudentSession();
  const database = useDatabase();

  const schoolDetailsRef = useMemo(() => (database && session ? ref(database, `schools/${session.schoolId}/details`) : null), [database, session]);
  const { data: schoolDetails, loading: schoolDetailsLoading } = useObject<{name: string}>(schoolDetailsRef);
  
  const settingsRef = useMemo(() => (database && session ? ref(database, `schools/${session.schoolId}/settings`) : null), [database, session]);
  const { data: settings, loading: settingsLoading } = useObject<SchoolSettings>(settingsRef);

  const loading = sessionLoading || schoolDetailsLoading || settingsLoading;

  const lang = useMemo(() => {
    if (settings?.educationLevel === 'Primary') {
      return settings.language || 'sw';
    }
    return 'en';
  }, [settings]);

  const t = (key: keyof typeof translations.sw) => {
    return translations[lang][key] || translations.en[key];
  };

  const handlePrint = () => {
    window.print();
  };
  
  if (loading) {
    return (
        <main className="flex flex-1 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <div className="flex items-center justify-between no-print">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
          {t('joiningInstruction')}
        </h1>
        <Button onClick={handlePrint} className="necta-button">
          <Printer className="mr-2 h-4 w-4" />
          {t('printInstruction')}
        </Button>
      </div>

      <div id="joining-instruction-content" className="max-w-4xl mx-auto bg-white p-2 sm:p-6 rounded-lg print-area">
        <div className="border border-red-300 rounded-lg p-4 sm:p-8 space-y-6">
          {/* School Header */}
          <Card className="border-none shadow-none">
            <CardHeader className="text-center items-center p-2">
              <Building className="h-10 w-10 text-red-700 mb-2" />
              <h2 className="text-xl sm:text-2xl font-bold text-red-900 uppercase">
                {schoolDetails?.name || 'ISHOZI SACRED HEART ENGLISH MEDIUM'}
              </h2>
              <p className="text-lg font-semibold text-red-700">NURSERY AND PRIMARY SCHOOL</p>
              <p className="text-sm text-gray-600">ISHOZICATHOLICPARISH</p>
              <p className="text-sm text-gray-600">P.O. PrivateBag Bukoba Tanzania</p>
              <div className="flex items-center justify-center gap-4 text-sm text-gray-600 mt-2">
                <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> +255 682587711</span>
                <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> sacredheart54@yahoo.com</span>
              </div>
            </CardHeader>
            <CardContent className="p-2">
              <div className="bg-gray-100 text-center p-3 rounded-lg">
                <p className="font-semibold italic text-red-800">{t('schoolMotto')}</p>
              </div>
            </CardContent>
          </Card>

          {/* Maelezo Muhimu */}
          <Card className="border-gray-300">
            <CardHeader>
              <CardTitle className="flex items-center text-base font-bold text-gray-800">
                <Info className="mr-2 h-5 w-5 text-blue-600" />
                {t('importantInfo')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-gray-700 pl-8">
              <div>
                <h4 className="font-bold mb-1">{t('academicsAndAttendance')}</h4>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Muda wa kuingia shulenini saa 1:00 asubuhi kila siku mpaka saa 10:00 jioni.</li>
                  <li>Kiwango cha kufauluni wastani wa 60%. Mwanafunzi chini ya wastani ataarudia darasa.</li>
                  <li>Ni marufuku mwanafunzi kuibia au kutazamia mitihani.</li>
                  <li>Ni jukumu la mzazi kusaini kitabu cha maendeleo (diary) na kufuatilia homework/holiday packages.</li>
                  <li>Taarifa za ugonjwa zitolewe mapema asubuhi kwa mwalimu mkuu (Simu 0622140762 / 068258711).</li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold mb-1">{t('food')}</h4>
                <p>Mwanafunzi atapewa uji saa nne, mlo wa mchana, chai jioni na mlo wa jioni shuleni. Haruhusiwi kula wala kuzurura nje ya shule. Kuleta chakula au pesa shuleni ni marufuku.</p>
              </div>
              <div>
                <h4 className="font-bold mb-1">{t('disciplineAndLanguage')}</h4>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Lugha ya shuleni <span className="font-bold">KIINGEREZA</span> muda wote.</li>
                  <li>Mtoto asiye na nidhamu au anayechelewa bila barua atarudishwa nyumbani.</li>
                  <li>Uvaaji usiofaa, nywele ndefu na chafu haviruhusiwi.</li>
                  <li>Kuharibu mali ya shule kutahusisha matengenezo au kununua kipya.</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Makosa Mazito */}
          <Card className="border-red-500 bg-red-50">
             <CardHeader>
              <CardTitle className="flex items-center text-base font-bold text-red-700">
                <AlertTriangle className="mr-2 h-5 w-5" />
                {t('seriousOffenses')}
              </CardTitle>
            </CardHeader>
             <CardContent className="text-sm text-red-900 pl-8">
               <ul className="list-disc pl-5 space-y-1">
                  <li>Utoro (Kutoka shule bila ruhusa).</li>
                  <li>Wizi.</li>
                  <li>Uasherati.</li>
                  <li>Ulevi na matumizi ya madawa ya kulevya.</li>
                  <li>Kupigana au kumdhuru mwanafunzi mwingine.</li>
                  <li>Dharau kwa walimu au wafanyakazi wengine.</li>
               </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
