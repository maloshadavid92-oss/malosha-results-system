
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { useAuth, useDatabase, useList } from '@/firebase';
import { ref, set, runTransaction, serverTimestamp, get } from 'firebase/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Mail, Lock, User, School, Phone, Eye, EyeOff, ArrowLeft, AlertCircle } from 'lucide-react';
import { educationLevels, sources, getDefaultClassesForLevel, getDefaultSubjectsForLevel, streams, defaultYears, examTypes, aLevelCombinations } from '@/lib/data';
import { getDefaultGradingScheme } from '@/lib/grading';
import { getDefaultDivisionScheme } from '@/lib/divisions';
import Image from 'next/image';
import type { UserProfile, PublicSchoolInfo } from '@/lib/types';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [phone, setPhone] = useState('');
  const [educationLevel, setEducationLevel] = useState('');
  const [source, setSource] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const auth = useAuth();
  const database = useDatabase();
  const router = useRouter();
  const { toast } = useToast();
  
  // Use public-school-info for better accuracy in duplicate detection
  const publicSchoolsQuery = useMemo(() => (database ? ref(database, 'public-school-info') : null), [database]);
  const { data: allPublicSchools, loading: schoolsLoading } = useList<PublicSchoolInfo>(publicSchoolsQuery);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !database || !educationLevel) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please fill all fields, including education level.',
      });
      return;
    }
    setLoading(true);

    // --- 1. ROBUST DUPLICATE NAME CHECK ---
    if (allPublicSchools) {
        const normalizedNew = schoolName.toLowerCase().trim().replace(/[\s-.,]/g, '');
        const duplicate = allPublicSchools.find(s => 
            (s.name || '').toLowerCase().trim().replace(/[\s-.,]/g, '') === normalizedNew
        );

        if (duplicate) {
            toast({
                variant: 'destructive',
                title: 'Usajili Umeshindikana',
                description: `Shule ya "${schoolName}" tayari imesajiliwa kwenye mfumo na ID ${duplicate.id}. Huwezi kusajili shule ile ile mara mbili.`,
                duration: 7000,
            });
            setLoading(false);
            return;
        }
    }

    try {
      const normalizedEmail = email.toLowerCase().trim();
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        normalizedEmail,
        password
      );
      const user = userCredential.user;

      // --- 2. SECURE COUNTER INCREMENT ---
      const counterRef = ref(database, 'counters/schoolCount');
      const transactionResult = await runTransaction(counterRef, (currentData) => {
        return (currentData || 0) + 1;
      });

      if (!transactionResult.committed) {
        throw new Error("Failed to generate school ID. Please try again.");
      }

      // --- 3. PARANOID ID FINDER (PREVENTS OVERWRITING EXISTING DATA) ---
      let newSchoolId = '';
      let currentTry = transactionResult.snapshot.val();
      let isUnique = false;

      // This loop ensures that even if the counter is out of sync, 
      // we never overwrite an existing school node.
      while (!isUnique) {
          const tempId = `S${String(currentTry).padStart(3, '0')}`;
          const checkRef = ref(database, `public-school-info/${tempId}`);
          const checkSnap = await get(checkRef);
          
          if (!checkSnap.exists()) {
              newSchoolId = tempId;
              isUnique = true;
          } else {
              currentTry++; // ID already exists (overlap detected), move to next
          }
      }

      // If we had to skip some IDs to find a unique one, sync the counter back to the new peak
      if (currentTry > transactionResult.snapshot.val()) {
          await set(ref(database, 'counters/schoolCount'), currentTry);
      }

      const schoolDataRef = ref(database, `schools/${newSchoolId}`);
      const publicSchoolDataRef = ref(database, `public-school-info/${newSchoolId}`);

      const userProfileRef = ref(database, 'users/' + user.uid);
      await set(userProfileRef, {
        name,
        schoolName,
        schoolId: newSchoolId,
        phone,
        educationLevel,
        source,
        email: user.email?.toLowerCase().trim(),
        role: 'admin'
      });

      const level = educationLevel as 'O-LEVEL' | 'A-LEVEL' | 'Primary';
      
      const settingsData = {
        educationLevel: level,
        classes: getDefaultClassesForLevel(level as any),
        streams: level === 'A-LEVEL' ? aLevelCombinations : streams,
        subjects: getDefaultSubjectsForLevel(level as any),
        examTypes: examTypes,
        years: defaultYears,
        gradingScheme: getDefaultGradingScheme(level as any),
        divisionScheme: getDefaultDivisionScheme(level as any),
        classSettings: {},
        combinations: level === 'A-LEVEL' ? aLevelCombinations : [],
        academicOfficePassword: "MRS",
        settingsPassword: "MRS",
        showModificationMessage: true,
      };

      // Write to private /schools path
      await set(schoolDataRef, {
        details: {
          name: schoolName,
          id: newSchoolId,
          status: 'pending',
          createdAt: serverTimestamp()
        },
        settings: settingsData
      });

      // Write to public /public-school-info path
      await set(publicSchoolDataRef, {
        id: newSchoolId,
        name: schoolName,
        educationLevel: level,
        status: 'pending',
        isSystemLocked: false,
        createdAt: serverTimestamp(),
        adminName: name,
        adminPhone: phone,
        showModificationMessage: true,
        settings: {
            classes: settingsData.classes,
            streams: settingsData.streams,
            subjects: settingsData.subjects.map(s => typeof s === 'string' ? s : s.name),
            classSettings: settingsData.classSettings,
            language: 'en',
        }
      });


      toast({
        variant: "success",
        title: "Usajili Umefanikiwa!",
        description: `Shule imesajiliwa na ID: ${newSchoolId}. Tafadhali fanya malipo ili kuwasha mfumo.`,
      });

      sessionStorage.setItem('isFirstLogin', 'true');

      if (email.toLowerCase().trim() === 'mifumomaster@gmail.com') {
        await set(userProfileRef, {
            name: "Director",
            schoolName: "Director Panel",
            schoolId: "DIRECTOR",
            phone: "0000000000",
            educationLevel: "All",
            source: "Creator",
            email: user.email?.toLowerCase().trim(),
            role: 'director'
        });
        router.push('/dashboard/director');
      } else {
        router.push('/dashboard');
      }
      
    } catch (error: any) {
      if (error?.code === 'auth/email-already-in-use') {
        toast({
          variant: 'destructive',
          title: 'Email Already Registered',
          description: 'This email address is already in use. Please sign in or use a different email.',
        });
      } else if (error?.code === 'auth/weak-password') {
        toast({
          variant: 'destructive',
          title: 'Weak Password',
          description: 'Password must be at least 6 characters long.',
        });
      } else if (error?.code === 'auth/invalid-email') {
        toast({
          variant: 'destructive',
          title: 'Invalid Email',
          description: 'Please enter a valid email address.',
        });
      } else {
        console.error("Signup error:", error);
        toast({
          variant: 'destructive',
          title: 'Sign Up Failed',
          description: error?.message || "An unexpected error occurred. Please try again.",
        });
      }
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-background p-4">
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden"
      >
        <Image
          src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwxfHxzY2hvb2wlMjBsaWJyYXJ5fGVufDB8fHx8MTc3MTM4MjAwNnww&ixlib=rb-4.1.0&q=80&w=1080"
          alt="School background"
          fill
          className="object-cover"
          data-ai-hint="school library"
          priority
        />
        <div className="absolute inset-0 bg-primary/80" />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-6 animate-in fade-in zoom-in duration-500">
        <div className="text-center text-white">
          <Image
            src="https://i.imgur.com/2zHHfrt.jpeg"
            alt="Malosha Results System Logo"
            width={100}
            height={100}
            className="mx-auto rounded-full shadow-2xl border-4 border-white/20"
          />
          <h1 className="mt-4 text-3xl font-black tracking-tight uppercase">Create Account</h1>
          <p className="text-sm text-primary-foreground/80 font-medium">
            O-Level, A-Level & Primary Schools Management
          </p>
        </div>

        <form
          onSubmit={handleSignUp}
          className="space-y-4 rounded-[2rem] bg-card p-8 shadow-2xl border border-white/20"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label
                htmlFor="name"
                className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1"
              >
                Admin Full Name
              </label>
              <div className="relative">
                 <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                 <Input id="name" placeholder="John Doe" required value={name} onChange={(e) => setName(e.target.value)} className="pl-9 h-11 necta-input bg-slate-50" />
              </div>
            </div>
             <div className="space-y-1">
              <label
                htmlFor="schoolName"
                className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1"
              >
                School Name
              </label>
              <div className="relative">
                 <School className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                 <Input id="schoolName" placeholder="Global High School" required value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="pl-9 h-11 necta-input bg-slate-50" />
              </div>
            </div>
          </div>
          
          <div className="space-y-1">
            <label
              htmlFor="email"
              className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1"
            >
              Email Address
            </label>
            <div className="relative">
               <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
               <Input id="email" type="email" placeholder="you@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} className="pl-9 h-11 necta-input bg-slate-50" />
            </div>
          </div>
          
           <div className="space-y-1">
            <label
              htmlFor="password"
              className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1"
            >
              Create Password
            </label>
            <div className="relative">
               <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
               <Input id="password" type={showPassword ? 'text' : 'password'} placeholder="••••••••" required value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9 h-11 necta-input bg-slate-50" />
               <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Eye className="h-4 w-4 text-muted-foreground" />
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label
                htmlFor="phone"
                className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1"
              >
                Phone Number
              </label>
              <div className="relative">
                 <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                 <Input id="phone" type="tel" placeholder="0785197452" required value={phone} onChange={(e) => setPhone(e.target.value)} className="pl-9 h-11 necta-input bg-slate-50" />
              </div>
            </div>
            <div className="space-y-1">
               <label
                htmlFor="educationLevel"
                className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1"
              >
                Education Level
              </label>
               <Select
                onValueChange={setEducationLevel}
                value={educationLevel}
                required
               >
                 <SelectTrigger id="educationLevel" className="h-11 necta-input bg-slate-50">
                   <SelectValue placeholder="Select Level" />
                 </SelectTrigger>
                 <SelectContent>
                   {educationLevels.map((level) => (
                     <SelectItem key={level} value={level}>
                       {level}
                     </SelectItem>
                   ))}
                 </SelectContent>
               </Select>
            </div>
          </div>

          <div className="space-y-1">
              <label
              htmlFor="source"
              className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1"
              >
              How did you hear about us?
              </label>
              <Select onValueChange={setSource} value={source} required>
                  <SelectTrigger id="source" className="h-11 necta-input bg-slate-50">
                      <SelectValue placeholder="Select an option" />
                  </SelectTrigger>
                  <SelectContent>
                      {sources.map((src) => (
                      <SelectItem key={src} value={src}>
                          {src}
                      </SelectItem>
                      ))}
                  </SelectContent>
              </Select>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-4">
              <Button type="button" variant="outline" className="w-full h-12 rounded-xl font-bold border-2" onClick={() => router.push('/login')}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Go Back
              </Button>
              <Button
                  type="submit"
                  className="w-full h-12 text-base font-black uppercase tracking-widest necta-button rounded-xl shadow-xl shadow-primary/20"
                  disabled={loading || schoolsLoading}
              >
                  {(loading || schoolsLoading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Sign Up Now
              </Button>
          </div>
          
          <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 flex gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[9px] font-bold text-amber-800 leading-tight uppercase">
                  Important: Ensure your school name is exact. Educational level cannot be changed after registration.
              </p>
          </div>
        </form>

        <div className="text-center">
          <p className="text-sm text-white/70">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-black text-white hover:underline uppercase tracking-widest"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
