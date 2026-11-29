'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useDatabase, useList } from '@/firebase';
import { ref } from 'firebase/database';
import { toast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Eye, Loader2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type SchoolData = {
    id: string;
    details?: {
        name?: string;
    };
}

export function DirectorImpersonation() {
    const [selectedSchoolId, setSelectedSchoolId] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const database = useDatabase();
    
    const schoolsQuery = useMemo(() => (database ? ref(database, 'schools') : null), [database]);
    const { data: schools, loading: schoolsLoading } = useList<SchoolData>(schoolsQuery);

    const sortedSchools = useMemo(() => {
        if (!schools) return [];
        return [...schools].sort((a, b) => (a.details?.name || '').localeCompare(b.details?.name || ''));
    }, [schools]);

    const handleImpersonate = () => {
        if (!selectedSchoolId) {
            toast({ variant: 'destructive', title: 'Error', description: 'Please select a school.' });
            return;
        }

        const schoolToImpersonate = schools?.find(s => s.id === selectedSchoolId);

        if (!schoolToImpersonate || !schoolToImpersonate.details?.name) {
            toast({
                variant: 'destructive',
                title: 'Impersonation Failed',
                description: 'The selected school could not be found or has an invalid name.',
            });
            return;
        }

        setLoading(true);
        localStorage.setItem('impersonatedSchoolId', schoolToImpersonate.id);
        localStorage.setItem('impersonatedSchoolName', schoolToImpersonate.details.name);
        
        // Perform a full page navigation to ensure state is correctly picked up on reload.
        window.location.href = '/dashboard';
    };

    return (
        <Card className="necta-results-container p-0">
            <CardHeader>
                <CardTitle className="necta-header flex items-center justify-center gap-2">
                    <Eye className="h-5 w-5" /> View as School
                </CardTitle>
                <CardDescription className="text-center">
                    Select a school from the list to view its dashboard.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex gap-2">
                <Select onValueChange={setSelectedSchoolId} value={selectedSchoolId}>
                    <SelectTrigger className="necta-input">
                        <SelectValue placeholder="Select a school..." />
                    </SelectTrigger>
                    <SelectContent>
                        {schoolsLoading ? (
                            <div className="p-2">Loading...</div>
                        ) : (
                            sortedSchools.map(school => (
                                <SelectItem key={school.id} value={school.id}>
                                    {school.details?.name || school.id}
                                </SelectItem>
                            ))
                        )}
                    </SelectContent>
                </Select>

                <Button onClick={handleImpersonate} disabled={loading || schoolsLoading || !selectedSchoolId} className="necta-button">
                    {(loading || schoolsLoading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    View
                </Button>
            </CardContent>
        </Card>
    );
}
