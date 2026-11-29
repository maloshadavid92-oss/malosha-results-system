'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useDatabase, useList, useUserProfile } from '@/firebase';
import { ref, update, push, serverTimestamp, remove, child } from 'firebase/database';
import { Send, ArrowLeft, Loader2, Image as ImageIcon, X, Download, Search, PlusCircle, Trash2, Maximize2 } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import type { DirectorMessage, PublicSchoolInfo } from '@/lib/types';
import { Logo } from '@/components/logo';
import Image from 'next/image';
import { toast } from '@/hooks/use-toast';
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

type Conversation = {
    schoolId: string;
    schoolName: string;
    lastMessage: string;
    lastMessageTimestamp: number;
    unreadCount: number;
    messages: { [key: string]: DirectorMessage } | null;
}

function ChatView({ schoolId, schoolName, messagesMap, onClose }: { schoolId: string, schoolName: string, messagesMap: { [key: string]: DirectorMessage } | null, onClose: () => void }) {
    const database = useDatabase();
    const { profile } = useUserProfile();
    const [newMessage, setNewMessage] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [zoomedImage, setZoomedImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Convert map to sorted array
    const messages = useMemo(() => {
        return Object.entries(messagesMap || {})
            .map(([id, data]) => ({ id, ...data }))
            .sort((a, b) => a.timestamp - b.timestamp);
    }, [messagesMap]);

    // Scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    // Mark as read
    useEffect(() => {
        if (!database || !schoolId || !messages.length) return;
        const unreadUpdates: { [key: string]: any } = {};
        let hasUnread = false;
        messages.forEach(msg => {
            if (msg.sender === 'school' && !msg.read) {
                unreadUpdates[`/directorMessages/${schoolId}/messages/${msg.id}/read`] = true;
                hasUnread = true;
            }
        });
        if (hasUnread) {
            update(ref(database), unreadUpdates).catch(console.error);
        }
    }, [messages, database, schoolId]);

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                toast({ variant: 'destructive', title: "Picha Kubwa", description: "Tafadhali chagua picha isiyozidi 2MB." });
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => setSelectedImage(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const handleSendMessage = async () => {
        if (!database || !profile || (!newMessage.trim() && !selectedImage) || isSending) return;
        
        setIsSending(true);
        try {
            // First, ensure conversation metadata exists (important for Director-initiated chats)
            const schoolRefNode = ref(database, `directorMessages/${schoolId}`);
            await update(schoolRefNode, {
                schoolId: schoolId,
                schoolName: schoolName,
            });

            const messagesRef = ref(database, `directorMessages/${schoolId}/messages`);
            const messageData: any = {
                text: newMessage.trim(),
                timestamp: serverTimestamp(),
                sender: 'director',
                schoolId: schoolId,
                schoolName: schoolName,
                senderName: profile.name || 'Director',
                senderRole: 'Director',
                read: false,
            };

            if (selectedImage) {
                messageData.imageUrl = selectedImage;
            }
            
            await push(messagesRef, messageData);
            setNewMessage('');
            setSelectedImage(null);
        } catch (error: any) {
            console.error("Failed to send:", error);
            toast({ variant: 'destructive', title: "Hitilafu", description: error.message || "Imeshindikana kutuma ujumbe." });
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

    return (
        <div className="flex flex-col h-full bg-background overflow-hidden">
            <header className="p-4 border-b bg-muted/20 flex items-center gap-4 shrink-0">
                <Button variant="ghost" size="icon" className="md:hidden" onClick={onClose}>
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div className="flex-1 min-w-0">
                    <h2 className="font-bold text-lg uppercase tracking-tight truncate">{schoolName}</h2>
                    <p className="text-xs text-muted-foreground font-mono truncate">{schoolId}</p>
                </div>
            </header>
            <ScrollArea className="flex-1 bg-background/50">
                <div className="p-4 space-y-4">
                    {messages.map(msg => (
                        <div key={msg.id} className={cn("flex items-end gap-2 group", msg.sender === 'director' ? 'justify-end' : 'justify-start')}>
                           {msg.sender === 'school' && (
                                <Avatar className="h-8 w-8">
                                    <AvatarFallback>{msg.senderName?.charAt(0) || 'S'}</AvatarFallback>
                                </Avatar>
                           )}
                           <div className="flex flex-col max-w-[85%] md:max-w-[70%]">
                                <div className={cn(
                                    "rounded-xl px-4 py-2 shadow-sm border relative",
                                    msg.sender === 'director' ? "bg-primary text-primary-foreground rounded-br-none border-primary/20" : "bg-white rounded-bl-none border-slate-100"
                                )}>
                                    {msg.sender === 'school' && (
                                        <p className="text-[10px] font-black mb-1 opacity-70 uppercase tracking-tighter">{msg.senderName || msg.schoolName} ({msg.senderRole})</p>
                                    )}
                                    {msg.imageUrl && (
                                        <div className="mb-2 relative group-item overflow-hidden rounded-lg border bg-black/5">
                                            <Image 
                                                src={msg.imageUrl} 
                                                alt="Attached" 
                                                width={400} 
                                                height={300} 
                                                className="cursor-zoom-in hover:opacity-95 transition-opacity" 
                                                onClick={() => setZoomedImage(msg.imageUrl || null)}
                                            />
                                            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-item-hover:opacity-100 transition-opacity">
                                                <Button size="icon" variant="secondary" className="h-7 w-7 rounded-full shadow-md" onClick={() => setZoomedImage(msg.imageUrl || null)}>
                                                    <Maximize2 className="h-3.5 w-3.5" />
                                                </Button>
                                                <a href={msg.imageUrl} download={`MRS_Image_${msg.id}.png`} className="h-7 w-7 bg-white/90 hover:bg-white flex items-center justify-center rounded-full text-black shadow-md">
                                                    <Download className="h-3.5 w-3.5" />
                                                </a>
                                            </div>
                                        </div>
                                    )}
                                    {msg.text && <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
                                    <div className="flex items-center justify-end gap-2 mt-1">
                                        <p className="text-[9px] opacity-70 font-mono">
                                            {msg.timestamp ? formatDistanceToNow(new Date(msg.timestamp), { addSuffix: true }) : ''}
                                        </p>
                                        {msg.sender === 'director' && (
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
                    {messages.length === 0 && (
                        <div className="text-center py-20 opacity-20">
                            <PlusCircle className="mx-auto h-12 w-12 mb-2" />
                            <p className="text-sm font-bold uppercase">Anzisha mazungumzo mapya.</p>
                        </div>
                    )}
                </div>
            </ScrollArea>
            <footer className="p-4 border-t bg-muted/10 shrink-0">
                {selectedImage && (
                    <div className="mb-3 relative inline-block">
                        <Image src={selectedImage} alt="Preview" width={100} height={100} className="rounded-lg border-2 border-primary shadow-lg" />
                        <Button variant="destructive" size="icon" className="h-6 w-6 absolute -top-2 -right-2 rounded-full" onClick={() => setSelectedImage(null)}>
                            <X className="h-3 w-3" />
                        </Button>
                    </div>
                )}
                <div className="flex gap-2 items-end">
                    <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageSelect} />
                    <Button variant="outline" size="icon" className="shrink-0 h-10 w-10 border-primary/20 hover:bg-primary/5" onClick={() => fileInputRef.current?.click()} disabled={isSending}>
                        <ImageIcon className="h-5 w-5 text-primary" />
                    </Button>
                    <Input 
                        placeholder="Andika jibu hapa..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                        disabled={isSending}
                        className="necta-input min-h-[40px]"
                    />
                    <Button onClick={handleSendMessage} disabled={(!newMessage.trim() && !selectedImage) || isSending} className="necta-button shrink-0 h-10">
                        {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                </div>
            </footer>

            {/* Image Zoom Dialog */}
            <Dialog open={!!zoomedImage} onOpenChange={(open) => !open && setZoomedImage(null)}>
                <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/95 border-none">
                    <DialogHeader className="p-4 absolute top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/50 to-transparent">
                        <DialogTitle className="text-white flex justify-between items-center pr-8">
                            <span>Kagua Picha</span>
                            <div className="flex items-center gap-2">
                                <a 
                                    href={zoomedImage || '#'} 
                                    download="MRS_Image.png" 
                                    className="flex items-center gap-2 text-xs bg-primary px-4 py-2 rounded-full text-white hover:bg-primary/90 transition-colors shadow-lg"
                                    onClick={(e) => !zoomedImage && e.preventDefault()}
                                >
                                    <Download className="h-4 w-4" /> Pakua Sasa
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
                                alt="Zoomed Chat" 
                                fill 
                                className="object-contain cursor-zoom-out"
                            />
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default function SchoolMessagesPage() {
    const database = useDatabase();
    const { profile, loading: profileLoading } = useUserProfile();
    const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const conversationsQuery = useMemo(() => (database ? ref(database, 'directorMessages') : null), [database]);
    const { data: allMessagesBySchool, loading: conversationsLoading } = useList<{ schoolName: string; messages: { [key:string]: DirectorMessage } }>(conversationsQuery);
    
    const schoolsQuery = useMemo(() => (database ? ref(database, 'public-school-info') : null), [database]);
    const { data: allSchools, loading: schoolsLoading } = useList<PublicSchoolInfo>(schoolsQuery);

    const conversations = useMemo<Conversation[]>(() => {
        if (!allMessagesBySchool) return [];
        return allMessagesBySchool.map(schoolData => {
            const messagesMap = schoolData.messages || {};
            const messagesArr = Object.values(messagesMap);
            if (messagesArr.length === 0) return null;
            messagesArr.sort((a, b) => b.timestamp - a.timestamp);
            const lastMsg = messagesArr[0];
            return {
                schoolId: schoolData.id,
                schoolName: schoolData.schoolName || lastMsg?.schoolName || 'Shule Isiyojulikana',
                lastMessage: lastMsg.imageUrl ? '[Picha]' : lastMsg.text,
                lastMessageTimestamp: lastMsg.timestamp,
                unreadCount: messagesArr.filter(m => !m.read && m.sender === 'school').length,
                messages: messagesMap
            };
        }).filter((c): c is Conversation => c !== null)
          .sort((a,b) => b.lastMessageTimestamp - a.lastMessageTimestamp);
    }, [allMessagesBySchool]);

    const displaySchools = useMemo(() => {
        if (!allSchools) return [];
        const activeIds = new Set(conversations.map(c => c.schoolId));
        
        // Combine active conversations and inactive schools
        const combined = [
            ...conversations,
            ...allSchools.filter(s => !activeIds.has(s.id)).map(s => ({
                schoolId: s.id,
                schoolName: s.name,
                lastMessage: 'Hakuna mazungumzo bado',
                lastMessageTimestamp: 0,
                unreadCount: 0,
                messages: null
            }))
        ];

        if (!searchTerm.trim()) return combined;
        return combined.filter(s => s.schoolName.toLowerCase().includes(searchTerm.toLowerCase()) || s.schoolId.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [allSchools, conversations, searchTerm]);

    const selectedConversation = useMemo(() => {
        const foundInActive = conversations.find(c => c.schoolId === selectedSchoolId);
        if (foundInActive) return foundInActive;

        const schoolInfo = allSchools?.find(s => s.id === selectedSchoolId);
        if (schoolInfo) {
            return {
                schoolId: schoolInfo.id,
                schoolName: schoolInfo.name,
                lastMessage: '',
                lastMessageTimestamp: 0,
                unreadCount: 0,
                messages: null
            };
        }
        return null;
    }, [conversations, allSchools, selectedSchoolId]);

    const loading = profileLoading || conversationsLoading || schoolsLoading;

    if (loading) {
        return <main className="flex flex-1 items-center justify-center"><div className="animate-pulse-bright"><Logo /></div></main>;
    }
    
    if (profile?.role !== 'director') return <main className="flex flex-1 items-center justify-center"><p className="font-bold text-destructive">Ufikiaji Umekataliwa.</p></main>;

    return (
        <main className="flex flex-1" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 h-[calc(100vh_-_4rem)] overflow-hidden">
                {/* Sidebar */}
                <aside className={cn("col-span-1 border-r flex flex-col bg-muted/5 h-full overflow-hidden", selectedSchoolId ? "hidden md:flex" : "flex")}>
                    <header className="p-4 border-b bg-background space-y-4 shrink-0">
                        <h1 className="text-xl font-bold tracking-tight text-sidebar-foreground">Ujumbe Kutoka Shuleni</h1>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Tafuta shule yoyote..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 necta-input h-9 text-xs" />
                        </div>
                    </header>
                    <ScrollArea className="flex-1">
                        <div className="flex flex-col">
                            {displaySchools.map(item => (
                                <button 
                                    key={item.schoolId}
                                    onClick={() => setSelectedSchoolId(item.schoolId)}
                                    className={cn(
                                        "w-full text-left p-4 border-b hover:bg-sidebar-accent transition-colors relative",
                                        selectedSchoolId === item.schoolId && "bg-sidebar-accent"
                                    )}
                                >
                                    <div className="flex justify-between items-center">
                                        <p className="font-black text-sm truncate uppercase tracking-tight">{item.schoolName}</p>
                                        <p className="text-[10px] text-muted-foreground shrink-0 ml-2">
                                            {item.lastMessageTimestamp > 0 ? formatDistanceToNow(new Date(item.lastMessageTimestamp), { addSuffix: true }) : ''}
                                        </p>
                                    </div>
                                    <div className="flex justify-between items-start mt-1 gap-4">
                                        <p className="text-[11px] text-muted-foreground truncate italic">{item.lastMessage}</p>
                                        {item.unreadCount > 0 && (
                                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white text-[10px] font-black shrink-0 animate-in zoom-in">
                                                {item.unreadCount}
                                            </span>
                                        )}
                                    </div>
                                    {item.lastMessageTimestamp === 0 && <Badge variant="secondary" className="absolute top-2 right-2 text-[8px] h-3 px-1">START CHAT</Badge>}
                                </button>
                            ))}
                        </div>
                    </ScrollArea>
                </aside>

                {/* Chat Area */}
                <section className={cn("col-span-1 md:col-span-2 lg:col-span-3 bg-background flex flex-col h-full overflow-hidden", selectedSchoolId ? "flex" : "hidden md:flex")}>
                    {selectedConversation ? (
                        <ChatView 
                            schoolId={selectedConversation.schoolId} 
                            schoolName={selectedConversation.schoolName}
                            messagesMap={selectedConversation.messages}
                            onClose={() => setSelectedSchoolId(null)}
                        />
                    ) : (
                        <div className="flex-1 flex items-center justify-center bg-muted/5">
                            <div className="text-center space-y-4 opacity-50">
                                <Logo showText={false} className="mx-auto h-20 w-20 opacity-20" />
                                <p className="text-sm font-bold uppercase tracking-widest">Chagua shule kuanza mazungumzo</p>
                            </div>
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
