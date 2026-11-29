
'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useDatabase, useList, useObject } from '@/firebase';
import { ref, update, push, remove } from 'firebase/database';
import { Loader2, MessageCircle, Send, ImageIcon, X, History, User, ShieldCheck, Reply, Clock, Pencil, Trash2, PlusCircle, CheckCircle2, ArrowLeft, Download, Maximize2 } from 'lucide-react';
import type { SchoolSettings, Student, ParentMessage } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useStudentSession } from '@/hooks/use-student-session';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { Logo } from '@/components/logo';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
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

const translations = {
    sw: {
        contactHeadmaster: 'Wasiliana na Mkuu wa Shule',
        contactDesc: 'Anzisha mazungumzo au toa maoni hapa chini.',
        messagePlaceholder: 'Andika ujumbe wako hapa...',
        uploadImage: 'Picha',
        sending: 'Inatuma...',
        sentSuccess: 'Ujumbe Umetumwa!',
        sentError: 'Imeshindikana kutuma ujumbe.',
        messageHistory: 'Maongezi Yako',
        headmasterReply: 'Mkuu wa Shule',
        noMessagesYet: 'Bado huna maongezi yoyote. Anzisha sasa hapo chini!',
        yourMessage: 'Ujumbe Wako',
        reply: 'Jibu',
        edit: 'Hariri',
        delete: 'Futa',
        startChat: 'Anzisha Mawasiliano',
        confirmDelete: 'Je, una uhakika unataka kufuta ujumbe huu?',
        send: 'Tuma',
        viewImage: 'Kagua Picha',
        downloadImage: 'Pakua Picha',
        goBack: 'Rudi Dashboard'
    },
    en: {
        contactHeadmaster: 'Contact Headmaster',
        contactDesc: 'Start a conversation or send feedback below.',
        messagePlaceholder: 'Write your message here...',
        uploadImage: 'Photo',
        sending: 'Sending...',
        sentSuccess: 'Message Sent!',
        sentError: 'Failed to send message.',
        messageHistory: 'Your Conversations',
        headmasterReply: 'Headmaster',
        noMessagesYet: 'No conversations yet. Start one below!',
        yourMessage: 'Your Message',
        reply: 'Reply',
        edit: 'Edit',
        delete: 'Delete',
        startChat: 'Start Conversation',
        confirmDelete: 'Are you sure you want to delete this message?',
        send: 'Send',
        viewImage: 'View Image',
        downloadImage: 'Download Image',
        goBack: 'Back to Dashboard'
    }
};

export default function ContactHeadmasterPage() {
    const { session, loading: sessionLoading } = useStudentSession();
    const database = useDatabase();
    const { toast } = useToast();
    const router = useRouter();

    const [message, setMessage] = useState('');
    const [image, setImage] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [zoomedImage, setZoomedImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    const studentRef = useMemo(() => (database && session ? ref(database, `schools/${session.schoolId}/students/${session.studentId}`) : null), [database, session]);
    const { data: student, loading: studentLoading } = useObject<Student>(studentRef);

    const settingsRef = useMemo(() => (database && session ? ref(database, `schools/${session.schoolId}/settings`) : null), [database, session]);
    const { data: settings } = useObject<SchoolSettings>(settingsRef);

    const parentMessagesRef = useMemo(() => (database && session ? ref(database, `schools/${session.schoolId}/parentMessages`) : null), [database, session]);
    const { data: parentMessages, loading: messagesLoading } = useList<ParentMessage>(parentMessagesRef);

    const lang = useMemo(() => (settings?.educationLevel === 'Primary' ? (settings.language || 'sw') : 'en'), [settings]);
    const t = (key: string) => {
        const keyTyped = key as keyof typeof translations.sw;
        return translations[lang as 'sw' | 'en'][keyTyped] || translations.en[keyTyped] || key;
    };

    // Auto scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [parentMessages]);

    // Mark as read
    useEffect(() => {
        if (!database || !session || !parentMessages) return;
        const unreadUpdates: Record<string, any> = {};
        let hasUnread = false;
        parentMessages.filter(m => m.studentId === session.studentId && m.sender === 'admin' && m.parentRead === false).forEach(m => {
            unreadUpdates[`schools/${session.schoolId}/parentMessages/${m.id}/parentRead`] = true;
            hasUnread = true;
        });
        if (hasUnread) update(ref(database), unreadUpdates).catch(console.error);
    }, [database, session, parentMessages]);

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', 'malosha');
        try {
            const response = await fetch(`https://api.cloudinary.com/v1_1/axnd2qj1/image/upload`, { method: 'POST', body: formData });
            const data = await response.json();
            setImage(data.secure_url);
            toast({ title: 'Picha Imepakiwa', variant: 'success' });
        } catch (error) { toast({ variant: 'destructive', title: 'Hitilafu ya kupakia' }); } finally { setIsUploading(false); }
    };

    const handleSend = async () => {
        if (!message.trim() && !image) return;
        if (!database || !student || !session || isSending) return;
        
        setIsSending(true);

        const messageData: any = {
            text: message.trim(),
            timestamp: Date.now(),
            studentId: student.id,
            studentName: student.name,
            studentClass: student.class,
            studentStream: student.stream || '',
            studentGender: student.gender || '-',
            sender: 'parent',
            read: false,
            parentRead: true 
        };

        if (image) {
            messageData.imageUrl = image;
        }

        try {
            await push(ref(database, `schools/${session.schoolId}/parentMessages`), messageData);
            toast({ title: t('sentSuccess'), variant: 'success' });
            setMessage('');
            setImage(null);
        } catch (error: any) {
            console.error("Parent send error:", error);
            toast({ variant: 'destructive', title: t('sentError'), description: error.message });
        } finally {
            setIsSending(false);
        }
    };

    const handleDelete = async (msgId: string) => {
        if (!database || !session) return;
        try {
            await remove(ref(database, `schools/${session.schoolId}/parentMessages/${msgId}`));
            toast({ title: 'Ujumbe Umefutwa', variant: 'destructive' });
        } catch (e) { toast({ variant: 'destructive', title: 'Error' }); }
    };

    const myMessages = useMemo(() => {
        if (!parentMessages || !student) return [];
        return parentMessages.filter(m => m.studentId === student.id).sort((a, b) => a.timestamp - b.timestamp);
    }, [parentMessages, student]);

    if (sessionLoading || studentLoading || messagesLoading) return <main className="flex flex-1 items-center justify-center"><div className="animate-pulse-bright"><Logo /></div></main>;
    if (!student || !session) return <main className="flex flex-1 items-center justify-center">Unauthorized.</main>;

    return (
        <main className="flex flex-col h-[calc(100vh_-_4rem)] bg-white overflow-hidden relative">
            <header className="p-4 border-b bg-muted/20 shrink-0 flex items-center justify-between z-20">
                <div className="flex items-center gap-4">
                    <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => router.push('/student-dashboard')}
                        className="text-primary hover:bg-primary/10 rounded-full"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <Avatar className="h-10 w-10 border-2 border-primary/20">
                        <AvatarFallback className="bg-primary text-white font-black">{student.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <h1 className="text-sm font-black uppercase tracking-tight text-slate-800">{t('contactHeadmaster')}</h1>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">{student.name}</p>
                    </div>
                </div>
                <Badge variant="outline" className="text-[8px] font-black tracking-widest bg-white">{myMessages.length} MESSAGES</Badge>
            </header>

            <ScrollArea className="flex-1 bg-slate-50 relative">
                <div className="p-6 space-y-8 pb-32">
                    {myMessages.length > 0 ? myMessages.map((msg, index) => (
                        <div key={msg.id} className="group relative">
                            <div className={cn("flex items-start gap-3 relative z-10", msg.sender === 'parent' ? "flex-row-reverse pl-12" : "pr-12")}>
                                <Avatar className="h-10 w-10 border-2 border-white shadow-sm shrink-0">
                                    <AvatarFallback className={cn("font-black uppercase text-xs", msg.sender === 'parent' ? "bg-slate-200 text-slate-600" : "bg-blue-600 text-white")}>
                                        {msg.sender === 'parent' ? student.name.charAt(0) : 'AD'}
                                    </AvatarFallback>
                                </Avatar>
                                <div className={cn("flex-1 min-w-0", msg.sender === 'parent' ? "text-right" : "text-left")}>
                                    <div className={cn(
                                        "rounded-2xl px-4 py-3 shadow-sm inline-block max-w-[90%]",
                                        msg.sender === 'parent' ? "bg-primary/10 border border-primary/20 rounded-tr-none" : "bg-white border-slate-100 rounded-tl-none border"
                                    )}>
                                        <p className={cn("text-[10px] font-black uppercase mb-1 opacity-70", msg.sender === 'parent' ? "text-primary" : "text-blue-700")}>
                                            {msg.sender === 'parent' ? student.name : t('headmasterReply')}
                                        </p>
                                        {msg.text && <p className="text-sm font-medium text-slate-800 leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
                                        {msg.imageUrl && (
                                            <div className="mt-3 relative rounded-xl overflow-hidden shadow-md border-2 border-white bg-slate-100 max-w-sm group/img">
                                                <img src={msg.imageUrl} className="w-full h-auto object-contain max-h-[300px] cursor-zoom-in" alt="Attached" onClick={() => setZoomedImage(msg.imageUrl || null)} />
                                                <div className="absolute top-2 right-2 opacity-0 group-hover/img:opacity-100 transition-opacity">
                                                    <Button size="icon" variant="secondary" className="h-7 w-7 rounded-full shadow-md" onClick={() => setZoomedImage(msg.imageUrl || null)}>
                                                        <Maximize2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className={cn("flex items-center gap-3 mt-1", msg.sender === 'parent' ? "justify-end mr-1" : "ml-1")}>
                                        <span className="text-[9px] font-bold text-muted-foreground uppercase opacity-60">{formatDistanceToNow(new Date(msg.timestamp), { addSuffix: true })}</span>
                                        {msg.sender === 'parent' && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild><button className="text-[9px] font-black text-red-400 uppercase hover:text-red-600 transition-colors">{t('delete')}</button></AlertDialogTrigger>
                                                <AlertDialogContent className="rounded-[2rem]"><AlertDialogHeader><AlertDialogTitle className="font-black uppercase text-lg">Futa Ujumbe?</AlertDialogTitle><AlertDialogDescription>{t('confirmDelete')}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel className="rounded-full h-10 px-6 font-bold uppercase text-[10px]">Ghairi</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(msg.id)} className="bg-destructive hover:bg-destructive/90 rounded-full h-10 px-6 font-bold uppercase text-[10px]">Futa Pote</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                                            </AlertDialog>
                                        )}
                                    </div>
                                </div>
                                {/* Connector Lines */}
                                {msg.sender === 'parent' && index < myMessages.length - 1 && (
                                    <div className="absolute top-10 right-[20px] w-px h-full bg-primary/20 -z-0"></div>
                                )}
                                {msg.sender === 'admin' && index < myMessages.length - 1 && (
                                    <div className="absolute top-10 left-[20px] w-px h-full bg-blue-200 -z-0"></div>
                                )}
                            </div>
                        </div>
                    )) : (
                        <div className="text-center py-40 opacity-20 border-4 border-dashed rounded-[3rem] bg-white">
                            <PlusCircle className="h-20 w-20 mx-auto mb-4" />
                            <p className="font-black uppercase tracking-[0.2em] text-lg">{t('noMessagesYet')}</p>
                        </div>
                    )}
                    <div ref={scrollRef} className="h-px" />
                </div>
            </ScrollArea>

            <footer className="p-4 bg-white border-t z-50 shrink-0">
                <div className="max-w-4xl mx-auto space-y-4">
                    {image && (
                        <div className="relative inline-block animate-in zoom-in duration-200">
                            <div className="h-20 w-24 relative rounded-xl overflow-hidden border-2 border-primary shadow-lg bg-black">
                                <img src={image} className="h-full w-full object-cover opacity-80" alt="Preview" />
                                <button onClick={() => setImage(null)} className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1"><X className="h-3 w-3"/></button>
                            </div>
                        </div>
                    )}
                    <div className="flex gap-2 items-end">
                        <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
                        <Button variant="outline" size="icon" className="shrink-0 h-11 w-11 rounded-full border-primary/20 hover:bg-primary/5 text-primary" onClick={() => fileInputRef.current?.click()} disabled={isUploading || isSending}>
                            {isUploading ? <Loader2 className="animate-spin h-5 w-5" /> : <ImageIcon className="h-5 w-5" />}
                        </Button>
                        <div className="flex-1 relative">
                            <Input 
                                value={message} 
                                onChange={(e) => setMessage(e.target.value)} 
                                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()} 
                                placeholder={t('messagePlaceholder')} 
                                disabled={isSending} 
                                className="necta-input h-11 pr-12 rounded-full border-2 font-medium" 
                            />
                        </div>
                        <Button onClick={handleSend} disabled={isSending || (!message.trim() && !image)} size="icon" className="necta-button shrink-0 h-11 w-11 rounded-full shadow-lg active:scale-95 transition-transform">
                            {isSending ? <Loader2 className="animate-spin h-5 w-5" /> : <Send className="h-5 w-5" />}
                        </Button>
                    </div>
                </div>
            </footer>

            {/* Image Zoom Dialog */}
            <Dialog open={!!zoomedImage} onOpenChange={(open) => !open && setZoomedImage(null)}>
                <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/95 border-none">
                    <DialogHeader className="p-4 absolute top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/50 to-transparent">
                        <DialogTitle className="text-white flex justify-between items-center pr-8">
                            <span>{t('viewImage')}</span>
                            <div className="flex items-center gap-2">
                                <a 
                                    href={zoomedImage || '#'} 
                                    download="MRS_Attachment.png" 
                                    className="flex items-center gap-2 text-xs bg-primary px-3 py-1.5 rounded-full text-white hover:bg-primary/90 transition-colors"
                                    onClick={(e) => !zoomedImage && e.preventDefault()}
                                >
                                    <Download className="h-3.5 w-3.5" /> {t('downloadImage')}
                                </a>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-white rounded-full hover:bg-white/20" onClick={() => setZoomedImage(null)}>
                                    <X className="h-5 w-5" />
                                </Button>
                            </div>
                        </DialogTitle>
                    </DialogHeader>
                    <div className="relative w-full h-[80vh] flex items-center justify-center p-2 pt-16" onClick={() => setZoomedImage(null)}>
                        {zoomedImage && (
                            <Image 
                                src={zoomedImage} 
                                alt="Zoomed Attachment" 
                                fill 
                                className="object-contain cursor-zoom-out"
                            />
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </main>
    );
}

