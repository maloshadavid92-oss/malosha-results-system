'use client';

import { DirectorDashboard } from '@/app/dashboard/components/director-dashboard';
import { useRouter } from 'next/navigation';
import { useUserProfile } from '@/firebase';

export default function DirectorDashboardPage() {
  const { profile, loading } = useUserProfile();
  const router = useRouter();

  if (!loading && profile && profile.role !== 'director') {
    router.push('/dashboard');
    return null;
  }
  
  return <DirectorDashboard />;
}
