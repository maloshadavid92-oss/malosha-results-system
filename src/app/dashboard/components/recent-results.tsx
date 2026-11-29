
'use client';

import { useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useList, useDatabase, useUserProfile } from '@/firebase';
import { ref, query, orderByChild, limitToLast } from 'firebase/database';
import { Skeleton } from '@/components/ui/skeleton';
import { StudentResult } from '@/lib/types';

export function RecentResults() {
  const database = useDatabase();
  const { profile, loading: profileLoading } = useUserProfile();

  const resultsQuery = useMemo(
    () =>
      database && profile?.schoolId
        ? query(ref(database, `schools/${profile.schoolId}/results`), orderByChild('createdAt'), limitToLast(7))
        : null,
    [database, profile]
  );
  const { data: recentResults, loading: dataLoading } = useList<StudentResult>(resultsQuery);
  
  const loading = dataLoading || profileLoading;

  const sortedResults = useMemo(() => {
    return recentResults ? [...recentResults].reverse() : [];
  }, [recentResults]);

  if (loading) {
    return (
      <div className="space-y-2" style={{maxHeight: '350px'}}>
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-auto" style={{maxHeight: '350px'}}>
      <Table className="necta-table">
        <TableHeader>
          <TableRow>
            <TableHead>Student</TableHead>
            <TableHead>Class</TableHead>
            <TableHead>Subject</TableHead>
            <TableHead>Exam</TableHead>
            <TableHead className="text-right">Grade</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedResults && sortedResults.map((result) => (
            <TableRow key={result.id}>
              <TableCell>
                <div className="font-medium">{result.studentName}</div>
                <div className="hidden text-sm text-muted-foreground md:inline">
                  {result.studentId}
                </div>
              </TableCell>
              <TableCell>{result.class}{result.stream ? ` - ${result.stream}`: ''}</TableCell>
              <TableCell>{result.subject}</TableCell>
              <TableCell>{result.examType}</TableCell>
              <TableCell className="text-right">{result.grade}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
       {!sortedResults?.length && (
          <div className="text-center p-4 text-muted-foreground">
            No recent results found.
          </div>
        )}
    </div>
  );
}
