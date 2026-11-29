'use client';

import { useMemo } from 'react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { useList, useDatabase, useUserProfile } from '@/firebase';
import { ref, query, orderByChild } from 'firebase/database';
import { Skeleton } from '@/components/ui/skeleton';
import { PerformanceData } from '@/lib/types';


export function Overview() {
    const database = useDatabase();
    const { profile, loading: profileLoading } = useUserProfile();

    const performanceQuery = useMemo(
        () => (database && profile?.schoolId ? query(ref(database, `schools/${profile.schoolId}/performance`), orderByChild('name')) : null),
        [database, profile]
    );
    const { data: performanceData, loading: dataLoading } = useList<PerformanceData>(performanceQuery);

    const chartConfig = {
    '2023': {
      label: '2023',
      color: 'hsl(var(--primary))',
    },
    '2022': {
      label: '2022',
      color: 'hsl(var(--secondary))',
    },
  };
  
  const loading = dataLoading || profileLoading;

  if (loading) {
    return (
      <div className="w-full h-[350px]">
        <Skeleton className="w-full h-full" />
      </div>
    );
  }

  return (
    <ChartContainer config={chartConfig} className="min-h-[200px] w-full h-[350px]">
        <BarChart data={performanceData || []} accessibilityLayer>
          <XAxis
            dataKey="name"
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `${value}%`}
          />
          <Tooltip cursor={{fill: 'hsl(var(--background))'}} content={<ChartTooltipContent />} />
          <Legend />
          <Bar dataKey="2022" fill="var(--color-2022)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="2023" fill="var(--color-2023)" radius={[4, 4, 0, 0]} />
        </BarChart>
    </ChartContainer>
  );
}
