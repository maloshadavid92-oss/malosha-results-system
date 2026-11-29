'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Lock, LogIn, ShieldAlert, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function TeacherBlockedPage() {
    const router = useRouter();
    const [schoolName, setSchoolName] = useState('');
    const [adminName, setAdminName] = useState('');

    useEffect(() => {
        setSchoolName(sessionStorage.getItem('blocked_school_name') || 'shule yako');
        setAdminName(sessionStorage.getItem('blocked_admin_name') || 'Mkuu wa Shule');
    }, []);

    return (
        <main className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 p-4">
            <Card className="w-full max-w-lg text-center border-destructive border-2 shadow-2xl">
                <CardHeader className="bg-destructive/5 pb-8">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600 mb-4">
                        <ShieldAlert className="h-8 w-8" />
                    </div>
                    <CardTitle className="text-2xl font-black uppercase text-destructive tracking-tight">Akaunti Imefungiwa</CardTitle>
                    <CardDescription className="text-sm font-medium text-destructive/80">Ufikiaji wako wa mfumo umesitishwa.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 py-8">
                    <div className="space-y-4">
                        <p className="text-base text-foreground leading-relaxed">
                            Akaunti yako katika shule ya <strong className="text-primary uppercase">{schoolName}</strong> imezuiliwa na uongozi wa shule. Kwa sasa huna idhini ya kuingia na kuona matokeo.
                        </p>
                        <div className="p-4 bg-red-50 rounded-xl border border-red-100">
                            <p className="text-sm text-red-900 font-medium">
                                Tafadhali wasiliana na Mkuu wa Shule, <strong>{adminName}</strong>, kwa maelezo zaidi kuhusu hali ya akaunti yako.
                            </p>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-3 bg-muted/5 pt-6">
                    <Button className="w-full bg-red-600 hover:bg-red-700 text-white h-11 font-bold" onClick={() => router.push('/login')}>
                        <LogIn className="mr-2 h-4 w-4" />
                        Jaribu Kuingia Tena
                    </Button>
                    <Button variant="ghost" asChild className="w-full text-xs">
                        <Link href="/">
                            <ArrowLeft className="mr-2 h-3 w-3" />
                            Rudi Ukurasa wa Mwanzo
                        </Link>
                    </Button>
                </CardFooter>
            </Card>
        </main>
    );
}
