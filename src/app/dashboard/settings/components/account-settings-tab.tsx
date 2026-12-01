'use client';

import { useState } from 'react';
import { useDatabase, useUserProfile } from '@/firebase';
import { ref, update } from 'firebase/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Camera, Loader2, Save, User, Building, Phone, Lock, KeyRound, CheckCircle2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

export function AccountSettingsTab({ settings, t }: { settings: any, t: any }) {
  const { user, profile } = useUserProfile();
  const database = useDatabase();
  
  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [schoolName, setSchoolName] = useState(profile?.schoolName || '');
  const [academicPassword, setAcademicPassword] = useState(settings?.academicOfficePassword || '');
  const [settingsPassword, setSettingsPassword] = useState(settings?.settingsPassword || '');
  
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && database && user) {
      if (file.size > 1024 * 1024) {
        toast({ variant: 'destructive', title: 'Picha ni kubwa mno', description: 'Tafadhali chagua picha isiyozidi 1MB.' });
        return;
      }
      setIsUploading(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        try {
          await update(ref(database, `users/${user.uid}`), { photoUrl: base64 });
          toast({ title: 'Profile picture updated' });
        } catch (err) {
          toast({ variant: 'destructive', title: 'Failed to upload photo' });
        } finally {
          setIsUploading(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveAll = async () => {
    if (!database || !user || !profile?.schoolId) return;
    setIsSaving(true);
    
    const updates: Record<string, any> = {};
    const schoolId = profile.schoolId;

    // User Profile Updates
    updates[`users/${user.uid}/name`] = name.trim();
    updates[`users/${user.uid}/phone`] = phone.trim();
    updates[`users/${user.uid}/schoolName`] = schoolName.trim();

    // School Data Updates (Only if it's the admin or director)
    if (profile.role === 'admin' || profile.role === 'director') {
        updates[`schools/${schoolId}/details/name`] = schoolName.trim();
        updates[`public-school-info/${schoolId}/name`] = schoolName.trim();
    }
    
    // System Passwords (Settings)
    updates[`schools/${schoolId}/settings/academicOfficePassword`] = academicPassword.trim();
    updates[`schools/${schoolId}/settings/settingsPassword`] = settingsPassword.trim();

    try {
      await update(ref(database), updates);
      toast({ variant: 'success', title: t('success'), description: 'Taarifa zimesasishwa kikamilifu.' });
    } catch (err: any) {
      toast({ variant: 'destructive', title: t('error'), description: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Card className="border-2 border-primary/10 shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
        <CardHeader className="bg-primary/5 border-b p-8">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="relative group">
              <Avatar className="h-32 w-32 border-4 border-white shadow-2xl">
                <AvatarImage src={profile?.photoUrl} className="object-cover" />
                <AvatarFallback className="bg-primary text-white text-4xl font-black">
                  {profile?.name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <Label className="absolute bottom-0 right-0 h-10 w-10 bg-primary text-white rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:scale-110 transition-transform border-2 border-white">
                {isUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
                <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} disabled={isUploading} />
              </Label>
            </div>
            <div className="text-center md:text-left space-y-1">
              <CardTitle className="text-2xl font-black uppercase text-slate-800">{profile?.name || 'User Name'}</CardTitle>
              <CardDescription className="font-bold text-primary uppercase tracking-widest">{profile?.schoolName || 'School Name'}</CardDescription>
              <div className="flex flex-wrap justify-center md:justify-start gap-2 mt-2">
                <Badge variant="outline" className="bg-white font-black text-[10px] tracking-widest">ID: {profile?.schoolId}</Badge>
                <Badge className="bg-indigo-600 text-white font-black text-[10px] tracking-widest uppercase">{profile?.role}</Badge>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* Account Info */}
            <div className="space-y-6">
              <h3 className="font-black text-xs uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                <User className="h-4 w-4" /> Personal Information
              </h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-indigo-600 ml-1">Full Name (Username)</Label>
                  <Input value={name} onChange={e => setName(e.target.value)} className="necta-input h-11 bg-slate-50/50" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-indigo-600 ml-1">Phone Number</Label>
                  <Input value={phone} onChange={e => setPhone(e.target.value)} className="necta-input h-11 bg-slate-50/50" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Email Address</Label>
                  <Input value={profile?.email ?? ''} disabled className="necta-input h-11 bg-muted/20 opacity-50" />
                </div>
              </div>
            </div>

            {/* School Info */}
            <div className="space-y-6">
              <h3 className="font-black text-xs uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                <Building className="h-4 w-4" /> School Registration
              </h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-indigo-600 ml-1">School Name</Label>
                  <Input value={schoolName} onChange={e => setSchoolName(e.target.value)} className="necta-input h-11 bg-slate-50/50 uppercase font-bold" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Education Level</Label>
                    <Input value={profile?.educationLevel ?? ''} disabled className="necta-input h-11 bg-muted/20 opacity-50" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">School ID</Label>
                    <Input value={profile?.schoolId ?? ''} disabled className="necta-input h-11 bg-muted/20 opacity-50 font-mono" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Separator className="opacity-10" />

          {/* Security Passwords */}
          <div className="space-y-6">
             <h3 className="font-black text-xs uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                <Lock className="h-4 w-4" /> System Access Passwords
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-indigo-600 ml-1">Academic Office Password</Label>
                  <Input value={academicPassword} onChange={e => setAcademicPassword(e.target.value)} className="necta-input h-11 bg-slate-50/50 font-mono" />
                  <p className="text-[9px] text-slate-400 italic">Nenosiri la ufikiaji wa Dashboard ya Ofisi ya Taaluma.</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-indigo-600 ml-1">Settings/Cabinet Password</Label>
                  <Input value={settingsPassword} onChange={e => setSettingsPassword(e.target.value)} className="necta-input h-11 bg-slate-50/50 font-mono" />
                  <p className="text-[9px] text-slate-400 italic">Nenosiri la ufikiaji wa Mipangilio na Benki ya Matokeo.</p>
                </div>
              </div>
          </div>

          <Button onClick={handleSaveAll} disabled={isSaving} className="w-full h-14 rounded-2xl necta-button font-black uppercase tracking-widest shadow-xl shadow-primary/20 text-base">
            {isSaving ? <Loader2 className="mr-2 h-6 w-6 animate-spin" /> : <Save className="mr-2 h-6 w-6" />}
            Hifadhi Mabadiliko Yote
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
