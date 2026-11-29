'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Hourglass, LogIn, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function TeacherPendingPage() {
    const router = useRouter();
    const [schoolName, setSchoolName] = useState('');
    const [adminName, setAdminName] = useState('');

    useEffect(() => {
        setSchoolName(sessionStorage.getItem('pending_school_name') || 'shule yako');
        setAdminName(sessionStorage.getItem('pending_admin_name') || 'Mkuu wa Shule');
    }, []);

    return (
        <main className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 p-4">
            <Card className="w-full max-w-lg text-center shadow-2xl border-2 border-primary/20">
                <CardHeader className="bg-primary/5 pb-8">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100 text-yellow-600 mb-4 animate-pulse">
                        <Hourglass className="h-8 w-8" />
                    </div>
                    <CardTitle className="text-2xl font-black uppercase tracking-tight">Usajili Unasubiri Uthibitisho</CardTitle>
                    <CardDescription className="text-sm font-medium">Asante kwa kujisajili kama mwalimu kwenye mfumo wa MRS.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 py-8">
                    <div className="space-y-4">
                        <p className="text-base text-foreground leading-relaxed">
                            Maombi yako ya kujiunga na shule ya <strong className="text-primary uppercase">{schoolName}</strong> yamepokelewa na sasa yanasubiri kuthibitishwa na Mkuu wa Shule, <strong className="text-primary">{adminName}</strong> kupitia ofisi ya taaluma.
                        </p>
                        <div className="p-4 bg-muted/50 rounded-xl border border-dashed border-primary/30">
                            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1">HATUA INAYOFUATA:</p>
                            <p className="text-sm text-foreground">Tafadhali mjulishe Mkuu wako wa shule kuwa umejisajili ili aweze kuingia kwenye <strong>Academic Office</strong> na kukupitisha.</p>
                        </div>
                        <p className="text-xs text-muted-foreground italic">
                            Utaweza kuingia kwenye akaunti yako mara tu usajili wako utakapothibitishwa.
                        </p>
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-3 bg-muted/5 pt-6">
                    <Button className="w-full necta-button h-11 font-bold" onClick={() => router.push('/login')}>
                        <LogIn className="mr-2 h-4 w-4" />
                        Rudi Kwenye Kuingia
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
