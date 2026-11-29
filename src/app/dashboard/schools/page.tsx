
'use client';

import { useDatabase, useList, useUserProfile, useObject } from '@/firebase';
import { ref, update, remove, child, push } from 'firebase/database';
import { useMemo, useState, useEffect } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Settings, CheckCircle, Hourglass, Lock, ShieldX, Send, Trash2, User, Phone, Check, CheckCheck, ClipboardCopy, ImageIcon, ShieldCheck, Upload, AlertCircle, MegaphoneOff, GraduationCap, Banknote, Wallet, Save, ArrowLeftRight, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import type { UserProfile, TeacherProfile, PublicSchoolInfo, SystemConfig, AuditLog } from '@/lib/types';
import { toast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { Logo } from '@/components/logo';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

function ManagementControls({ school, database, allUsers, allTeachers, allSchools, markAsSeen, profile }: { school: PublicSchoolInfo, database: any, allUsers: UserProfile[] | null, allTeachers: TeacherProfile[] | null, allSchools: PublicSchoolInfo[] | null, markAsSeen: (id: string) => void, profile: any }) {
    const [schoolName, setSchoolName] = useState(school.name || '');
    const [isSavingName, setIsSavingName] = useState(false);
    const [logoUrl, setLogoUrl] = useState(school.schoolLogoUrl || '');
    const [isSavingLogo, setIsSavingLogo] = useState(false);
    const [lockdownMessage, setLockdownMessage] = useState(school.systemLockdownMessage || '');
    const [customModMessage, setCustomModMessage] = useState(school.customModificationMessage || '');
    const [paidAmount, setPaidAmount] = useState<string>(school.paymentAmount ? String(school.paymentAmount) : '');
    const [isSavingPayment, setIsSavingPayment] = useState(false);
    
    const [selectedTargetSchoolId, setSelectedTargetSchoolId] = useState('');
    const [isLinking, setIsLinking] = useState(false);

    const schoolAdmin = useMemo(() => {
        return allUsers?.find(u => u.schoolId === school.id && u.role === 'admin');
    }, [allUsers, school.id]);

    useEffect(() => {
        setSchoolName(school.name || '');
        setLogoUrl(school.schoolLogoUrl || '');
        setLockdownMessage(school.systemLockdownMessage || '');
        setCustomModMessage(school.customModificationMessage || '');
        setPaidAmount(school.paymentAmount ? String(school.paymentAmount) : '');
        if (schoolAdmin?.linkedSchoolId) setSelectedTargetSchoolId(schoolAdmin.linkedSchoolId);
        else setSelectedTargetSchoolId('none');
    }, [school, schoolAdmin]);

    const logActivity = async (action: string, details: string) => {
        if (!database || !profile) return;
        const log: Omit<AuditLog, 'id'> = {
            userName: profile.name || 'Director',
            userEmail: profile.email || 'N/A',
            userPhone: profile.phone || 'N/A',
            userRole: 'director',
            schoolName: school.name,
            schoolId: school.id,
            action,
            details,
            timestamp: Date.now()
        };
        await push(ref(database, 'auditLogs'), log);
    };

    const handleSaveName = async () => {
      if (!schoolName.trim()) { toast({ variant: 'destructive', title: 'Invalid Name', description: 'School name cannot be empty.' }); return; }
      setIsSavingName(true);
      try {
          const updates: { [key: string]: any } = {};
          const newName = schoolName.trim();
          const oldName = school.name;
          const schoolId = school.id;
          
          updates[`/schools/${schoolId}/details/name`] = newName;
          updates[`/public-school-info/${schoolId}/name`] = newName;
          
          if (allUsers) {
              allUsers.forEach(user => {
                  if (user.schoolId === schoolId) {
                      updates[`/users/${user.id}/schoolName`] = newName;
                  }
              });
          }
          if (allTeachers) {
              allTeachers.forEach(teacher => {
                  if (teacher.schoolId === schoolId) {
                      updates[`/teachers/${teacher.id}/schoolName`] = newName;
                  }
              });
          }
          
          await update(ref(database), updates);
          await logActivity("UPDATE_SCHOOL_NAME", `Alibadili jina la shule kutoka "${oldName}" kwenda "${newName}"`);
          toast({ title: "Name Updated Globally" });
      } catch (error) {
          toast({ variant: "destructive", title: "Update Failed" });
      } finally { setIsSavingName(false); }
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 1024 * 1024) {
                toast({ variant: 'destructive', title: 'Picha ni kubwa', description: 'Nembo isizidi 1MB.' });
                return;
            }
            setIsSavingLogo(true);
            const reader = new FileReader();
            reader.onloadend = async () => {
                const base64 = reader.result as string;
                try {
                    const updates: { [key: string]: any } = {};
                    updates[`/schools/${school.id}/settings/schoolLogoUrl`] = base64;
                    updates[`/public-school-info/${school.id}/schoolLogoUrl`] = base64;
                    await update(ref(database), updates);
                    setLogoUrl(base64);
                    toast({ title: "Logo Updated Successfully" });
                } catch (err) {
                    toast({ variant: 'destructive', title: "Logo Update Failed" });
                } finally {
                    setIsSavingLogo(false);
                }
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleStatusChange = async (schoolId: string, newStatus: 'pending' | 'active' | 'blocked') => {
      if (!database) return;
      const updates: { [key: string]: any } = {};
      updates[`/schools/${schoolId}/details/status`] = newStatus;
      updates[`/public-school-info/${schoolId}/status`] = newStatus;
      try { 
          await update(ref(database), updates); 
          await logActivity("CHANGE_SCHOOL_STATUS", `Alibadili hadhi ya shule kuwa: ${newStatus.toUpperCase()}`);
          toast({ title: "Status Updated" }); 
      }
      catch (error) { toast({ variant: "destructive", title: "Update Failed" }); }
    };

    const handleLinkSchool = async () => {
        if (!database || !schoolAdmin) return;
        setIsLinking(true);
        try {
            const targetSchool = allSchools?.find(s => s.id === selectedTargetSchoolId);
            const updates: Record<string, any> = {};
            
            if (selectedTargetSchoolId === 'none') {
                updates[`/users/${schoolAdmin.id}/linkedSchoolId`] = null;
                updates[`/users/${schoolAdmin.id}/linkedSchoolName`] = null;
            } else if (targetSchool) {
                updates[`/users/${schoolAdmin.id}/linkedSchoolId`] = targetSchool.id;
                updates[`/users/${schoolAdmin.id}/linkedSchoolName`] = targetSchool.name;
            }

            await update(ref(database), updates);
            toast({ variant: 'success', title: 'Link Updated', description: selectedTargetSchoolId === 'none' ? 'School link removed.' : `Linked to ${targetSchool?.name}` });
        } catch (e) {
            toast({ variant: 'destructive', title: 'Link Failed' });
        } finally {
            setIsLinking(false);
        }
    };

    const handleLockToggle = async (schoolId: string, newLockState: boolean) => {
      if (!database) return;
      const updates: { [key: string]: any } = {};
      updates[`/schools/${schoolId}/settings/isSystemLocked`] = newLockState;
      updates[`/public-school-info/${schoolId}/isSystemLocked`] = newLockState;
      try { 
          await update(ref(database), updates); 
          await logActivity("TOGGLE_SYSTEM_LOCK", `${newLockState ? 'Alifunga' : 'Alifungua'} mfumo wa shule hii.`);
          toast({ title: newLockState ? 'System Locked' : 'System Unlocked' }); 
      }
      catch (error) { toast({ variant: "destructive", title: "Update Failed" }); }
    };

    const handleHideAnnouncementsToggle = async (schoolId: string, newState: boolean) => {
      if (!database) return;
      const updates: { [key: string]: any } = {};
      updates[`/schools/${schoolId}/settings/hideDirectorAnnouncements`] = newState;
      updates[`/public-school-info/${schoolId}/hideDirectorAnnouncements`] = newState;
      try { await update(ref(database), updates); toast({ title: newState ? 'Announcements Hidden' : 'Announcements Visible' }); }
      catch (error) { toast({ variant: "destructive", title: "Update Failed" }); }
    };

    const handleModificationMessageToggle = async (schoolId: string, newState: boolean) => {
      if (!database) return;
      const updates: { [key: string]: any } = {};
      updates[`/schools/${schoolId}/settings/showModificationMessage`] = newState;
      updates[`/public-school-info/${schoolId}/showModificationMessage`] = newState;
      try { await update(ref(database), updates); toast({ title: "Modification alert updated" }); }
      catch (error) { toast({ variant: "destructive", title: "Update Failed" }); }
    };

    const handleSavePaidAmount = async () => {
        if (!database || isSavingPayment) return;
        setIsSavingPayment(true);
        const amount = parseFloat(paidAmount) || 0;
        const updates: { [key: string]: any } = {};
        updates[`/schools/${school.id}/details/paymentAmount`] = amount;
        updates[`/public-school-info/${school.id}/paymentAmount`] = amount;
        try {
            await update(ref(database), updates);
            await logActivity("UPDATE_PAYMENT", `Alisave malipo ya TSh ${amount.toLocaleString()}`);
            toast({ title: 'Payment Saved' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Imeshindikana' });
        } finally {
            setIsSavingPayment(false);
        }
    };

    const handlePortalActivation = async (teacherId: string, teacherName: string, val: boolean) => {
        if (!database) return;
        try {
            await update(ref(database, `teachers/${teacherId}/portalData/settings`), { isActivated: val });
            await logActivity("PORTAL_ACTIVATION", `${val ? 'Aliwasha' : 'Alizima'} portal ya mwalimu ${teacherName}`);
            toast({ title: val ? "Portal Activated" : "Portal Deactivated" });
        } catch (e) {
            toast({ variant: 'destructive', title: "Update Failed" });
        }
    };

    const handleSaveCustomModMessage = async (schoolId: string) => {
      if (!database) return;
      const updates: { [key: string]: any } = {};
      updates[`/schools/${schoolId}/settings/customModificationMessage`] = customModMessage;
      updates[`/public-school-info/${schoolId}/customModificationMessage`] = customModMessage;
      try { await update(ref(database), updates); toast({ title: 'Message updated' }); }
      catch (error) { toast({ variant: 'destructive', title: 'Update Failed' }); }
    };

    return (
        <Accordion type="multiple" className="w-full pt-2 mt-2 border-t">
          <AccordionItem value="identity-settings">
              <AccordionTrigger className="text-sm py-1 hover:no-underline" onClick={() => markAsSeen(school.id)}><User className="mr-2 h-4 w-4" />School Identity</AccordionTrigger>
              <AccordionContent className="pt-2 space-y-4">
                  <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase font-black">Edit School Name</Label>
                      <div className="flex gap-2">
                          <Input value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="h-9 necta-input text-xs" />
                          <Button size="sm" className="h-9" onClick={handleSaveName} disabled={isSavingName}>
                              {isSavingName ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                          </Button>
                      </div>
                  </div>
                  <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase font-black">Edit School Logo</Label>
                      <div className="flex items-center gap-3">
                          <div className="h-10 w-10 relative rounded-full border overflow-hidden shrink-0">
                                <Image src={logoUrl || 'https://i.imgur.com/2zHHfrt.jpeg'} alt="Logo" fill className="object-cover" />
                          </div>
                          <div className="flex-1 relative">
                              <Input type="file" accept="image/*" onChange={handleLogoUpload} className="h-9 necta-input text-[10px] py-1.5" disabled={isSavingLogo} />
                              {isSavingLogo && <div className="absolute inset-0 bg-white/50 flex items-center justify-center rounded"><Loader2 className="h-4 w-4 animate-spin" /></div>}
                          </div>
                      </div>
                  </div>
              </AccordionContent>
          </AccordionItem>
          <AccordionItem value="payment-settings">
              <AccordionTrigger className="text-sm py-1 hover:no-underline" onClick={() => markAsSeen(school.id)}><Banknote className="mr-2 h-4 w-4" />School Payment</AccordionTrigger>
              <AccordionContent className="pt-2">
                  <div className="space-y-2">
                      <Label className="text-xs">Amount Paid (TSh)</Label>
                      <div className="flex gap-2">
                          <Input type="number" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} className="h-8 necta-input" />
                          <Button size="sm" className="h-8" onClick={handleSavePaidAmount} disabled={isSavingPayment}>
                              {isSavingPayment ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                          </Button>
                      </div>
                  </div>
              </AccordionContent>
          </AccordionItem>
          <AccordionItem value="link-settings">
              <AccordionTrigger className="text-sm py-1 hover:no-underline" onClick={() => markAsSeen(school.id)}><ArrowLeftRight className="mr-2 h-4 w-4" />Link Account Switch</AccordionTrigger>
              <AccordionContent className="pt-2 space-y-3">
                  <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl">
                      <p className="text-[10px] font-bold text-blue-900 leading-tight">Kuunganisha shule itamruhusu Admin wa hapa kuhama kwenda shule ya pili kwa mguso mmoja wa button.</p>
                  </div>
                  <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase font-black">Link To School:</Label>
                      <div className="flex gap-2">
                        <Select onValueChange={setSelectedTargetSchoolId} value={selectedTargetSchoolId}>
                            <SelectTrigger className="h-9 necta-input text-xs">
                                <SelectValue placeholder="Chagua shule lengwa..." />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">Ondoa Link (None)</SelectItem>
                                {allSchools?.filter(s => s.id !== school.id).sort((a,b) => (a.name || '').localeCompare(b.name || '')).map(s => (
                                    <SelectItem key={s.id} value={s.id}>{s.name || s.id}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button size="sm" className="h-9" onClick={handleLinkSchool} disabled={isLinking || !schoolAdmin}>
                            {isLinking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        </Button>
                      </div>
                  </div>
              </AccordionContent>
          </AccordionItem>
          <AccordionItem value="status-settings">
              <AccordionTrigger className="text-sm py-1 hover:no-underline" onClick={() => markAsSeen(school.id)}><ShieldCheck className="mr-2 h-4 w-4" />Manage Access</AccordionTrigger>
              <AccordionContent className="pt-2 space-y-4">
                  <div className="flex gap-1 justify-center">
                    <Button variant="ghost" size="sm" className={cn("h-8 text-xs", (school.status || 'pending') === 'pending' ? 'bg-primary text-white' : '')} onClick={() => handleStatusChange(school.id, 'pending')}>Pending</Button>
                    <Button variant="ghost" size="sm" className={cn("h-8 text-xs", school.status === 'active' ? 'bg-primary text-white' : '')} onClick={() => handleStatusChange(school.id, 'active')}>Active</Button>
                    <Button variant="ghost" size="sm" className={cn("h-8 text-xs", school.status === 'blocked' ? 'bg-destructive text-white' : '')} onClick={() => handleStatusChange(school.id, 'blocked')}>Blocked</Button>
                  </div>
                   <div className="flex items-center justify-between pt-2 border-t">
                      <Label className="text-xs font-bold text-yellow-700">System Lock</Label>
                      <Switch checked={school.isSystemLocked || false} onCheckedChange={(isChecked) => handleLockToggle(school.id, isChecked)} />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t">
                      <Label className="text-xs font-bold text-red-700 flex items-center gap-2"><MegaphoneOff className="h-3 w-3" /> Hide Announcements</Label>
                      <Switch checked={school.hideDirectorAnnouncements || false} onCheckedChange={(isChecked) => handleHideAnnouncementsToggle(school.id, isChecked)} />
                  </div>
                  <div className="flex items-center justify-between pt-2">
                      <Label className="text-xs font-bold text-blue-700">Modification Alert (90 Days)</Label>
                      <Switch checked={school.showModificationMessage ?? true} onCheckedChange={(isChecked) => handleModificationMessageToggle(school.id, isChecked)} />
                  </div>
                  {(school.showModificationMessage ?? true) && (
                      <div className="space-y-2">
                          <Label className="text-[10px] uppercase font-black">Custom Mod Message</Label>
                          <Textarea value={customModMessage} onChange={(e) => setCustomModMessage(e.target.value)} onBlur={() => handleSaveCustomModMessage(school.id)} placeholder="Ujumbe mbadala wa siku 90..." className="necta-input text-xs" rows={2} />
                      </div>
                  )}
              </AccordionContent>
          </AccordionItem>
          <AccordionItem value="teacher-portals">
              <AccordionTrigger className="text-sm py-1 hover:no-underline" onClick={() => markAsSeen(school.id)}><GraduationCap className="mr-2 h-4 w-4" />Teacher Portals</AccordionTrigger>
              <AccordionContent className="pt-2 space-y-2">
                  {allTeachers?.filter(t => t.schoolId === school.id).map(teacher => (
                      <div key={teacher.id} className="flex items-center justify-between p-2 border rounded bg-background/50">
                          <div className="flex flex-col">
                              <span className="text-[10px] font-black">{teacher.name}</span>
                              <span className="text-[8px] text-muted-foreground">{teacher.phone}</span>
                          </div>
                          <Switch 
                            checked={teacher.portalData?.settings?.isActivated === true} 
                            onCheckedChange={(val) => handlePortalActivation(teacher.id!, teacher.name, val)}
                          />
                      </div>
                  ))}
              </AccordionContent>
          </AccordionItem>
        </Accordion>
    );
}

export default function ManageSchoolsPage() {
  const database = useDatabase();
  const { profile, loading: profileLoading } = useUserProfile();
  const [activeTab, setActiveTab] = useState('pending');
  const [schoolToDelete, setSchoolToDelete] = useState<PublicSchoolInfo | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [seenSchools, setSeenSchools] = useState<Set<string>>(new Set());

  useEffect(() => {
    const seen = new Set<string>();
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('seen_school_')) seen.add(key.replace('seen_school_', ''));
    }
    setSeenSchools(seen);
  }, []);

  const markAsSeen = (schoolId: string) => {
      localStorage.setItem(`seen_school_${schoolId}`, 'true');
      setSeenSchools(prev => {
          const newSet = new Set(prev);
          newSet.add(schoolId);
          return newSet;
      });
  };

  const schoolsQuery = useMemo(() => (database ? ref(database, 'public-school-info') : null), [database]);
  const { data: schools, loading: schoolsLoading } = useList<PublicSchoolInfo>(schoolsQuery);
  const usersQuery = useMemo(() => (database ? ref(database, 'users') : null), [database]);
  const { data: allUsers } = useList<UserProfile>(usersQuery);
  const teachersRef = useMemo(() => (database ? ref(database, 'teachers') : null), [database]);
  const { data: allTeachers } = useList<TeacherProfile>(teachersRef);

  const filteredSchools = useMemo(() => {
    if (!schools) return [];
    const searchMatch = schools.filter(school => !searchTerm || (school.name || '').toLowerCase().includes(searchTerm.toLowerCase()));
    return searchMatch.filter(school => {
        const status = school.status || 'pending';
        const isLocked = school.isSystemLocked === true;
        if (activeTab === 'all') return true;
        if (activeTab === 'pending') return status === 'pending';
        if (activeTab === 'active') return status === 'active' && !isLocked;
        if (activeTab === 'locked') return isLocked;
        if (activeTab === 'blocked') return status === 'blocked';
        return true;
    }).sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [schools, activeTab, searchTerm]);

  const handleDeleteSchool = async () => {
    if (!schoolToDelete || !database || !profile) return;
    const updates: { [key: string]: null | undefined } = {};
    updates[`/schools/${schoolToDelete.id}`] = null;
    updates[`/public-school-info/${schoolToDelete.id}`] = null;
    
    // Also delete associated director chats
    updates[`/directorMessages/${schoolToDelete.id}`] = null;

    try {
        await update(ref(database), updates);
        
        // Audit Log for safety
        const log: Omit<AuditLog, 'id'> = {
            userName: profile.name || 'Director',
            userEmail: profile.email || 'N/A',
            userPhone: profile.phone || 'N/A',
            userRole: 'director',
            schoolName: schoolToDelete.name,
            schoolId: schoolToDelete.id,
            action: 'DELETE_SCHOOL',
            details: `Alifuta kabisa shule ya ${schoolToDelete.name} (${schoolToDelete.id}) kutoka kwenye mfumo.`,
            timestamp: Date.now()
        };
        await push(ref(database, 'auditLogs'), log);

        toast({ title: "School Deleted Permanently" });
        setSchoolToDelete(null);
    } catch (error) {
        toast({ variant: "destructive", title: "Deletion Failed" });
    }
  };

  if (profileLoading || schoolsLoading) return <main className="flex flex-1 items-center justify-center"><Loader2 className="animate-spin"/></main>;

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <div className="w-full max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">Manage Schools</h1>
        
        <div className="necta-results-container p-0 mt-8">
          <div className="px-4 py-4 mb-4 flex gap-4"><Input placeholder="Tafuta shule kwa jina au ID..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="necta-input" /></div>
          <Tabs defaultValue="pending" onValueChange={setActiveTab} className="px-4">
              <TabsList className="grid w-full grid-cols-5 gap-2 h-auto">
                  <TabsTrigger value="pending">Pending</TabsTrigger>
                  <TabsTrigger value="active">Active</TabsTrigger>
                  <TabsTrigger value="locked">Locked</TabsTrigger>
                  <TabsTrigger value="blocked">Blocked</TabsTrigger>
                  <TabsTrigger value="all">All</TabsTrigger>
              </TabsList>
          </Tabs>
           <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 px-4 py-4">
              {filteredSchools.map((school) => (
                  <Card key={school.id} className={cn("relative overflow-hidden", seenSchools.has(school.id) ? "" : "border-red-500 border-2 shadow-lg")}>
                        <div className="absolute inset-0 opacity-10 pointer-events-none flex items-center justify-center">
                            <Image src={school.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg'} alt="Logo" width={100} height={100} className="rounded-full object-cover" />
                        </div>
                        <CardHeader className="relative z-10">
                            <CardTitle className="text-base flex items-center justify-between gap-2">
                                <span className="truncate">{school.name}</span>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive shrink-0" onClick={() => setSchoolToDelete(school)}><Trash2 className="h-4 w-4"/></Button>
                            </CardTitle>
                            <CardDescription className="flex items-center justify-between">
                                <span>{school.id} | {school.adminPhone}</span>
                                {school.paymentAmount ? (
                                    <Badge className="bg-green-600 text-white text-[10px] font-black h-5">
                                        TSh {school.paymentAmount.toLocaleString()}
                                    </Badge>
                                ) : (
                                    <Badge variant="outline" className="text-[10px] font-black h-5 text-red-500 border-red-200">
                                        NOT PAID
                                    </Badge>
                                )}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="relative z-10 pt-0">
                            <p className="text-xs font-bold text-muted-foreground uppercase">{school.adminName}</p>
                            <ManagementControls school={school} database={database} allUsers={allUsers} allTeachers={allTeachers} allSchools={schools} markAsSeen={markAsSeen} profile={profile} />
                        </CardContent>
                  </Card>
              ))}
          </div>
        </div>
      </div>
      <AlertDialog open={!!schoolToDelete} onOpenChange={(open) => !open && setSchoolToDelete(null)}>
        <AlertDialogContent className="rounded-[2rem]">
            <AlertDialogHeader><AlertDialogTitle className="font-black uppercase tracking-tight">Warning: Irreversible Deletion</AlertDialogTitle><AlertDialogDescription>Hii itafuta kabisa <strong>{schoolToDelete?.name}</strong> pamoja na ID yake, watumiaji wake, na rekodi zote za matokeo. Kitendo hiki hakiwezi kutenguliwa.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDeleteSchool} className="bg-destructive hover:bg-destructive/90 rounded-full font-bold">YES, DELETE FOREVER</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
