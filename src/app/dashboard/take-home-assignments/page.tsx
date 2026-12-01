'use client';

import { useState, useMemo, useRef } from 'react';
import { useDatabase, useObject, useList, useUserProfile } from '@/firebase';
import { ref, push, remove, child } from 'firebase/database';
import {
  BookOpen,
  Send,
  Trash2,
  Loader2,
  Plus,
  Link as LinkIcon,
  History,
  Info,
  ExternalLink,
  ShieldCheck,
  ImageIcon,
  X,
  Maximize2,
  Download,
  LayoutGrid,
  ArrowLeft,
  BookMarked,
  Users,
  Check,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Logo } from '@/components/logo';
import Image from 'next/image';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Student } from '@/lib/types';
import { isStudentRegisteredForSubject } from '@/lib/student-history';

type Assignment = {
  id: string;
  title: string;
  description: string;
  link?: string;
  imageUrl?: string;
  timestamp: number;
  sender: string;
  subjectName: string;
  className: string;
  targetScope?: 'subject_registered' | 'specific_students';
  targetStudentIds?: Record<string, boolean>;
  recipientCount?: number;
};

export default function TakeHomeAssignmentsPage() {
  const { profile, loading: profileLoading } = useUserProfile();
  const database = useDatabase();

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [link, setLink] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [showRecipients, setShowRecipients] = useState(false);
  const [excludedStudentIds, setExcludedStudentIds] = useState<Record<string, boolean>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);

  const settingsRef = useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null),
    [database, profile]
  );
  const { data: settings, loading: settingsLoading } = useObject<any>(settingsRef);

  const studentsQuery = useMemo(
    () => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/students`) : null),
    [database, profile?.schoolId]
  );
  const { data: allStudents } = useList<Student>(studentsQuery);

  const assignmentsRef = useMemo(() => {
    if (!database || !profile?.schoolId || !selectedClass || !selectedSubject) return null;
    const subSlug = selectedSubject.replace(/[.#$\[\]/]/g, '_');
    return ref(database, `schools/${profile.schoolId}/assignments/${selectedClass}/${subSlug}`);
  }, [database, profile?.schoolId, selectedClass, selectedSubject]);

  const { data: assignments, loading: assignmentsLoading } = useList<Assignment>(assignmentsRef);

  const availableClasses = useMemo(() => {
    if (!settings) return [];
    const teacherAssignments = profile?.role === 'teacher' ? profile.assignments : null;
    if (teacherAssignments) return Object.keys(teacherAssignments).sort();
    return settings?.classes || [];
  }, [settings, profile]);

  const availableSubjects = useMemo(() => {
    if (!settings || !selectedClass) return [];
    const classSpecific = settings.classSettings?.[selectedClass];
    let subjects = (classSpecific?.subjects || settings.subjects || []).map((s: any) =>
      typeof s === 'string' ? s : s.name
    );

    if (profile?.role === 'teacher' && profile.assignments?.[selectedClass]) {
      const allowed = new Set<string>();
      Object.values(profile.assignments[selectedClass]).forEach((subs: any) =>
        subs.forEach((s: string) => allowed.add(s))
      );
      subjects = subjects.filter((s: string) => allowed.has(s));
    }
    return subjects.sort((a: string, b: string) => a.localeCompare(b));
  }, [settings, selectedClass, profile]);

  // Students currently in selectedClass who are ACTUALLY registered for selectedSubject
  const registeredSubjectStudents = useMemo(() => {
    if (!allStudents || !selectedClass || !selectedSubject) return [];
    const activeYearsList = (settings?.activeYears || settings?.years || []).map(Number);
    const latestYear = activeYearsList.length > 0 ? Math.max(...activeYearsList) : null;

    return allStudents
      .filter((s) => {
        if (s.class !== selectedClass) return false;
        if (latestYear && s.year && s.year !== latestYear) {
          // Allow matching latest active year students, or any active year in activeYears
          if (!activeYearsList.includes(s.year)) return false;
        }
        return isStudentRegisteredForSubject(s, selectedSubject, settings);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [allStudents, selectedClass, selectedSubject, settings]);

  const selectedTargetStudents = useMemo(
    () => registeredSubjectStudents.filter((s) => !excludedStudentIds[s.id]),
    [registeredSubjectStudents, excludedStudentIds]
  );

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'malosha');

    try {
      const response = await fetch(`https://api.cloudinary.com/v1_1/axnd2qj1/image/upload`, {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      setImageUrl(data.secure_url);
      toast({ title: 'Picha Imepakiwa!', variant: 'success' });
    } catch {
      toast({ variant: 'destructive', title: 'Hitilafu ya kupakia picha.' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSend = async () => {
    if (!title.trim() || !description.trim() || !assignmentsRef || !profile) return;
    if (registeredSubjectStudents.length > 0 && selectedTargetStudents.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Chagua Wanafunzi',
        description: `Hakuna mwanafunzi aliyechaguliwa kupokea kazi hii ya ${selectedSubject}.`,
      });
      return;
    }

    setIsSaving(true);
    try {
      const hasCustomExclusions = Object.values(excludedStudentIds).some(Boolean);
      const targetStudentIds: Record<string, boolean> = {};
      selectedTargetStudents.forEach((s) => {
        targetStudentIds[s.id] = true;
      });

      const newAssignment: any = {
        title: title.trim(),
        description: description.trim(),
        timestamp: Date.now(),
        sender: profile.name,
        subjectName: selectedSubject,
        className: selectedClass,
        targetScope: hasCustomExclusions ? 'specific_students' : 'subject_registered',
        targetStudentIds,
        recipientCount: selectedTargetStudents.length,
      };

      if (link.trim()) newAssignment.link = link.trim();
      if (imageUrl) newAssignment.imageUrl = imageUrl;

      await push(assignmentsRef, newAssignment);

      setTitle('');
      setDescription('');
      setLink('');
      setImageUrl(null);
      setExcludedStudentIds({});
      toast({
        title: 'Ujumbe/Assignment Imetumwa!',
        description: `Imetumwa kwa wanafunzi ${selectedTargetStudents.length} waliosajiliwa kusoma ${selectedSubject} pekee.`,
        variant: 'success',
      });
    } catch {
      toast({ variant: 'destructive', title: 'Hitilafu', description: 'Imeshindikana kutuma.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!assignmentsRef) return;
    try {
      await remove(child(assignmentsRef, id));
      toast({ title: 'Imefutwa' });
    } catch {
      toast({ variant: 'destructive', title: 'Hitilafu' });
    }
  };

  if (profileLoading || settingsLoading) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <Logo showText={false} className="animate-pulse" />
      </main>
    );
  }

  return (
    <main
      className="flex flex-1 flex-col gap-6 p-4 md:gap-8 md:p-8"
      style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}
    >
      <div className="w-full max-w-7xl mx-auto space-y-8 pb-20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-xl shadow-indigo-200">
              <BookOpen className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-slate-900 uppercase">
                Take Home Assignments
              </h1>
              <p className="text-muted-foreground text-sm font-medium">
                Tuma notes na kazi za nyumbani kwa wanafunzi waliosajiliwa kwenye somo husika pekee.
              </p>
            </div>
          </div>
          {selectedSubject && (
            <Button
              variant="outline"
              className="bg-yellow-400 hover:bg-yellow-500 text-black border-yellow-600 font-bold h-11 px-6 rounded-full shadow-lg transition-all"
              onClick={() => {
                setSelectedSubject('');
                setExcludedStudentIds({});
              }}
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Badili Somo
            </Button>
          )}
        </div>

        {/* Class Selection */}
        <Card className="necta-results-container p-6 bg-white shadow-xl rounded-2xl border border-primary/10 no-print">
          <div className="max-w-md mx-auto">
            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 mb-1.5 block">
              1. Chagua Darasa
            </Label>
            <Select
              value={selectedClass}
              onValueChange={(v) => {
                setSelectedClass(v);
                setSelectedSubject('');
                setExcludedStudentIds({});
              }}
            >
              <SelectTrigger className="necta-input h-11 shadow-inner bg-slate-50/50">
                <SelectValue placeholder="Chagua Darasa" />
              </SelectTrigger>
              <SelectContent>
                {availableClasses.map((c: string) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Subject Selection Grid */}
        {selectedClass && !selectedSubject && (
          <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-500 no-print">
            <div className="flex items-center gap-3 border-b-2 border-primary/20 pb-2">
              <LayoutGrid className="h-6 w-6 text-primary" />
              <h3 className="font-black uppercase tracking-tight text-slate-800">
                2. Gusa Somo Husika Kuanza
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {availableSubjects.map((sName: string) => (
                <Card
                  key={sName}
                  className="p-6 cursor-pointer bg-white hover:bg-primary/5 hover:border-primary/40 transition-all border-2 border-primary/10 flex flex-col items-center justify-center text-center gap-3 shadow-md group rounded-2xl"
                  onClick={() => {
                    setSelectedSubject(sName);
                    setExcludedStudentIds({});
                  }}
                >
                  <div className="p-3 bg-primary/5 rounded-xl group-hover:scale-110 transition-transform">
                    <BookMarked className="h-8 w-8 text-primary/60" />
                  </div>
                  <span className="font-black text-xs uppercase text-slate-700 tracking-tighter leading-tight">
                    {sName}
                  </span>
                </Card>
              ))}
            </div>
          </div>
        )}

        {selectedClass && selectedSubject ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in zoom-in-95 duration-500">
            {/* Assignment Form */}
            <div className="lg:col-span-1 space-y-6 no-print">
              <Card className="border-2 border-indigo-600 bg-white shadow-xl rounded-2xl overflow-hidden">
                <CardHeader className="bg-indigo-600 text-white p-5">
                  <CardTitle className="text-base font-black uppercase flex items-center gap-2">
                    <Send className="h-5 w-5" /> Tuma Mpya kwa {selectedSubject}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 space-y-4">
                  {/* Registered Subject Recipients Box */}
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
                        <Users className="h-4 w-4 text-indigo-700 shrink-0" />
                        <span>
                          Walengwa ({selectedSubject}):{' '}
                          <strong className="font-mono">
                            {selectedTargetStudents.length}/{registeredSubjectStudents.length}
                          </strong>
                        </span>
                      </div>
                      {registeredSubjectStudents.length > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowRecipients(!showRecipients)}
                          className="h-7 px-2.5 text-[11px] font-bold bg-white"
                        >
                          {showRecipients ? 'Ficha Majina' : 'Chagua / Kagua'}
                        </Button>
                      )}
                    </div>
                    <p className="text-[11px] text-indigo-900/80 leading-snug">
                      Kazi hii itakwenda kwenye akaunti za wanafunzi waliosajiliwa kusoma{' '}
                      <strong>{selectedSubject}</strong> katika darasa la{' '}
                      <strong>{selectedClass}</strong> pekee.
                    </p>

                    {showRecipients && registeredSubjectStudents.length > 0 && (
                      <div className="max-h-48 overflow-y-auto border border-indigo-200 rounded-lg bg-white divide-y divide-slate-100">
                        {registeredSubjectStudents.map((st) => {
                          const checked = !excludedStudentIds[st.id];
                          return (
                            <label
                              key={st.id}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs cursor-pointer hover:bg-slate-50"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={(v) =>
                                    setExcludedStudentIds((prev) => ({
                                      ...prev,
                                      [st.id]: !v,
                                    }))
                                  }
                                />
                                <span className="font-semibold text-slate-800 uppercase truncate">
                                  {st.name}
                                </span>
                              </span>
                              <span className="text-[10px] font-mono text-slate-500 shrink-0">
                                {st.stream || ''}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-indigo-600 tracking-widest">
                      Kichwa cha Kazi / Notes
                    </Label>
                    <Input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="mf. Notes za Fasihi - Kiswahili"
                      className="necta-input h-11 font-bold"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-indigo-600 tracking-widest">
                      Maelekezo / Ujumbe
                    </Label>
                    <Textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Andika maelezo ya kazi hapa..."
                      className="necta-input min-h-[140px] rounded-xl text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-indigo-600 tracking-widest flex items-center gap-2">
                        <LinkIcon className="h-3 w-3" /> External Link (Hiari)
                      </Label>
                      <Input
                        value={link}
                        onChange={(e) => setLink(e.target.value)}
                        placeholder="https://drive.google.com/..."
                        className="necta-input h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-indigo-600 tracking-widest flex items-center gap-2">
                        <ImageIcon className="h-3 w-3" /> Pakia Picha ya Kazi (Hiari)
                      </Label>
                      <div className="flex flex-col gap-3">
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleImageUpload}
                          accept="image/*"
                          className="hidden"
                        />
                        {imageUrl ? (
                          <div className="relative w-full aspect-video rounded-xl overflow-hidden border-2 border-primary shadow-lg bg-black">
                            <img src={imageUrl} alt="Preview" className="w-full h-full object-contain" />
                            <button
                              type="button"
                              onClick={() => setImageUrl(null)}
                              className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 shadow-lg hover:bg-red-700 transition-colors"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploading}
                            className="w-full h-24 border-dashed border-indigo-200 bg-indigo-50/30 flex flex-col items-center justify-center gap-2 hover:bg-indigo-50 hover:border-indigo-400 transition-all rounded-xl"
                          >
                            {isUploading ? (
                              <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                            ) : (
                              <ImageIcon className="h-6 w-6 text-indigo-400" />
                            )}
                            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">
                              Piga Picha au Chagua
                            </span>
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="p-5 bg-muted/5 border-t">
                  <Button
                    onClick={handleSend}
                    disabled={isSaving || isUploading || !title.trim() || !description.trim()}
                    className="w-full h-12 rounded-xl necta-button font-black uppercase shadow-lg shadow-primary/20"
                  >
                    {isSaving ? (
                      <Loader2 className="animate-spin h-5 w-5 mr-2" />
                    ) : (
                      <Plus className="mr-2 h-5 w-5" />
                    )}
                    TUMA KWA WALIOSAJILIWA ({selectedTargetStudents.length})
                  </Button>
                </CardFooter>
              </Card>

              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex gap-3">
                <ShieldCheck className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
                <p className="text-xs font-semibold text-blue-900 leading-relaxed">
                  Wanafunzi ambao hawajasajiliwa kwenye somo la {selectedSubject} (Panga Masomo / Combination) hawataona kazi hii kabisa kwenye akaunti zao.
                </p>
              </div>
            </div>

            {/* Sent History */}
            <div className="lg:col-span-2 space-y-5">
              <div className="flex items-center justify-between border-b pb-2 no-print">
                <h3 className="font-black uppercase tracking-widest text-slate-800 flex items-center gap-2">
                  <History className="h-5 w-5 text-indigo-600" /> Kumbukumbu za {selectedSubject}
                </h3>
                <Badge className="bg-indigo-600 px-3 h-6 font-black">
                  {assignments?.length || 0} ITEMS
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {assignmentsLoading ? (
                  <div className="py-20 flex justify-center">
                    <Loader2 className="animate-spin h-10 w-10 text-primary opacity-20" />
                  </div>
                ) : assignments && assignments.length > 0 ? (
                  [...assignments]
                    .sort((a, b) => b.timestamp - a.timestamp)
                    .map((item) => (
                      <Card
                        key={item.id}
                        className="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-all"
                      >
                        <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                          <div className="flex-1 space-y-3 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span className="font-bold text-indigo-700 inline-flex items-center gap-1">
                                <Check className="h-3.5 w-3.5" /> {item.subjectName}
                              </span>
                              <span>·</span>
                              <span className="font-mono text-[11px]">
                                {format(new Date(item.timestamp), 'dd MMM yyyy, HH:mm')}
                              </span>
                              {typeof item.recipientCount === 'number' && (
                                <>
                                  <span>·</span>
                                  <span className="font-semibold text-emerald-700">
                                    Walengwa {item.recipientCount}
                                  </span>
                                </>
                              )}
                            </div>
                            <h4 className="text-base font-black uppercase text-slate-900 tracking-tight leading-tight">
                              {item.title}
                            </h4>
                            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap italic">
                              "{item.description}"
                            </p>

                            <div className="flex flex-wrap gap-2 pt-1 no-print">
                              {item.link && (
                                <Button
                                  asChild
                                  variant="outline"
                                  size="sm"
                                  className="rounded-full h-8 px-4 font-bold text-[10px] uppercase border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                                >
                                  <a href={item.link} target="_blank" rel="noopener noreferrer">
                                    <ExternalLink className="mr-2 h-3.5 w-3.5" /> FUNGUA LINK
                                  </a>
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 px-4 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full font-black text-[10px] uppercase transition-colors"
                                onClick={() => handleDelete(item.id)}
                              >
                                <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Futa
                              </Button>
                            </div>
                          </div>

                          {item.imageUrl && (
                            <div
                              className="w-full md:w-44 shrink-0 relative group/img overflow-hidden rounded-xl border border-slate-200 bg-slate-50 cursor-zoom-in"
                              onClick={() => setZoomedImage(item.imageUrl!)}
                            >
                              <img
                                src={item.imageUrl}
                                alt="Task"
                                className="w-full h-32 object-cover transition-transform group-hover/img:scale-105"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity">
                                <Maximize2 className="text-white h-6 w-6" />
                              </div>
                            </div>
                          )}
                        </div>
                      </Card>
                    ))
                ) : (
                  <div className="py-28 flex flex-col items-center justify-center opacity-40 border-2 border-dashed rounded-2xl bg-white text-center px-6">
                    <History className="h-12 w-12 mb-3 text-slate-400" />
                    <p className="font-bold uppercase tracking-wider text-sm">
                      Bado hujatuma kazi yoyote kwa somo hili.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          !selectedClass && (
            <div className="py-32 flex flex-col items-center justify-center opacity-40 border-2 border-dashed rounded-2xl bg-white text-center px-6">
              <Info className="h-12 w-12 mb-3 text-primary" />
              <p className="font-bold uppercase tracking-wider text-base">
                Chagua Darasa kuanza kutuma notes na kazi.
              </p>
            </div>
          )
        )}
      </div>

      {/* Image Zoom Dialog */}
      <Dialog open={!!zoomedImage} onOpenChange={(open) => !open && setZoomedImage(null)}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/95 border-none">
          <DialogHeader className="p-4 absolute top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/50 to-transparent">
            <DialogTitle className="text-white flex justify-between items-center pr-8">
              <span className="font-black uppercase tracking-widest text-xs">Kagua Picha ya Kazi</span>
              <div className="flex items-center gap-2">
                <a
                  href={zoomedImage || '#'}
                  download="MRS_Assignment.png"
                  className="flex items-center gap-2 text-xs bg-primary px-4 py-2 rounded-full text-white hover:bg-primary/90 transition-colors shadow-lg"
                  onClick={(e) => !zoomedImage && e.preventDefault()}
                >
                  <Download className="h-3.5 w-3.5" /> Pakua Sasa
                </a>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-white rounded-full hover:bg-white/20"
                  onClick={() => setZoomedImage(null)}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </DialogTitle>
          </DialogHeader>
          <div
            className="relative w-full h-[85vh] flex items-center justify-center p-4 pt-20"
            onClick={() => setZoomedImage(null)}
          >
            {zoomedImage && (
              <Image
                src={zoomedImage}
                alt="Zoomed Task"
                fill
                className="object-contain cursor-zoom-out"
                crossOrigin="anonymous"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
