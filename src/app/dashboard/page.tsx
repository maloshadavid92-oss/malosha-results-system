'use client';

import { useUserProfile } from '@/firebase';
import { SchoolDashboard } from './components/school-dashboard';
import { TeacherDashboard } from './components/teacher-dashboard';
import { Logo } from '@/components/logo';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function DashboardPage() {
  const { user, profile, loading } = useUserProfile();
  const router = useRouter();

  const isDirector = profile?.role === 'director';
  const isTeacher = profile?.role === 'teacher';
  const isImpersonating = profile?.isImpersonating;
  const isDemoUser = user?.email === 'maloshadavid66@gmail.com';

  useEffect(() => {
    if (!loading && isDirector && !isImpersonating) {
      router.push('/dashboard/director');
    }
  }, [loading, isDirector, isImpersonating, router]);

  if (loading || !user || (isDirector && !isImpersonating)) {
    return (
      <main className="fixed inset-0 flex items-center justify-center bg-background z-[1000]">
        <div className="flex flex-col items-center justify-center">
            <div className="animate-pulse-bright">
                <Logo showText={false} />
            </div>
        </div>
      </main>
    );
  }

  if (isTeacher) {
    return <TeacherDashboard />;
  }

  // Admin dashboard (or impersonating director)
  return (
    <main className="flex flex-1 flex-col items-center p-4 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
        <div className="w-full max-w-7xl">
          <SchoolDashboard isDemoUser={isDemoUser} />
        </div>
    </main>
  );
}
