'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { 
  BookText, 
  UserPlus, 
  Users, 
  FileText, 
  Award, 
  BarChart3, 
  FileBarChart, 
  MessageSquare, 
  Settings, 
  BookUser, 
  HelpCircle,
  Inbox 
} from "lucide-react";


const translations = {
  sw: {
    systemUsageGuide: 'Mwongozo wa Matumizi ya Mfumo',
    guideDescription: 'Huu ni mwongozo wa kina kukusaidika kuelewa na kutumia kila kipengele cha Mfumo wa Matokeo wa Malosha (MRS). Bofya kwenye kila sehemu ili kusoma maelezo yake.',
    dashboardTitle: 'Dashboard (Ubao Mkuu)',
    dashboardDesc: 'Hapa ndipo unapata muhtasari wa haraka wa shule yako. Inaonyesha takwimu muhimu kama idadi ya wanafunzi, walimu, na matangazo muhimu kutoka kwa uongozi.',
    studentRegTitle: 'Usajili wa Wanafunzi',
    studentRegDesc: 'Hiki ni kipengele cha kusajili wanafunzi wapya. Unaweza kusajili mwanafunzi mmoja-mmoja au kwa pamoja (bulk). Jaza majina yao, kila jina kwenye mstari wake, kisha chagua darasa na mwaka, na mfumo utawasajili wote kwa pamoja.',
    studentListTitle: 'Orodha ya Wanafunzi',
    studentListDesc: 'Hapa unaweza kuona orodha kamili ya wanafunzi wote waliosajiliwa. Unaweza kuchuja kwa darasa, mwaka, au mkondo. Unaweza pia kuhariri taarifa zao, kutengeneza namba za mitihani, na kuchapisha orodha kwa matumizi ya ofisini.',
    enterResultsTitle: 'Ingiza Matokeo',
    enterResultsDesc: 'Hii ndiyo sehemu kuu ya kuingiza alama za wanafunzi. Chagua mwaka, darasa, na aina ya mtihani. Kisha, chagua somo unalotaka kuingiza alama. Mfumo utakuonyesha orodha ya wanafunzi na sehemu za kujaza alama. Gredi zitahesabiwa kiotomatiki.',
    schoolResultsTitle: 'Matokeo ya Shule',
    schoolResultsDesc: 'Hapa ndipo unapoweza kuona jedwali kamili la matokeo (broadsheet) la darasa zima. Unaweza kupanga wanafunzi kwa ufaulu, alfabeti, au jinsia. Pia, unaweza kuchapisha, kupakua kama PDF, au kuhamisha data kwenda Excel (CSV).',
    analysisTitle: 'Uchambuzi wa Matokeo',
    analysisDesc: 'Chombo chenye nguvu cha kufanya uchambuzi wa kina wa matokeo. Unaweza kuona muhtasari wa ufaulu, ufaulu kwa jinsia, masomo yanayoongoza na yanayohitaji juhudi, pamoja na orodha za wanafunzi 10 bora na 10 wa mwisho.',
    reportsTitle: 'Ripoti za Wanafunzi (Report Cards)',
    reportsDesc: 'Tengeneza na chapisha ripoti za maendeleo za kila mwanafunzi. Ripoti hizi zina muonekano wa kitaalamu na unaweza kuzihariri kwa kuongeza maoni ya mwalimu, mkuu wa shule, na mahitaji mengine kabla ya kuchapisha.',
    messagingTitle: 'Ujumbe kwa Wazazi',
    messagingDesc: 'Kipengele hiki kinakuwezesha kuandaa na kutuma ujumbe mfupi (SMS) kwa wazazi. Unaweza kutuma matokeo ya mtihani kwa kila mwanafunzi au kutuma ujumbe maalum kama vikumbusho vya ada au matangazo ya mikutano.',
    settingsTitle: 'Mipangilio (Settings)',
    settingsDesc: 'Hapa ndipo unapoweza kusanidi mfumo kulingana na mahitaji ya shule yako. Unaweza kubadilisha orodha za madarasa, masomo, aina za mitihani, na hata kubadilisha mpangilio wa gredi kwa darasa maalum.',
    academicOfficeTitle: 'Ofisi ya Taaluma',
    academicOfficeDesc: 'Hii ni sehemu ya mipangilio ya hali ya juu. Hapa nawe unaweza kudhibiti miaka ya masomo inayotumika, kuweka tarehe za kufunga na kufungua shule, kubadilisha sahihi za walimu, kufunga mfumo, na kuidhinisha walimu wa somo wanaojisajili.',
    resultsBankTitle: 'Benki ya Matokeo (Bank of Results)',
    resultsBankDesc: 'Hifadhi ya kudumu ya picha za matokeo. Hapa ndipo unapoweka "Backup" ya matokeo ya kila mtihani ili yaweze kupatikana hata baada ya miaka mingi.',
  },
  en: {
    systemUsageGuide: 'System Usage Guide',
    guideDescription: 'This is a comprehensive guide to help you understand and use every feature of the Malosha Results System (MRS). Click on each section to read its description.',
    dashboardTitle: 'Dashboard',
    dashboardDesc: "This is where you get a quick overview of your school. It displays key statistics like the number of students, teachers, and important announcements from the administration.",
    studentRegTitle: 'Student Registration',
    studentRegDesc: "This feature is for registering new students. You can register students individually or in bulk. Enter their names, one per line, then select the class and year, and the system will register them all at once.",
    studentListTitle: 'Student List',
    studentListDesc: "Here you can see a complete list of all registered students. You can filter by class, year, or stream. You can also edit their information, generate exam numbers, and print the list for office use.",
    enterResultsTitle: 'Enter Results',
    enterResultsDesc: "This is the main section for entering student scores. Select the year, class, and exam type. Then, choose the subject for which you want to enter scores. The system will display a list of students with fields to fill in the marks. Grades will be calculated automatically.",
    schoolResultsTitle: 'School Results',
    schoolResultsDesc: "This is where you can view the complete results table (broadsheet) for the entire class. You can sort students by performance, alphabetically, or by gender. You can also print, download as PDF, or export the data to Excel (CSV).",
    analysisTitle: 'Results Analysis',
    analysisDesc: "A powerful tool for in-depth analysis of results. You can see a performance summary, performance by gender, best and worst-performing subjects, as well as lists of the top 10 and bottom 10 students.",
    reportsTitle: 'Student Reports (Report Cards)',
    reportsDesc: "Generate and print individual student progress reports. These reports have a professional look and can be edited to add comments from the teacher, headteacher, and other requirements before printing.",
    messagingTitle: 'Parent Messaging',
    messagingDesc: "This feature allows you to prepare and send SMS messages to parents. You can send exam results for each student or send custom messages like fee reminders or meeting announcements.",
    settingsTitle: 'Settings',
    settingsDesc: "This is where you can configure the system according to your school's needs. You can change the lists of classes, subjects, exam types, and even modify the grading scheme for a specific class.",
    academicOfficeTitle: 'Academic Office',
    academicOfficeDesc: "This is the section for advanced settings. Here you can manage active academic years, set school closing and opening dates, change teacher signatures, lock the system, and approve subject teachers who register.",
    resultsBankTitle: 'Bank of Results',
    resultsBankDesc: "A permanent archive for results snapshots. This is where you store backups of each exam's results for long-term records.",
  }
};

const guideItems = [
    { icon: BookText, titleKey: 'dashboardTitle', descKey: 'dashboardDesc' },
    { icon: UserPlus, titleKey: 'studentRegTitle', descKey: 'studentRegDesc' },
    { icon: Users, titleKey: 'studentListTitle', descKey: 'studentListDesc' },
    { icon: FileText, titleKey: 'enterResultsTitle', descKey: 'enterResultsDesc' },
    { icon: Award, titleKey: 'schoolResultsTitle', descKey: 'schoolResultsDesc' },
    { icon: BarChart3, titleKey: 'analysisTitle', descKey: 'analysisDesc' },
    { icon: FileBarChart, titleKey: 'reportsTitle', descKey: 'reportsDesc' },
    { icon: MessageSquare, titleKey: 'messagingTitle', descKey: 'messagingDesc' },
    { icon: Settings, titleKey: 'settingsTitle', descKey: 'settingsDesc' },
    { icon: BookUser, titleKey: 'academicOfficeTitle', descKey: 'academicOfficeDesc' },
    { icon: Inbox, titleKey: 'resultsBankTitle', descKey: 'resultsBankDesc' },
];

export default function HelpPage() {
  // A simple way to get a language preference, you might get this from user profile or settings
  const lang = 'sw'; 
  const t = (key: string) => {
    return translations[lang as 'sw' | 'en'][key as keyof typeof translations.sw] || translations.en[key as keyof typeof translations.en];
  }

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <div className="w-full max-w-4xl mx-auto">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-8 w-8 text-sidebar-foreground" />
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
            {t('systemUsageGuide')}
          </h1>
        </div>
        <div className="necta-results-container mt-8 p-4 md:p-6">
            <p className="text-center mb-6 text-sidebar-foreground/80">{t('guideDescription')}</p>
            <Accordion type="single" collapsible className="w-full">
                {guideItems.map((item, index) => {
                    const Icon = item.icon;
                    return (
                        <AccordionItem value={`item-${index + 1}`} key={index} className="border-b border-b-[#90caf9] last:border-b-0">
                            <AccordionTrigger className="text-left hover:no-underline text-lg font-semibold text-sidebar-foreground">
                                <div className="flex items-center gap-3">
                                    <Icon className="h-5 w-5 text-primary shrink-0"/>
                                    {t(item.titleKey)}
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pt-2 pb-4 text-base text-sidebar-foreground/90 pl-11">
                                {t(item.descKey)}
                            </AccordionContent>
                        </AccordionItem>
                    )
                })}
            </Accordion>
        </div>
      </div>
    </main>
  );
}
