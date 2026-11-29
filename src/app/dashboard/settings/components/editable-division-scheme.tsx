'use client';
import { useState } from 'react';
import type { Division } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Trash2, Plus, Save } from 'lucide-react';

interface EditableDivisionSchemeProps {
  divisionScheme: Division[] | undefined;
  educationLevel: 'Primary' | 'O-LEVEL' | 'A-LEVEL';
  onSave: (newScheme: Division[]) => void;
  t: (key: string) => string;
  lang: 'sw' | 'en';
}

export function EditableDivisionScheme({ divisionScheme, onSave, t }: EditableDivisionSchemeProps) {
  const [scheme, setScheme] = useState<any[]>(() => JSON.parse(JSON.stringify(divisionScheme || [])));

  const handleInputChange = (index: number, field: keyof Division, value: string) => {
    const newScheme = [...scheme];
    newScheme[index][field] = value;
    setScheme(newScheme);
  };

  const handleAddRow = () => {
    setScheme([...scheme, { division: '', minPoints: '', maxPoints: '', description: '' }]);
  };

  const handleDeleteRow = (index: number) => {
    const newScheme = scheme.filter((_, i) => i !== index);
    setScheme(newScheme);
  };

  const handleSave = () => {
    const newSchemeForSave = scheme.map(d => ({
        ...d,
        minPoints: Number(d.minPoints) || 0,
        maxPoints: Number(d.maxPoints) || 0,
    }));
    onSave(newSchemeForSave);
  };

  return (
    <div>
        <h3 className="font-bold text-center uppercase mb-2">{t('manageDivisionScheme')}</h3>
        <p className="text-center text-xs mb-4">
            {t('manageDivisionSchemeDesc')}
        </p>
        <div className="overflow-x-auto">
            <table className="necta-table">
            <thead>
                <tr>
                <th className="text-center">{t('division')}</th>
                <th className="text-center">{t('minPoints')}</th>
                <th className="text-center">{t('maxPoints')}</th>
                <th>{t('description')}</th>
                <th className="text-center w-12">{t('action')}</th>
                </tr>
            </thead>
            <tbody>
                {scheme.map((div, index) => (
                <tr key={index}>
                    <td><Input className="necta-input h-8" value={div.division} onChange={(e) => handleInputChange(index, 'division', e.target.value)} /></td>
                    <td><Input className="necta-input h-8" value={div.minPoints} onChange={(e) => handleInputChange(index, 'minPoints', e.target.value)} /></td>
                    <td><Input className="necta-input h-8" value={div.maxPoints} onChange={(e) => handleInputChange(index, 'maxPoints', e.target.value)} /></td>
                    <td><Input className="necta-input h-8" value={div.description} onChange={(e) => handleInputChange(index, 'description', e.target.value)} /></td>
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
            <Button onClick={handleAddRow} className="necta-button"><Plus className="mr-2 h-4 w-4" /> {t('addDivision')}</Button>
            <Button onClick={handleSave} className="necta-button bg-green-700 hover:bg-green-800"><Save className="mr-2 h-4 w-4" /> {t('saveChanges')}</Button>
        </div>
    </div>
  );
}
