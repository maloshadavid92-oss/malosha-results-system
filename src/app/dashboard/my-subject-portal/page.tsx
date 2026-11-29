'use client';

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useUserProfile, useDatabase, useObject, useList } from '@/firebase';
import { ref, set, remove, update, push, child } from 'firebase/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { 
    GraduationCap, 
    Users, 
    Save, 
    Trash2, 
    Plus, 
    FileEdit, 
    Search, 
    Info, 
    ShieldCheck, 
    Loader2, 
    Printer, 
    FileText, 
    FolderOpen, 
    Edit, 
    ArrowLeft as ArrowLeftIcon, 
    Upload, 
    CheckCircle, 
    UserPlus, 
    UserMinus, 
    X, 
    ClipboardPaste, 
    ChevronUp, 
    Wrench, 
    Clock,
    XCircle,
    User as UserIcon,
    HelpCircle,
    FileSpreadsheet,
    Banknote,
    Lock,
    Smartphone,
    QrCode,
    ShieldAlert,
    LogOut,
    Check,
    Briefcase,
    Store,
    Building2,
    Phone,
    Sparkles,
    Shield,
    Star,
    CheckCircle2,
    TrendingUp,
    Library,
    BookOpen,
    ExternalLink,
    Download as DownloadIcon,
    BookMarked,
    Globe,
    Book,
    Maximize2
} from 'lucide-react';
import type { TeacherProfile, SchoolSettings, Student, Subject, Paper, SystemQuote, LedgerFile, PortalStudent } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { calculateGrade } from '@/lib/grading';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/logo';
import { format } from 'date-fns';
import * as XLSX from 'xlsx';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

const translations = {
  sw: {
    registration: 'Usajili',
    entry: 'Uingizaji',
    broadsheet: 'Mafile Langu',
    library: 'Maktaba',
    pleaseSelectCriteria: 'Chagua vigezo vyote mwanzo kuanza.',
    saveAsImage: 'Hifadhi (Picha)',
    shareAsImage: 'Share (Picha)',
    dailyMotivation: 'Neno la Motisha',
    noStreamLabel: 'Jumla (No Stream)',
    alreadyOccupied: 'Tayari lina mwalimu',
    success: 'Imefanikiwa',
    error: 'Hitilafu',
    gender: 'Jinsia',
    maleShort: 'M',
    femaleShort: 'F',
    noneShort: '-',
    guideTitle: 'MWONGOZO WA MATUMIZI: MY SUBJECT PORTAL',
    paymentNoticeTitle: 'TAARIFA YA MALIPO',
    paymentNoticeDesc: 'Washa portal yako binafsi kwa ajili ya kutunza kumbukumbu za masomo yako.',
    deleteAllMarks: 'Futa Alama Zote',
    confirmDeleteAll: 'Je, una uhakika unataka kufuta alama zote za somo hili? Kitendo hiki hakiwezi kutenguliwa.',
    exportExcel: 'Excel (XLSX)',
    academicMaster: 'Mwalimu wa Taaluma / Somo',
    headmaster: 'Mkuu wa Shule',
    portalLocked: 'Activation ya Subject Portal',
    portalLockedDesc: 'Tumia mpango huu mmoja wa gharama nafuu kwa mwaka mzima ili kupata ufikiaji kamili wa portal yako.',
    activationFee: 'ADA YA ACTIVATION',
    payInstructions: 'Maelekezo ya Malipo:',
    payMobile: 'Simu (M-Pesa/Tigo/Halotel)',
    payBank: 'Benki (NBC)',
    payNote: 'MUHIMU: Baada ya kulipia, tuma picha ya muamala WhatsApp 0785 197 452 ili portal yako iwashwe.',
    yearlyBasic: 'Mpango wa Mwaka Mmoja (Annual Access)',
    getStarted: 'Washa Portal Sasa',
    billingInfo: 'Taarifa za Malipo',
    aboutTitle: 'MY SUBJECT PORTAL NI NINI?',
    aboutDesc: 'Hili ni Daftari la Siri la kidijitali kwa ajili ya mwalimu kuhifadhi rekodi zake binafsi za kitaaluma.',
    teacherLibrary: 'Maktaba ya Vitabu vya Mwalimu',
    addBook: 'Ongeza Kitabu / Link Mpya',
    bookTitle: 'Jina la Kitabu / Chanzo',
    bookLink: 'Link ya Kitabu (Drive, Website, n.k.)',
    saveBook: 'Hifadhi Kwenye Maktaba',
    myBooks: 'Maktaba Yangu',
    readBook: 'Soma / Fungua',
    openInNew: 'Fungua Nje ya App',
    noBooks: 'Bado huna vitabu vilivyohifadhiwa.',
    bookAdded: 'Imefanikiwa kuhifadhiwa kwenye maktaba yako.',
    bookDeleted: 'Kumbukumbu imefutwa.',
    previewUnavailable: 'Baadhi ya tovuti huzuia kufunguka ndani ya mifumo mingine kwa usalama.',
    previewManualHint: 'Gusa kitufe cha "FUNGUA NJE" hapo chini ili uweze kuendelea na usomaji.',
    closeReader: 'Funga Msomaji',
  },
  en: {
    registration: 'Registration',
    entry: 'Entry',
    broadsheet: 'My Files',
    library: 'Library',
    pleaseSelectCriteria: 'Please select all criteria first to begin.',
    saveAsImage: 'Save as Image',
    shareAsImage: 'Share Image',
    dailyMotivation: 'Daily Motivation',
    noStreamLabel: 'General (No Stream)',
    alreadyOccupied: 'Already assigned',
    success: 'Success',
    error: 'Error',
    gender: 'Sex',
    maleShort: 'M',
    femaleShort: 'F',
    noneShort: '-',
    guideTitle: 'USER GUIDE: MY SUBJECT PORTAL',
    paymentNoticeTitle: 'PAYMENT INFORMATION',
    paymentNoticeDesc: 'Activate your private portal to manage your subject records.',
    deleteAllMarks: 'Delete All Marks',
    confirmDeleteAll: 'Are you sure you want to delete all marks for this subject? This action cannot be undone.',
    exportExcel: 'Excel (XLSX)',
    academicMaster: 'Academic Master / Teacher',
    headmaster: 'Head of School',
    portalLocked: 'Subject Portal Activation',
    portalLockedDesc: 'Use this single affordable annual plan to unlock your private academic ledger.',
    activationFee: 'ACTIVATION FEE',
    payInstructions: 'Payment Instructions:',
    payMobile: 'Mobile (M-Pesa/Tigo/Halotel)',
    payBank: 'Bank (NBC)',
    payNote: 'IMPORTANT: After payment, send transaction screenshot to WhatsApp 0785 197 452 to activate your portal.',
    yearlyBasic: 'Annual Access Plan',
    getStarted: 'Activate Now',
    billingInfo: 'Billing Information',
    aboutTitle: 'WHAT IS MY SUBJECT PORTAL?',
    aboutDesc: 'This is a private digital ledger for teachers to store their personal academic records securely.',
    teacherLibrary: 'Teacher\'s Resource Library',
    addBook: 'Add New Book/Link',
    bookTitle: 'Resource Title',
    bookLink: 'Resource Link (Drive, URL, etc.)',
    saveBook: 'Save to Library',
    myBooks: 'My Resources',
    readBook: 'Open / Read',
    openInNew: 'Open Externally',
    noBooks: 'You don\'t have any resources saved yet.',
    bookAdded: 'Resource has been saved to your library.',
    bookDeleted: 'Resource has been deleted.',
    previewUnavailable: 'Some external sites block embedding for security reasons.',
    previewManualHint: 'Click "OPEN EXTERNALLY" below to continue to the resource.',
    closeReader: 'Close Reader',
  }
};

type TeacherBook = {
    id: string;
    title: string;
    link: string;
    timestamp: number;
};

function PortalFeatureDescription({ t }: { t: any }) {
    return (
        <Card className="mb-8 border-none shadow-2xl bg-white rounded-[2.5rem] overflow-hidden animate-in fade-in slide-in-from-top-4 duration-1000 no-print">
            <div className="grid grid-cols-1 md:grid-cols-3">
                <div className="md:col-span-1 bg-gradient-to-br from-indigo-600 to-purple-900 p-8 text-white flex flex-col justify-center items-center text-center gap-4 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                        <Sparkles className="h-40 w-40 rotate-12" />
                    </div>
                    <div className="p-4 bg-white/20 rounded-3xl border border-white/30 backdrop-blur-md shadow-inner">
                        <GraduationCap className="h-12 w-12" />
                    </div>
                    <div className="space-y-2 relative z-10">
                        <h3 className="text-xl font-black uppercase tracking-tight leading-none">{t('aboutTitle')}</h3>
                        <p className="text-[10px] font-bold text-indigo-200 uppercase tracking-widest">Digital Private Ledger</p>
                    </div>
                </div>
                <div className="md:col-span-2 p-8 bg-white flex flex-col justify-center">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="flex gap-4">
                            <div className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0"><Shield className="h-4 w-4 text-primary" /></div>
                            <div>
                                <p className="text-xs font-black uppercase text-slate-800 mb-1">Daftari Binafsi</p>
                                <p className="text-[11px] text-slate-500 font-medium leading-tight">Kipengele hiki kitakusaidia mwalimu kurecord matokeo binafsi ya somo lako tu.</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="h-8 w-8 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0"><CheckCircle className="h-4 w-4 text-emerald-600" /></div>
                            <div>
                                <p className="text-xs font-black uppercase text-slate-800 mb-1">Hifadhi ya Kudumu</p>
                                <p className="text-[11px] text-slate-500 font-medium leading-tight">Kipengele hiki kitakuwezesha mwalimu kuhifadhi matokeo ya watoto wako kama ukifanyisha mtihani wa majaribio na mazoezi.</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="h-8 w-8 rounded-xl bg-blue-100 flex items-center justify-center shrink-0"><TrendingUp className="h-4 w-4 text-blue-600" /></div>
                            <div>
                                <p className="text-xs font-black uppercase text-slate-800 mb-1">Uchambuzi & Nafasi</p>
                                <p className="text-[11px] text-slate-500 font-medium leading-tight">Kipengele hiki kitamsaidia mwalimu kutoa matokeo na kuwabadikia watoto ili wajue nani amekuwa wa kwanza na gredi zao.</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="h-8 w-8 rounded-xl bg-purple-100 flex items-center justify-center shrink-0"><Users className="h-4 w-4 text-purple-600" /></div>
                            <div>
                                <p className="text-xs font-black uppercase text-slate-800 mb-1">Usimamizi wa Orodha</p>
                                <p className="text-[11px] text-slate-500 font-medium leading-tight">Kipengele hiki kitakusaidia mwalimu kusajili au kuondoa wanafunzi ambao hawasomi somo lako ili iwe rahisi.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
}

function LockedPortalScreen({ t, lang }: { t: any, lang: string }) {
    return (
        <div className="flex flex-col items-center py-10 px-4 space-y-12 animate-in fade-in duration-700 max-w-6xl mx-auto">
            <div className="text-center space-y-4">
                <div className="inline-flex items-center gap-2 bg-indigo-500/10 px-4 py-1.5 rounded-full border border-indigo-500/20 mb-4">
                    <Sparkles className="h-4 w-4 text-indigo-600" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-700">Premium Subject Feature</span>
                </div>
                <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter text-slate-900 leading-none">{t('portalLocked')}</h1>
                <p className="text-slate-500 max-w-xl mx-auto font-medium text-lg">{t('portalLockedDesc')}</p>
            </div>

            <div className="w-full space-y-12">
                <Card className="max-w-4xl mx-auto border-none shadow-[0_30px_100px_-12px_rgba(74,20,140,0.25)] rounded-[3.5rem] overflow-hidden bg-white flex flex-col md:flex-row border border-indigo-100/50 group transition-all hover:scale-[1.01]">
                    <div className="md:w-2/5 bg-gradient-to-br from-[#4a148c] to-indigo-900 p-12 text-white flex flex-col justify-between relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-1000">
                            <Star className="h-60 w-60 rotate-12" />
                        </div>
                        <div className="relative z-10 space-y-6">
                            <Badge className="bg-white/20 text-white border-white/30 uppercase tracking-[0.2em] font-black h-8 px-5">Standard Year Plan</Badge>
                            <h4 className="text-3xl font-black leading-tight uppercase tracking-tight">{t('yearlyBasic')}</h4>
                            <div className="pt-6">
                                <p className="text-xs font-bold text-indigo-200 uppercase tracking-widest mb-1">Ada ya Mwaka</p>
                                <p className="text-6xl font-black text-white tracking-tighter">TSh 10,000</p>
                            </div>
                        </div>
                        <div className="relative z-10 mt-12 space-y-4">
                            <div className="h-px bg-white/20 w-full"></div>
                            <p className="text-[10px] font-bold text-indigo-100/60 uppercase tracking-widest leading-relaxed">
                                Activate one time per academic year for unlimited records.
                            </p>
                        </div>
                    </div>
                    <div className="md:w-3/5 p-12 bg-white flex flex-col justify-between">
                        <div className="space-y-8">
                            <h5 className="font-black text-xs uppercase tracking-[0.3em] text-slate-400">Vipengele vya Mpango Huu:</h5>
                            <ul className="grid grid-cols-1 gap-6">
                                <li className="flex items-start gap-4">
                                    <div className="h-6 w-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5"><Check className="h-3.5 w-3.5" /></div>
                                    <p className="text-sm font-bold text-slate-700 leading-snug">Daftari la siri la kuhifadhi Quizzes, Homeworks na Mazoezi.</p>
                                </li>
                                <li className="flex items-start gap-4">
                                    <div className="h-6 w-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5"><Check className="h-3.5 w-3.5" /></div>
                                    <p className="text-sm font-bold text-slate-700 leading-snug">Ukokotoaji wa nafasi (Position) na Gredi kwa somo lako tu.</p>
                                </li>
                                <li className="flex items-start gap-4">
                                    <div className="h-6 w-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5"><Check className="h-3.5 w-3.5" /></div>
                                    <p className="text-sm font-bold text-slate-700 leading-snug">Pakia alama kutoka Excel na toa Broadsheet za kiofisi.</p>
                                </li>
                                <li className="flex items-start gap-4">
                                    <div className="h-6 w-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5"><Check className="h-3.5 w-3.5" /></div>
                                    <p className="text-sm font-bold text-slate-700 leading-snug">Hifadhi ya kudumu (Snapshots) ambayo haifutiki shule ikifuta data.</p>
                                </li>
                            </ul>
                        </div>
                        <div className="mt-12">
                             <Button className="w-full h-16 bg-[#4a148c] hover:bg-[#380f6b] text-white font-black text-xl uppercase tracking-widest rounded-3xl shadow-2xl shadow-indigo-200 transition-all hover:scale-[1.02] active:scale-95">
                                {t('getStarted')}
                             </Button>
                        </div>
                    </div>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 pt-10">
                    <div className="space-y-6">
                        <div className="flex items-center gap-3 border-b-2 border-slate-100 pb-2">
                            <Banknote className="h-6 w-6 text-emerald-600" />
                            <h3 className="font-black uppercase tracking-widest text-slate-800 text-lg">{t('billingInfo')}</h3>
                        </div>
                        <div className="space-y-4">
                            <div className="p-5 bg-slate-50 rounded-3xl border-2 border-slate-100 flex items-center gap-5 transition-colors hover:border-indigo-200">
                                <div className="p-4 bg-white rounded-2xl shadow-sm text-primary"><Phone className="h-6 w-6" /></div>
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">Simu (M-Pesa/Tigo/Halotel)</p>
                                    <p className="text-2xl font-mono font-black text-primary">0785 197 452</p>
                                    <p className="text-[10px] font-bold uppercase text-slate-600 mt-1">Jina: DAVID MALOSHA</p>
                                </div>
                            </div>
                            <div className="p-5 bg-slate-50 rounded-3xl border-2 border-slate-100 flex items-center gap-5 transition-colors hover:border-indigo-200">
                                <div className="p-4 bg-white rounded-2xl shadow-sm text-indigo-600"><Building2 className="h-6 w-6" /></div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">Benki (NBC Account)</p>
                                    <p className="text-2xl font-mono font-black text-slate-800 truncate">028216015475</p>
                                    <p className="text-[10px] font-bold uppercase text-slate-600 mt-1">Jina: DAVID MALOSHA AMOSI</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                         <div className="flex items-center gap-3 border-b-2 border-slate-100 pb-2">
                            <ShieldAlert className="h-6 w-6 text-amber-600" />
                            <h3 className="font-black uppercase tracking-widest text-slate-800 text-lg">{t('payInstructions')}</h3>
                         </div>
                         <div className="p-8 bg-amber-50 rounded-[2.5rem] border-2 border-amber-100 space-y-6 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-5"><Smartphone className="h-32 w-32" /></div>
                            <div className="flex items-center gap-4 text-amber-700 relative z-10">
                                <CheckCircle2 className="h-7 w-7" />
                                <p className="text-base font-black uppercase tracking-tight">Hatua za Activation</p>
                            </div>
                            <p className="text-sm font-bold text-amber-900 leading-relaxed uppercase relative z-10">
                                {t('payNote')}
                            </p>
                            <Badge className="bg-white text-amber-700 border-amber-200 font-black h-9 px-6 rounded-full shadow-sm relative z-10">MRS PORTAL SYSTEM</Badge>
                         </div>
                    </div>
                </div>
            </div>
            
            <div className="pt-20 opacity-10 grayscale flex flex-col items-center gap-2">
                <img src="https://i.imgur.com/2zHHfrt.jpeg" alt="Logo" className="h-20 w-20" crossOrigin="anonymous" />
                <p className="text-[8px] font-black uppercase tracking-[0.5em]">Digital Academic Ledger Architecture</p>
            </div>
        </div>
    );
}

function PortalGuide({ t }: { t: any }) {
    return (
        <Accordion type="single" collapsible className="mb-6 no-print">
            <AccordionItem value="guide" className="border-none">
                <AccordionTrigger className="necta-results-container !p-6 bg-slate-900 rounded-[2rem] hover:no-underline text-white shadow-xl active:scale-[0.98] transition-transform">
                    <div className="flex items-center gap-4 text-left w-full">
                        <div className="p-3 bg-white/10 rounded-2xl">
                            <HelpCircle className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                            <p className="font-black text-lg uppercase tracking-tight">{t('guideTitle')}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest opacity-80">Gusa hapa kusoma maelekezo ya hatua kwa hatua</p>
                        </div>
                    </div>
                </AccordionTrigger>
                <AccordionContent className="pt-6 animate-in slide-in-from-top-4 duration-500">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Card className="bg-white border-2 border-primary/10 rounded-3xl p-6 space-y-4">
                            <h4 className="font-black text-sm uppercase text-primary border-b pb-2">1. Daftari la Siri</h4>
                            <p className="text-xs text-slate-600 leading-relaxed font-medium">
                                Kipengele hiki kitakusaidia mwalimu kurecord matokeo binafsi ya somo lako tu. Inasaidia kutunza Quizzes na Homeworks mbali na database ya shule.
                            </p>
                        </Card>
                        <Card className="bg-white border-2 border-emerald-100 rounded-3xl p-6 space-y-4">
                            <h4 className="font-black text-sm uppercase text-emerald-600 border-b pb-2">2. Hifadhi ya Mazoezi</h4>
                            <p className="text-xs text-slate-600 leading-relaxed font-medium">
                                Kipengele hiki kitakuwezesha mwalimu kuhifadhi matokeo ya watoto wako kama ukifanyisha mtihani, wa majaribio, au mazoezi ya kila siku.
                            </p>
                        </Card>
                        <Card className="bg-white border-2 border-indigo-100 rounded-3xl p-6 space-y-4">
                            <h4 className="font-black text-sm uppercase text-indigo-600 border-b pb-2">3. Feedback ya Watoto</h4>
                            <p className="text-xs text-slate-600 leading-relaxed font-medium">
                                Kipengele hiki kitamsaidia mwalimu kutoa matokeo na kuwabadikia watoto ili wajue kwenye somo lake nani amekuwa wa kwanza na grade zao zikoje.
                            </p>
                        </Card>
                        <Card className="bg-white border-2 border-purple-100 rounded-3xl p-6 space-y-4">
                            <h4 className="font-black text-sm uppercase text-purple-600 border-b pb-2">4. Urahisi wa Orodha</h4>
                            <p className="text-xs text-slate-600 leading-relaxed font-medium">
                                Kipengele hiki kitakusaidia mwalimu kusajili au kuondoa wanafunzi ambao hawasomi somo lako ili iwe rahisi kusimamia darasa lako.
                            </p>
                        </Card>
                    </div>
                </AccordionContent>
            </AccordionItem>
        </Accordion>
    );
}

function NoContextPrompt({ t }: { t: any }) {
    return (
        <div className="py-32 flex flex-col items-center justify-center opacity-30 necta-results-container border-4 border-dashed rounded-[3rem] bg-white no-print">
            <Info className="h-16 w-16 mb-4 text-primary" />
            <p className="font-black uppercase tracking-widest text-lg text-center">{t('pleaseSelectCriteria')}</p>
        </div>
    );
}

function ProgressRing({ percentage, size = 40, strokeWidth = 4 }: { percentage: number, size?: number, strokeWidth?: number }) {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (percentage / 100) * circumference;

    return (
        <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="transform -rotate-90">
                <circle stroke="currentColor" strokeWidth={strokeWidth} fill="transparent" r={radius} cx={size / 2} cy={size / 2} className="text-muted/30" />
                <circle stroke="currentColor" strokeWidth={strokeWidth} strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" fill="transparent" r={radius} cx={size / 2} cy={size / 2} className={cn("transition-all duration-500 ease-out", percentage === 100 ? "text-green-500" : "text-primary")} />
            </svg>
            <span className="absolute text-[9px] font-black">{Math.round(percentage)}%</span>
        </div>
    );
}

export default function MySubjectPortalPage() {
    const { profile, loading: profileLoading } = useUserProfile();
    const database = useDatabase();

    const [activeTab, setActiveTab] = useState('registration');
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    
    const [selectedYear, setSelectedYear] = useState('');
    const [selectedClass, setSelectedClass] = useState('');
    const [selectedStream, setSelectedStream] = useState('all');
    const [selectedExam, setSelectedExam] = useState('');
    const [selectedSubject, setSelectedSubject] = useState('');
    
    const [newSubject, setNewSubject] = useState('');
    const [newExam, setNewExam] = useState('');
    
    const [searchTerm, setSearchTerm] = useState('');
    const [marks, setMarks] = useState<Record<string, { score: string; grade: string }>>({});
    const [localStudents, setLocalStudents] = useState<Record<string, PortalStudent>>({});
    const [pastedNames, setPastedNames] = useState('');

    const [newBookTitle, setNewBookTitle] = useState('');
    const [newBookLink, setNewBookLink] = useState('');
    const [viewingBook, setViewingBook] = useState<TeacherBook | null>(null);
    
    const [isSaving, setIsSaving] = useState(false);
    const [isSavingBook, setIsSavingBook] = useState(false);
    const [isBulkUploading, setIsBulkUploading] = useState(false);
    const [isManualEditEnabled, setIsManualEditEnabled] = useState(false);
    const [openedFile, setOpenedFile] = useState<LedgerFile | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const regExcelRef = useRef<HTMLInputElement>(null);

    const settingsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null), [database, profile]);
    const { data: schoolSettings } = useObject<SchoolSettings>(settingsRef);

    const studentsQuery = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/students`) : null), [database, profile]);
    const { data: allStudents } = useList<Student>(studentsQuery);

    const portalDataRef = useMemo(() => (database && profile?.id ? ref(database, `teachers/${profile.id}/portalData`) : null), [database, profile?.id]);
    const { data: portalData, loading: portalLoading } = useObject<any>(portalDataRef);

    const portalLedgersQuery = useMemo(() => (database && profile?.id ? ref(database, `teachers/${profile.id}/portalData/ledgers`) : null), [database, profile?.id]);
    const { data: portalLedgers } = useList<LedgerFile>(portalLedgersQuery);

    const booksQuery = useMemo(() => (database && profile?.id ? ref(database, `teachers/${profile.id}/portalData/books`) : null), [database, profile?.id]);
    const { data: myBooks } = useList<TeacherBook>(booksQuery);

    const isInitialLoading = profileLoading || (portalLoading && !portalData);

    const portalSubjects = useMemo(() => portalData?.settings?.subjects || [], [portalData]);
    const portalExams = useMemo(() => portalData?.settings?.examTypes || [], [portalData]);

    const lang = useMemo(() => (schoolSettings?.educationLevel === 'Primary' ? (schoolSettings.language || 'sw') : 'en'), [schoolSettings]);
    const t = useCallback((key: keyof typeof translations.sw) => (translations[lang] as any)[key] || (translations.en as any)[key], [lang]);

    const gradingScheme = useMemo(() => {
        if (!schoolSettings || !selectedClass) return [];
        return schoolSettings.classSettings?.[selectedClass]?.gradingScheme || schoolSettings.gradingScheme || [];
    }, [schoolSettings, selectedClass]);

    const currentFileId = useMemo(() => {
        if (!selectedYear || !selectedClass || !selectedExam || !selectedSubject) return null;
        return `${selectedYear}_${selectedClass}_${selectedStream}_${selectedExam}_${selectedSubject}`.replace(/[.#$\[\]]/g, '_');
    }, [selectedYear, selectedClass, selectedStream, selectedExam, selectedSubject]);

    const existingFileForContext = useMemo(() => {
        if (!currentFileId || !portalLedgers) return null;
        return portalLedgers.find(f => f.id === currentFileId);
    }, [currentFileId, portalLedgers]);

    const activeSubjectProgress = useMemo(() => {
        const studentCount = Object.keys(localStudents).length;
        if (studentCount === 0) return 0;
        const filledCount = Object.values(marks).filter(m => m.score.trim() !== '').length;
        return (filledCount / studentCount) * 100;
    }, [localStudents, marks]);

    useEffect(() => {
        if (existingFileForContext) {
            setLocalStudents(existingFileForContext.studentData || {});
            setMarks(existingFileForContext.results || {});
        } else if (allStudents && selectedYear && selectedClass) {
            const initial: Record<string, PortalStudent> = {};
            allStudents.filter(s => 
                String(s.year) === selectedYear && 
                s.class === selectedClass && 
                (selectedStream === 'all' || s.stream === selectedStream || (selectedStream === 'none' && !s.stream))
            ).forEach(s => {
                initial[s.id] = { id: s.id, name: s.name, gender: s.gender || '-', examId: s.examId };
            });
            setLocalStudents(initial);
            setMarks({});
        } else {
            setLocalStudents({});
            setMarks({});
        }
        setIsManualEditEnabled(false);
    }, [selectedYear, selectedClass, selectedStream, selectedExam, selectedSubject, existingFileForContext, allStudents]);

    const handleAddSetting = async (type: 'subjects' | 'examTypes') => {
        const value = type === 'subjects' ? newSubject : newExam;
        if (!value.trim() || !database || !profile?.id) return;
        const current = portalData?.settings?.[type] || [];
        if (current.includes(value.trim())) { toast({ variant: 'destructive', title: 'Already Exists' }); return; }
        try {
            await set(ref(database, `teachers/${profile.id}/portalData/settings/${type}`), [...current, value.trim()]);
            if (type === 'subjects') setNewSubject(''); else setNewExam('');
            toast({ title: 'Success', variant: 'success' });
        } catch (e) { toast({ variant: 'destructive', title: 'Failed' }); }
    };

    const handleDeleteSetting = async (type: 'subjects' | 'examTypes', value: string) => {
        if (!database || !profile?.id) return;
        const current = portalData?.settings?.[type] || [];
        try {
            await set(ref(database, `teachers/${profile.id}/portalData/settings/${type}`), current.filter((v: string) => v !== value));
            toast({ title: 'Removed' });
        } catch (e) { toast({ variant: 'destructive', title: 'Failed' }); }
    };

    const handleAddBook = async () => {
        if (!newBookTitle.trim() || !newBookLink.trim() || !database || !profile?.id) return;
        setIsSavingBook(true);
        const booksRef = ref(database, `teachers/${profile.id}/portalData/books`);
        try {
            await push(booksRef, {
                title: newBookTitle.trim(),
                link: newBookLink.trim(),
                timestamp: Date.now()
            });
            setNewBookTitle('');
            setNewBookLink('');
            toast({ title: t('success'), description: t('bookAdded'), variant: 'success' });
        } catch (e) {
            toast({ variant: 'destructive', title: t('error') });
        } finally {
            setIsSavingBook(false);
        }
    };

    const handleDeleteBook = async (id: string) => {
        if (!database || !profile?.id) return;
        try {
            await remove(ref(database, `teachers/${profile.id}/portalData/books/${id}`));
            toast({ title: t('bookDeleted') });
        } catch (e) { toast({ variant: 'destructive', title: t('error') }); }
    };

    const getPreviewLink = (link: string) => {
        if (link.includes('drive.google.com')) {
            if (link.includes('/file/d/')) {
                const match = link.match(/\/file\/d\/(.+?)\/(view|edit)/);
                if (match && match[1]) {
                    return `https://drive.google.com/file/d/${match[1]}/preview`;
                }
            } else if (link.includes('id=')) {
                const match = link.match(/id=(.+?)(&|$)/);
                if (match && match[1]) {
                    return `https://drive.google.com/file/d/${match[1]}/preview`;
                }
            }
        }
        return link;
    };

    const handleScoreChange = (studentId: string, score: string) => {
        const grade = calculateGrade(score, gradingScheme);
        setMarks(prev => ({ ...prev, [studentId]: { score, grade } }));
    };

    const handleToggleGender = (studentId: string) => {
        setLocalStudents(prev => {
            const student = prev[studentId];
            if (!student) return prev;
            const currentGender = student.gender;
            let nextGender = 'Male';
            if (currentGender === 'Male') nextGender = 'Female';
            else if (currentGender === 'Female') nextGender = '-';
            else nextGender = 'Male';
            
            return {
                ...prev,
                [studentId]: { ...student, gender: nextGender }
            };
        });
    };

    const handleRemoveStudentFromLocal = (studentId: string) => {
        setLocalStudents(prev => {
            const next = { ...prev };
            delete next[studentId];
            return next;
        });
        setMarks(prev => {
            const next = { ...prev };
            delete next[studentId];
            return next;
        });
    };

    const handleClearAllMarks = () => {
        setMarks({});
        toast({ title: 'Alama zimesafishwa.' });
    };

    const mapGender = (val: any): string => {
        const s = String(val || '').toLowerCase().trim();
        if (['m', 'me', 'male', 'mwanaume', 'mvulana'].includes(s)) return 'Male';
        if (['f', 'ke', 'female', 'mwanamke', 'msichana'].includes(s)) return 'Female';
        return '-';
    };

    const handleBulkRegister = () => {
        const names = pastedNames.split('\n').map(n => n.trim()).filter(n => n.length > 0);
        if (names.length === 0) return;
        
        const newStudents: Record<string, PortalStudent> = { ...localStudents };
        names.forEach(name => {
            const id = `local_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
            newStudents[id] = { id, name, gender: '-' };
        });
        
        setLocalStudents(newStudents);
        setPastedNames('');
        toast({ title: `Wanafunzi ${names.length} wameongezwa.`, variant: 'success' });
    };

    const handleRegExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const bstr = evt.target?.result;
                const wb = XLSX.read(bstr, { type: 'binary' });
                const ws = wb.Sheets[wb.SheetNames[0]];
                const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
                if (data.length < 1) return;
                
                const newStudents: Record<string, PortalStudent> = { ...localStudents };
                let count = 0;
                for (let i = 0; i < data.length; i++) {
                    const row = data[i];
                    const name = String(row[0] || '').trim();
                    if (!name || ['name', 'jina', 'student'].includes(name.toLowerCase())) continue;
                    const gender = mapGender(row[1]);
                    const id = `local_xl_${Date.now()}_${i}`;
                    newStudents[id] = { id, name, gender };
                    count++;
                }
                setLocalStudents(newStudents);
                toast({ title: `Wanafunzi ${count} wamepakiwa.`, variant: 'success' });
            } catch (err) { toast({ variant: 'destructive', title: 'Error reading Excel' }); }
        };
        reader.readAsBinaryString(file);
    };

    const handleSaveResults = async () => {
        if (!database || !profile?.id || !selectedSubject || !selectedExam || !selectedClass || !selectedYear || !currentFileId) {
            toast({ variant: 'destructive', title: 'Data Missing' });
            return;
        }
        setIsSaving(true);
        const ledgerData: Omit<LedgerFile, 'id'> = {
            fileName: `${selectedSubject} - ${selectedExam}`,
            subject: selectedSubject,
            examType: selectedExam,
            class: selectedClass,
            stream: selectedStream,
            year: Number(selectedYear),
            timestamp: Date.now(),
            studentData: localStudents,
            results: marks
        };
        try {
            await set(ref(database, `teachers/${profile.id}/portalData/ledgers/${currentFileId}`), ledgerData);
            toast({ title: 'Kazi Imehifadhiwa', variant: 'success' });
            setMarks({});
            setIsManualEditEnabled(false);
            setSelectedSubject('');
            setSelectedExam('');
        } catch (e) { toast({ variant: 'destructive', title: 'Hitilafu' }); } finally { setIsSaving(false); }
    };

    const handleBulkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !localStudents) return;
        setIsBulkUploading(true);
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const bstr = evt.target?.result;
                const wb = XLSX.read(bstr, { type: 'binary' });
                const ws = wb.Sheets[wb.SheetNames[0]];
                const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
                if (data.length < 1) { setIsBulkUploading(false); return; }
                const newMarks: Record<string, { score: string; grade: string }> = { ...marks };
                const studentList = Object.values(localStudents);
                let matchCount = 0;
                for (let i = 0; i < data.length; i++) {
                    const row = data[i];
                    const rawName = String(row[0] || '').trim().toLowerCase();
                    if (!rawName || ['name', 'jina', 'student'].includes(rawName.toLowerCase())) continue;

                    let rawScore = '';
                    const isGender = (v: any) => ['m','f','me','ke','male','female','mwanaume','mwanamke','mvulana','msichana'].includes(String(v).toLowerCase().trim());
                    
                    for (let j = 1; j < row.length; j++) {
                        const cellVal = String(row[j] ?? '').trim();
                        if (cellVal !== '' && !isGender(cellVal)) {
                            const numericVal = parseFloat(cellVal);
                            const isPhoneNumber = cellVal.length >= 8 && !isNaN(numericVal);
                            
                            if ((!isNaN(numericVal) && !isPhoneNumber) || cellVal === '-') {
                                rawScore = cellVal;
                                break;
                            }
                        }
                    }

                    const student = studentList.find(s => s.name.toLowerCase().trim() === rawName);
                    if (student && rawScore !== '') {
                        newMarks[student.id] = { score: rawScore, grade: calculateGrade(rawScore, gradingScheme) };
                        matchCount++;
                    }
                }
                setMarks(newMarks);
                toast({ title: 'Upload Complete', description: `Matched ${matchCount} students.`, variant: 'success' });
            } catch (err) { toast({ variant: 'destructive', title: 'Error' }); } finally { setIsBulkUploading(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
        };
        reader.readAsBinaryString(file);
    };

    const handleKeyDown = (e: React.KeyboardEvent, index: number, studentId: string) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const nextInput = document.getElementById(`score-input-${index + 1}`);
            if (nextInput) (nextInput as HTMLInputElement).focus();
        } else if (e.key === 'Backspace' && (!marks[studentId]?.score || marks[studentId].score === '')) {
            const prevInput = document.getElementById(`score-input-${index - 1}`);
            if (prevInput) (prevInput as HTMLInputElement).focus();
        }
    };

    const displayedStudents = Object.values(localStudents)
        .filter(s => !searchTerm || s.name.toLowerCase().includes(searchTerm.toLowerCase()))
        .sort((a,b) => a.name.localeCompare(b.name));

    if (isInitialLoading) return <main className="flex flex-1 items-center justify-center min-h-[400px]"><div className="animate-pulse-bright"><Logo showText={false} /></div></main>;

    const isPortalActivated = portalData?.settings?.isActivated === true;
    const isDirector = profile?.role === 'director';

    if (!isDirector && !isPortalActivated) {
        return <LockedPortalScreen t={t} lang={lang} />;
    }

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
            <div className="w-full max-max-7xl mx-auto space-y-6 pb-20">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
                    <div className="space-y-1">
                        <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground flex items-center gap-3">
                            <GraduationCap className="h-8 w-8 text-primary" /> My Subject Portal
                        </h1>
                    </div>
                    <Button onClick={() => setIsSettingsOpen(!isSettingsOpen)} className={cn("font-bold h-11 px-6 shadow-lg", isSettingsOpen ? "bg-slate-700" : "bg-indigo-600")}>
                        {isSettingsOpen ? <ChevronUp className="mr-2 h-4 w-4" /> : <Wrench className="mr-2 h-4 w-4" />} {isSettingsOpen ? "Funga" : "Mipangilio"}
                    </Button>
                </div>

                {!isPortalActivated && <PortalFeatureDescription t={t} />}
                <PortalGuide t={t} />

                {isSettingsOpen && (
                    <Card className="border-2 border-indigo-200 bg-indigo-50/30 animate-in slide-in-from-top-4 duration-300 no-print">
                        <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-3">
                                <Label className="text-xs font-bold text-indigo-700 uppercase">1. Masomo Yako</Label>
                                <div className="flex gap-2"><Input placeholder="Math Quiz" value={newSubject} onChange={e => setNewSubject(e.target.value)} className="necta-input h-10 bg-white" /><Button size="icon" onClick={() => handleAddSetting('subjects')} className="h-10 w-10 bg-indigo-600 shrink-0"><Plus className="h-5 w-5" /></Button></div>
                                <div className="flex flex-wrap gap-2 mt-3">{portalSubjects.map((s: string) => (<Badge key={s} variant="secondary" className="px-3 py-1.5 gap-2 bg-white border-indigo-100">{s} <XCircle className="h-4 w-4 cursor-pointer text-destructive" onClick={() => handleDeleteSetting('subjects', s)} /></Badge>))}</div>
                            </div>
                            <div className="space-y-3">
                                <Label className="text-xs font-bold text-indigo-700 uppercase">2. Aina za Mitihani</Label>
                                <div className="flex gap-2"><Input placeholder="Homework #1" value={newExam} onChange={e => setNewExam(e.target.value)} className="necta-input h-10 bg-white" /><Button size="icon" onClick={() => handleAddSetting('examTypes')} className="h-10 w-10 bg-indigo-600 shrink-0"><Plus className="h-5 w-5" /></Button></div>
                                <div className="flex flex-wrap gap-2 mt-3">{portalExams.map((e: string) => (<Badge key={e} variant="secondary" className="px-3 py-1.5 gap-2 bg-white border-indigo-100">{e} <XCircle className="h-4 w-4 cursor-pointer text-destructive" onClick={() => handleDeleteSetting('examTypes', e)} /></Badge>))}</div>
                            </div>
                        </CardContent>
                    </Card>
                )}

                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-4 h-14 bg-muted/20 p-1 no-print mb-6">
                        <TabsTrigger value="registration" className="h-full font-black text-xs uppercase gap-2"><Users className="h-4 w-4" /> {t('registration')}</TabsTrigger>
                        <TabsTrigger value="entry" className="h-full font-black text-xs uppercase gap-2"><FileEdit className="h-4 w-4" /> {t('entry')}</TabsTrigger>
                        <TabsTrigger value="broadsheet" className="h-full font-black text-xs uppercase gap-2"><FileText className="h-4 w-4" /> {t('broadsheet')}</TabsTrigger>
                        <TabsTrigger value="library" className="h-full font-black text-xs uppercase gap-2"><Library className="h-4 w-4" /> {t('library')}</TabsTrigger>
                    </TabsList>

                    {(activeTab === 'registration' || activeTab === 'entry') && (
                      <div className="necta-results-container p-6 bg-white shadow-xl no-print border-primary/10 border-2 rounded-3xl mb-6">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                              <Select value={selectedYear} onValueChange={setSelectedYear}><SelectTrigger className="necta-input h-11"><SelectValue placeholder="Mwaka" /></SelectTrigger><SelectContent>{(schoolSettings?.years || []).map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent></Select>
                              <Select value={selectedClass} onValueChange={setSelectedClass}><SelectTrigger className="necta-input h-11"><SelectValue placeholder="Darasa" /></SelectTrigger><SelectContent>{(schoolSettings?.classes || []).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
                              <Select value={selectedStream} onValueChange={setSelectedStream} disabled={!selectedClass}><SelectTrigger className="necta-input h-11"><SelectValue placeholder="Mkondo" /></SelectTrigger><SelectContent><SelectItem value="all">Wote</SelectItem><SelectItem value="none">Haina Mkondo</SelectItem>{(schoolSettings?.streams || []).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
                              <Select value={selectedExam} onValueChange={setSelectedExam}><SelectTrigger className="necta-input h-11"><SelectValue placeholder="Mtihani" /></SelectTrigger><SelectContent>{portalExams.map((e: string) => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent></Select>
                              <Select value={selectedSubject} onValueChange={setSelectedSubject}><SelectTrigger className="necta-input h-11"><SelectValue placeholder="Somo" /></SelectTrigger><SelectContent>{portalSubjects.map((s: string) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
                          </div>
                      </div>
                    )}
                    
                    <TabsContent value="registration" className="space-y-6">
                        {selectedClass && selectedYear && selectedSubject && selectedExam ? (
                            <div className="space-y-6 animate-in fade-in duration-500">
                                <Card className="border-2 border-indigo-600 bg-indigo-50/50 rounded-2xl overflow-hidden shadow-xl p-0">
                                    <Accordion type="single" collapsible className="w-full">
                                        <AccordionItem value="bulk-register" className="border-none">
                                            <AccordionTrigger className="!p-6 hover:no-underline text-indigo-700 font-black flex items-center justify-center gap-4">
                                                <UserPlus className="h-6 w-6" /> <span>SAJILI WANAFUNZI WAPYA (POST NAMES / EXCEL)</span>
                                            </AccordionTrigger>
                                            <AccordionContent className="p-6 pt-0 space-y-6">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                    <div className="space-y-3">
                                                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Njia ya 1: Paste Orodha</Label>
                                                        <Textarea placeholder="Jina moja kwa kila mstari..." className="min-h-[150px] necta-input uppercase font-bold bg-white" value={pastedNames} onChange={e => setPastedNames(e.target.value)} />
                                                        <Button onClick={handleBulkRegister} className="w-full h-11 bg-indigo-600 font-black uppercase rounded-xl"><ClipboardPaste className="mr-2 h-4 w-4" /> ADD NAMES</Button>
                                                    </div>
                                                    <div className="space-y-3">
                                                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Njia ya 2: Pakia Excel</Label>
                                                        <div className="p-10 border-2 border-dashed border-indigo-200 rounded-2xl bg-white flex flex-col items-center justify-center text-center gap-4">
                                                            <input type="file" ref={regExcelRef} accept=".xlsx, .xls, .csv" className="hidden" onChange={handleRegExcelUpload} />
                                                            <FileSpreadsheet className="h-10 w-10 text-indigo-300" />
                                                            <div>
                                                                <p className="text-xs font-bold text-slate-600">Column A: Jina | Column B: Jinsia</p>
                                                                <p className="text-[10px] text-muted-foreground italic">(Ensure no headers)</p>
                                                            </div>
                                                            <Button variant="outline" onClick={() => regExcelRef.current?.click()} className="border-indigo-400 text-indigo-700 font-black uppercase h-10 w-full"><Upload className="mr-2 h-4 w-4" /> UPLOAD EXCEL</Button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>
                                    </Accordion>
                                </Card>
                                <Card className="necta-results-container p-0 overflow-hidden bg-white shadow-xl border-2 border-primary/10">
                                    <CardHeader className="bg-primary/5 p-4 border-b flex items-center justify-between"><CardTitle className="text-sm font-black uppercase flex items-center gap-2"><Users className="h-4 w-4" /> Orodha ya Somo</CardTitle><Badge variant="outline" className="font-black h-6 px-3">{displayedStudents.length} WANAFUNZI</Badge></CardHeader>
                                    <div className="p-4 bg-muted/20 border-b"><div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Tafuta..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="necta-input pl-9 h-9 bg-white" /></div></div>
                                    <Table className="necta-table mt-0"><TableHeader><TableRow className="bg-muted/50"><TableHead className="w-[50px] font-black text-center">#</TableHead><TableHead className="font-black text-left">JINA KAMILI</TableHead><TableHead className="w-[80px] font-black text-center">{t('gender').toUpperCase()}</TableHead><TableHead className="w-[80px] text-center font-black text-destructive">TOA</TableHead></TableRow></TableHeader>
                                        <TableBody>{displayedStudents.map((s, idx) => (
                                                <TableRow key={s.id}><TableCell className="text-center opacity-40">{idx + 1}</TableCell><TableCell className="font-bold uppercase text-xs">{s.name}</TableCell>
                                                <TableCell className="text-center">
                                                    <Button 
                                                        variant="ghost" 
                                                        size="sm" 
                                                        onClick={() => handleToggleGender(s.id)}
                                                        className={cn(
                                                            "font-black h-7 w-9 rounded-full border shadow-sm",
                                                            s.gender === 'Male' ? "bg-blue-100 text-blue-700 border-blue-200" : 
                                                            s.gender === 'Female' ? "bg-pink-100 text-pink-700 border-pink-200" : "bg-slate-100 text-slate-400"
                                                        )}
                                                    >
                                                        {s.gender === 'Male' ? t('maleShort') : s.gender === 'Female' ? t('femaleShort') : t('noneShort')}
                                                    </Button>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-red-300 hover:text-red-600 rounded-full"><UserMinus className="h-4 w-4" /></Button></AlertDialogTrigger>
                                                        <AlertDialogContent className="rounded-[2rem]"><AlertDialogHeader><AlertDialogTitle className="font-black uppercase">Ondoa Mwanafunzi?</AlertDialogTitle><AlertDialogDescription>Hii itamwondoa <b>{s.name}</b> kwenye somo hili pekee.</AlertDialogDescription></AlertDialogHeader>
                                                        <AlertDialogFooter><AlertDialogCancel className="rounded-full font-bold">Ghairi</AlertDialogCancel><AlertDialogAction onClick={() => handleRemoveStudentFromLocal(s.id)} className="bg-destructive hover:bg-destructive/90 rounded-full font-bold">Ondoa</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                                                    </AlertDialog></TableCell></TableRow>
                                            ))}</TableBody>
                                    </Table>
                                </Card>
                            </div>
                        ) : <NoContextPrompt t={t} />}
                    </TabsContent>

                    <TabsContent value="entry" className="space-y-6">
                        {selectedClass && selectedYear && selectedSubject && selectedExam ? (
                            <div className="space-y-6 animate-in fade-in duration-500">
                                {existingFileForContext && !isManualEditEnabled ? (
                                    <Card className="rounded-[2.5rem] border-2 border-emerald-500 bg-emerald-50/50 shadow-2xl overflow-hidden p-0 animate-in zoom-in-95 duration-500">
                                        <div className="grid grid-cols-1 md:grid-cols-5">
                                            <div className="md:col-span-2 bg-emerald-600 p-8 text-white flex flex-col justify-center items-center text-center gap-4 relative overflow-hidden">
                                                <div className="absolute top-0 right-0 p-4 opacity-10"><CheckCircle className="h-32 w-32 rotate-12" /></div>
                                                <div className="p-4 bg-white/20 rounded-full border border-white/30 backdrop-blur-md shadow-xl"><ShieldCheck className="h-10 w-10 text-white" /></div>
                                                <div className="space-y-1 relative z-10"><h3 className="text-2xl font-black uppercase tracking-tight leading-none">Matokeo Yameshifadhiwa</h3><p className="text-[10px] font-bold text-emerald-100 uppercase tracking-widest">{selectedSubject} | {selectedExam}</p></div>
                                            </div>
                                            <div className="md:col-span-3 p-8 md:p-10 flex flex-col justify-center gap-6">
                                                <p className="text-slate-700 font-medium leading-relaxed">Matokeo ya mtihani huu yamehifadhiwa tayari kwenye kabrasha lako la siri.</p>
                                                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                                                    <Button onClick={() => setIsManualEditEnabled(true)} className="flex-1 h-12 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl shadow-xl"><Edit className="mr-2 h-5 w-5" /> HARIRI MATOKEO</Button>
                                                    <Button variant="outline" onClick={() => setActiveTab('broadsheet')} className="flex-1 h-12 border-slate-200 font-black rounded-2xl bg-white">Nenda Broadsheets</Button>
                                                </div>
                                            </div>
                                        </div>
                                    </Card>
                                ) : (
                                    <>
                                        <Card className="border-dashed border-primary bg-primary/5 p-4 no-print"><CardContent className="pt-6"><input type="file" ref={fileInputRef} accept=".xlsx, .xls, .csv" className="hidden" onChange={handleBulkUpload} disabled={isBulkUploading} /><Button variant="outline" className="w-full border-dashed border-primary/40 font-bold h-12 rounded-xl" onClick={() => fileInputRef.current?.click()} disabled={isBulkUploading}>{isBulkUploading ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <Upload className="h-4 w-4 mr-2" />} Pakia Excel Score Sheet (Marks)</Button></CardContent></Card>
                                        <Card className="necta-results-container p-0 overflow-hidden bg-white shadow-xl border-2 border-primary/10">
                                            <CardHeader className="bg-primary/5 p-4 border-b flex flex-col sm:flex-row items-center justify-between gap-4 no-print">
                                                <div className="flex items-center gap-3">
                                                    <div className="bg-primary text-white h-10 w-10 rounded-xl flex items-center justify-center font-black text-xs">{selectedSubject.substring(0,2).toUpperCase()}</div>
                                                    <div><CardTitle className="text-base uppercase font-black text-primary">{selectedSubject}</CardTitle><CardDescription>{selectedExam}</CardDescription></div>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <ProgressRing percentage={activeSubjectProgress} size={50} strokeWidth={5} />
                                                    <div className="flex gap-2">
                                                        <AlertDialog>
                                                            <AlertDialogTrigger asChild>
                                                                <Button variant="destructive" className="h-11 rounded-xl shadow-lg border-2 border-red-200">
                                                                    <Trash2 className="mr-2 h-4 w-4" /> {t('deleteAllMarks')}
                                                                </Button>
                                                            </AlertDialogTrigger>
                                                            <AlertDialogContent className="rounded-[2rem]">
                                                                <AlertDialogHeader>
                                                                    <AlertDialogTitle className="font-black uppercase">{t('deleteAllMarks')}</AlertDialogTitle>
                                                                    <AlertDialogDescription>{t('confirmDeleteAll')}</AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel className="rounded-full font-bold">Ghairi</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={handleClearAllMarks} className="bg-destructive hover:bg-destructive/90 rounded-full font-bold">Futa Pote</AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                        <Button onClick={handleSaveResults} disabled={isSaving} className="necta-button h-11 px-8 shadow-lg">{isSaving ? <Loader2 className="animate-spin h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />} HIFADHI</Button>
                                                    </div>
                                                </div>
                                            </CardHeader>
                                            <Table className="necta-table mt-0"><TableHeader><TableRow className="bg-muted/50"><TableHead className="w-[50px] font-black text-center">#</TableHead><TableHead className="font-black text-left">MWANAFUNZI</TableHead><TableHead className="w-[120px] text-center font-black">ALAMA</TableHead><TableHead className="w-[80px] text-center font-black">GREDI</TableHead></TableRow></TableHeader>
                                                <TableBody>{displayedStudents.map((s, idx) => (
                                                    <TableRow key={s.id} className={cn(marks[s.id]?.score ? "bg-green-50/30" : "")}><TableCell className="text-center opacity-40">{idx + 1}</TableCell><TableCell className="font-bold uppercase text-xs text-left">{s.name}</TableCell><TableCell><Input id={`score-input-${idx}`} value={marks[s.id]?.score ?? ''} onChange={e => handleScoreChange(s.id, e.target.value)} onKeyDown={(e) => handleKeyDown(e, idx, s.id)} placeholder="--" className="necta-input h-9 text-center font-black text-lg bg-white" inputMode="decimal"/></TableCell><TableCell className="text-center"><Badge variant={marks[s.id]?.grade === 'F' ? 'destructive' : 'secondary'} className="font-black h-7 w-9 justify-center">{marks[s.id]?.grade || '-'}</Badge></TableCell></TableRow>
                                                ))}</TableBody>
                                            </Table>
                                        </Card>
                                    </>
                                )}
                            </div>
                        ) : <NoContextPrompt t={t} />}
                    </TabsContent>

                    <TabsContent value="broadsheet" className="space-y-6">
                        {openedFile ? (
                            <CabinetFileViewer file={openedFile} onBack={() => setOpenedFile(null)} onEdit={() => {
                                setSelectedYear(String(openedFile.year)); setSelectedClass(openedFile.class); setSelectedStream(openedFile.stream); setSelectedExam(openedFile.examType); setSelectedSubject(openedFile.subject);
                                setMarks(openedFile.results || {}); setLocalStudents(openedFile.studentData || {}); setIsManualEditEnabled(true); setActiveTab('entry'); setOpenedFile(null);
                            }} schoolSettings={schoolSettings} profile={profile} t={t} />
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {(portalLedgers || []).sort((a,b) => b.timestamp - a.timestamp).map(file => (
                                    <Card key={file.id} className="necta-results-container p-0 bg-white shadow-lg border-2 border-indigo-100 hover:border-indigo-400 transition-all overflow-hidden rounded-[2rem]">
                                        <CardHeader className="bg-indigo-50 p-5 border-b relative">
                                            <div className="absolute top-4 right-4 bg-indigo-600 text-white h-8 w-8 rounded-lg flex items-center justify-center font-black text-[10px]">{file.subject.substring(0,2).toUpperCase()}</div>
                                            <CardTitle className="text-base font-black uppercase text-indigo-900 truncate pr-10">{file.subject}</CardTitle>
                                            <CardDescription className="text-xs font-bold text-indigo-700">{file.examType}</CardDescription>
                                        </CardHeader>
                                        <CardContent className="p-5 space-y-4">
                                            <div className="grid grid-cols-2 gap-4 text-[10px] font-bold uppercase text-slate-500">
                                                <div className="flex items-center gap-2"><Users className="h-3 w-3" /> {Object.keys(file.studentData || {}).length} Wanafunzi</div>
                                                <div className="flex items-center gap-2"><Clock className="h-3 w-3" /> {format(new Date(file.timestamp), 'dd/MM/yyyy')}</div>
                                            </div>
                                            <div className="flex gap-2 pt-2 border-t border-dashed">
                                                <Button size="sm" variant="outline" className="flex-1 h-9 font-bold bg-white" onClick={() => setOpenedFile(file)}><FolderOpen className="mr-2 h-4 w-4" /> Fungua</Button>
                                                <Button size="sm" variant="ghost" className="h-9 w-9 p-0 text-red-500" onClick={async () => {
                                                    if (!database || !profile?.id) return;
                                                    try { await remove(ref(database, `teachers/${profile.id}/portalData/ledgers/${file.id}`)); toast({ title: 'File Deleted' }); }
                                                    catch (e) { toast({ variant: 'destructive', title: 'Delete Failed' }); }
                                                }}><Trash2 className="h-4 w-4" /></Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                                {(portalLedgers || []).length === 0 && <div className="col-span-full py-32 flex flex-col items-center justify-center opacity-20 border-4 border-dashed rounded-[3rem] bg-white"><FolderOpen className="h-16 w-16 mb-4" /><p className="font-black uppercase tracking-widest text-lg">Bado hujasave mafile yoyote.</p></div>}
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="library" className="space-y-6">
                        {viewingBook ? (
                            <div className="fixed inset-0 z-[100] bg-white flex flex-col animate-in fade-in duration-500 overflow-hidden no-print">
                                {/* Immersive Reader Header */}
                                <div className="flex items-center justify-between bg-slate-900 px-4 md:px-10 py-4 text-white shadow-2xl shrink-0">
                                    <div className="flex items-center gap-4">
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            onClick={() => setViewingBook(null)} 
                                            className="text-white hover:bg-white/10 rounded-full h-12 w-12 shrink-0 bg-white/5"
                                        >
                                            <ArrowLeftIcon className="h-7 w-7" />
                                        </Button>
                                        <div className="min-w-0">
                                            <h3 className="font-black uppercase tracking-tight text-sm md:text-xl truncate max-w-[200px] sm:max-w-md">{viewingBook.title}</h3>
                                            <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Full Immersive Reader Mode</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Button variant="outline" size="sm" asChild className="rounded-full bg-white/10 border-white/20 text-white h-10 px-6 font-black text-[10px] uppercase hidden sm:flex hover:bg-white hover:text-slate-900 transition-all">
                                            <a href={viewingBook.link} target="_blank" rel="noopener noreferrer">
                                                <ExternalLink className="mr-2 h-4 w-4" /> {t('openInNew')}
                                            </a>
                                        </Button>
                                        <Button 
                                            variant="destructive" 
                                            onClick={() => setViewingBook(null)} 
                                            className="h-10 px-6 font-black uppercase text-[10px] rounded-full shadow-lg shadow-red-500/20"
                                        >
                                            {t('closeReader')}
                                        </Button>
                                    </div>
                                </div>

                                {/* Immersive Reader Viewport */}
                                <div className="flex-1 relative bg-slate-100">
                                    <div className="absolute inset-0 z-0 flex flex-col items-center justify-center p-10 text-center space-y-6">
                                        <div className="p-8 bg-white rounded-full border-2 border-slate-200 text-slate-300 shadow-xl animate-pulse">
                                            <Globe className="h-20 w-20" />
                                        </div>
                                        <div className="space-y-3">
                                            <h3 className="text-2xl font-black uppercase text-slate-800 tracking-tight">{t('previewUnavailable')}</h3>
                                            <p className="text-sm text-slate-500 font-medium max-w-md mx-auto leading-relaxed">{t('previewManualHint')}</p>
                                        </div>
                                        <Button asChild className="necta-button h-14 px-12 rounded-2xl font-black uppercase text-base shadow-2xl">
                                            <a href={viewingBook.link} target="_blank" rel="noopener noreferrer">
                                                <ExternalLink className="mr-2 h-5 w-5" /> {t('openInNew')}
                                            </a>
                                        </Button>
                                    </div>
                                    
                                    {/* High-Performance Iframe Viewer */}
                                    <iframe 
                                        src={getPreviewLink(viewingBook.link)} 
                                        className="w-full h-full border-none relative z-10 shadow-inner"
                                        allow="autoplay; encrypted-media; picture-in-picture"
                                        title="Immersive Resource Reader"
                                        loading="lazy"
                                    ></iframe>
                                </div>

                                {/* Mobile Only External Link FAB */}
                                <div className="sm:hidden fixed bottom-6 right-6 z-[110]">
                                     <Button asChild className="h-14 w-14 rounded-full bg-primary text-white shadow-2xl border-4 border-white">
                                        <a href={viewingBook.link} target="_blank" rel="noopener noreferrer">
                                            <ExternalLink className="h-7 w-7" />
                                        </a>
                                     </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-8 animate-in fade-in duration-500 no-print">
                                <Accordion type="single" collapsible className="w-full">
                                    <AccordionItem value="add-book" className="border-none">
                                        <AccordionTrigger className="necta-results-container !p-4 bg-primary rounded-2xl hover:no-underline text-white shadow-lg transition-all font-black uppercase tracking-widest flex items-center justify-center gap-3">
                                            <Plus className="h-5 w-5" /> {t('addBook')}
                                        </AccordionTrigger>
                                        <AccordionContent className="pt-6 px-1">
                                            <Card className="border-none shadow-xl bg-white rounded-2xl overflow-hidden border-2 border-primary/5">
                                                <CardContent className="p-6 space-y-6">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                        <div className="space-y-2">
                                                            <Label className="text-[10px] font-black uppercase text-slate-500">{t('bookTitle')}</Label>
                                                            <Input placeholder="e.g. Physics Form 4 Notes" value={newBookTitle} onChange={e => setNewBookTitle(e.target.value)} className="necta-input h-11" />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label className="text-[10px] font-black uppercase text-slate-500">{t('bookLink')}</Label>
                                                            <div className="relative">
                                                                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                                                <Input placeholder="https://..." value={newBookLink} onChange={e => setNewBookLink(e.target.value)} className="necta-input h-11 pl-9" />
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <Button onClick={handleAddBook} disabled={isSavingBook || !newBookTitle.trim() || !newBookLink.trim()} className="w-full h-12 necta-button font-black uppercase rounded-xl shadow-lg">
                                                        {isSavingBook ? <Loader2 className="animate-spin h-5 w-5 mr-2" /> : <Save className="h-5 w-5 mr-2" />}
                                                        {t('saveBook')}
                                                    </Button>
                                                </CardContent>
                                            </Card>
                                        </AccordionContent>
                                    </AccordionItem>
                                </Accordion>

                                <div className="space-y-6">
                                    <div className="flex items-center justify-between border-b pb-2">
                                        <h3 className="font-black uppercase tracking-widest text-slate-800 flex items-center gap-2"><BookMarked className="h-5 w-5 text-primary" /> {t('myBooks')}</h3>
                                        <Badge className="bg-primary h-6 px-3">{myBooks?.length || 0} ITEMS</Badge>
                                    </div>
                                    <div className="space-y-3">
                                        {myBooks?.sort((a,b) => b.timestamp - a.timestamp).map((book) => (
                                            <Card key={book.id} className="p-4 flex items-center justify-between bg-white border-2 border-primary/5 hover:border-primary/20 transition-all rounded-2xl shadow-sm group">
                                                <div className="flex items-center gap-4 min-w-0 flex-1">
                                                    <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                                                        <Book className="h-6 w-6" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h5 className="font-black text-xs uppercase text-slate-800 truncate">{book.title}</h5>
                                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 flex items-center gap-1.5">
                                                            <Clock className="h-2.5 w-2.5" /> {format(new Date(book.timestamp), 'dd MMM yyyy, HH:mm')}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 ml-4">
                                                    <Button 
                                                        size="sm" 
                                                        onClick={() => setViewingBook(book)} 
                                                        className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 font-black text-[10px] uppercase rounded-full shadow-md transition-all active:scale-95"
                                                    >
                                                        <Maximize2 className="mr-2 h-3.5 w-3.5" /> {t('readBook')}
                                                    </Button>
                                                    
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-9 w-9 text-red-300 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors">
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent className="rounded-[2rem]">
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle className="font-black uppercase tracking-tight">{t('confirmDeleteTitle')}</AlertDialogTitle>
                                                                <AlertDialogDescription className="text-slate-500 font-medium">
                                                                    Je, una uhakika unataka kufuta <b>{book.title}</b> kutoka kwenye maktaba yako ya siri? Kitendo hiki hakiwezi kutenguliwa.
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter className="gap-2">
                                                                <AlertDialogCancel className="rounded-full font-bold uppercase text-[10px] h-10 px-6">Ghairi</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleDeleteBook(book.id)} className="bg-destructive hover:bg-destructive/90 rounded-full font-bold uppercase text-[10px] h-10 px-6 shadow-lg">
                                                                    {t('delete')}
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </Card>
                                        ))}
                                        {myBooks?.length === 0 && (
                                            <div className="col-span-full py-20 text-center opacity-30 border-4 border-dashed rounded-[3rem] bg-white flex flex-col items-center gap-4">
                                                <Library className="h-16 w-16" />
                                                <p className="font-black uppercase tracking-widest">{t('noBooks')}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    body { background: white !important; }
                    .sidebar-inset, main { padding: 0 !important; margin: 0 !important; }
                    #printable-file { border: none !important; box-shadow: none !important; width: 100% !important; }
                    .no-print { display: none !important; }
                    .print-only { display: block !important; }
                }
            `}} />
        </main>
    );
}

function CabinetFileViewer({ file, onBack, onEdit, schoolSettings, profile, t }: { file: LedgerFile, onBack: () => void, onEdit: () => void, schoolSettings: SchoolSettings | null, profile: any, t: any }) {
    const [isExportingExcel, setIsExportingExcel] = useState(false);

    const summary = useMemo(() => {
        if (!file || !schoolSettings) return null;
        const finalPopulation = Object.values(file.studentData || {}).sort((a, b) => a.name.localeCompare(b.name));
        const gradingScheme = schoolSettings.classSettings?.[file.class]?.gradingScheme || schoolSettings.gradingScheme || [];
        const stats: Record<string, { Male: number; Female: number; Total: number }> = {};
        gradingScheme.forEach(gs => stats[gs.grade] = { Male: 0, Female: 0, Total: 0 });
        const abs = { Male: 0, Female: 0, Total: 0 }, registered = { Male: 0, Female: 0, Total: 0 };
        let totalSat = 0, totalScore = 0;
        finalPopulation.forEach(student => {
            const gender = student.gender === 'Female' ? 'Female' : 'Male';
            const res = file.results[student.id];
            registered[gender]++; registered.Total++;
            if (!res || res.score === '-' || res.score === '') { abs[gender]++; abs.Total++; }
            else if (stats[res.grade]) { stats[res.grade][gender]++; stats[res.grade].Total++; totalSat++; totalScore += parseFloat(res.score) || 0; }
        });
        const meanScore = totalSat > 0 ? totalScore / totalSat : 0;
        return { stats, abs, registered, meanScore, meanGrade: calculateGrade(String(Math.round(meanScore)), gradingScheme), gradingScheme, classPopulation: finalPopulation };
    }, [file, schoolSettings]);

    const handleExportExcel = () => {
        setIsExportingExcel(true);
        try {
            const data = summary?.classPopulation.map((student, idx) => {
                const res = file.results[student.id];
                return {
                    'S/N': idx + 1,
                    'STUDENT NAME': student.name.toUpperCase(),
                    'SEX': student.gender?.charAt(0) || '-',
                    'SCORE': res?.score || '-',
                    'GRADE': res?.grade || '-'
                };
            });
            if (!data) return;
            const worksheet = XLSX.utils.json_to_sheet(data);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Results");
            XLSX.writeFile(workbook, `Portal_Results_${file.subject}_${file.examType}_${file.year}.xlsx`);
            toast({ title: 'Export Successful' });
        } catch (e) {
            toast({ variant: 'destructive', title: 'Export Failed' });
        } finally {
            setIsExportingExcel(false);
        }
    };

    const logoUrl = schoolSettings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg';

    return (
        <Card className="necta-results-container p-0 bg-white overflow-hidden shadow-2xl border-2 border-primary/10 animate-in slide-in-from-right-4" id="printable-file">
            <div className="p-4 bg-muted/10 border-b flex items-center justify-between no-print">
                <Button variant="outline" size="sm" onClick={onBack} className="h-9 px-4 rounded-full font-bold"><ArrowLeftIcon className="mr-1 sm:mr-2 h-4 w-4" /> <span className="hidden sm:inline">Rudi</span></Button>
                <div className="flex gap-1 sm:gap-2">
                    <Button variant="outline" size="sm" onClick={handleExportExcel} disabled={isExportingExcel} className="h-9 px-2 sm:px-4 rounded-full border-green-600 text-green-700 font-bold">
                        {isExportingExcel ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />} <span className="hidden sm:inline ml-1">Excel</span>
                    </Button>
                    <Button variant="outline" size="sm" onClick={onEdit} className="h-9 px-2 sm:px-4 rounded-full text-blue-600 font-bold">
                        <Edit className="h-4 w-4" /> <span className="hidden sm:inline ml-1">Hariri</span>
                    </Button>
                    <Button size="sm" className="necta-button h-9 px-3 sm:px-6 rounded-full font-black" onClick={() => window.print()}>
                        <Printer className="h-4 w-4" /> <span className="hidden sm:inline ml-1">Print</span>
                    </Button>
                </div>
            </div>
            <div className="p-4 sm:p-10 bg-white">
                <div className="hidden print-only w-full mb-8 border-b-4 border-double border-black pb-4">
                    <div className="flex items-center justify-between w-full bg-white">
                        <div className="w-24 h-24 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden bg-white">
                            <img src="https://i.imgur.com/LMlW8DE.png" alt="Nation" className="w-full h-full object-contain p-2" crossOrigin="anonymous" />
                        </div>
                        <div className="flex-1 text-center px-4 flex flex-col gap-1 bg-white">
                            <h1 className="text-[14pt] font-black uppercase leading-tight tracking-tight text-black">THE UNITED REPUBLIC OF TANZANIA</h1>
                            <h3 className="text-[18pt] font-black uppercase leading-tight text-[#4a148c] mt-1">{profile.schoolName}</h3>
                            <div className="flex justify-center my-1 bg-white">
                                <div className="border border-black px-8 py-1 inline-block bg-white">
                                    <h2 className="text-[12pt] font-black uppercase leading-tight text-black">PRIVATE SUBJECT LEDGER: {file.subject}</h2>
                                </div>
                            </div>
                            <p className="text-[11pt] font-bold uppercase leading-tight text-black">{file.class} ({file.stream}) | {file.examType} | {file.year}</p>
                        </div>
                        <div className="w-24 h-24 relative flex-shrink-0 border-2 border-black rounded-full overflow-hidden bg-white">
                            <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" crossOrigin="anonymous" />
                        </div>
                    </div>
                </div>
                {summary && (
                    <div className="mb-8">
                        <table className="necta-table border-2 border-black w-full text-[10pt] font-serif">
                            <thead><tr className="bg-slate-100 border-black"><th className="border-black border font-black text-left px-3">GENDER</th>{summary.gradingScheme.map(gs => <th key={gs.grade} className="border-black border font-black">{gs.grade}</th>)}<th className="border-black border font-black">ABS</th><th className="border-black border font-black">TOTAL</th></tr></thead>
                            <tbody>{(['Male', 'Female', 'Total'] as const).map(row => (
                                <tr key={row} className={cn("border-black", row === 'Total' ? "bg-slate-50 font-black" : "")}><td className="border-black border px-3 font-bold">{row.toUpperCase()}</td>{summary.gradingScheme.map(gs => <td key={gs.grade} className="border-black border text-center">{summary.stats[gs.grade][row]}</td>)}<td className="border-black border text-center text-red-600">{summary.abs[row]}</td><td className="border-black border text-center font-black">{summary.registered[row]}</td></tr>
                            ))}</tbody>
                        </table>
                    </div>
                )}
                <Table className="necta-table mt-0 font-serif border-2 border-black">
                    <TableHeader><TableRow className="bg-slate-100 border-black"><TableHead className="w-[60px] text-center font-black border-black text-black">POS</TableHead><TableHead className="text-left font-black border-black text-black">MWANAFUNZI</TableHead><TableHead className="w-[100px] text-center font-black border-black text-black">ALAMA</TableHead><TableHead className="w-[100px] text-center font-black border-black text-black">GREDI</TableHead></TableRow></TableHeader>
                    <TableBody>{summary?.classPopulation.map(student => ({ ...student, ...file.results[student.id] })).sort((a,b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0)).map((r, idx) => (
                        <TableRow key={idx} className="border-black"><TableCell className="text-center font-black text-primary border-black">{idx + 1}</TableCell><TableCell className="font-bold uppercase text-xs border-black text-left">{r.name}</TableCell><TableCell className="text-center font-black text-lg border-black">{r.score || '-'}</TableCell><TableCell className="text-center border-black font-black">{r.grade || '-'}</TableCell></TableRow>
                    ))}</TableBody>
                </Table>

                <div className="hidden print-only mt-20 grid grid-cols-2 gap-32">
                    <div className="text-center space-y-3">
                        <div className="h-px bg-black w-full mb-4"></div>
                        <p className="font-black uppercase text-xs">{t('academicMaster')}</p>
                        <p className="font-signature text-2xl text-primary mt-4">{profile.name}</p>
                    </div>
                    <div className="text-center space-y-3">
                        <div className="h-px bg-black w-full mb-4"></div>
                        <p className="font-black uppercase text-xs">{t('headmaster')}</p>
                        <p className="font-signature text-2xl text-primary mt-4">{schoolSettings?.headteacherSignature || '.........................'}</p>
                    </div>
                </div>
                
                <div className="hidden print-only mt-12 text-center opacity-40">
                    <p className="text-[8px] font-black uppercase tracking-[0.4em]">Official Academic Record via Malosha Results System (MRS)</p>
                    <p className="text-[8px] mt-1 italic">Generated on {new Date().toLocaleString()}</p>
                </div>
            </div>
        </Card>
    );
}
