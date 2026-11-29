'use client';

import { useState, useEffect } from 'react';

export function useStudentSession() {
    const [session, setSession] = useState<{ studentId: string; schoolId: string } | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        try {
            const studentId = localStorage.getItem('studentId');
            const schoolId = localStorage.getItem('schoolId');
            if (studentId && schoolId) {
                setSession({ studentId, schoolId });
            }
        } catch (e) {
            console.error('Could not access localStorage.');
        } finally {
            setLoading(false);
        }
    }, []);

    return { session, loading };
}
