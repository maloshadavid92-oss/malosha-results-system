
'use client';

import { useState, useEffect, useMemo } from 'react';
import { SettingsListCard } from './settings-list-card';
import { toast } from '@/hooks/use-toast';
import { update, type DatabaseReference, set, child, ref } from 'firebase/database';
import type { SchoolSettings, Subject, Paper, Division, Grade, AutomatedComment } from '@/lib/types';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { KeyRound, Loader2, Eye, EyeOff, Save, Plus, Trash2, Edit, Info, CheckCircle2, HelpCircle, BookOpen, AlertTriangle, ShieldCheck, Sparkles, Award, TrendingUp, MessageSquareQuote } from 'lucide-react';
import { EditableDivisionScheme } from './editable-division-scheme';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { EditableGradingScheme } from './editable-grading-scheme';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { useDatabase } from '@/firebase';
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

const ALevelGuide = () => (
    <Accordion type="single" collapsible className="mb-10 w-full no-print">
        <AccordionItem value="a-level-manual" className="border-none">
            <AccordionTrigger className="necta-results-container !p-6 bg-indigo-600 rounded-[2rem] hover:no-underline text-white shadow-xl shadow-indigo-500/20 transition-all active:scale-[0.98]">
                <div className="flex items-center gap-4 text-left w-full">
                    <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md"><HelpCircle className="h-6 w-6 text-white" /></div>
                    <div>
                        <p className="font-black text-lg md:text-xl uppercase tracking-tight">SETTINGS GUIDE (A-LEVEL)</p>
                        <p className="text-xs font-bold text-indigo-100 uppercase tracking-widest opacity-80">Click here to read step-by-step</p>
                    </div>
                </div>
            </AccordionTrigger>
            <AccordionContent className="pt-6 animate-in slide-in-from-top-4 duration-300">
                <Card className="border-2 border-indigo-600 bg-indigo-50/50 shadow-2xl overflow-hidden rounded-[2rem]">
                    <CardHeader className="bg-indigo-600 text-white p-6 md:p-8">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md"><Sparkles className="h-8 w-8 text-white" /></div>
                            <div>
                                <CardTitle className="text-xl md:text-2xl font-black uppercase tracking-tight">Advanced Level Configuration</CardTitle>
                                <CardDescription className="text-indigo-100 font-medium">Follow these steps correctly so that the system calculates Divisions according to NECTA regulations.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 md:p-10 space-y-10 bg-white/50">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                            <div className="space-y-8">
                                <div className="flex gap-5"><div className="h-10 w-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black shrink-0 shadow-lg">1</div><div className="space-y-2"><h5 className="font-black text-indigo-900 uppercase tracking-tight leading-none">Register Combinations</h5><p className="text-sm text-slate-600 leading-relaxed">Go to <strong>"Manage Combinations"</strong> and add all combinations taught at the school (e.g., PCB, HKL). This will appear during student registration.</p></div></div>
                                <div className="flex gap-5"><div className="h-10 w-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black shrink-0 shadow-lg">2</div><div className="space-y-2"><h5 className="font-black text-indigo-900 uppercase tracking-tight leading-none">Core Subjects</h5><p className="text-sm text-slate-600 leading-relaxed">Ensure Core Subjects are the 3 main subjects of the combination. Without scores for these 3, the student will be marked "INC" in Division.</p></div></div>
                            </div>
                            <div className="space-y-8">
                                <div className="flex gap-5"><div className="h-10 w-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black shrink-0 shadow-lg">3</div><div className="space-y-2"><h5 className="font-black text-indigo-900 uppercase tracking-tight leading-none">Non-Core Subjects</h5><p className="text-sm text-slate-600 leading-relaxed">Put subjects like <strong>GS</strong> or <strong>BAM</strong> in the Non-Core group. Their marks will appear on reports but will not be used for Division calculation.</p></div></div>
                                <div className="p-5 bg-amber-100 rounded-2xl border-2 border-amber-200 flex gap-4"><AlertTriangle className="h-6 w-6 text-amber-600 shrink-0" /><div><p className="text-xs font-black text-amber-900 uppercase mb-1">Caution:</p><p className="text-[11px] text-amber-800 font-medium leading-tight">If you delete a subject here, it is removed everywhere in the system. Its previously recorded marks will no longer be visible.</p></div></div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </AccordionContent>
        </AccordionItem>
    </Accordion>
);

const PaperManagementPopover = ({ subject, allSubjects, settingsRef, t, lang }: { subject: Subject, allSubjects: (Subject & { name: string })[], settingsRef: DatabaseReference | null, t: (key: string) => string, lang: string }) => {
    const [paper1Enabled, setPaper1Enabled] = useState(false);
    const [paper1Marks, setPaper1Marks] = useState(100);
    const [paper2Enabled, setPaper2Enabled] = useState(false);
    const [paper2Marks, setPaper2Marks] = useState(100);
    const [practicalEnabled, setPracticalEnabled] = useState(false);
    const [practicalMarks, setPracticalMarks] = useState(50);
    const [isSaving, setIsSaving] = useState(false);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (open && typeof subject === 'object' && subject.papers) {
            const p1 = subject.papers.find(p => p.name === 'Paper 1');
            const p2 = subject.papers.find(p => p.name === 'Paper 2');
            const prac = subject.papers.find(p => p.name === 'Practical');
            setPaper1Enabled(!!p1); setPaper1Marks(p1?.totalMarks ?? 100);
            setPaper2Enabled(!!p2); setPaper2Marks(p2?.totalMarks ?? 100);
            setPracticalEnabled(!!prac); setPracticalMarks(prac?.totalMarks ?? 50);
        }
    }, [subject, open]);
    
    const handleSave = async () => {
        if (!settingsRef) return;
        setIsSaving(true);
        const newPapers: Paper[] = [];
        if (paper1Enabled) newPapers.push({ name: 'Paper 1', totalMarks: paper1Marks });
        if (paper2Enabled) newPapers.push({ name: 'Paper 2', totalMarks: paper2Marks });
        if (practicalEnabled) newPapers.push({ name: 'Practical', totalMarks: practicalMarks });
        const newSubjects = [...allSubjects];
        const subjectIndex = newSubjects.findIndex(s => s.name === (subject as any).name);
        if (subjectIndex !== -1) { newSubjects[subjectIndex] = { ...newSubjects[subjectIndex], papers: newPapers }; }
        try { await update(settingsRef, { subjects: newSubjects }); toast({ title: t('success'), description: "Papers updated." }); setOpen(false); }
        catch (error) { toast({ variant: 'destructive', title: t('error'), description: (error as Error).message }); } finally { setIsSaving(false); }
    };
    
    if (typeof subject === 'string') return null;

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild><Button variant="outline" size="sm" className="h-7 px-2"><Edit className="h-3 w-3 mr-1"/> Manage Papers</Button></PopoverTrigger>
            <PopoverContent className="w-80">
                <div className="grid gap-4">
                    <div className="space-y-2"><h4 className="font-medium leading-none">Papers for {subject.name}</h4><p className="text-sm text-muted-foreground">Enable the papers for this subject.</p></div>
                    <div className="grid gap-4">
                        <div className="space-y-2"><div className="flex items-center justify-between"><Label>Paper 1</Label><Switch checked={paper1Enabled} onCheckedChange={setPaper1Enabled} /></div>{paper1Enabled && <div className="pl-4 space-y-2 border-l-2 ml-2"><div className="flex items-center gap-2"><Label className="text-xs">Total Marks</Label><Input type="number" value={paper1Marks} onChange={(e) => setPaper1Marks(parseInt(e.target.value) || 0)} className="h-7 necta-input" /></div></div>}</div>
                        <div className="space-y-2"><div className="flex items-center justify-between"><Label>Paper 2</Label><Switch checked={paper2Enabled} onCheckedChange={setPaper2Enabled} /></div>{paper2Enabled && <div className="pl-4 space-y-2 border-l-2 ml-2"><div className="flex items-center gap-2"><Label className="text-xs">Total Marks</Label><Input type="number" value={paper2Marks} onChange={(e) => setPaper2Marks(parseInt(e.target.value) || 0)} className="h-7 necta-input" /></div></div>}</div>
                        <div className="space-y-2"><div className="flex items-center justify-between"><Label>Practical</Label><Switch checked={practicalEnabled} onCheckedChange={setPracticalEnabled} /></div>{practicalEnabled && <div className="pl-4 space-y-2 border-l-2 ml-2"><div className="flex items-center gap-2"><Label className="text-xs">Total Marks</Label><Input type="number" value={practicalMarks} onChange={(e) => setPracticalMarks(parseInt(e.target.value) || 0)} className="h-7 necta-input" /></div></div>}</div>
                    </div>
                    <div className="mt-4 flex justify-end"><Button onClick={handleSave} disabled={isSaving}>{isSaving ? <Loader2 className="h-4 w-4 animate-spin"/> : <Save className="h-4 w-4"/>}</Button></div>
                </div>
            </PopoverContent>
        </Popover>
    );
}

const ALevelCombinationManager = ({ settings, settingsRef, t, lang }: { settings: SchoolSettings, settingsRef: DatabaseReference | null, t: (key: string) => string, lang: string }) => {
    const database = useDatabase();
    const allSubjects = useMemo(() => (settings.subjects || []).map(s => typeof s === 'string' ? { name: s, papers: [] } : s).sort((a,b) => a.name.localeCompare(b.name)), [settings.subjects]);
    const combinations = settings.combinations || [];
    const combinationSubjects = settings.combinationSubjects || {};
    const [newSubjects, setNewSubjects] = useState<{ [combo: string]: { core: string; nonCore: string } }>({});
    
    const handleInputChange = (combo: string, type: 'core' | 'nonCore', value: string) => {
        setNewSubjects(prev => ({ ...prev, [combo]: { ...(prev[combo] || { core: '', nonCore: '' }), [type]: value } }));
    };

    const handleAddSubject = async (combo: string, type: 'core' | 'nonCore') => {
        const subjectName = newSubjects[combo]?.[type]?.trim();
        if (!subjectName || !settingsRef) return;

        const schoolId = settingsRef.parent?.key;
        const currentSubjects = settings.subjects || [];
        const comboData = combinationSubjects[combo] || { core: [], nonCore: [] };
        
        if ((comboData.core || []).includes(subjectName) || (comboData.nonCore || []).includes(subjectName)) { 
            toast({ variant: 'destructive', title: `Subject already in ${combo}` }); 
            return; 
        }

        const subjectExistsInSchool = currentSubjects.some(s => (typeof s === 'string' ? s : s.name).toLowerCase() === subjectName.toLowerCase());
        const updates: { [key: string]: any } = {};
        
        if (!subjectExistsInSchool) {
            const newSchoolSubjects = [...currentSubjects, { name: subjectName, papers: [] }];
            updates[`schools/${schoolId}/settings/subjects`] = newSchoolSubjects;
            updates[`public-school-info/${schoolId}/settings/subjects`] = newSchoolSubjects.map(s => typeof s === 'string' ? s : s.name);
        }

        const newComboData = { ...comboData, [type]: [...(comboData[type] || []), subjectName].sort() };
        updates[`schools/${schoolId}/settings/combinationSubjects/${combo}`] = newComboData;

        try { 
            await update(ref(database), updates); 
            toast({ title: 'Subject Added', variant: 'success' }); 
            handleInputChange(combo, type, ''); 
        } catch (e: any) { 
            toast({ variant: 'destructive', title: 'Error', description: e.message }); 
        }
    };
    
    const handleRemoveSubjectGlobal = async (combo: string, subjectName: string, type: 'core' | 'nonCore') => {
        if (!settingsRef) return;
        const schoolId = settingsRef.parent?.key;
        const currentComboSubjects = settings.combinationSubjects || {};
        const comboData = currentComboSubjects[combo];
        if (!comboData || !comboData[type]) return;

        const updates: Record<string, any> = {};
        const newComboData = { ...comboData, [type]: (comboData[type] || []).filter(s => s !== subjectName) };
        updates[`schools/${schoolId}/settings/combinationSubjects/${combo}`] = newComboData;
        
        try { await update(ref(database), updates); toast({ title: 'Subject Removed from Combination' }); }
        catch (e: any) { toast({ variant: 'destructive', title: 'Error', description: e.message }); }
    };

    return (
        <div className="space-y-12">
            <ALevelGuide />
            <SettingsListCard
                description="Register your school combinations here (PCB, HKL, etc.)."
                items={settings.combinations}
                onAddItem={(item) => update(settingsRef!, { combinations: [...(settings.combinations || []), item] })}
                onDeleteItem={(item) => update(settingsRef!, { combinations: (settings.combinations || []).filter(c => c !== item) })}
                inputPlaceholder="e.g. PCB" itemTypeName="Combinations" t={t} lang={lang}
            />
            <div className="space-y-8">
                {combinations.map(combo => {
                    const comboData = combinationSubjects[combo] || { core: [], nonCore: [] };
                    return (
                        <Card key={combo} className="border-2 border-indigo-100 rounded-[2.5rem] bg-white shadow-xl overflow-hidden animate-in fade-in duration-500">
                            <CardHeader className="bg-slate-900 text-white p-6">
                                <CardTitle className="text-xl font-black uppercase tracking-[0.2em] flex items-center justify-between">
                                    <span>COMBINATION: {combo}</span>
                                    <div className="h-10 w-10 bg-white/10 rounded-xl flex items-center justify-center"><BookOpen className="h-6 w-6 text-indigo-400" /></div>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-8 space-y-10">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between border-b-2 border-indigo-100 pb-2">
                                        <h4 className="text-xs font-black uppercase tracking-widest text-indigo-900 flex items-center gap-2"><Award className="h-4 w-4" /> Core Subjects (Principals)</h4>
                                        <Badge variant="secondary" className="text-[9px] font-bold bg-indigo-50 text-indigo-700">{comboData.core?.length || 0} TOTAL</Badge>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {(comboData.core || []).map(subjectName => (
                                            <div key={subjectName} className="flex items-center justify-between p-3 border rounded-2xl bg-indigo-50/30 hover:bg-white transition-all shadow-sm group">
                                                <span className="font-bold text-xs uppercase text-slate-800">{subjectName}</span>
                                                <div className="flex items-center gap-2">
                                                    <PaperManagementPopover subject={allSubjects.find(s => s.name === subjectName) || {name: subjectName, papers: []}} allSubjects={allSubjects} settingsRef={settingsRef} t={t} lang={lang} />
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full" onClick={() => handleRemoveSubjectGlobal(combo, subjectName, 'core')}><Trash2 className="h-4 w-4"/></Button>
                                                </div>
                                            </div>
                                        ))}
                                        <div className="flex gap-2"><Input placeholder="Add Core" value={newSubjects[combo]?.core || ''} onChange={(e) => handleInputChange(combo, 'core', e.target.value)} className="h-10 necta-input" /><Button onClick={() => handleAddSubject(combo, 'core')} className="h-10 bg-indigo-600"><Plus className="h-4 w-4"/></Button></div>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between border-b-2 border-slate-100 pb-2">
                                        <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Non-Core (Additional)</h4>
                                        <Badge variant="secondary" className="text-[9px] font-bold">{comboData.nonCore?.length || 0} TOTAL</Badge>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {(comboData.nonCore || []).map(subjectName => (
                                            <div key={subjectName} className="flex items-center justify-between p-3 border rounded-2xl bg-slate-50/50 hover:bg-white transition-all shadow-sm">
                                                <span className="font-bold text-xs uppercase text-slate-500">{subjectName}</span>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-300 hover:text-red-600 rounded-full" onClick={() => handleRemoveSubjectGlobal(combo, subjectName, 'nonCore')}><Trash2 className="h-4 w-4" /></Button>
                                            </div>
                                        ))}
                                        <div className="flex gap-2"><Input placeholder="Add Additional (e.g. GS, BAM)" value={newSubjects[combo]?.nonCore || ''} onChange={(e) => handleInputChange(combo, 'nonCore', e.target.value)} className="h-10 necta-input" /><Button onClick={() => handleAddSubject(combo, 'nonCore')} className="h-10 bg-slate-600"><Plus className="h-4 w-4"/></Button></div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
};

const AutomatedCommentManager = ({ settings, settingsRef, t }: { settings: SchoolSettings, settingsRef: DatabaseReference | null, t: any }) => {
    const isPrimary = settings.educationLevel === 'Primary';
    const keys = isPrimary ? ['A', 'B', 'C', 'D', 'E'] : ['I', 'II', 'III', 'IV', '0'];

    const handleSave = async (key: string, field: 'teacher' | 'headteacher', value: string) => {
        if (!settingsRef) return;
        const path = `automatedComments/${key}/${field}`;
        try {
            await update(settingsRef, { [path]: value.trim() });
            toast({ title: 'Saved', variant: 'success' });
        } catch (e) {
            toast({ variant: 'destructive', title: 'Error Saving' });
        }
    };

    return (
        <div className="space-y-8">
            <div className="p-6 bg-indigo-50 border-2 border-dashed border-indigo-200 rounded-[2rem] flex gap-4">
                <Info className="h-6 w-6 text-indigo-600 shrink-0" />
                <p className="text-xs font-bold text-indigo-900 uppercase leading-relaxed">
                    Set predefined comments that appear automatically on reports. 
                    Maoni ya Mwalimu yafanane na maendeleo ya kimasomo, na ya Mkuu yafanane na nidhamu/hamasa.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-6">
                {keys.map(key => (
                    <Card key={key} className="border-2 border-slate-100 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                        <div className="bg-slate-900 text-white p-3 flex items-center justify-between">
                            <Badge className="bg-primary text-white font-black h-7 px-4">{isPrimary ? 'GRADE' : 'DIVISION'} {key}</Badge>
                            <span className="text-[9px] font-black uppercase tracking-widest opacity-50">Automated Verdict</span>
                        </div>
                        <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase text-indigo-600 tracking-widest flex items-center gap-2">
                                    <Edit className="h-3 w-3" /> {t('teacherComment')}
                                </Label>
                                <Textarea 
                                    defaultValue={settings.automatedComments?.[key]?.teacher || ''} 
                                    onBlur={(e) => handleSave(key, 'teacher', e.target.value)}
                                    placeholder="e.g. Excellent academic consistency..."
                                    className="necta-input text-xs italic font-medium min-h-[80px]"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                                    <ShieldCheck className="h-3 w-3" /> {t('headteacherComment')}
                                </Label>
                                <Textarea 
                                    defaultValue={settings.automatedComments?.[key]?.headteacher || ''} 
                                    onBlur={(e) => handleSave(key, 'headteacher', e.target.value)}
                                    placeholder="e.g. A very disciplined and hard working student..."
                                    className="necta-input text-xs italic font-medium min-h-[80px]"
                                />
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
};


interface GeneralSettingsTabProps {
    settings: SchoolSettings;
    settingsRef: DatabaseReference | null;
    t: (key: string) => string;
    lang: 'sw' | 'en';
}

export function GeneralSettingsTab({ settings, settingsRef, t, lang }: GeneralSettingsTabProps) {
    const [newPassword, setNewPassword] = useState('');
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const handleUpdateList = (listName: 'classes' | 'streams' | 'examTypes' | 'years' | 'combinations', items: (string|number)[]) => {
        if (!settingsRef) return;
        const updates: {[key: string]: any} = {};
        updates[`schools/${settingsRef.parent?.key}/settings/${listName}`] = items;
        if (['classes', 'streams', 'combinations'].includes(listName)) {
            updates[`public-school-info/${settingsRef.parent?.key}/settings/${listName}`] = items;
        }
        update(settingsRef.root, updates).then(() => toast({ title: t('success') })).catch((e) => toast({ variant: 'destructive', title: t('error'), description: e.message }));
    };

    const handleAddItem = (listName: 'classes' | 'streams' | 'examTypes' | 'years' | 'combinations' | 'subjects', item: string) => {
        const currentItems = (settings?.[listName as keyof SchoolSettings] as any[]) || [];
        if (listName === 'years') {
            const numItem = Number(item);
            if (isNaN(numItem) || !item.trim()) return;
            handleUpdateList(listName, [...currentItems, numItem].sort((a,b) => Number(a) - Number(b)));
        } else {
            if (listName === 'subjects') { 
                 if (!settingsRef) return;
                 const subjectObjects = (currentItems as any[]).map(s => typeof s === 'string' ? { name: s, papers: [] } : s);
                 update(settingsRef, {subjects: [...subjectObjects, { name: item, papers: [] }]});
            } else {
                handleUpdateList(listName, [...currentItems, item]);
            }
        }
    };

    const handleDeleteItem = (listName: 'classes' | 'streams' | 'examTypes' | 'years' | 'combinations' | 'subjects', itemToDelete: string) => {
        const currentItems = (settings?.[listName as keyof SchoolSettings] as any[]) || [];
        if (listName === 'years') {
            handleUpdateList(listName, currentItems.filter(item => item !== Number(itemToDelete)));
        } else {
            if (listName === 'subjects') {
                update(settingsRef!, {subjects: currentItems.filter(item => (typeof item === 'string' ? item : item.name) !== itemToDelete)});
            } else {
                handleUpdateList(listName, currentItems.filter(item => String(item) !== itemToDelete));
            }
        }
    };
    
    const handleToggleExamVisibility = async (examType: string, isVisible: boolean) => {
        const currentHidden = settings.hiddenExams || [];
        const newHidden = isVisible ? currentHidden.filter(e => e !== examType) : [...currentHidden, examType];
        update(settingsRef!, { hiddenExams: newHidden });
    };

    return (
        <div className="necta-results-container">
             <h2 className="necta-header text-base sm:text-xl">{t('manageGeneralConfig')}</h2>
            <p className="text-center text-xs mt-2 mb-6">{t('manageGeneralConfigDesc')}</p>
            <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="item-1" className="border-b border-b-[#90caf9] rounded-none">
                    <AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">{t('manageClasses')}</AccordionTrigger>
                    <AccordionContent className="pt-2 pb-4">
                         <SettingsListCard description={t('manageClassesDesc')} items={settings.classes} onAddItem={(item) => handleAddItem('classes', item)} onDeleteItem={(item) => handleDeleteItem('classes', item)} inputPlaceholder={t('classesPlaceholder')} itemTypeName={t('classes')} t={t} lang={lang} />
                    </AccordionContent>
                </AccordionItem>
                {settings.educationLevel === 'A-LEVEL' ? (
                    <AccordionItem value="item-combinations" className="border-b border-b-[#90caf9] rounded-none">
                        <AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">Manage A-Level Combinations & Subjects</AccordionTrigger>
                        <AccordionContent className="pt-2 pb-4"><ALevelCombinationManager settings={settings} settingsRef={settingsRef} t={t} lang={lang} /></AccordionContent>
                    </AccordionItem>
                ) : (
                    <>
                    <AccordionItem value="item-2" className="border-b border-b-[#90caf9] rounded-none"><AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">{t('manageStreams')}</AccordionTrigger><AccordionContent className="pt-2 pb-4"><SettingsListCard description={t('manageStreamsDesc')} items={settings.streams} onAddItem={(item) => handleAddItem('streams', item)} onDeleteItem={(item) => handleDeleteItem('streams', item)} inputPlaceholder={t('streamsPlaceholder')} itemTypeName={t('streams')} t={t} lang={lang} /></AccordionContent></AccordionItem>
                    <AccordionItem value="item-3" className="border-b border-b-[#90caf9] rounded-none"><AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">{t('manageSubjects')}</AccordionTrigger><AccordionContent className="pt-2 pb-4"><SettingsListCard description={t('manageSubjectsDesc')} items={(settings.subjects || []).map(s => typeof s === 'string' ? s : s.name)} onAddItem={(item) => handleAddItem('subjects', item)} onDeleteItem={(item) => handleDeleteItem('subjects', item)} inputPlaceholder={t('subjectsPlaceholder')} itemTypeName={t('subjects')} t={t} lang={lang} /></AccordionContent></AccordionItem>
                    </>
                )}
                <AccordionItem value="item-4" className="border-b border-b-[#90caf9] rounded-none"><AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">{t('manageExamTypes')}</AccordionTrigger><AccordionContent className="pt-2 pb-4"><SettingsListCard description={t('manageExamTypesDesc')} items={settings.examTypes} hiddenItems={settings.hiddenExams || []} onAddItem={(item) => handleAddItem('examTypes', item)} onDeleteItem={(item) => handleDeleteItem('examTypes', item)} onToggleVisibility={handleToggleExamVisibility} inputPlaceholder={t('examTypesPlaceholder')} itemTypeName={t('examTypes')} t={t} lang={lang} /></AccordionContent></AccordionItem>
                <AccordionItem value="item-5" className="border-b border-b-[#90caf9] rounded-none"><AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">{t('manageAcademicYears')}</AccordionTrigger><AccordionContent className="pt-2 pb-4"><SettingsListCard description={t('manageAcademicYearsDesc')} items={settings.years?.map(String).sort((a, b) => Number(a) - Number(b)) || []} onAddItem={(item) => handleAddItem('years', item)} onDeleteItem={(item) => handleDeleteItem('years', item)} inputPlaceholder={t('yearsPlaceholder')} inputType='number' t={t} lang={lang} /></AccordionContent></AccordionItem>
                <AccordionItem value="item-6" className="border-b border-b-[#90caf9] rounded-none"><AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">{t('manageGradingScheme')}</AccordionTrigger><AccordionContent className="pt-2 pb-4"><EditableGradingScheme gradingScheme={settings.gradingScheme} educationLevel={settings.educationLevel} onSave={(s) => update(settingsRef!, { gradingScheme: s })} t={t} lang={lang} /></AccordionContent></AccordionItem>
                <AccordionItem value="item-automated-comments" className="border-b border-b-[#90caf9] rounded-none">
                    <AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">
                        <div className="flex items-center gap-2"><MessageSquareQuote className="h-5 w-5" /> {t('manageAutomatedComments')}</div>
                    </AccordionTrigger>
                    <AccordionContent className="pt-2 pb-4">
                        <AutomatedCommentManager settings={settings} settingsRef={settingsRef} t={t} />
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-8" className="border-b-0"><AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline"><KeyRound className="mr-2 h-5 w-5" /> {t('securitySettings')}</AccordionTrigger><AccordionContent className="pt-2 pb-4"><div className="max-w-md mx-auto"><h3 className="font-bold text-center uppercase mb-2">{t('manageSettingsPassword')}</h3><div className="flex gap-2"><div className="relative flex-grow"><Input type={showNewPassword ? 'text' : 'password'} className="necta-input pr-10" placeholder={t('enterNewPassword')} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /><button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground">{showNewPassword ? <EyeOff /> : <Eye />}</button></div><Button className="necta-button" onClick={() => update(settingsRef!, { settingsPassword: newPassword.trim() }).then(() => { toast({ title: t('success') }); setNewPassword(''); })} disabled={isSaving}>{isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : t('save')}</Button></div></div></AccordionContent></AccordionItem>
            </Accordion>
        </div>
    )
}
