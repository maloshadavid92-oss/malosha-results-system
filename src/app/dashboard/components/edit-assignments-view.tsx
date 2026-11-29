'use client';

import { useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useDatabase, useList } from '@/firebase';
import { ref, update } from 'firebase/database';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Save, ArrowLeft, BookCheck, AlertCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import type { TeacherProfile, SchoolSettings } from '@/lib/types';
import { rebuildOccupiedSlots } from '../manage-teachers/page';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface EditAssignmentsViewProps {
  onClose: () => void;
  profile: TeacherProfile;
  settings: SchoolSettings;
  t: (key: string) => string;
}

export function EditAssignmentsView({ onClose, profile, settings, t }: EditAssignmentsViewProps) {
  const database = useDatabase();
  const [isSaving, setIsSaving] = useState(false);

  const isALevel = settings.educationLevel === 'A-LEVEL';

  const teachersRef = useMemo(() => (database ? ref(database, 'teachers') : null), [database]);
  const { data: allTeachers, loading: teachersLoading } = useList<TeacherProfile>(teachersRef);

  const { control, handleSubmit } = useForm<{ assignments: TeacherProfile['assignments'] }>({
    defaultValues: {
      assignments: profile?.assignments ? JSON.parse(JSON.stringify(profile.assignments)) : {},
    }
  });

  const occupiedSlots = useMemo(() => {
    const slots = new Map<string, string>();
    if (!allTeachers) return slots;
    const sanitizeKey = (key: string) => key.replace(/[.#$[\]/]/g, '_');

    allTeachers.forEach(teacher => {
        if (teacher.id === profile.id || (teacher as any).isPreRegistered || teacher.schoolId !== profile.schoolId || teacher.status !== 'active') return;
        if (teacher.assignments) {
            Object.entries(teacher.assignments).forEach(([className, streams]) => {
                Object.entries(streams).forEach(([streamName, subjects]) => {
                    if (Array.isArray(subjects)) {
                        subjects.forEach(subject => {
                            const rawKey = `${className}|${streamName}|${subject}`;
                            const key = sanitizeKey(rawKey);
                            slots.set(key, teacher.name);
                        });
                    }
                });
            });
        }
    });
    return slots;
  }, [allTeachers, profile.id, profile.schoolId]);

  const onSubmit = async (data: { assignments: TeacherProfile['assignments'] }) => {
    if (!database || !profile?.id || !allTeachers) return;
    setIsSaving(true);

    const cleanedAssignments: TeacherProfile['assignments'] = {};
    if (data.assignments) {
        for (const className in data.assignments) {
            const classAssignments = data.assignments[className];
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

    try {
      // 1. Update teacher's own node
      await update(ref(database, `teachers/${profile.id}`), { assignments: cleanedAssignments });
      
      // 2. Rebuild and update school's occupied slots
      const updatedTeachers = allTeachers.map(t => t.id === profile.id ? { ...t, assignments: cleanedAssignments } : t);
      const slots = rebuildOccupiedSlots(updatedTeachers, profile.schoolId);
      
      await update(ref(database, `schools/${profile.schoolId}/details`), { occupiedSlots: slots });
      
      toast({ title: t('success'), description: t('assignmentsUpdatedDesc'), variant: 'success' });
      onClose();
    } catch (error: any) { 
        console.error("Save Error:", error);
        toast({ 
            variant: 'destructive', 
            title: t('error'), 
            description: error.message 
        }); 
    } finally { setIsSaving(false); }
  };

  return (
    <div className="w-full max-w-5xl mx-auto animate-in fade-in slide-in-from-right-4 duration-500 pb-20">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 border-b pb-4">
        <div className="flex items-center gap-3"><Button variant="outline" size="icon" onClick={onClose} className="rounded-full h-10 w-10 shadow-md"><ArrowLeft className="h-5 w-5" /></Button><div><h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground flex items-center gap-2"><BookCheck className="h-7 w-7 text-primary" />{t('editAssignments')}</h1><p className="text-sm text-muted-foreground">{t('assignmentsDescription')}</p></div></div>
        <Button onClick={handleSubmit(onSubmit)} disabled={isSaving} className="necta-button w-full sm:w-auto h-11 px-8 shadow-lg text-lg">{isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}{t('saveChanges')}</Button>
      </div>

      <div className="space-y-6">
        <Accordion type="multiple" className="w-full space-y-4">
            {(settings.classes || []).map((className) => {
                const classSpecificSettings = settings.classSettings?.[className];
                const isALevel = settings.educationLevel === 'A-LEVEL';
                const combinationSubjects = classSpecificSettings?.combinationSubjects || settings.combinationSubjects || {};
                let definedStreams: string[] = isALevel ? (classSpecificSettings?.combinations ?? settings.combinations ?? []) : (classSpecificSettings?.streams ?? settings.streams ?? []);
                const streams = Array.from(new Set(['_general', ...definedStreams]));

                return (
                    <AccordionItem key={className} value={className} className="border-none">
                        <AccordionTrigger className="necta-results-container !p-4 border-2 border-primary/10 rounded-xl hover:bg-primary/5 hover:no-underline text-foreground font-black text-xl mb-2">{className}</AccordionTrigger>
                        <AccordionContent className="pt-2 px-1">
                            <div className="grid grid-cols-1 gap-6">
                                {streams.map(stream => {
                                    const streamKey = stream;
                                    const streamLabel = stream === '_general' ? t('noStreamLabel') : `${isALevel ? '' : t('streamLabel').replace('{stream}', '')} ${stream}`;
                                    
                                    let subjectsToDisplay: string[] = [];
                                    if (isALevel && stream !== '_general') {
                                        const comboData = combinationSubjects[stream];
                                        if (comboData) subjectsToDisplay = [...(comboData.core || []), ...(comboData.nonCore || [])];
                                        else subjectsToDisplay = (classSpecificSettings?.subjects ?? settings.subjects || []).map(s => typeof s === 'string' ? s : s.name);
                                    } else subjectsToDisplay = (classSpecificSettings?.subjects ?? settings.subjects || []).map(s => typeof s === 'string' ? s : s.name);

                                    return (
                                        <div key={streamKey} className="p-6 border-2 rounded-2xl bg-white shadow-sm border-primary/5">
                                            <div className="flex items-center justify-between mb-4 border-b pb-3"><h4 className="font-black text-lg text-primary uppercase">{streamLabel}</h4><Badge variant="outline" className="text-xs bg-muted/50 px-3 py-1 font-black">{subjectsToDisplay.length} MASOMO</Badge></div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                                                {subjectsToDisplay.map(subjectName => {
                                                    const sanitizeKey = (key: string) => key.replace(/[.#$[\]/]/g, '_');
                                                    const slotKey = sanitizeKey(`${className}|${streamKey}|${subjectName}`);
                                                    const occupyingTeacher = occupiedSlots.get(slotKey);
                                                    return (
                                                        <div key={subjectName} className={cn("flex items-start space-x-3 p-3 rounded-lg border transition-all duration-200", occupyingTeacher ? "bg-muted/30 border-muted opacity-80" : "hover:border-primary/30 hover:bg-primary/5 border-transparent bg-white shadow-sm")}>
                                                            <Controller
                                                                name={`assignments.${className}.${streamKey}`}
                                                                control={control}
                                                                render={({ field }) => (
                                                                    <Checkbox
                                                                        id={`${className}-${streamKey}-${subjectName}-edit`}
                                                                        className="mt-1 h-5 w-5"
                                                                        disabled={!!occupyingTeacher}
                                                                        checked={field.value?.includes(subjectName)}
                                                                        onCheckedChange={(checked) => {
                                                                            const currentSubjects = field.value || [];
                                                                            const newSubjects = checked ? [...currentSubjects, subjectName] : currentSubjects.filter(s => s !== subjectName);
                                                                            field.onChange(newSubjects);
                                                                        }}
                                                                    />
                                                                )}
                                                            />
                                                            <div className="grid gap-1 leading-tight"><label htmlFor={`${className}-${streamKey}-${subjectName}-edit`} className={cn("text-xs font-black uppercase cursor-pointer select-none", occupyingTeacher ? "text-muted-foreground" : "text-foreground")}>{subjectName}</label>{occupyingTeacher && (<span className="text-[9px] text-destructive font-black uppercase tracking-tighter">{t('alreadyOccupied')}: {occupyingTeacher}</span>)}</div>
                                                        </div>
                                                    )
                                                })}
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
    </div>
  );
}
