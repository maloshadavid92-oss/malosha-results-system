'use client';
import { useState } from 'react';
import type { Grade } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Trash2, Plus, Save } from 'lucide-react';

interface EditableGradingSchemeProps {
  gradingScheme: Grade[];
  educationLevel: 'Primary' | 'O-LEVEL' | 'A-LEVEL';
  onSave: (newScheme: Grade[]) => void;
  t: (key: string) => string;
  lang: 'sw' | 'en';
}

export function EditableGradingScheme({ gradingScheme, educationLevel, onSave, t }: EditableGradingSchemeProps) {
  const [scheme, setScheme] = useState<any[]>(() => JSON.parse(JSON.stringify(gradingScheme || [])));

  const handleInputChange = (index: number, field: keyof Grade, value: string) => {
    const newScheme = [...scheme];
    newScheme[index][field] = value;
    setScheme(newScheme);
  };

  const handleAddRow = () => {
    setScheme([...scheme, { grade: '', minScore: '', maxScore: '', points: '', description: '' }]);
  };

  const handleDeleteRow = (index: number) => {
    const newScheme = scheme.filter((_, i) => i !== index);
    setScheme(newScheme);
  };

  const handleSave = () => {
    const newSchemeForSave = scheme.map(g => {
        const points = parseInt(g.points, 10);
        return {
            ...g,
            minScore: Number(g.minScore) || 0,
            maxScore: Number(g.maxScore) || 0,
            points: isNaN(points) ? undefined : points,
        };
    });
    onSave(newSchemeForSave);
  };
  
  const showPoints = educationLevel !== 'Primary';

  return (
    <div>
        <h3 className="font-bold text-center uppercase mb-2">{t('manageGradingScheme')}</h3>
        <p className="text-center text-xs mb-4">
            {t('manageGradingSchemeDesc')}
        </p>
        <div className="overflow-x-auto">
            <table className="necta-table">
            <thead>
                <tr>
                <th className="text-center">{t('grade')}</th>
                <th className="text-center">{t('minScore')}</th>
                <th className="text-center">{t('maxScore')}</th>
                {showPoints && <th className="text-center">{t('points')}</th>}
                <th>{t('description')}</th>
                <th className="text-center w-12">{t('action')}</th>
                </tr>
            </thead>
            <tbody>
                {scheme.map((grade, index) => (
                <tr key={index}>
                    <td><Input className="necta-input h-8" value={grade.grade} onChange={(e) => handleInputChange(index, 'grade', e.target.value)} /></td>
                    <td><Input className="necta-input h-8" value={grade.minScore} onChange={(e) => handleInputChange(index, 'minScore', e.target.value)} /></td>
                    <td><Input className="necta-input h-8" value={grade.maxScore} onChange={(e) => handleInputChange(index, 'maxScore', e.target.value)} /></td>
                    {showPoints && <td><Input className="necta-input h-8" value={grade.points ?? ''} onChange={(e) => handleInputChange(index, 'points', e.target.value)} /></td>}
                    <td><Input className="necta-input h-8" value={grade.description} onChange={(e) => handleInputChange(index, 'description', e.target.value)} /></td>
                    <td className="text-center">
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteRow(index)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                    </td>
                </tr>
                ))}
            </tbody>
            </table>
        </div>
        <div className="flex justify-between mt-4">
            <Button onClick={handleAddRow} className="necta-button"><Plus className="mr-2 h-4 w-4" /> {t('addGrade')}</Button>
            <Button onClick={handleSave} className="necta-button bg-green-700 hover:bg-green-800"><Save className="mr-2 h-4 w-4" /> {t('saveChanges')}</Button>
        </div>
    </div>
  );
}
