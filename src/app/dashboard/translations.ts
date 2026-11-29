import type { SchoolSettings } from '@/lib/types';

const translations = {
    sw: {
      dashboard: 'Dashboard',
      studentRegistration: 'Sajili Wanafunzi',
      studentList: 'Orodha ya Wanafunzi',
      enterResults: 'Ingiza Matokeo',
      schoolResults: 'Matokeo ya Shule',
      analysis: 'Uchambuzi',
      reports: 'Ripoti',
      parentMessaging: 'Ujumbe kwa Wazazi',
      settings: 'Mipangilio',
      academicOffice: 'Ofisi ya Taaluma',
      helpAndGuide: 'Msaada & Mwongozo',
      userManagement: 'User Management',
      messagesFromSchools: 'Messages from Schools',
      directorChat: 'Wasiliana na Mkurugenzi',
      resultsCabinet: 'Benki ya Matokeo',
      dataManagement: 'Usimamizi wa Data',
    },
    en: {
      dashboard: 'Dashboard',
      studentRegistration: 'Student Registration',
      studentList: 'Student List',
      enterResults: 'Enter Results',
      schoolResults: 'School Results',
      analysis: 'Analysis',
      reports: 'Reports',
      parentMessaging: 'Parent Messaging',
      settings: 'Settings',
      academicOffice: 'Academic Office',
      helpAndGuide: 'Help & Guide',
      userManagement: 'User Management',
      messagesFromSchools: 'Messages from Schools',
      directorChat: 'Chat with Director',
      resultsCabinet: 'Bank of Results',
      dataManagement: 'Data Management',
    }
};

export function getTranslator(settings: SchoolSettings | null | undefined) {
    const forceEnglish = settings?.educationLevel === 'O-LEVEL' || settings?.educationLevel === 'A-LEVEL';
    const lang = (forceEnglish) ? 'en' : (settings?.language || 'sw');
    
    return function t(key: keyof typeof translations.en): string {
        const swKey = key as keyof typeof translations.sw;
        if (lang === 'sw') {
          return translations.sw[swKey] || translations.en[key] || key;
        }
        return translations.en[key] || key;
    }
}
