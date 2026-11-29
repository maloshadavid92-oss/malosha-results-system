'use client';

import { useRouter } from 'next/navigation';
import { useAuth, useDatabase, useObject } from '@/firebase';
import { signOut } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { LogOut, CreditCard, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMemo } from 'react';
import { ref } from 'firebase/database';
import type { SystemConfig } from '@/lib/types';

export default function PaymentPage() {
    const router = useRouter();
    const auth = useAuth();
    const database = useDatabase();
    const { toast } = useToast();

    const configRef = useMemo(() => (database ? ref(database, 'systemConfig') : null), [database]);
    const { data: systemConfig, loading: configLoading } = useObject<SystemConfig>(configRef);

    const handleLogout = async () => {
        if (auth) {
            await signOut(auth);
            toast({ title: 'Umetoka', description: 'Umetoka kwenye mfumo.' });
            router.push('/login');
        }
    };

    return (
        <main className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 p-4">
            <Card className="w-full max-w-lg shadow-2xl border-primary/20">
                <CardHeader className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100 text-yellow-600">
                        <CreditCard className="h-6 w-6" />
                    </div>
                    <CardTitle className="mt-4 text-2xl font-bold uppercase tracking-tight">Uthibitisho Unasubiriwa</CardTitle>
                    <CardDescription>Ili kuwezesha akaunti yako ya shule, tafadhali kamilisha malipo hapa chini.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="text-center bg-primary/5 p-6 rounded-2xl border-2 border-dashed border-primary/20">
                        <p className="text-xs font-black text-primary uppercase tracking-widest mb-1">KIASI CHA KULIPA</p>
                        {configLoading ? <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" /> : (
                            <p className="text-5xl font-black text-slate-900">TSh {systemConfig?.price?.toLocaleString() || '30,000'}/=</p>
                        )}
                        <p className="font-bold text-slate-500 mt-2">Malipo ya Mara Moja, Matumizi ya Maisha Yote</p>
                    </div>
                    <div className="rounded-2xl border bg-background p-6 space-y-4">
                        <h3 className="font-black uppercase text-xs text-muted-foreground tracking-widest">Maelekezo ya Malipo:</h3>
                        <div className="space-y-4">
                            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                                <p className="text-[10px] font-bold text-slate-400 uppercase">Simu (M-Pesa/Tigo/Halotel)</p>
                                <p className="text-lg font-mono font-bold text-primary">0785 197 452</p>
                                <p className="text-xs font-bold">Jina: DAVID MALOSHA</p>
                            </div>
                            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                                <p className="text-[10px] font-bold text-slate-400 uppercase">Benki (NBC)</p>
                                <p className="text-lg font-mono font-bold text-primary">028216015475</p>
                                <p className="text-xs font-bold">Jina: DAVID MALOSHA AMOSI</p>
                            </div>
                        </div>
                        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
                            <p className="text-sm font-bold text-yellow-900">
                                MUHIMU: Baada ya malipo, tuma picha ya muamala WhatsApp namba 0785 197 452 ili mkurugenzi awashe akaunti yako.
                            </p>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-3">
                    <Button className="w-full h-12 font-bold text-lg" onClick={() => router.push('/login')}>Nimeishalipa, Ingia Angalia Hali</Button>
                    <Button variant="ghost" className="w-full text-slate-500" onClick={handleLogout}>
                        <LogOut className="mr-2 h-4 w-4" />
                        Toka na Urudi Baadaye
                    </Button>
                </CardFooter>
            </Card>
        </main>
    );
}
