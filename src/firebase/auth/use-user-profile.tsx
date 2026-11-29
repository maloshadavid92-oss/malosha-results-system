'use client';

import { useUser } from './use-user';
import { useObject } from '../database/use-doc';
import { useDatabase } from '..';
import { ref } from 'firebase/database';
import { useMemo, useState, useEffect } from 'react';
import type { UserProfile, TeacherProfile } from '@/lib/types';

export function useUserProfile() {
  const { user, loading: userLoading, error: userError } = useUser();
  const database = useDatabase();
  const [impersonatedSchool, setImpersonatedSchool] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !user || !database) return;

    const impersonatedId = localStorage.getItem('impersonatedSchoolId');
    const impersonatedName = localStorage.getItem('impersonatedSchoolName');
    
    if (impersonatedId && impersonatedName) {
      if (!impersonatedSchool || impersonatedSchool.id !== impersonatedId) {
        setImpersonatedSchool({ id: impersonatedId, name: impersonatedName });
      }
    } else if (impersonatedSchool !== null) {
      setImpersonatedSchool(null);
    }
  }, [user?.uid, database]);

  const teacherProfileRef = useMemo(() => {
    if (!database || !user?.uid) return null;
    return ref(database, `teachers/${user.uid}`);
  }, [database, user?.uid]);

  const adminProfileRef = useMemo(() => {
    if (!database || !user?.uid) return null;
    return ref(database, `users/${user.uid}`);
  }, [database, user?.uid]);

  const { data: teacherProfile, loading: teacherLoading, error: teacherError } = useObject<TeacherProfile>(teacherProfileRef);
  const { data: adminProfile, loading: adminLoading, error: adminError } = useObject<UserProfile>(adminProfileRef);

  const profile = useMemo(() => {
    // If we're still determining if a user is logged in, profile is null
    if (userLoading) return null;
    
    // If no user is logged in, profile is null
    if (!user) return null;

    // If we have a user, wait until we've checked both profile types
    if (teacherLoading || adminLoading) return null;

    const normalizedEmail = user.email?.toLowerCase().trim() || '';
    const isDirector = normalizedEmail === 'mifumomaster@gmail.com';

    if (adminProfile) {
      const canSwitch = isDirector || !!adminProfile.linkedSchoolId;
      if (canSwitch && impersonatedSchool) {
        return {
          ...adminProfile,
          role: 'admin' as const,
          schoolId: impersonatedSchool.id,
          schoolName: impersonatedSchool.name,
          originalSchoolName: adminProfile.schoolName,
          isImpersonating: true,
        };
      }
      const role = isDirector ? 'director' as const : 'admin' as const;
      return { ...adminProfile, role, isImpersonating: false };
    }
    
    if (teacherProfile) {
      return { ...teacherProfile, role: 'teacher' as const };
    }

    return null;
  }, [user, userLoading, adminProfile, adminLoading, teacherProfile, teacherLoading, impersonatedSchool]);

  const overallLoading = useMemo(() => {
    if (userLoading) return true;
    if (!user) return false;
    // If we have a user but both checks haven't completed, we are still loading
    return teacherLoading || adminLoading;
  }, [userLoading, user, teacherLoading, adminLoading]);

  return useMemo(() => ({ 
    user, 
    profile, 
    loading: overallLoading, 
    error: userError || teacherError || adminError 
  }), [user, profile, overallLoading, userError, teacherError, adminError]);
}
