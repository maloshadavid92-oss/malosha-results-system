
'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

interface SettingsListCardProps {
  description: string;
  items: (string | number)[] | undefined;
  hiddenItems?: string[];
  onAddItem: (item: string) => void;
  onDeleteItem: (item: string) => void;
  onToggleVisibility?: (item: string, isVisible: boolean) => void;
  inputPlaceholder: string;
  itemTypeName: string;
  inputType?: string;
  t: (key: string) => string;
  lang: 'sw' | 'en';
}

export function SettingsListCard({
  description,
  items,
  hiddenItems = [],
  onAddItem,
  onDeleteItem,
  onToggleVisibility,
  inputPlaceholder,
  itemTypeName,
  inputType = 'text',
  t,
}: SettingsListCardProps) {
  const [newItem, setNewItem] = useState('');

  const handleAdd = () => {
    if (newItem.trim()) {
      onAddItem(newItem.trim());
      setNewItem('');
    }
  };

  return (
    <div>
        <p className="text-center text-xs mb-4">{description}</p>
        <div className="flex w-full max-w-sm items-center space-x-2 mx-auto">
          <Input
            type={inputType}
            placeholder={inputPlaceholder}
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            className="necta-input"
          />
          <Button onClick={handleAdd} className="necta-button"><Plus className="mr-2 h-4 w-4" /> {t('add')}</Button>
        </div>
        <div className="mt-4 overflow-x-auto">
            <table className="necta-table">
                <tbody>
                    {items && items.length > 0 ? (
                        items.map((item) => {
                            const isHidden = hiddenItems.includes(String(item));
                            return (
                                <tr key={String(item)} className={cn(isHidden ? "opacity-50" : "")}>
                                    <td className="text-left flex items-center gap-3">
                                        <span className={cn("font-bold", isHidden ? "line-through" : "")}>{item}</span>
                                        {isHidden && <span className="text-[9px] font-black uppercase text-destructive tracking-widest">[ DISABLED ]</span>}
                                    </td>
                                    <td className="text-right w-24">
                                        <div className="flex items-center justify-end gap-2">
                                            {onToggleVisibility && (
                                                <Switch 
                                                    checked={!isHidden} 
                                                    onCheckedChange={(val) => onToggleVisibility(String(item), val)}
                                                    className="scale-75"
                                                />
                                            )}
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon">
                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                    <AlertDialogTitle>{t('confirmDeleteTitle')}</AlertDialogTitle>
                                                    <AlertDialogDescription
                                                        dangerouslySetInnerHTML={{
                                                            __html: t('confirmDeleteDesc')?.replace('{item}', `<b>${item}</b>`) || ''
                                                        }}
                                                    />
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => onDeleteItem(String(item))} className="bg-destructive hover:bg-destructive/90">
                                                            {t('delete')}
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </td>
                                </tr>
                            )
                        })
                    ) : (
                        <tr>
                            <td colSpan={2} className="text-center h-24">{t('noItemsAdded').replace('{itemTypeName}', itemTypeName)}</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    </div>
  );
}
