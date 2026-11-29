'use client';
import type { Division } from '@/lib/types';

interface DivisionSchemeCardProps {
  divisionScheme: Division[] | undefined;
  educationLevel: string | undefined;
}

export function DivisionSchemeCard({ divisionScheme, educationLevel }: DivisionSchemeCardProps) {
  if (!divisionScheme || divisionScheme.length === 0) {
    return null;
  }

  return (
    <div>
      <h3 className="font-bold text-center uppercase mb-2">Division Scheme</h3>
      <p className="text-center text-xs mb-4">
        This is the current division calculation scheme for the <span className="font-bold">{educationLevel}</span> level based on total points.
      </p>
      <div className="overflow-x-auto">
        <table className="necta-table">
          <thead>
            <tr>
              <th className="text-center">Division</th>
              <th className="text-center">Min Points</th>
              <th className="text-center">Max Points</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {divisionScheme.map((div) => (
              <tr key={div.division}>
                <td className="font-medium text-center">{div.division}</td>
                <td className="text-center">{div.minPoints}</td>
                <td className="text-center">{div.maxPoints}</td>
                <td>{div.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
