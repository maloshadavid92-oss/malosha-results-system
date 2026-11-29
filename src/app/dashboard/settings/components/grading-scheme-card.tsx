'use client';
import type { Grade } from '@/lib/types';

interface GradingSchemeCardProps {
  gradingScheme: Grade[] | undefined;
  educationLevel: string | undefined;
  t: (key: string) => string;
  lang: 'sw' | 'en';
}

export function GradingSchemeCard({ gradingScheme, educationLevel, t }: GradingSchemeCardProps) {
  return (
    <div>
      <h3 className="font-bold text-center uppercase mb-2">{t('gradingScheme')}</h3>
      <p className="text-center text-xs mb-4">
        {t('gradingSchemeDesc').replace('{educationLevel}', educationLevel || '')}
      </p>
      <div className="overflow-x-auto">
        <table className="necta-table">
          <thead>
            <tr>
              <th className="text-center">{t('grade')}</th>
              <th className="text-center">{t('minScore')}</th>
              <th className="text-center">{t('maxScore')}</th>
              {educationLevel !== 'Primary' && <th className="text-center">{t('points')}</th>}
              <th>{t('description')}</th>
            </tr>
          </thead>
          <tbody>
            {gradingScheme && gradingScheme.length > 0 ? (
              gradingScheme.map((grade) => (
                <tr key={grade.grade}>
                  <td className="font-medium text-center">{grade.grade}</td>
                  <td className="text-center">{grade.minScore}</td>
                  <td className="text-center">{grade.maxScore}</td>
                   {educationLevel !== 'Primary' && <td className="text-center">{grade.points ?? 'N/A'}</td>}
                  <td>{grade.description}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={educationLevel !== 'Primary' ? 5 : 4} className="text-center h-24">
                  {t('noGradingScheme')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
