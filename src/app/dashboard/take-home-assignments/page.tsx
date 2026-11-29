'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useDatabase, useObject, useList, useUserProfile } from '@/firebase';
import { ref, push, update, remove, serverTimestamp, child } from 'firebase/database';
import { 
  BookOpen, 
  Send, 
  Trash2, 
  Loader2, 
  Plus, 
  FileText, 
  Link as LinkIcon, 
  History,
  GraduationCap,
  MessageSquare,
  Info,
  Calendar,
  User,
  ExternalLink,
  ShieldCheck,
  ImageIcon,
  X,
  Maximize2,
  Download,
  LayoutGrid,
  ArrowLeft,
  BookMarked
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
import { cn } from '@/lib/utils';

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
    
    const fileInputRef = useRef<HTMLInputElement>(null);

    const settingsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/settings`) : null), [database, profile]);
    const { data: settings, loading: settingsLoading } = useObject<any>(settingsRef);

    const assignmentsRef = useMemo(() => {
        if (!database || !profile?.schoolId || !selectedClass || !selectedSubject) return null;
        const subSlug = selectedSubject.replace(/[.#$\[\]/]/g, '_');
        return ref(database, `schools/${profile.schoolId}/assignments/${selectedClass}/${subSlug}`);
    }, [database, profile?.schoolId, selectedClass, selectedSubject]);

    const { data: assignments, loading: assignmentsLoading } = useList<Assignment>(assignmentsRef);

    const availableClasses = useMemo(() => {
        if (!settings) return [];
        let classes: string[] = [];
        const teacherAssignments = profile?.role === 'teacher' ? profile.assignments : null;
        if (teacherAssignments) classes = Object.keys(teacherAssignments).sort();
        else classes = settings?.classes || [];
        return classes;
    }, [settings, profile]);

    const availableSubjects = useMemo(() => {
        if (!settings || !selectedClass) return [];
        const classSpecific = settings.classSettings?.[selectedClass];
        let subjects = (classSpecific?.subjects || settings.subjects || []).map((s: any) => typeof s === 'string' ? s : s.name);
        
        if (profile?.role === 'teacher' && profile.assignments?.[selectedClass]) {
            const allowed = new Set<string>();
            Object.values(profile.assignments[selectedClass]).forEach((subs: any) => subs.forEach((s: string) => allowed.add(s)));
            subjects = subjects.filter((s: string) => allowed.has(s));
        }
        return subjects.sort((a: string, b: string) => a.localeCompare(b));
    }, [settings, selectedClass, profile]);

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
        } catch (error) {
            toast({ variant: 'destructive', title: 'Hitilafu ya kupakia picha.' });
        } finally {
            setIsUploading(false);
        }
    };

    const handleSend = async () => {
        if (!title.trim() || !description.trim() || !assignmentsRef || !profile) return;
        setIsSaving(true);
        try {
            const newAssignment: any = {
                title: title.trim(),
                description: description.trim(),
                timestamp: Date.now(),
                sender: profile.name,
                subjectName: selectedSubject,
                className: selectedClass,
            };

            if (link.trim()) newAssignment.link = link.trim();
            if (imageUrl) newAssignment.imageUrl = imageUrl;

            await push(assignmentsRef, newAssignment);
            
            setTitle('');
            setDescription('');
            setLink('');
            setImageUrl(null);
            toast({ title: 'Ujumbe/Assignment Imetumwa!', variant: 'success' });
        } catch (e) {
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
        } catch (e) {
            toast({ variant: 'destructive', title: 'Hitilafu' });
        }
    };

    if (profileLoading || settingsLoading) return <main className="flex flex-1 items-center justify-center"><Logo showText={false} className="animate-pulse" /></main>;

    return (
        <main className="flex flex-1 flex-col gap-6 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
            <div className="w-full max-w-7xl mx-auto space-y-8 pb-20">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-xl shadow-indigo-200">
                            <BookOpen className="h-8 w-8" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-slate-900 uppercase">Take Home Assignments</h1>
                            <p className="text-muted-foreground text-sm font-medium">Tuma notes na kazi za nyumbani kwa wanafunzi kidijitali.</p>
                        </div>
                    </div>
                    {selectedSubject && (
                        <Button variant="outline" className="bg-yellow-400 hover:bg-yellow-500 text-black border-yellow-600 font-bold h-11 px-6 rounded-full shadow-lg transition-all" onClick={() => setSelectedSubject('')}>
                            <ArrowLeft className="mr-2 h-4 w-4" /> Badili Somo
                        </Button>
                    )}
                </div>

                {/* Class Selection */}
                <Card className="necta-results-container p-6 bg-white shadow-xl rounded-[2.5rem] border-2 border-primary/5 no-print">
                    <div className="max-w-md mx-auto">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 mb-1.5 block">1. Chagua Darasa</Label>
                        <Select value={selectedClass} onValueChange={v => { setSelectedClass(v); setSelectedSubject(''); }}>
                            <SelectTrigger className="necta-input h-11 shadow-inner bg-slate-50/50"><SelectValue placeholder="Chagua Darasa" /></SelectTrigger>
                            <SelectContent>
                                {availableClasses.map((c: string) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                </Card>

                {/* Subject Selection Grid (Visible only if class is selected but subject is not) */}
                {selectedClass && !selectedSubject && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-500 no-print">
                        <div className="flex items-center gap-3 border-b-2 border-primary/20 pb-2">
                            <LayoutGrid className="h-6 w-6 text-primary" />
                            <h3 className="font-black uppercase tracking-tight text-slate-800">2. Gusa Somo Husika Kuanza</h3>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                            {availableSubjects.map((sName: string) => (
                                <Card 
                                    key={sName}
                                    className="p-6 cursor-pointer bg-white hover:bg-primary/5 hover:border-primary/40 transition-all border-2 border-primary/10 flex flex-col items-center justify-center text-center gap-3 shadow-md group rounded-3xl"
                                    onClick={() => setSelectedSubject(sName)}
                                >
                                    <div className="p-3 bg-primary/5 rounded-2xl group-hover:scale-110 transition-transform">
                                        <BookMarked className="h-8 w-8 text-primary/60" />
                                    </div>
                                    <span className="font-black text-xs uppercase text-slate-700 tracking-tighter leading-tight">{sName}</span>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}

                {selectedClass && selectedSubject ? (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in zoom-in-95 duration-500">
                        {/* Assignment Form */}
                        <div className="lg:col-span-1 space-y-6 no-print">
                            <Card className="border-2 border-indigo-600 bg-white shadow-2xl rounded-[2.5rem] overflow-hidden">
                                <CardHeader className="bg-indigo-600 text-white p-6">
                                    <CardTitle className="text-lg font-black uppercase flex items-center gap-2">
                                        <Send className="h-5 w-5" /> Tuma Mpya kwa {selectedSubject}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-6 space-y-4">
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase text-indigo-600 tracking-widest">Kichwa cha Kazi / Notes</Label>
                                        <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="mf. Notes za Motion - Physics" className="necta-input h-11 font-bold" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase text-indigo-600 tracking-widest">Maelekezo / Ujumbe</Label>
                                        <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Andika maelezo ya kazi hapa..." className="necta-input min-h-[150px] rounded-xl text-sm" />
                                    </div>
                                    <div className="grid grid-cols-1 gap-4">
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase text-indigo-600 tracking-widest flex items-center gap-2"><LinkIcon className="h-3 w-3" /> External Link (Hiari)</Label>
                                            <Input value={link} onChange={e => setLink(e.target.value)} placeholder="https://drive.google.com/..." className="necta-input h-11" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase text-indigo-600 tracking-widest flex items-center gap-2"><ImageIcon className="h-3 w-3" /> Pakia Picha ya Kazi (Hiari)</Label>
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
                                                            onClick={() => setImageUrl(null)}
                                                            className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 shadow-lg hover:bg-red-700 transition-colors"
                                                        >
                                                            <X className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <Button 
                                                        variant="outline" 
                                                        onClick={() => fileInputRef.current?.click()}
                                                        disabled={isUploading}
                                                        className="w-full h-24 border-dashed border-indigo-200 bg-indigo-50/30 flex flex-col items-center justify-center gap-2 hover:bg-indigo-50 hover:border-indigo-400 transition-all rounded-2xl"
                                                    >
                                                        {isUploading ? <Loader2 className="h-6 w-6 animate-spin text-indigo-600" /> : <ImageIcon className="h-6 w-6 text-indigo-400" />}
                                                        <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Piga Picha au Chagua</span>
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                                <CardFooter className="p-6 bg-muted/5 border-t">
                                    <Button onClick={handleSend} disabled={isSaving || isUploading || !title.trim() || !description.trim()} className="w-full h-14 rounded-2xl necta-button font-black uppercase shadow-xl shadow-primary/20">
                                        {isSaving ? <Loader2 className="animate-spin h-5 w-5 mr-2" /> : <Plus className="mr-2 h-5 w-5" />}
                                        TUMA KWA WANAFUNZI
                                    </Button>
                                </CardFooter>
                            </Card>
                            
                            <div className="p-6 bg-blue-50 border-2 border-blue-100 rounded-3xl flex gap-4">
                                <ShieldCheck className="h-6 w-6 text-blue-600 shrink-0" />
                                <p className="text-[11px] font-bold text-blue-900 leading-relaxed uppercase">
                                    Hii itawasilishwa kwa wanafunzi wa {selectedClass} waliosajiliwa kusoma somo la {selectedSubject} pekee.
                                </p>
                            </div>
                        </div>

                        {/* Sent History */}
                        <div className="lg:col-span-2 space-y-6">
                            <div className="flex items-center justify-between border-b pb-2 no-print">
                                <h3 className="font-black uppercase tracking-widest text-slate-800 flex items-center gap-2">
                                    <History className="h-5 w-5 text-indigo-600" /> Kumbukumbu za {selectedSubject}
                                </h3>
                                <Badge className="bg-indigo-600 px-3 h-6 font-black">{assignments?.length || 0} ITEMS</Badge>
                            </div>
                            
                            <div className="grid grid-cols-1 gap-4">
                                {assignmentsLoading ? (
                                    <div className="py-20 flex justify-center"><Loader2 className="animate-spin h-10 w-10 text-primary opacity-20" /></div>
                                ) : assignments && assignments.length > 0 ? (
                                    assignments.sort((a,b) => b.timestamp - a.timestamp).map(item => (
                                        <Card key={item.id} className="p-6 rounded-[2rem] border-2 border-slate-100 bg-white shadow-sm hover:shadow-xl transition-all group">
                                            <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                                                <div className="flex-1 space-y-4">
                                                    <div className="flex items-center gap-3">
                                                        <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200 font-black text-[9px] h-5 px-3 uppercase tracking-tighter">SENT</Badge>
                                                        <span className="text-[10px] font-mono text-slate-400">{format(new Date(item.timestamp), 'dd MMM yyyy, HH:mm')}</span>
                                                    </div>
                                                    <h4 className="text-lg font-black uppercase text-slate-900 tracking-tight leading-tight">{item.title}</h4>
                                                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap italic">"{item.description}"</p>
                                                    
                                                    <div className="flex flex-wrap gap-2 pt-2 no-print">
                                                        {item.link && (
                                                            <Button asChild variant="outline" size="sm" className="rounded-full h-8 px-4 font-bold text-[10px] uppercase border-indigo-200 text-indigo-700 hover:bg-indigo-50">
                                                                <a href={item.link} target="_blank" rel="noopener noreferrer">
                                                                    <ExternalLink className="mr-2 h-3.5 w-3.5" /> FUNGUA LINK
                                                                </a>
                                                            </Button>
                                                        )}
                                                        <Button variant="ghost" size="sm" className="h-8 px-4 text-red-300 hover:text-red-600 hover:bg-red-50 rounded-full font-black text-[10px] uppercase transition-colors" onClick={() => handleDelete(item.id)}>
                                                            <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Futa
                                                        </Button>
                                                    </div>
                                                </div>

                                                {item.imageUrl && (
                                                    <div className="w-full md:w-48 shrink-0 relative group/img overflow-hidden rounded-2xl border-2 border-slate-100 bg-slate-50 cursor-zoom-in" onClick={() => setZoomedImage(item.imageUrl!)}>
                                                        <img src={item.imageUrl} alt="Task" className="w-full h-32 object-cover transition-transform group-hover/img:scale-105" />
                                                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity">
                                                            <Maximize2 className="text-white h-6 w-6" />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </Card>
                                    ))
                                ) : (
                                    <div className="py-32 flex flex-col items-center justify-center opacity-30 border-4 border-dashed rounded-[3rem] bg-white text-center px-10">
                                        <MessageSquare className="h-16 w-16 mb-4" />
                                        <p className="font-black uppercase tracking-widest">Bado hujatuma kazi yoyote kwa somo hili.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ) : !selectedClass && (
                    <div className="py-40 flex flex-col items-center justify-center opacity-30 necta-results-container border-4 border-dashed rounded-[3rem] bg-white text-center px-10">
                        <Info className="h-16 w-16 mb-4 text-primary" />
                        <p className="font-black uppercase tracking-widest text-lg text-center px-10">Chagua Darasa kuanza kutuma notes.</p>
                    </div>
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
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-white rounded-full hover:bg-white/20" onClick={() => setZoomedImage(null)}>
                                    <X className="h-5 w-5" />
                                </Button>
                            </div>
                        </DialogTitle>
                    </DialogHeader>
                    <div className="relative w-full h-[85vh] flex items-center justify-center p-4 pt-20" onClick={() => setZoomedImage(null)}>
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
