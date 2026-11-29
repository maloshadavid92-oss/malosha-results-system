
'use client';

import { useDatabase, useList, useUserProfile } from '@/firebase';
import { ref, remove, update } from 'firebase/database';
import { useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, User, Phone, Clock, Trash2, AlertCircle, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import type { LandingMessage } from '@/lib/types';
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

export default function LandingMessagesPage() {
    const database = useDatabase();
    const { profile, loading: profileLoading } = useUserProfile();

    const messagesRef = useMemo(() => (database ? ref(database, 'landingMessages') : null), [database]);
    const { data: messages, loading: messagesLoading } = useList<LandingMessage>(messagesRef);

    const loading = profileLoading || messagesLoading;

    // Mark all as read when page is visited
    useEffect(() => {
        if (messages && messages.length > 0 && database) {
            const updates: { [key: string]: any } = {};
            let hasUnread = false;
            messages.forEach(msg => {
                if (msg.read === false) {
                    updates[`/landingMessages/${msg.id}/read`] = true;
                    hasUnread = true;
                }
            });
            if (hasUnread) {
                update(ref(database), updates).catch(console.error);
            }
        }
    }, [messages, database]);

    const sortedMessages = useMemo(() => {
        if (!messages) return [];
        return [...messages].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }, [messages]);

    const handleDelete = async (id: string) => {
        if (!database) return;
        try {
            await remove(ref(database, `landingMessages/${id}`));
            toast({ title: 'Ujumbe Umefutwa', variant: 'destructive' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Hitilafu', description: 'Imeshindikana kufuta ujumbe.' });
        }
    };

    if (loading) {
        return (
            <main className="p-4 md:p-8 space-y-6">
                <Skeleton className="h-10 w-64" />
                <div className="space-y-4">
                    {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
                </div>
            </main>
        );
    }

    if (profile?.role !== 'director') {
        return <main className="flex flex-1 items-center justify-center p-8">Huna ruhusa ya kuona ukurasa huu.</main>;
    }

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
            <div className="w-full max-max-w-7xl mx-auto space-y-6">
                <div className="flex items-center gap-3">
                    <Mail className="h-8 w-8 text-primary" />
                    <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
                        Maoni Kutoka Wavuti (Landing Page)
                    </h1>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    {sortedMessages.length > 0 ? sortedMessages.map((msg) => (
                        <Card key={msg.id} className={cn(
                            "necta-results-container p-0 overflow-hidden",
                            msg.read === false ? "border-primary border-2 bg-primary/5" : "bg-background/50"
                        )}>
                            <CardHeader className="p-4 border-b bg-muted/20 flex flex-row items-center justify-between space-y-0">
                                <div className="flex flex-wrap items-center gap-4">
                                    <div className="flex items-center gap-2">
                                        <User className="h-4 w-4 text-muted-foreground" />
                                        <span className="font-bold">{msg.name}</span>
                                        {msg.read === false && <Badge className="bg-primary text-[8px] h-4">NEW</Badge>}
                                    </div>
                                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                                        <Phone className="h-3 w-3" />
                                        <a href={`tel:${msg.phone}`} className="hover:text-primary transition-colors">{msg.phone}</a>
                                    </div>
                                    <div className="flex items-center gap-2 text-muted-foreground text-xs font-mono">
                                        <Clock className="h-3 w-3" />
                                        <span>{msg.timestamp ? format(new Date(msg.timestamp), 'dd/MM/yyyy HH:mm') : 'N/A'}</span>
                                    </div>
                                </div>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="text-destructive h-8 w-8">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Futa Ujumbe?</AlertDialogTitle>
                                            <AlertDialogDescription>Kitendo hiki hakiwezi kutenguliwa.</AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Ghairi</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDelete(msg.id!)} className="bg-destructive hover:bg-destructive/90">Futa</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </CardHeader>
                            <CardContent className="p-4 text-sm whitespace-pre-wrap leading-relaxed font-medium">
                                {msg.message}
                            </CardContent>
                        </Card>
                    )) : (
                        <div className="text-center py-20 necta-results-container">
                            <AlertCircle className="mx-auto h-12 w-12 mb-2 opacity-20" />
                            <p className="text-muted-foreground">Hakuna maoni mapya kutoka wavuti kwa sasa.</p>
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}
