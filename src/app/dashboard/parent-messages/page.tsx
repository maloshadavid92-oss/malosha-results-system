
'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useDatabase, useList, useUserProfile } from '@/firebase';
import { ref, remove, update, push, serverTimestamp } from 'firebase/database';
import { Mail, User, Clock, Trash2, Eye, X, Download, MessageSquare, GraduationCap, Users, Send, CheckCircle2, Reply, Edit, ShieldCheck, Loader2, ArrowLeft, Search, PlusCircle, Maximize2, ChevronRight, ImageIcon, Camera } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import type { ParentMessage, Student } from '@/lib/types';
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
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/logo';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import Image from 'next/image';

export default function ParentMessagesPage() {
    const database = useDatabase();
    const { profile, loading: profileLoading } = useUserProfile();
    
    const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [replyText, setReplyText] = useState('');
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [isSendingReply, setIsSendingReply] = useState(false);
    const [isComposeOpen, setIsComposeOpen] = useState(false);
    const [studentSearch, setStudentSearch] = useState('');
    const [zoomedImage, setZoomedImage] = useState<string | null>(null);

    const scrollRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const messagesRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/parentMessages`) : null), [database, profile?.schoolId]);
    const { data: messages, loading: messagesLoading } = useList<ParentMessage>(messagesRef);

    const studentsRef = useMemo(() => (database && profile?.schoolId ? ref(database, `schools/${profile.schoolId}/students`) : null), [database, profile?.schoolId]);
    const { data: allStudents } = useList<Student>(studentsRef);

    const conversations = useMemo(() => {
        if (!messages) return [];
        const groups: Record<string, any> = {};
        
        messages.forEach(m => {
            if (!groups[m.studentId]) {
                groups[m.studentId] = {
                    studentId: m.studentId,
                    studentName: m.studentName,
                    studentClass: m.studentClass,
                    studentStream: m.studentStream || '',
                    lastTimestamp: m.timestamp,
                    lastText: m.text,
                    unreadCount: 0,
                    messages: []
                };
            }
            groups[m.studentId].messages.push(m);
            if (m.timestamp > groups[m.studentId].lastTimestamp) {
                groups[m.studentId].lastTimestamp = m.timestamp;
                groups[m.studentId].lastText = m.text;
            }
            if (m.read === false && m.sender === 'parent') {
                groups[m.studentId].unreadCount++;
            }
        });

        return Object.values(groups).sort((a: any, b: any) => {
            if (a.unreadCount > 0 && b.unreadCount === 0) return -1;
            if (a.unreadCount === 0 && b.unreadCount > 0) return 1;
            return b.lastTimestamp - a.lastTimestamp;
        });
    }, [messages]);

    const activeConversation = useMemo(() => {
        if (!selectedStudentId || !messages) return null;
        return messages.filter(m => m.studentId === selectedStudentId).sort((a, b) => a.timestamp - b.timestamp);
    }, [selectedStudentId, messages]);

    const filteredStudents = useMemo(() => {
        if (!allStudents || !studentSearch.trim()) return [];
        return allStudents.filter(s => s.name.toLowerCase().includes(studentSearch.toLowerCase())).slice(0, 5);
    }, [allStudents, studentSearch]);

    useEffect(() => {
        if (selectedStudentId) {
            handleMarkAsRead(selectedStudentId);
        }
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [selectedStudentId, activeConversation]);

    const handleMarkAsRead = async (studentId: string) => {
        if (!database || !profile?.schoolId || !messages) return;
        const updates: Record<string, any> = {};
        messages.filter(m => m.studentId === studentId && !m.read && m.sender === 'parent').forEach(m => {
            updates[`schools/${profile.schoolId}/parentMessages/${m.id}/read`] = true;
        });
        if (Object.keys(updates).length > 0) await update(ref(database), updates);
    };

    const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
            setSelectedImage(data.secure_url);
            toast({ title: 'Picha Imepakiwa', variant: 'success' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Hitilafu ya kupakia' });
        } finally {
            setIsUploading(false);
        }
    };

    const handleSendReply = async () => {
        if (!replyText.trim() && !selectedImage) return;
        if (!database || !profile?.schoolId || !selectedStudentId) return;
        
        setIsSendingReply(true);
        const student = allStudents?.find(s => s.id === selectedStudentId);
        if (!student) return;

        try {
            const newMessage: any = {
                text: replyText.trim(),
                timestamp: Date.now(),
                studentId: student.id,
                studentName: student.name,
                studentClass: student.class,
                studentStream: student.stream || '',
                studentGender: student.gender || '-',
                sender: 'admin',
                read: true,
                parentRead: false 
            };

            if (selectedImage) {
                newMessage.imageUrl = selectedImage;
            }
            
            await push(ref(database, `schools/${profile.schoolId}/parentMessages`), newMessage);
            setReplyText('');
            setSelectedImage(null);
            toast({ title: 'Ujumbe Umewasilishwa!', variant: 'success' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Hitilafu kutuma ujumbe' });
        } finally {
            setIsSendingReply(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!database || !profile?.schoolId) return;
        try {
            await remove(ref(database, `schools/${profile.schoolId}/parentMessages/${id}`));
            toast({ title: 'Ujumbe Umefutwa', variant: 'destructive' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Hitilafu' });
        }
    };

    if (profileLoading || messagesLoading) return <main className="flex flex-1 items-center justify-center min-h-[400px]"><div className="animate-pulse-bright"><Logo showText={false} /></div></main>;

    return (
        <main className="flex h-[calc(100vh_-_4rem)] overflow-hidden bg-white">
            <aside className={cn("w-full md:w-80 lg:w-96 border-r flex flex-col bg-muted/5", selectedStudentId ? "hidden md:flex" : "flex")}>
                <header className="p-4 border-b bg-white space-y-4">
                    <div className="flex items-center justify-between">
                        <h1 className="text-xl font-black uppercase tracking-tight text-slate-800">Ujumbe wa Wazazi</h1>
                        <Dialog open={isComposeOpen} onOpenChange={setIsComposeOpen}>
                            <DialogTrigger asChild>
                                <Button size="sm" className="rounded-full bg-primary h-8 px-4 font-black text-[10px] uppercase shadow-lg">
                                    <PlusCircle className="mr-1 h-3.5 w-3.5" /> Ujumbe Mpya
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="rounded-[2rem]">
                                <DialogHeader><DialogTitle className="font-black uppercase tracking-tight text-center">Anzisha Maongezi Mapya</DialogTitle></DialogHeader>
                                <div className="space-y-4 pt-4">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Input placeholder="Tafuta jina la mwanafunzi..." value={studentSearch} onChange={e => setStudentSearch(e.target.value)} className="necta-input pl-10" />
                                    </div>
                                    <div className="space-y-2">
                                        {filteredStudents.map(s => (
                                            <button key={s.id} onClick={() => { setSelectedStudentId(s.id); setIsComposeOpen(false); setStudentSearch(''); }} className="w-full text-left p-3 rounded-xl border hover:bg-primary/5 transition-all flex items-center justify-between group">
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="h-10 w-10 border-2 border-primary/10">
                                                        <AvatarFallback className="bg-primary/10 text-primary font-black">{s.name.charAt(0)}</AvatarFallback>
                                                    </Avatar>
                                                    <div><p className="font-black text-xs uppercase text-slate-800">{s.name}</p><p className="text-[10px] text-muted-foreground uppercase">{s.class} {s.stream}</p></div>
                                                </div>
                                                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </DialogContent>
                        </Dialog>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Tafuta maongezi..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 h-10 necta-input text-xs" />
                    </div>
                </header>
                <ScrollArea className="flex-1">
                    <div className="divide-y">
                        {conversations.filter((c: any) => c.studentName.toLowerCase().includes(searchTerm.toLowerCase())).map((c: any) => (
                            <button key={c.studentId} onClick={() => setSelectedStudentId(c.studentId)} className={cn("w-full text-left p-4 hover:bg-white transition-all relative group flex items-start gap-3", selectedStudentId === c.studentId ? "bg-white shadow-inner" : "")}>
                                <Avatar className={cn("h-12 w-12 border-2", c.unreadCount > 0 ? "border-primary shadow-lg shadow-primary/20" : "border-transparent opacity-60")}>
                                    <AvatarFallback className={cn("font-black text-sm", c.unreadCount > 0 ? "bg-primary text-white" : "bg-muted")}>{c.studentName.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1">
                                    <div className="flex justify-between items-start mb-1">
                                        <p className={cn("text-xs font-black uppercase truncate pr-2", c.unreadCount > 0 ? "text-primary" : "text-slate-800")}>{c.studentName}</p>
                                        <span className="text-[8px] font-bold text-muted-foreground whitespace-nowrap opacity-60">{formatDistanceToNow(new Date(c.lastTimestamp), { addSuffix: true })}</span>
                                    </div>
                                    <div className="flex justify-between items-center gap-2">
                                        <p className={cn("text-[10px] truncate italic", c.unreadCount > 0 ? "text-slate-900 font-bold" : "text-muted-foreground")}>"{c.lastText}"</p>
                                        {c.unreadCount > 0 && <Badge className="bg-red-600 text-white text-[9px] h-5 min-w-5 rounded-full p-1 flex items-center justify-center shrink-0 border-2 border-white shadow-md animate-in zoom-in">{c.unreadCount}</Badge>}
                                    </div>
                                    <p className="text-[8px] font-black text-slate-400 mt-1 uppercase tracking-widest">{c.studentClass} {c.studentStream}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                </ScrollArea>
            </aside>

            <section className={cn("flex-1 flex flex-col h-full overflow-hidden", !selectedStudentId ? "hidden md:flex" : "flex")}>
                {selectedStudentId ? (
                    <>
                        <header className="p-4 border-b bg-white flex items-center justify-between shrink-0 z-20">
                            <div className="flex items-center gap-4">
                                <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setSelectedStudentId(null)}><ArrowLeft className="h-5 w-5"/></Button>
                                <Avatar className="h-10 w-10 border-2 border-primary/20">
                                    <AvatarFallback className="bg-primary text-white font-black">{activeConversation?.[0]?.studentName?.charAt(0) || 'S'}</AvatarFallback>
                                </Avatar>
                                <div><h2 className="font-black text-sm uppercase tracking-tight text-slate-800">{activeConversation?.[0]?.studentName || 'Chat'}</h2><p className="text-[10px] font-bold text-muted-foreground uppercase">{activeConversation?.[0]?.studentClass} {activeConversation?.[0]?.studentStream}</p></div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Badge variant="outline" className="font-black text-[9px] h-6 px-3 bg-muted/20">{activeConversation?.length} MESSAGES</Badge>
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    onClick={() => setSelectedStudentId(null)} 
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-full"
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>
                        </header>
                        <ScrollArea className="flex-1 bg-slate-50 relative">
                            <div className="p-6 space-y-8 pb-32">
                                {activeConversation?.map((msg, index) => (
                                    <div key={msg.id} className="group relative">
                                        <div className={cn("flex items-start gap-3 relative z-10", msg.sender === 'admin' ? "flex-row-reverse pl-12" : "pr-12")}>
                                            <Avatar className="h-10 w-10 border-2 border-white shadow-sm shrink-0">
                                                <AvatarFallback className={cn("font-black uppercase text-[10px]", msg.sender === 'admin' ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-600")}>
                                                    {msg.sender === 'admin' ? 'AD' : msg.studentName.charAt(0)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className={cn("flex-1 min-w-0", msg.sender === 'admin' ? "text-right" : "text-left")}>
                                                <div className={cn(
                                                    "rounded-2xl px-4 py-3 shadow-sm inline-block max-w-[90%]",
                                                    msg.sender === 'admin' ? "bg-blue-600 text-white rounded-tr-none" : "bg-white border-slate-100 rounded-tl-none border"
                                                )}>
                                                    <p className={cn("text-[10px] font-black uppercase mb-1 opacity-70", msg.sender === 'admin' ? "text-white" : "text-primary")}>
                                                        {msg.sender === 'admin' ? 'Utawala wa Shule' : msg.studentName}
                                                    </p>
                                                    {msg.text && <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
                                                    {msg.imageUrl && (
                                                        <div className="mt-3 relative rounded-xl overflow-hidden shadow-md border-2 border-white bg-slate-100 max-w-sm group/img">
                                                            <img src={msg.imageUrl} className="w-full h-auto object-contain max-h-[300px] cursor-zoom-in" alt="Attachment" onClick={() => setZoomedImage(msg.imageUrl || null)} />
                                                            <div className="absolute top-2 right-2 opacity-0 group-hover/img:opacity-100 transition-opacity">
                                                                <Button size="icon" variant="secondary" className="h-7 w-7 rounded-full shadow-md" onClick={() => setZoomedImage(msg.imageUrl || null)}>
                                                                    <Maximize2 className="h-3.5 w-3.5" />
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className={cn("flex items-center gap-3 mt-1.5", msg.sender === 'admin' ? "justify-end mr-1" : "ml-1")}>
                                                    <span className="text-[9px] font-bold text-muted-foreground uppercase opacity-60">{formatDistanceToNow(new Date(msg.timestamp), { addSuffix: true })}</span>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild><button className="text-[9px] font-black text-red-300 hover:text-red-500 uppercase opacity-0 group-hover:opacity-100 transition-opacity">Futa</button></AlertDialogTrigger>
                                                        <AlertDialogContent className="rounded-[2rem]"><AlertDialogHeader><AlertDialogTitle>Futa Ujumbe?</AlertDialogTitle><AlertDialogDescription>Kitendo hiki hakiwezi kutenguliwa.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Ghairi</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(msg.id)} className="bg-destructive">Futa</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </div>
                                            {msg.sender === 'parent' && index < activeConversation.length - 1 && <div className="absolute top-10 left-[20px] w-px h-full bg-slate-200 -z-0"></div>}
                                            {msg.sender === 'admin' && index < activeConversation.length - 1 && <div className="absolute top-10 right-[20px] w-px h-full bg-blue-100 -z-0"></div>}
                                        </div>
                                    </div>
                                ))}
                                <div ref={scrollRef} className="h-px" />
                            </div>
                        </ScrollArea>
                        <footer className="p-4 border-t bg-white shrink-0 z-50">
                            <div className="max-w-3xl mx-auto space-y-4">
                                {selectedImage && (
                                    <div className="relative inline-block animate-in zoom-in duration-200">
                                        <div className="h-20 w-24 relative rounded-xl overflow-hidden border-2 border-primary shadow-lg bg-black">
                                            <img src={selectedImage} className="h-full w-full object-cover opacity-80" alt="Preview" />
                                            <button onClick={() => setSelectedImage(null)} className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1"><X className="h-3 w-3"/></button>
                                        </div>
                                    </div>
                                )}
                                <div className="flex gap-3 items-end">
                                    <input type="file" ref={fileInputRef} onChange={handleImageSelect} className="hidden" accept="image/*" />
                                    <Button variant="outline" size="icon" className="shrink-0 h-11 w-11 rounded-full border-primary/20 hover:bg-primary/5 text-primary" onClick={() => fileInputRef.current?.click()} disabled={isUploading || isSendingReply}>
                                        {isUploading ? <Loader2 className="animate-spin h-5 w-5" /> : <ImageIcon className="h-5 w-5" />}
                                    </Button>
                                    <Textarea value={replyText} onChange={e => setReplyText(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSendReply()} placeholder="Andika jibu lako hapa..." className="necta-input min-h-[44px] max-h-32 rounded-2xl resize-none py-3" disabled={isSendingReply} />
                                    <Button onClick={handleSendReply} disabled={isSendingReply || (!replyText.trim() && !selectedImage)} className="necta-button h-11 w-11 rounded-full shrink-0 shadow-lg">{isSendingReply ? <Loader2 className="animate-spin h-5 w-5" /> : <Send className="h-5 w-5" />}</Button>
                                </div>
                            </div>
                        </footer>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center bg-muted/5">
                         <div className="text-center space-y-4 opacity-50">
                            <Logo showText={false} className="mx-auto h-20 w-20 opacity-20" />
                            <p className="text-sm font-bold uppercase tracking-widest text-slate-800">Chagua mzazi kuanza mazungumzo</p>
                        </div>
                    </div>
                )}
            </section>

            <Dialog open={!!zoomedImage} onOpenChange={(open) => !open && setZoomedImage(null)}>
                <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/95 border-none">
                    <DialogHeader className="p-4 absolute top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/50 to-transparent">
                        <DialogTitle className="text-white flex justify-between items-center pr-8">
                            <span className="font-black uppercase tracking-widest text-xs">Kagua Picha</span>
                            <div className="flex items-center gap-2">
                                <a href={zoomedImage || '#'} download="MRS_Attachment.png" className="flex items-center gap-2 text-xs bg-primary px-4 py-2 rounded-full text-white hover:bg-primary/90 transition-colors shadow-lg" onClick={(e) => !zoomedImage && e.preventDefault()}><Download className="h-3.5 w-3.5" /> Pakua Picha</a>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-white rounded-full hover:bg-white/20" onClick={() => setZoomedImage(null)}><X className="h-5 w-5" /></Button>
                            </div>
                        </DialogTitle>
                    </DialogHeader>
                    <div className="relative w-full h-[85vh] flex items-center justify-center p-4 pt-20" onClick={() => setZoomedImage(null)}>{zoomedImage && <Image src={zoomedImage} alt="Zoomed Attachment" fill className="object-contain cursor-zoom-out" crossOrigin="anonymous" />}</div>
                </DialogContent>
            </Dialog>
        </main>
    );
}
