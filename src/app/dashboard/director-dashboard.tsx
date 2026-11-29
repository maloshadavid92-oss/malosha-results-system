'use client';

import { useDatabase, useList, useObject } from '@/firebase';
import { ref } from 'firebase/database';
import { useMemo } from 'react';
import type { UserProfile, DirectorAnnouncement } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableRow, TableHead, TableHeader } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Building, Phone, User, Megaphone } from 'lucide-react';
import { DirectorImpersonation } from './director-impersonation';
import { DirectorAnnouncementManager } from './director-announcement-manager';

export function DirectorDashboard() {
  const database = useDatabase();

  const schoolsQuery = useMemo(
    () => (database ? ref(database, 'public-school-info') : null),
    [database]
  );
  const { data: schools, loading: schoolsLoading } = useList<any>(schoolsQuery);

  const usersQuery = useMemo(
    () => (database ? ref(database, 'users') : null),
    [database]
  );
  const { data: users, loading: usersLoading } = useList<UserProfile>(usersQuery);

  const loading = schoolsLoading || usersLoading;

  const allSchoolsData = useMemo(() => {
    if (loading || !schools || !users) {
      return [];
    }

    return schools.map(school => {
      const admin = users.find(u => u.schoolId === school.id);
      const level = school.educationLevel;

      return {
        id: school.id,
        name: school.name || 'Unknown School',
        adminName: admin?.name || 'N/A',
        adminPhone: admin?.phone || 'N/A',
        level: level || 'N/A',
      };
    }).sort((a, b) => a.name.localeCompare(b.name));

  }, [loading, schools, users]);

  const summaryStats = useMemo(() => {
    if (loading || !schools || !users) {
        return { totalSchools: 0, totalAdmins: 0 };
    }
    return {
        totalSchools: schools.length,
        totalAdmins: users.length,
    };
  }, [loading, schools, users]);

  if (loading) {
    return (
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <Skeleton className="h-8 w-1/3" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-4">
            <Skeleton className="h-48 lg:col-span-1" />
            <Skeleton className="h-96 lg:col-span-2" />
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col items-center p-4 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
        <div className="w-full max-w-7xl mx-auto space-y-4 md:space-y-8">
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
              Director's Dashboard
            </h1>

            <DirectorImpersonation />

            <DirectorAnnouncementManager />
            
            <div className="necta-results-container p-0">
                <h2 className="necta-header text-lg sm:text-xl p-4">
                    System Summary
                </h2>
                <div className="px-4">
                    <Table className="necta-table">
                        <TableHeader>
                            <TableRow>
                                <TableHead className="text-left">Metric</TableHead>
                                <TableHead className="text-right">Value</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            <TableRow>
                                <TableCell className="font-medium text-left">Total Schools</TableCell>
                                <TableCell className="text-right font-bold text-lg">{summaryStats.totalSchools}</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell className="font-medium text-left">Total Headmasters</TableCell>
                                <TableCell className="text-right font-bold text-lg">{summaryStats.totalAdmins}</TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </div>

                <h2 className="necta-header text-lg sm:text-xl p-4 mt-8">
                    Schools Overview
                </h2>
                <div className="px-4 pb-4">
                    
                    {/* Mobile View */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
                        {allSchoolsData && allSchoolsData.length > 0 ? (
                            allSchoolsData.map((school) => (
                                <Card key={school.id} className="necta-table tbody tr:nth-child(odd)">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-base flex items-center gap-2">
                                            <Building className="h-5 w-5"/>
                                            {school.name}
                                        </CardTitle>
                                        <CardDescription>{school.id} | {school.level}</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-2 text-sm">
                                        <div className="border-t pt-2">
                                            <p className="flex items-center gap-2"><User className="h-4 w-4"/> <strong>Admin:</strong> {school.adminName}</p>
                                            <p className="flex items-center gap-2"><Phone className="h-4 w-4"/> <strong>Phone:</strong> {school.adminPhone}</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))
                        ) : (
                            <p className="text-center text-muted-foreground py-8 col-span-full">No schools found.</p>
                        )}
                    </div>
                    
                    {/* Desktop View */}
                    <div className="overflow-x-auto hidden md:block">
                        <Table className="necta-table">
                            <TableHeader>
                                <TableRow>
                                    <TableHead>School Name</TableHead>
                                    <TableHead>School ID</TableHead>
                                    <TableHead>Headmaster</TableHead>
                                    <TableHead>Phone</TableHead>
                                    <TableHead>Level</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                            {allSchoolsData && allSchoolsData.length > 0 ? (
                                allSchoolsData.map((school) => (
                                <TableRow key={school.id}>
                                    <TableCell className="font-medium">{school.name}</TableCell>
                                    <TableCell>{school.id}</TableCell>
                                    <TableCell>{school.adminName}</TableCell>
                                    <TableCell>{school.adminPhone}</TableCell>
                                    <TableCell>{school.level}</TableCell>
                                </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                <TableCell colSpan={5} className="text-center h-24">
                                    No schools found.
                                </TableCell>
                                </TableRow>
                            )}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            </div>
        </div>
    </main>
  );
}
