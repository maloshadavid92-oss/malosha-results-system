'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ref, update } from 'firebase/database';
import { useDatabase } from '@/firebase';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import type { Student } from '@/lib/types';
import { Loader2, Save } from 'lucide-react';


type FormValues = {
  name: string;
  phone?: string;
  gender?: string;
  examId?: string;
};

interface EditStudentDialogProps {
  student: Student | null;
  schoolId: string | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  t: (key: string) => string;
  lang: 'sw' | 'en';
}

export function EditStudentDialog({ student, schoolId, open, onOpenChange, onSuccess, t }: EditStudentDialogProps) {
  const database = useDatabase();
  const [isSaving, setIsSaving] = useState(false);
  
  const form = useForm<FormValues>({
    defaultValues: {
      name: '',
      phone: '',
      gender: '',
      examId: '',
    },
  });

  useEffect(() => {
    if (student) {
      form.reset({
        name: student.name || '',
        phone: student.phone || '',
        gender: student.gender || '',
        examId: student.examId || '',
      });
    }
  }, [student, form]);

  const onSubmit = async (data: FormValues) => {
    if (!student || !database || !schoolId) return;

    if (!data.name || data.name.trim().length < 2) {
      form.setError("name", { type: "manual", message: t('nameTooShort') });
      return;
    }

    setIsSaving(true);
    const updates: Record<string, any> = {};
    const studentPath = `schools/${schoolId}/students/${student.id}`;
    
    // Core updates
    updates[`${studentPath}/name`] = data.name.trim();
    updates[`${studentPath}/phone`] = data.phone?.trim() || '';
    updates[`${studentPath}/gender`] = data.gender || '';

    // Advanced: Handle Exam ID change & global index re-mapping
    if (data.examId !== student.examId) {
        // 1. Remove old index if exists
        if (student.examId) {
            const oldEncoded = student.examId.replace(/\./g, ',').replace(/\//g, '_');
            updates[`/examIdIndex/${oldEncoded}`] = null;
        }
        
        // 2. Set new examId and create new index
        const newExamId = data.examId?.trim() || '';
        updates[`${studentPath}/examId`] = newExamId;
        
        if (newExamId) {
            const newEncoded = newExamId.replace(/\./g, ',').replace(/\//g, '_');
            updates[`/examIdIndex/${newEncoded}`] = {
                schoolId: schoolId,
                studentId: student.id,
            };
        }
    }

    try {
      await update(ref(database), updates);
      toast({ title: t('success'), description: t('studentInfoUpdated'), variant: 'success' });
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error(error);
      toast({ variant: "destructive", title: t('error'), description: error.message || t('studentUpdateFailed') });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px] bg-[#e0f7fa] border-2 border-primary/20 rounded-[2.5rem] shadow-2xl overflow-hidden p-0">
        <DialogHeader className="bg-primary/10 p-6 border-b">
          <DialogTitle className="necta-header text-xl font-black">{t('editStudent')}</DialogTitle>
        </DialogHeader>
        <div className="p-8">
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase text-primary tracking-widest leading-none mb-1.5 block">{t('studentName')}</FormLabel>
                    <FormControl>
                        <Input {...field} className="necta-input h-11 font-black uppercase text-sm bg-white shadow-inner" />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel className="text-[10px] font-black uppercase text-primary tracking-widest leading-none mb-1.5 block">{t('gender')}</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                            <SelectTrigger className="necta-input h-11 font-black uppercase text-xs bg-white shadow-inner">
                                <SelectValue placeholder={t('selectGender')} />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            <SelectItem value="Male" className="font-black text-xs uppercase">{t('male')}</SelectItem>
                            <SelectItem value="Female" className="font-black text-xs uppercase">{t('female')}</SelectItem>
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />

                    <FormField
                    control={form.control}
                    name="examId"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel className="text-[10px] font-black uppercase text-primary tracking-widest leading-none mb-1.5 block">{t('examNumberHeader')}</FormLabel>
                        <FormControl>
                            <Input {...field} className="necta-input h-11 font-mono font-black uppercase text-xs bg-white shadow-inner" placeholder="SXXX/0000" />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </div>

                <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase text-primary tracking-widest leading-none mb-1.5 block">{t('parentPhoneNumber')}</FormLabel>
                    <FormControl>
                        <Input {...field} className="necta-input h-11 font-black text-sm bg-white shadow-inner" placeholder="e.g. 0785197452" />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />

                <DialogFooter className="pt-6 flex flex-col sm:flex-row gap-3">
                <DialogClose asChild>
                    <Button type="button" variant="outline" className="flex-1 h-12 rounded-2xl font-black uppercase tracking-widest text-xs border-2 border-primary/20 hover:bg-white">{t('cancel')}</Button>
                </DialogClose>
                <Button type="submit" className="necta-button flex-1 h-12 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-primary/20" disabled={isSaving}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4" />}
                    {t('saveChanges')}
                </Button>
                </DialogFooter>
            </form>
            </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
