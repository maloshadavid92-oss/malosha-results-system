'use client';

import { useState, useMemo } from 'react';
import { useDatabase, useList } from '@/firebase';
import { ref, push, remove, update } from 'firebase/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Quote, Plus, Trash2, Loader2, Save, Sparkles, Lightbulb, History, CheckCircle2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { SystemQuote } from '@/lib/types';
import { ScrollArea } from '@/components/ui/scroll-area';

const defaultQuotesList = [
    { quote: "Education is the most powerful weapon which you can use to change the world.", author: "Nelson Mandela", type: 'quote' },
    { quote: "The roots of education are bitter, but the fruit is sweet.", author: "Aristotle", type: 'quote' },
    { quote: "Education is the passport to the future, for tomorrow belongs to those who prepare for it today.", author: "Malcolm X", type: 'quote' },
    { quote: "Believe you can and you're halfway there.", author: "Theodore Roosevelt", type: 'quote' },
    { quote: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill", type: 'quote' },
    { quote: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin", type: 'quote' },
    { quote: "Learning never exhausts the mind.", author: "Leonardo da Vinci", type: 'quote' },
    { quote: "Change is the end result of all true learning.", author: "Leo Buscaglia", type: 'quote' },
    { quote: "The only person who is educated is the one who has learned how to learn and change.", author: "Carl Rogers", type: 'quote' },
    { quote: "Education is the kindling of a flame, not the filling of a vessel.", author: "Socrates", type: 'quote' },
    { quote: "Ulijua? Unaweza kuhifadhi picha yako ya pasipoti moja kwa moja kutoka kwenye simu yako na itaonekana kwenye ripoti zako zote.", author: "MRS System Guide", type: 'edu' },
    { quote: "Kupitia MRS, mzazi anaweza kuona mwenendo wa mtoto kwa mwaka mzima kupitia kipengele cha 'Annual Report' kilichopo kwenye menu.", author: "MRS System Guide", type: 'edu' },
    { quote: "Namba Siri (Serial Number) yako ni ufunguo wa matokeo yako. Hakikisha huitoi kwa mtu asiyehusika kwa ajili ya usalama wa data zako.", author: "MRS System Guide", type: 'edu' },
    { quote: "Ukitaka kuwasiliana na Mkuu wa Shule kutoa maoni au kero, tumia kipengele cha 'Contact Headmaster' kilichopo kwenye menu yako.", author: "MRS System Guide", type: 'edu' },
    { quote: "Unaweza kupakua kitambulisho chako cha mwanafunzi (Digital ID Card) na kukichapisha kwa ajili ya utambulisho rasmi shuleni.", author: "MRS System Guide", type: 'edu' },
    { quote: "MRS inakupa uchambuzi wa ufaulu wako kwa kila somo ili ujue wapi unahitaji kuongeza bidii zaidi kufikia malengo yako.", author: "MRS System Guide", type: 'edu' },
    { quote: "Kila mtihani unaofanyika shuleni, rekodi zake zinakaa kwenye akaunti yako milele. Unaweza kuzirejea hata baada ya miaka mingi kupita.", author: "MRS System Guide", type: 'edu' },
    { quote: "Ulijua? Mfumo huu unakupa nukuu mpya ya motisha kila siku ili kukuandaa kisaikolojia kwa ajili ya masomo yako.", author: "MRS System Guide", type: 'edu' }
];

export function MotivationManager() {
    const database = useDatabase();
    const quotesRef = ref(database, 'systemQuotes');
    const { data: quotes, loading } = useList<SystemQuote>(quotesRef);

    const [newQuote, setNewQuote] = useState('');
    const [author, setAuthor] = useState('Unknown');
    const [type, setType] = useState<'quote' | 'edu'>('quote');
    const [isSaving, setIsSaving] = useState(false);
    const [isSeeding, setIsSeeding] = useState(false);

    const handleAddQuote = async () => {
        if (!newQuote.trim() || !database) return;
        setIsSaving(true);
        try {
            await push(quotesRef, {
                quote: newQuote.trim(),
                author: author.trim() || 'Unknown',
                type: type,
                timestamp: Date.now()
            });
            setNewQuote('');
            setAuthor('Unknown');
            toast({ title: 'Nukuu Imeongezwa!', variant: 'success' });
        } catch (e) {
            toast({ variant: 'destructive', title: 'Hitilafu' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!database) return;
        try {
            await remove(ref(database, `systemQuotes/${id}`));
            toast({ title: 'Nukuu Imefutwa', variant: 'destructive' });
        } catch (e) {
            toast({ variant: 'destructive', title: 'Hitilafu' });
        }
    };

    const handleSeedDefaults = async () => {
        if (!database) return;
        setIsSeeding(true);
        try {
            const updates: Record<string, any> = {};
            defaultQuotesList.forEach(q => {
                const newKey = push(quotesRef).key;
                if (newKey) {
                    updates[`systemQuotes/${newKey}`] = {
                        ...q,
                        timestamp: Date.now()
                    };
                }
            });
            await update(ref(database), updates);
            toast({ title: 'Nukuu za Awali Zimepakiwa!', variant: 'success' });
        } catch (e) {
            toast({ variant: 'destructive', title: 'Hitilafu ya Seeding' });
        } finally {
            setIsSeeding(false);
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            {/* Add New Quote Card */}
            <Card className="border-none shadow-2xl bg-white rounded-[2.5rem] overflow-hidden">
                <CardHeader className="bg-[#4a148c] text-white p-6">
                    <CardTitle className="flex items-center gap-3 text-lg uppercase font-black tracking-tight">
                        <Plus className="h-6 w-6" /> Ongeza Nukuu Mpya
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Aina ya Nukuu</Label>
                            <Select value={type} onValueChange={(v: any) => setType(v)}>
                                <SelectTrigger className="necta-input h-11">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="quote">Filosofia / Motisha (General Quote)</SelectItem>
                                    <SelectItem value="edu">MRS System Insight (Educational Tip)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Mwandishi / Chanzo</Label>
                            <Input value={author} onChange={e => setAuthor(e.target.value)} className="necta-input h-11 font-bold" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Maneno ya Nukuu</Label>
                        <Textarea 
                            value={newQuote} 
                            onChange={e => setNewQuote(e.target.value)} 
                            placeholder="Andika nukuu hapa..." 
                            className="necta-input min-h-[100px] text-lg font-medium italic"
                        />
                    </div>
                    <Button onClick={handleAddQuote} disabled={isSaving || !newQuote.trim()} className="w-full h-14 rounded-2xl necta-button font-black uppercase tracking-widest text-base shadow-xl shadow-primary/20">
                        {isSaving ? <Loader2 className="animate-spin h-5 w-5 mr-2" /> : <Save className="h-5 w-5 mr-2" />}
                        Hifadhi Nukuu
                    </Button>
                </CardContent>
            </Card>

            {/* List & Archive */}
            <Card className="border-none shadow-2xl bg-white rounded-[2.5rem] overflow-hidden">
                <CardHeader className="bg-slate-900 text-white p-6 flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="text-lg uppercase font-black tracking-tight">Kabrasha la Nukuu</CardTitle>
                        <CardDescription className="text-slate-400 font-medium">Zote zinazozunguka kwenye Dashibodi nchini kote.</CardDescription>
                    </div>
                    <div className="flex items-center gap-3">
                        <Badge className="bg-primary px-3 h-7 font-black">{quotes?.length || 0} ITEMS</Badge>
                        <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={handleSeedDefaults} 
                            disabled={isSeeding}
                            className="bg-white/10 text-white border-white/20 hover:bg-white hover:text-black h-8 font-black text-[9px] uppercase tracking-widest"
                        >
                            {isSeeding ? <Loader2 className="animate-spin h-3 w-3 mr-1"/> : <History className="h-3 w-3 mr-1" />}
                            Seed System Defaults
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <ScrollArea className="h-[500px]">
                        <div className="divide-y divide-slate-100">
                            {loading ? (
                                <div className="py-20 flex justify-center"><Loader2 className="animate-spin h-10 w-10 text-primary opacity-20"/></div>
                            ) : quotes?.sort((a,b) => b.timestamp - a.timestamp).map(q => (
                                <div key={q.id} className="p-6 hover:bg-muted/10 transition-colors flex gap-6 items-start">
                                    <div className={cn(
                                        "h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 border shadow-sm",
                                        q.type === 'edu' ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-indigo-50 text-indigo-600 border-indigo-100"
                                    )}>
                                        {q.type === 'edu' ? <Lightbulb className="h-6 w-6" /> : <Quote className="h-6 w-6" />}
                                    </div>
                                    <div className="flex-1 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Badge variant="outline" className={cn(
                                                "text-[8px] font-black uppercase tracking-widest h-5",
                                                q.type === 'edu' ? "text-emerald-600 border-emerald-200" : "text-indigo-600 border-indigo-200"
                                            )}>
                                                {q.type === 'edu' ? 'MRS INSIGHT' : 'GENERAL QUOTE'}
                                            </Badge>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-red-300 hover:text-red-600 rounded-full" onClick={() => handleDelete(q.id!)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                        <p className="text-sm font-bold text-slate-800 italic leading-snug">"{q.quote}"</p>
                                        <div className="flex items-center gap-2">
                                            <div className="h-px w-6 bg-slate-200"></div>
                                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{q.author}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {!loading && quotes?.length === 0 && (
                                <div className="py-40 text-center opacity-30 italic flex flex-col items-center gap-4">
                                    <Quote className="h-16 w-16" />
                                    <p className="font-black uppercase tracking-[0.2em]">Hakuna nukuu bado kwenye database.</p>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>
        </div>
    );
}
