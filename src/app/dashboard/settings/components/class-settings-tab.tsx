
'use client';
import { useState, useMemo, useEffect } from 'react';
import type { DatabaseReference, StudentResult } from 'firebase/database';
import { update, ref, set, child } from 'firebase/database';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SettingsListCard } from './settings-list-card';
import { EditableGradingScheme } from './editable-grading-scheme';
import { toast } from '@/hooks/use-toast';
import type { SchoolSettings, Grade, ClassSpecificSettings, Division, Subject, Paper } from '@/lib/types';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion"
import { EditableDivisionScheme } from './editable-division-scheme';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Edit, Loader2, Save, Trash2, HelpCircle, AlertTriangle, Sparkles, ShieldCheck } from 'lucide-react';
import { useList, useDatabase } from '@/firebase';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';


const ALevelGuide = () => (
    <Accordion type="single" collapsible className="mb-10 w-full no-print">
        <AccordionItem value="a-level-class-manual" className="border-none">
            <AccordionTrigger className="necta-results-container !p-6 bg-indigo-600 rounded-[2rem] hover:no-underline text-white shadow-xl shadow-indigo-500/20 transition-all active:scale-[0.98]">
                <div className="flex items-center gap-4 text-left w-full">
                    <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md">
                        <HelpCircle className="h-6 w-6 text-white" />
                    </div>
                    <div>
                        <p className="font-black text-lg md:text-xl uppercase tracking-tight">CLASS SETTINGS GUIDE (A-LEVEL)</p>
                        <p className="text-xs font-bold text-indigo-100 uppercase tracking-widest opacity-80">Click here to read step-by-step</p>
                    </div>
                </div>
            </AccordionTrigger>
            <AccordionContent className="pt-6 animate-in slide-in-from-top-4 duration-300">
                <Card className="border-2 border-indigo-600 bg-indigo-50/50 shadow-2xl overflow-hidden rounded-[2rem]">
                    <CardHeader className="bg-indigo-600 text-white p-6 md:p-8">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                                <Sparkles className="h-8 w-8 text-white" />
                            </div>
                            <div>
                                <CardTitle className="text-xl md:text-2xl font-black uppercase tracking-tight">
                                    Class-Specific Configuration (A-Level)
                                </CardTitle>
                                <CardDescription className="text-indigo-100 font-medium">
                                    Adjust combinations and subjects specifically for this class only.
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 md:p-10 space-y-10 bg-white/50">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                            <div className="space-y-8">
                                <div className="flex gap-5">
                                    <div className="h-10 w-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black shrink-0 shadow-lg">1</div>
                                    <div className="space-y-2">
                                        <h5 className="font-black text-indigo-900 uppercase tracking-tight leading-none">Class Combinations</h5>
                                        <p className="text-sm text-slate-600 leading-relaxed">
                                            If this class (e.g. Form 5) has different combinations than others, register them here. The system will use these instead of global settings.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex gap-5">
                                    <div className="h-10 w-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black shrink-0 shadow-lg">2</div>
                                    <div className="space-y-2">
                                        <h5 className="font-black text-indigo-900 uppercase tracking-tight leading-none">Core Subjects</h5>
                                        <p className="text-sm text-slate-600 leading-relaxed">
                                            Ensure Core Subjects are the 3 main ones for the combo. Without these 3 having scores, the student gets "INC" on Division.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-8">
                                <div className="flex gap-5">
                                    <div className="h-10 w-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black shrink-0 shadow-lg">3</div>
                                    <div className="space-y-2">
                                        <h5 className="font-black text-indigo-900 uppercase tracking-tight leading-none">Paper Overrides</h5>
                                        <p className="text-sm text-slate-600 leading-relaxed">
                                            You can change 'Total Marks' for papers in this class if their exams have a different structure.
                                        </p>
                                    </div>
                                </div>

                                <div className="p-5 bg-amber-100 rounded-2xl border-2 border-amber-200 flex gap-4">
                                    <AlertTriangle className="h-6 w-6 text-amber-600 shrink-0" />
                                    <div>
                                        <p className="text-xs font-black text-amber-900 uppercase mb-1">Caution:</p>
                                        <p className="text-[11px] text-amber-800 font-medium leading-tight">
                                            If you change subjects here, ensure you re-assign Core status correctly to maintain Division calculations.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <Separator className="bg-indigo-100" />
                        
                        <div className="bg-white/50 p-6 rounded-2xl flex items-center justify-between border border-indigo-100">
                            <div className="flex items-center gap-3">
                                <ShieldCheck className="h-5 w-5 text-indigo-600" />
                                <p className="text-xs font-bold text-slate-700 uppercase tracking-widest">Class Override Protection Active</p>
                            </div>
                            <Badge className="bg-indigo-600 text-white font-black">LOCAL SETTINGS</Badge>
                        </div>
                    </CardContent>
                </Card>
            </AccordionContent>
        </AccordionItem>
    </Accordion>
);

const PaperManagementPopover = ({ subject, allSubjects, settingsRef, t, lang, selectedClass }: { subject: Subject, allSubjects: (Subject & { name: string })[], settingsRef: DatabaseReference | null, t: (key: string) => string, lang: string, selectedClass: string }) => {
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

            setPaper1Enabled(!!p1);
            setPaper1Marks(p1?.totalMarks ?? 100);
            setPaper2Enabled(!!p2);
            setPaper2Marks(p2?.totalMarks ?? 100);
            setPracticalEnabled(!!prac);
            setPracticalMarks(prac?.totalMarks ?? 50);
        } else if (open) {
            setPaper1Enabled(false);
            setPaper1Marks(100);
            setPaper2Enabled(false);
            setPaper2Marks(100);
            setPracticalEnabled(false);
            setPracticalMarks(50);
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
        
        if (subjectIndex !== -1) {
            newSubjects[subjectIndex] = { ...(newSubjects[subjectIndex] as any), papers: newPapers };
        }
        
        try {
            const schoolId = settingsRef.parent?.key;
            await update(ref(settingsRef.database, `schools/${schoolId}/settings/classSettings/${selectedClass}`), { subjects: newSubjects });
            toast({ title: t('success'), description: "Papers updated successfully." });
            setOpen(false);
        } catch (error) {
            toast({ variant: 'destructive', title: t('error'), description: (error as Error).message });
        } finally {
            setIsSaving(false);
        }
    };
    
    if (typeof subject === 'string') return null;

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-7 px-2">
                    <Edit className="h-3 w-3 mr-1"/> Manage Papers
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80">
                <div className="grid gap-4">
                    <div className="space-y-2">
                        <h4 className="font-medium leading-none">Papers for {subject.name}</h4>
                        <p className="text-sm text-muted-foreground">
                            Enable the papers for this subject.
                        </p>
                    </div>
                    <div className="grid gap-4">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor={`paper-1-switch-${subject.name}`}>Paper 1</Label>
                                <Switch
                                    id={`paper-1-switch-${subject.name}`}
                                    checked={paper1Enabled}
                                    onCheckedChange={setPaper1Enabled}
                                />
                            </div>
                            {paper1Enabled && (
                                <div className="pl-4 space-y-2 border-l-2 ml-2 pl-3">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor={`marks-p1-${subject.name}`} className="text-xs">Total Marks</Label>
                                        <Input
                                            id={`marks-p1-${subject.name}`}
                                            type="number"
                                            value={paper1Marks}
                                            onChange={(e) => setPaper1Marks(parseInt(e.target.value) || 0)}
                                            className="h-7 necta-input"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor={`paper-2-switch-${subject.name}`}>Paper 2</Label>
                                <Switch
                                    id={`paper-2-switch-${subject.name}`}
                                    checked={paper2Enabled}
                                    onCheckedChange={setPaper2Enabled}
                                />
                            </div>
                            {paper2Enabled && (
                                <div className="pl-4 space-y-2 border-l-2 ml-2 pl-3">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor={`marks-p2-${subject.name}`} className="text-xs">Total Marks</Label>
                                        <Input
                                            id={`marks-p2-${subject.name}`}
                                            type="number"
                                            value={paper2Marks}
                                            onChange={(e) => setPaper2Marks(parseInt(e.target.value) || 0)}
                                            className="h-7 necta-input"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor={`practical-switch-${subject.name}`}>Practical</Label>
                                <Switch
                                    id={`practical-switch-${subject.name}`}
                                    checked={practicalEnabled}
                                    onCheckedChange={setPracticalEnabled}
                                />
                            </div>
                             {practicalEnabled && (
                                <div className="pl-4 space-y-2 border-l-2 ml-2 pl-3">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor={`marks-prac-${subject.name}`} className="text-xs">Total Marks</Label>
                                        <Input
                                            id={`marks-prac-${subject.name}`}
                                            type="number"
                                            value={practicalMarks}
                                            onChange={(e) => setPracticalMarks(parseInt(e.target.value) || 0)}
                                            className="h-7 necta-input"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                     <div className="mt-4 flex justify-end">
                        <Button onClick={handleSave} disabled={isSaving}>
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin"/> : <Save className="h-4 w-4"/>}
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}

const ALevelClassCombinationManager = ({ settings, classSpecificSettings, selectedClass, settingsRef, t, lang }: { settings: SchoolSettings, classSpecificSettings: ClassSpecificSettings | undefined, selectedClass: string, settingsRef: DatabaseReference | null, t: (key: string) => string, lang: string }) => {
    const database = useDatabase();
    
    const classSubjectsList = useMemo(() => {
        return (classSpecificSettings?.subjects || settings.subjects || []).map(s => typeof s === 'string' ? { name: s, papers: [] } : s).sort((a,b) => a.name.localeCompare(b.name));
    }, [classSpecificSettings, settings.subjects]);

    const combinations = classSpecificSettings?.combinations || settings.combinations || [];
    const combinationSubjects = classSpecificSettings?.combinationSubjects || settings.combinationSubjects || {};

    const [newSubjects, setNewSubjects] = useState<{ [combo: string]: { core: string; nonCore: string } }>({});
    
    const handleInputChange = (combo: string, type: 'core' | 'nonCore', value: string) => {
        setNewSubjects(prev => ({
            ...prev,
            [combo]: {
                ...(prev[combo] || { core: '', nonCore: '' }),
                [type]: value
            }
        }));
    };
    
    const handleUpdateCombinations = async (items: string[]) => {
      if (!settingsRef) return;
      const schoolId = settingsRef.parent?.key;
      const updates: any = {};
      updates[`schools/${schoolId}/settings/classSettings/${selectedClass}/combinations`] = items;
      
      try {
          await update(ref(database), updates);
          toast({ title: t('success'), description: "Combinations list updated for class." });
      } catch (e: any) {
          toast({ variant: 'destructive', title: t('error'), description: e.message });
      }
    }

    const handleAddSubject = async (combo: string, type: 'core' | 'nonCore') => {
        const subjectName = newSubjects[combo]?.[type]?.trim();
        if (!subjectName || !settingsRef) return;

        const schoolId = settingsRef.parent?.key;
        const currentComboSubjects = classSpecificSettings?.combinationSubjects || settings.combinationSubjects || {};
        const comboData = currentComboSubjects[combo] || { core: [], nonCore: [] };
        
        const alreadyExistsInCombo = (comboData.core || []).includes(subjectName) || (comboData.nonCore || []).includes(subjectName);
        if (alreadyExistsInCombo) {
            toast({ variant: 'destructive', title: `Subject already in ${combo}` });
            return;
        }

        const updates: { [key: string]: any } = {};

        // SYNC: Ensure subject exists in class's subject list or global list
        const existsInClass = classSubjectsList.some(s => s.name.toLowerCase() === subjectName.toLowerCase());
        if (!existsInClass) {
            const newClassSubjects = [...classSubjectsList, { name: subjectName, papers: [] }];
            updates[`schools/${schoolId}/settings/classSettings/${selectedClass}/subjects`] = newClassSubjects;
            updates[`public-school-info/${schoolId}/settings/classSettings/${selectedClass}/subjects`] = newClassSubjects.map(s => typeof s === 'string' ? s : s.name);
        }

        const newComboData = { ...comboData, [type]: [...(comboData[type] || []), subjectName].sort() };
        const newCombinationSubjectsForClass = { ...combinationSubjects, [combo]: newComboData };
        
        updates[`schools/${schoolId}/settings/classSettings/${selectedClass}/combinationSubjects`] = newCombinationSubjectsForClass;
        updates[`public-school-info/${schoolId}/settings/classSettings/${selectedClass}/combinationSubjects`] = newCombinationSubjectsForClass;

        try {
            await update(ref(database), updates);
            toast({ title: 'Subject Added', variant: 'success' });
            handleInputChange(combo, type, ''); 
        } catch (e: any) {
            toast({ variant: 'destructive', title: 'Error', description: `Failed to add subject: ${e.message}` });
        }
    };
    
    const handleRemoveSubject = async (combo: string, subjectName: string, type: 'core' | 'nonCore') => {
        if (!settingsRef) return;
        const schoolId = settingsRef.parent?.key;
        const currentComboSubjects = classSpecificSettings?.combinationSubjects || settings.combinationSubjects || {};
        const comboData = currentComboSubjects[combo];
        if (!comboData || !comboData[type]) return;
    
        const newComboData = { ...comboData, [type]: (comboData[type] || []).filter(s => s !== subjectName) };
        const newCombinationSubjectsForClass = { ...combinationSubjects, [combo]: newComboData };
        
        const updates: { [key: string]: any } = {};
        updates[`schools/${schoolId}/settings/classSettings/${selectedClass}/combinationSubjects`] = newCombinationSubjectsForClass;
        updates[`public-school-info/${schoolId}/settings/classSettings/${selectedClass}/combinationSubjects`] = newCombinationSubjectsForClass;

        try {
            await update(ref(database), updates);
            toast({ title: 'Subject Removed from Combination' });
        } catch (e: any) {
             toast({ variant: 'destructive', title: 'Error', description: `Failed to remove subject: ${e.message}` });
        }
    };

    return (
        <div>
            <ALevelGuide />
            <SettingsListCard
                description="Add or remove combinations for this class (e.g., PCB, HKL)."
                items={combinations}
                onAddItem={(item) => handleUpdateCombinations([...combinations, item])}
                onDeleteItem={(item) => handleUpdateCombinations(combinations.filter(c => c !== item))}
                inputPlaceholder="e.g., PCB"
                itemTypeName="Combinations"
                t={t}
                lang={lang}
            />
            <Separator className="my-6" />
            <h3 className="font-bold text-center uppercase mb-2">Manage Combination Subjects for {selectedClass}</h3>
            <p className="text-center text-xs mb-4">Add core and additional subjects to each combination for this class.</p>
            
            <Accordion type="multiple" className="w-full mt-4">
                {combinations.map(combo => {
                    const comboData = combinationSubjects[combo] || { core: [], nonCore: [] };
                    return (
                        <AccordionItem key={combo} value={combo}>
                            <AccordionTrigger className="hover:no-underline font-bold text-lg">{combo}</AccordionTrigger>
                            <AccordionContent className="space-y-6">
                                <div className="p-4 border rounded-lg bg-background/30">
                                    <h4 className="font-semibold text-primary mb-2">Core Subjects</h4>
                                    <div className="space-y-2 mb-4">
                                        {(comboData.core || []).map(subjectName => (
                                            <div key={subjectName} className="flex items-center justify-between text-sm p-2 border rounded-md bg-white">
                                                <span className="font-medium">{subjectName}</span>
                                                <div className="flex items-center gap-2">
                                                    <PaperManagementPopover
                                                        subject={classSubjectsList.find(s => s.name === subjectName) || {name: subjectName, papers: []}}
                                                        allSubjects={classSubjectsList}
                                                        settingsRef={settingsRef}
                                                        t={t}
                                                        lang={lang}
                                                        selectedClass={selectedClass}
                                                    />
                                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleRemoveSubject(combo, subjectName, 'core')}>
                                                        <Trash2 className="h-4 w-4 text-destructive/80"/>
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Input
                                            placeholder="Add Core Subject"
                                            value={newSubjects[combo]?.core || ''}
                                            onChange={(e) => handleInputChange(combo, 'core', e.target.value)}
                                            className="necta-input h-8"
                                        />
                                        <Button size="sm" className="necta-button h-8" onClick={() => handleAddSubject(combo, 'core')}>Add</Button>
                                    </div>
                                </div>
                                <div className="p-4 border rounded-lg bg-background/30">
                                    <h4 className="font-semibold text-primary mb-2">Additional Subjects</h4>
                                     <div className="space-y-2 mb-4">
                                        {(comboData.nonCore || []).map(subjectName => (
                                            <div key={subjectName} className="flex items-center justify-between text-sm p-2 border rounded-md bg-white">
                                                <span className="font-medium">{subjectName}</span>
                                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleRemoveSubject(combo, subjectName, 'nonCore')}>
                                                    <Trash2 className="h-4 w-4 text-destructive/80"/>
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                     <div className="flex items-center space-x-2">
                                        <Input
                                            placeholder="Add Additional Subject (e.g. BAM)"
                                            value={newSubjects[combo]?.nonCore || ''}
                                            onChange={(e) => handleInputChange(combo, 'nonCore', e.target.value)}
                                            className="necta-input h-8"
                                        />
                                        <Button size="sm" className="necta-button h-8" onClick={() => handleAddSubject(combo, 'nonCore')}>Add</Button>
                                    </div>
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                )})}
            </Accordion>
        </div>
    );
};

interface ClassSettingsTabProps {
  settings: SchoolSettings;
  settingsRef: DatabaseReference | null;
  t: (key: string) => string;
  lang: 'sw' | 'en';
}

export function ClassSettingsTab({ settings, settingsRef, t, lang }: ClassSettingsTabProps) {
  const database = useDatabase();
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [examToOverride, setExamToOverride] = useState<string>('');
  
  const resultsQuery = useMemo(() => (settingsRef?.parent ? child(settingsRef.parent, 'results') : null), [settingsRef]);
  const { data: allResults } = useList<StudentResult>(resultsQuery);
  
  const examsWithResults = useMemo(() => {
    if (!allResults || !selectedClass) return [];
    const exams = new Set<string>();
    allResults.forEach(r => {
        if (r.class === selectedClass) {
            exams.add(r.examType);
        }
    });
    return Array.from(exams).sort();
  }, [allResults, selectedClass]);


  const classSpecificSettings = useMemo((): ClassSpecificSettings | undefined => {
    if (!selectedClass || !settings.classSettings) return undefined;
    return settings.classSettings[selectedClass];
  }, [selectedClass, settings.classSettings]);

  const handleListUpdate = (
    listName: 'subjects' | 'streams' | 'examTypes',
    items: any[]
  ) => {
    if (!settingsRef || !selectedClass) return;
    const schoolId = settingsRef.parent?.key;
    if (!schoolId) return;

    const updates: {[key: string]: any} = {};

    const privatePath = `schools/${schoolId}/settings/classSettings/${selectedClass}/${listName}`;
    updates[privatePath] = items;
    
    if (listName === 'subjects' || listName === 'streams') {
        const publicItems = listName === 'subjects' ? items.map(s => typeof s === 'string' ? s : s.name) : items;
        const publicPath = `public-school-info/${schoolId}/settings/classSettings/${selectedClass}/${listName}`;
        updates[publicPath] = publicItems;
    }
    
    update(ref(database), updates)
      .then(() => {
        toast({
          title: t('success'),
          description: t('listUpdatedSuccess').replace('{listName}', t(listName)).replace('{className}', selectedClass),
        });
      })
      .catch((error) => {
        toast({
          variant: 'destructive',
          title: t('error'),
          description: error.message,
        });
      });
  };

  const handleAddItem = async (listName: 'subjects' | 'streams' | 'examTypes', item: string) => {
    if (!settingsRef || !selectedClass) return;

    const currentItems = classSpecificSettings?.[listName] || settings[listName] || [];
    const currentItemNames = currentItems.map(i => typeof i === 'string' ? i : (i as Subject).name);

     if (currentItemNames.map(i => i.toLowerCase()).includes(item.toLowerCase())) {
        toast({ variant: 'destructive', title: t('duplicateItem'), description: t('duplicateItemDesc').replace('{item}', item) });
        return;
    }
    
    if (listName === 'subjects') {
        const subjectName = item.trim();
        const newSubjectObj = settings.educationLevel === 'A-LEVEL' ? { name: subjectName, papers: [] } : subjectName;
        handleListUpdate('subjects', [...currentItems, newSubjectObj]);
    } else {
        handleListUpdate(listName, [...currentItems, item]);
    }
  };

  const handleDeleteItem = (listName: 'subjects' | 'streams' | 'examTypes', itemToDelete: string) => {
     const currentItems = classSpecificSettings?.[listName] || settings[listName] || [];
     if (listName === 'subjects') {
        handleListUpdate(listName, currentItems.filter((item) => (typeof item === 'string' ? item : (item as Subject).name) !== itemToDelete));
     } else {
        handleListUpdate(listName, currentItems.filter((item) => item !== itemToDelete));
     }
  };

  const handleToggleExamVisibility = async (examType: string, isVisible: boolean) => {
      if (!settingsRef || !selectedClass) return;
      const schoolId = settingsRef.parent?.key;
      const currentHidden = classSpecificSettings?.hiddenExams || [];
      let newHidden: string[];
      if (isVisible) newHidden = currentHidden.filter(e => e !== examType);
      else newHidden = [...currentHidden, examType];

      const path = `schools/${schoolId}/settings/classSettings/${selectedClass}/hiddenExams`;
      try {
          await update(ref(database), { [path]: newHidden });
          toast({ title: isVisible ? 'Exam Enabled' : 'Exam Disabled' });
      } catch (e: any) {
          toast({ variant: 'destructive', title: 'Error', description: e.message });
      }
  };
  
  const handleGradingSchemeSave = (newScheme: Grade[]) => {
     if (!settingsRef || !selectedClass) return;
     const schoolId = settingsRef.parent?.key;
     const updatePath = `schools/${schoolId}/settings/classSettings/${selectedClass}/gradingScheme`;
     update(ref(database), { [updatePath]: newScheme })
       .then(() => {
         toast({ title: t('success'), description: t('gradingSchemeSuccess').replace('{className}', selectedClass) });
       })
       .catch((error) => {
         toast({ variant: 'destructive', title: 'Error', description: error.message });
       });
  };

  const handleExamGradingSchemeSave = (newScheme: Grade[]) => {
    if (!settingsRef || !selectedClass || !examToOverride) return;
    const schoolId = settingsRef.parent?.key;
    const updatePath = `schools/${schoolId}/settings/classSettings/${selectedClass}/examGradingSchemes/${examToOverride}`;
    update(ref(database), { [updatePath]: newScheme })
      .then(() => {
        toast({ title: t('success'), description: `Grading scheme for ${examToOverride} updated.` });
      })
      .catch((error) => {
        toast({ variant: 'destructive', title: 'Error', description: `Failed to update scheme: ${error.message}` });
      });
  };

  const handleExamDivisionSchemeSave = (newScheme: Division[]) => {
    if (!settingsRef || !selectedClass || !examToOverride) return;
    const schoolId = settingsRef.parent?.key;
    const updatePath = `schools/${schoolId}/settings/classSettings/${selectedClass}/examDivisionSchemes/${examToOverride}`;
    update(ref(database), { [updatePath]: newScheme })
      .then(() => {
        toast({ title: t('success'), description: `Division scheme for ${examToOverride} updated.` });
      })
      .catch((error) => {
        toast({ variant: 'destructive', title: 'Error', description: `Failed to update scheme: ${error.message}` });
      });
  };


  const handleDivisionSchemeSave = (newScheme: Division[]) => {
     if (!settingsRef || !selectedClass) return;
     const schoolId = settingsRef.parent?.key;
     const updatePath = `schools/${schoolId}/settings/classSettings/${selectedClass}/divisionScheme`;
     update(ref(database), { [updatePath]: newScheme })
       .then(() => {
         toast({ title: t('success'), description: t('divisionSchemeSuccess').replace('{className}', selectedClass) });
       })
       .catch((error) => {
         toast({ variant: 'destructive', title: 'Error', description: error.message });
       });
  };

  return (
    <div className="necta-results-container">
        <h2 className="necta-header text-base sm:text-xl">
            {t('configureClassSpecific')}
        </h2>
        <p className="text-center text-xs mt-2 mb-6">
            {t('configureClassSpecificDesc1')}
            <br />
            {t('configureClassSpecificDesc2')}
        </p>
        <div className="w-full max-sm mx-auto mb-8">
            <label className="block text-sm font-medium text-center mb-2">{t('selectClassToConfigure')}</label>
            <Select onValueChange={v => { setSelectedClass(v); setExamToOverride(''); }} value={selectedClass}>
              <SelectTrigger className="necta-input">
                <SelectValue placeholder={t('selectClassToConfigure')} />
              </SelectTrigger>
              <SelectContent>
                {settings.classes.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
        </div>

        {selectedClass && (
          <div className="space-y-4 pt-6 border-t border-[#90caf9]">
              <h2 className="text-xl font-bold text-center necta-header">{t('settingsFor').replace('{className}', selectedClass)}</h2>
                <Accordion type="single" collapsible className="w-full">
                  {settings.educationLevel === 'A-LEVEL' ? (
                      <AccordionItem value="item-combinations" className="border-b border-b-[#90caf9] rounded-none">
                         <AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">Manage A-Level Combinations & Subjects</AccordionTrigger>
                         <AccordionContent className="pt-2 pb-4">
                            <ALevelClassCombinationManager 
                              settings={settings}
                              classSpecificSettings={classSpecificSettings}
                              selectedClass={selectedClass}
                              settingsRef={settingsRef}
                              t={t}
                              lang={lang}
                            />
                         </AccordionContent>
                      </AccordionItem>
                  ) : (
                    <>
                      <AccordionItem value="item-1" className="border-b border-b-[#90caf9] rounded-none">
                          <AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">{t('manageSubjects')}</AccordionTrigger>
                          <AccordionContent className="pt-2 pb-4">
                              <SettingsListCard
                                  description={t('manageSubjectsDesc').replace('{className}', selectedClass)}
                                  items={(classSpecificSettings?.subjects || settings.subjects || []).map(s => typeof s === 'string' ? s : s.name)}
                                  onAddItem={(item) => handleAddItem('subjects', item)}
                                  onDeleteItem={(item) => handleDeleteItem('subjects', item)}
                                  inputPlaceholder={t('subjectsPlaceholder')}
                                  itemTypeName={t('subjects')}
                                  t={t}
                                  lang={lang}
                              />
                          </AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="item-2" className="border-b border-b-[#90caf9] rounded-none">
                          <AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">{t('manageStreams')}</AccordionTrigger>
                          <AccordionContent className="pt-2 pb-4">
                              <SettingsListCard
                                  description={t('manageStreamsDesc').replace('{className}', selectedClass)}
                                  items={classSpecificSettings?.streams || settings.streams}
                                  onAddItem={(item) => handleAddItem('streams', item)}
                                  onDeleteItem={(item) => handleDeleteItem('streams', item)}
                                  inputPlaceholder={t('streamsPlaceholder')}
                                  itemTypeName={t('streams')}
                                  t={t}
                                  lang={lang}
                              />
                          </AccordionContent>
                      </AccordionItem>
                    </>
                  )}
                    <AccordionItem value="item-3" className="border-b border-b-[#90caf9] rounded-none">
                        <AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">{t('manageExamTypes')}</AccordionTrigger>
                        <AccordionContent className="pt-2 pb-4">
                            <SettingsListCard
                                description={t('manageExamTypesDesc').replace('{className}', selectedClass)}
                                items={classSpecificSettings?.examTypes || settings.examTypes}
                                hiddenItems={classSpecificSettings?.hiddenExams || []}
                                onAddItem={(item) => handleAddItem('examTypes', item)}
                                onDeleteItem={(item) => handleDeleteItem('examTypes', item)}
                                onToggleVisibility={handleToggleExamVisibility}
                                inputPlaceholder={t('examTypesPlaceholder')}
                                itemTypeName={t('examTypes')}
                                t={t}
                                lang={lang}
                            />
                        </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="item-4" className="border-b border-b-[#90caf9] rounded-none">
                        <AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">{t('manageGradingScheme')}</AccordionTrigger>
                        <AccordionContent className="pt-2 pb-4">
                             <EditableGradingScheme
                                key={selectedClass}
                                gradingScheme={classSpecificSettings?.gradingScheme || settings.gradingScheme}
                                educationLevel={settings.educationLevel}
                                onSave={handleGradingSchemeSave}
                                t={t}
                                lang={lang}
                            />
                        </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="item-exam-override" className="border-b border-b-[#90caf9] rounded-none">
                         <AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">Override Grading by Exam</AccordionTrigger>
                         <AccordionContent className="pt-2 pb-4">
                             <p className="text-center text-xs mb-4">You can set a unique grading scheme for a specific exam in this class. This will override the class and general schemes.</p>
                              <div className="w-full max-sm mx-auto mb-6">
                                <label className="block text-sm font-medium text-center mb-2">Select Exam to Override</label>
                                <Select onValueChange={setExamToOverride} value={examToOverride}>
                                  <SelectTrigger className="necta-input">
                                    <SelectValue placeholder="Select an exam with results..." />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {examsWithResults.length > 0 ? examsWithResults.map((exam) => (
                                      <SelectItem key={exam} value={exam}>
                                        {exam}
                                      </SelectItem>
                                    )) : <div className="p-2 text-center text-sm text-muted-foreground">No exams with results found for {selectedClass}.</div>}
                                  </SelectContent>
                                </Select>
                            </div>
                            {examToOverride && (
                              <>
                                <div className="mt-4 pt-4 border-t">
                                    <h4 className="font-bold text-center mb-4">Grading Scheme for {examToOverride}</h4>
                                     <EditableGradingScheme
                                        key={`${selectedClass}-${examToOverride}`}
                                        gradingScheme={classSpecificSettings?.examGradingSchemes?.[examToOverride] || classSpecificSettings?.gradingScheme || settings.gradingScheme}
                                        educationLevel={settings.educationLevel}
                                        onSave={handleExamGradingSchemeSave}
                                        t={t}
                                        lang={lang}
                                    />
                                </div>
                                {settings.educationLevel !== 'Primary' && (
                                    <div className="mt-6 pt-6 border-t">
                                        <h4 className="font-bold text-center mb-4">Division Scheme for {examToOverride}</h4>
                                        <EditableDivisionScheme
                                            key={`${selectedClass}-${examToOverride}-divisions`}
                                            divisionScheme={classSpecificSettings?.examDivisionSchemes?.[examToOverride] || classSpecificSettings?.divisionScheme || settings.divisionScheme}
                                            educationLevel={settings.educationLevel}
                                            onSave={handleExamDivisionSchemeSave}
                                            t={t}
                                            lang={lang}
                                        />
                                    </div>
                                )}
                              </>
                            )}
                         </AccordionContent>
                    </AccordionItem>
                    {settings.educationLevel !== 'Primary' && (
                        <AccordionItem value="item-5" className="border-b-0">
                            <AccordionTrigger className="necta-header !text-left !text-lg !font-bold !p-0 !py-4 hover:no-underline">{t('manageDivisionScheme')}</AccordionTrigger>
                            <AccordionContent className="pt-2 pb-4">
                                <EditableDivisionScheme
                                    key={`${selectedClass}-divisions`}
                                    divisionScheme={classSpecificSettings?.divisionScheme || settings.divisionScheme}
                                    educationLevel={settings.educationLevel}
                                    onSave={handleDivisionSchemeSave}
                                    t={t}
                                    lang={lang}
                                />
                            </AccordionContent>
                        </AccordionItem>
                    )}
                </Accordion>
          </div>
        )}
    </div>
  );
}
