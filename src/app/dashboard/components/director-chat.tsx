'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useDatabase, useUserProfile, useList } from '@/firebase';
import { ref, push, serverTimestamp, update, remove } from 'firebase/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send, Loader2, MessageSquare, Image as ImageIcon, X, Download, Trash2, Maximize2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import type { DirectorMessage } from '@/lib/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import Image from 'next/image';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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

export function DirectorChat() {
    const { profile } = useUserProfile();
    const database = useDatabase();
    const [newMessage, setNewMessage] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [zoomedImage, setZoomedImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    const schoolId = profile?.schoolId;

    const messagesQuery = useMemo(() => {
        if (!database || !schoolId) return null;
        return ref(database, `directorMessages/${schoolId}/messages`);
    }, [database, schoolId]);

    const { data: messages, loading } = useList<DirectorMessage>(messagesQuery);
    
    // Auto scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    // Mark director messages as read
    useEffect(() => {
        if (messages && messages.length > 0 && database && schoolId) {
            const updates: { [key: string]: any } = {};
            let hasUnread = false;
            messages.forEach(msg => {
                if (msg.sender === 'director' && !msg.read) {
                    updates[`/directorMessages/${schoolId}/messages/${msg.id}/read`] = true;
                    hasUnread = true;
                }
            });
            if (hasUnread) {
                update(ref(database), updates).catch(console.error);
            }
        }
    }, [messages, database, schoolId]);

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                toast({ variant: 'destructive', title: 'Picha kubwa mno', description: 'Tafadhali chagua picha isiyozidi 2MB.' });
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => setSelectedImage(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const handleSendMessage = async () => {
        if (!database || !profile || !schoolId || (!newMessage.trim() && !selectedImage) || isSending) {
            return;
        }
        setIsSending(true);

        const schoolMessagesRef = ref(database, `directorMessages/${schoolId}`);
        const messagesRef = ref(database, `directorMessages/${schoolId}/messages`);
        
        try {
            // First, ensure the conversation node has metadata
            await update(schoolMessagesRef, {
                schoolId: profile.schoolId,
                schoolName: profile.schoolName,
            });

            // Prepare message object without undefined keys
            const messageData: any = {
                text: newMessage.trim(),
                timestamp: serverTimestamp(),
                sender: 'school',
                schoolId: profile.schoolId,
                schoolName: profile.schoolName,
                senderName: profile.name || 'Mwalimu',
                senderRole: profile.role === 'admin' ? 'Mkuu wa Shule' : 'Mwalimu wa Somo',
                read: false,
            };

            if (selectedImage) {
                messageData.imageUrl = selectedImage;
            }
            
            await push(messagesRef, messageData);

            setNewMessage('');
            setSelectedImage(null);
        } catch (error: any) {
            console.error("Message sending failed:", error);
            toast({ title: "Hitilafu", description: error.message || "Imeshindikana kutuma ujumbe.", variant: 'destructive' });
        } finally {
            setIsSending(false);
        }
    };

    const handleDeleteMessage = async (messageId: string) => {
        if (!database || !schoolId) return;
        try {
            const msgRef = ref(database, `directorMessages/${schoolId}/messages/${messageId}`);
            await remove(msgRef);
            toast({ title: "Ujumbe Umefutwa" });
        } catch (error) {
            toast({ variant: 'destructive', title: "Hitilafu", description: "Imeshindikana kufuta ujumbe." });
        }
    };
    
    const sortedMessages = useMemo(() => {
        if (!messages) return [];
        return [...messages].sort((a, b) => a.timestamp - b.timestamp);
    }, [messages]);

    return (
        <Card className="w-full necta-results-container p-0 flex flex-col h-[calc(100vh_-_15rem)] bg-white shadow-xl overflow-hidden">
             <CardHeader className="border-b bg-muted/10 shrink-0">
                 <CardTitle className="flex items-center gap-2 necta-header">
                    <MessageSquare className="h-6 w-6 text-primary" />
                    Mazungumzo na Ofisi ya Mkurugenzi
                </CardTitle>
                <CardDescription className="text-center">
                    Tuma na pokea ujumbe kutoka kwa ofisi ya mkurugenzi.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
                <ScrollArea className="flex-1 bg-background/50">
                    <div className="p-4 space-y-4">
                        {loading && <div className="flex items-center justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary"/></div>}
                        {sortedMessages.map(msg => (
                            <div key={msg.id} className={cn("flex items-end gap-2 group", msg.sender === 'school' ? 'justify-end' : 'justify-start')}>
                               {msg.sender === 'director' && (
                                    <Avatar className="h-8 w-8">
                                        <AvatarFallback className="bg-primary text-white font-bold">D</AvatarFallback>
                                    </Avatar>
                               )}
                               <div className="flex flex-col max-w-[85%] md:max-w-[70%]">
                                    <div className={cn(
                                        "rounded-xl px-4 py-2 shadow-sm border relative",
                                        msg.sender === 'school' ? "bg-primary text-primary-foreground rounded-br-none border-primary/20" : "bg-white text-foreground rounded-bl-none border-slate-100"
                                    )}>
                                        {msg.imageUrl && (
                                            <div className="mb-2 relative group-item overflow-hidden rounded-lg border bg-black/5">
                                                <Image 
                                                    src={msg.imageUrl} 
                                                    alt="Chat Attachment" 
                                                    width={400} 
                                                    height={300} 
                                                    className="cursor-zoom-in hover:opacity-95 transition-opacity" 
                                                    onClick={() => setZoomedImage(msg.imageUrl || null)}
                                                />
                                                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-item-hover:opacity-100 transition-opacity">
                                                    <Button size="icon" variant="secondary" className="h-7 w-7 rounded-full" onClick={() => setZoomedImage(msg.imageUrl || null)}>
                                                        <Maximize2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <a href={msg.imageUrl} download={`MRS_Image_${msg.id}.png`} className="h-7 w-7 bg-white/90 hover:bg-white flex items-center justify-center rounded-full text-black shadow-sm">
                                                        <Download className="h-3.5 w-3.5" />
                                                    </a>
                                                </div>
                                            </div>
                                        )}
                                        {msg.text && <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.text}</p>}
                                        <div className="flex items-center justify-end gap-2 mt-1">
                                            <p className="text-[9px] opacity-70 font-mono">
                                                {msg.timestamp ? formatDistanceToNow(new Date(msg.timestamp), { addSuffix: true }) : ''}
                                            </p>
                                            {msg.sender === 'school' && (
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <button 
                                                            className="opacity-0 group-hover:opacity-100 transition-opacity text-white/50 hover:text-white"
                                                        >
                                                            <Trash2 className="h-3 w-3" />
                                                        </button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Futa Ujumbe?</AlertDialogTitle>
                                                            <AlertDialogDescription>Je, una uhakika unataka kufuta ujumbe huu? Kitendo hiki hakiwezi kutenguliwa.</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Ghairi</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteMessage(msg.id)} className="bg-destructive hover:bg-destructive/90">Futa</AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            )}
                                        </div>
                                    </div>
                               </div>
                            </div>
                        ))}
                        <div ref={scrollRef} className="h-px" />
                        {!loading && messages?.length === 0 && (
                            <div className="text-center text-muted-foreground py-20 flex flex-col items-center gap-2 opacity-30">
                                <MessageSquare className="h-16 w-16" />
                                <p className="text-sm font-bold uppercase tracking-widest">Anzisha mazungumzo na mkurugenzi hapa.</p>
                            </div>
                        )}
                    </div>
                </ScrollArea>
                <div className="p-4 border-t bg-white shrink-0">
                    {selectedImage && (
                        <div className="mb-3 relative inline-block">
                            <Image src={selectedImage} alt="Preview" width={100} height={100} className="rounded-lg border-2 border-primary shadow-md" />
                            <Button variant="destructive" size="icon" className="h-6 w-6 absolute -top-2 -right-2 rounded-full" onClick={() => setSelectedImage(null)}>
                                <X className="h-3 w-3" />
                            </Button>
                        </div>
                    )}
                    <div className="flex gap-2 items-end">
                        <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageSelect} />
                        <Button variant="outline" size="icon" className="shrink-0 h-11 w-11 border-primary/20 hover:bg-primary/5" onClick={() => fileInputRef.current?.click()} disabled={isSending}>
                            <ImageIcon className="h-5 w-5 text-primary" />
                        </Button>
                        <Input 
                            placeholder="Andika ujumbe wako hapa..."
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                            className="necta-input min-h-[44px]"
                            disabled={isSending}
                        />
                        <Button onClick={handleSendMessage} disabled={isSending || (!newMessage.trim() && !selectedImage)} className="necta-button shrink-0 h-11 px-4">
                            {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                        </Button>
                    </div>
                </div>
            </CardContent>

            {/* Image Zoom Dialog */}
            <Dialog open={!!zoomedImage} onOpenChange={(open) => !open && setZoomedImage(null)}>
                <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/95 border-none">
                    <DialogHeader className="p-4 absolute top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/50 to-transparent">
                        <DialogTitle className="text-white flex justify-between items-center pr-8">
                            <span>Mwonekano wa Picha</span>
                            <div className="flex items-center gap-2">
                                <a 
                                    href={zoomedImage || '#'} 
                                    download="MRS_Attachment.png" 
                                    className="flex items-center gap-2 text-xs bg-primary px-3 py-1.5 rounded-full text-white hover:bg-primary/90 transition-colors"
                                    onClick={(e) => !zoomedImage && e.preventDefault()}
                                >
                                    <Download className="h-3.5 w-3.5" /> Pakua Picha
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
        </Card>
    );
}
