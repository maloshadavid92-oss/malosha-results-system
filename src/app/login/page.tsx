'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  signOut,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { useAuth, useDatabase, useUserProfile } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Mail, Lock, Eye, EyeOff, Home, School, LogIn } from 'lucide-react';
import Image from 'next/image';
import { get, ref } from 'firebase/database';
import type { UserProfile, TeacherProfile } from '@/lib/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  
  const [resetEmail, setResetEmail] = useState('');
  const [isResetLoading, setIsResetLoading] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);

  const auth = useAuth();
  const database = useDatabase();
  const router = useRouter();
  const { toast } = useToast();
  
  // session persistence check
  const { profile, loading: profileLoading } = useUserProfile();

  // AUTO REDIRECT IF ALREADY LOGGED IN
  useEffect(() => {
    if (!profileLoading && profile) {
      router.push('/dashboard');
    }
  }, [profile, profileLoading, router]);

  // Reset loading state on mount to ensure form is clickable
  useEffect(() => {
    setLoading(false);
  }, []);

 const performLogin = async (loginEmail: string, loginPassword: string, persist: boolean) => {
    if (!auth || !database) return;
    setLoading(true);

    try {
        await setPersistence(auth, persist ? browserLocalPersistence : browserSessionPersistence);
        const userCredential = await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
        const user = userCredential.user;

        const adminRef = ref(database, `users/${user.uid}`);
        const teacherRef = ref(database, `teachers/${user.uid}`);
        
        const [adminSnap, teacherSnap] = await Promise.all([get(adminRef), get(teacherRef)]);

        // 1. Check if user is an ADMIN
        if (adminSnap.exists()) {
            const profile = adminSnap.val();
            if (profile.schoolName) localStorage.setItem('last_school_name', profile.schoolName);
            
            if (profile.role === 'director') {
                router.push('/dashboard');
                return; 
            }

            if (profile.schoolId) {
                const schoolDetailsRef = ref(database, `schools/${profile.schoolId}/details`);
                const schoolSnap = await get(schoolDetailsRef);
                if (schoolSnap.exists() && schoolSnap.val().status === 'blocked') {
                    await signOut(auth);
                    toast({ variant: 'destructive', title: 'Account Blocked', description: 'This school account has been blocked. Please contact the administrator.' });
                    setLoading(false);
                    return;
                }
            }
            router.push('/dashboard');
            return;
        }

        // 2. Check if user is a TEACHER
        if (teacherSnap.exists()) {
            const profile = teacherSnap.val() as TeacherProfile;
            if (profile.schoolName) localStorage.setItem('last_school_name', profile.schoolName);
            
            // Check Teacher Status FIRST
            if (profile.status === 'pending') {
                const schoolName = profile.schoolName || 'shule yako';
                // Find admin name for the message
                const allUsersSnap = await get(ref(database, 'users'));
                let adminName = 'Mkuu wa Shule';
                if (allUsersSnap.exists()) {
                    const schoolAdmin = Object.values(allUsersSnap.val()).find((u: any) => u.schoolId === profile.schoolId);
                    if (schoolAdmin) adminName = (schoolAdmin as UserProfile).name;
                }
                
                sessionStorage.setItem('pending_school_name', schoolName);
                sessionStorage.setItem('pending_admin_name', adminName);
                
                router.push('/teacher-pending');
                setLoading(false);
                return;
            }

            if (profile.status === 'blocked') {
                const schoolName = profile.schoolName || 'shule yako';
                const allUsersSnap = await get(ref(database, 'users'));
                let adminName = 'Mkuu wa Shule';
                if (allUsersSnap.exists()) {
                    const schoolAdmin = Object.values(allUsersSnap.val()).find((u: any) => u.schoolId === profile.schoolId);
                    if (schoolAdmin) adminName = (schoolAdmin as UserProfile).name;
                }
                
                sessionStorage.setItem('blocked_school_name', schoolName);
                sessionStorage.setItem('blocked_admin_name', adminName);

                await signOut(auth);
                router.push('/teacher-blocked');
                setLoading(false);
                return;
            }

            // If active, check if school is blocked
            if (profile.schoolId) {
                const schoolDetailsRef = ref(database, `schools/${profile.schoolId}/details`);
                const schoolSnap = await get(schoolDetailsRef);
                if (schoolSnap.exists() && schoolSnap.val().status === 'blocked') {
                    await signOut(auth);
                    toast({ variant: 'destructive', title: 'Account Blocked', description: 'This school account has been blocked. Please contact the administrator.' });
                    setLoading(false);
                    return;
                }
            }
            
            router.push('/dashboard');
            return;
        }

        // 3. Neither admin nor teacher profile exists
        await signOut(auth);
        toast({
            variant: 'destructive',
            title: 'Sign In Failed',
            description: 'No admin or teacher profile found for this account.',
        });

    } catch (error: any) {
        const expectedAuthErrors = [
            'auth/invalid-credential',
            'auth/wrong-password',
            'auth/user-not-found',
            'auth/invalid-email',
            'auth/too-many-requests',
        ];
        if (error?.code === 'auth/too-many-requests') {
            toast({
                variant: 'destructive',
                title: 'Too Many Attempts',
                description: 'Too many failed login attempts. Please wait a moment or reset your password.',
            });
        } else if (expectedAuthErrors.includes(error?.code)) {
            toast({
                variant: 'destructive',
                title: 'Sign In Failed',
                description: 'The email or password you entered is incorrect.',
            });
        } else {
            console.error("Login Error:", error);
            toast({
                variant: 'destructive',
                title: 'An Error Occurred',
                description: 'Could not sign you in. Please try again.',
            });
        }
    } finally {
        setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password, rememberMe);
  };
  
  const handleDemoLogin = async () => {
    await performLogin('maloshadavid66@gmail.com', '@maloshadavid1340', false);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !resetEmail) return;
    setIsResetLoading(true);
    try {
        await sendPasswordResetEmail(auth, resetEmail);
        toast({
            variant: 'success',
            title: 'Reset Link Sent',
            description: 'Please check your email to reset your password.',
        });
        setIsResetOpen(false);
        setResetEmail('');
    } catch (error: any) {
        console.error("Password reset error:", error);
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Could not send reset email. Please ensure the email address is correct.',
        });
    } finally {
        setIsResetLoading(false);
    }
  };

  // UI rendering
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-background p-4">
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none z-0"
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

      <div className="relative z-[100] w-full max-w-sm space-y-6 animate-in fade-in zoom-in duration-500">
        <div className="text-center text-white">
          <Image
            src="https://i.imgur.com/2zHHfrt.jpeg"
            alt="Malosha Results System Logo"
            width={128}
            height={128}
            className="mx-auto rounded-full shadow-2xl"
          />
          <h1 className="mt-4 text-3xl font-bold tracking-tight">MALOSHA RESULTS SYSTEM</h1>
        </div>

        <form
          onSubmit={handleSignIn}
          className="relative z-[110] space-y-4 rounded-[2rem] bg-card p-8 shadow-2xl border border-white/20"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1"
            >
              Email Or User Name
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="Enter your Email here"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10 h-12 rounded-xl necta-input bg-slate-50 border-2"
                disabled={loading}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 h-12 rounded-xl necta-input bg-slate-50 border-2"
                disabled={loading}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 hover:bg-slate-100 rounded-full transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Eye className="h-4 w-4 text-muted-foreground" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="remember"
                checked={rememberMe}
                onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                disabled={loading}
              />
              <label
                htmlFor="remember"
                className="text-xs font-bold text-slate-600 cursor-pointer select-none"
              >
                Remember me
              </label>
            </div>
            
            <Dialog open={isResetOpen} onOpenChange={setIsResetOpen}>
                <DialogTrigger asChild>
                    <button type="button" className="text-xs font-bold text-primary hover:underline" disabled={loading}>Forgot Password?</button>
                </DialogTrigger>
                <DialogContent className="rounded-[2rem] z-[200]">
                    <DialogHeader>
                        <DialogTitle className="font-black uppercase">Reset Password</DialogTitle>
                        <DialogDescription>Enter your email to receive a password reset link.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleResetPassword} className="space-y-4 pt-4">
                        <div className="space-y-2">
                            <Label htmlFor="reset-email" className="font-bold">Email Address</Label>
                            <Input 
                                id="reset-email" 
                                type="email" 
                                placeholder="you@example.com" 
                                required 
                                value={resetEmail} 
                                onChange={(e) => setResetEmail(e.target.value)} 
                                className="h-11 rounded-xl"
                            />
                        </div>
                        <DialogFooter>
                            <Button type="submit" className="w-full h-11 necta-button rounded-xl font-bold" disabled={isResetLoading || !resetEmail}>
                                {isResetLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Send Reset Link"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
          </div>

          <Button
            type="submit"
            className="w-full h-12 text-base font-black uppercase tracking-widest necta-button rounded-xl shadow-xl shadow-primary/20 active:scale-95 transition-transform"
            disabled={loading}
          >
            {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <LogIn className="mr-2 h-5 w-5" />}
            Sign In
          </Button>
        </form>

        <div className="text-center space-y-4">
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-white/20"></span>
            </div>
            <div className="relative flex justify-center text-[10px] font-black uppercase tracking-widest">
              <span className="bg-[#4a148c] px-4 py-1 rounded-full text-white/60">Or</span>
            </div>
          </div>
           <div className="flex flex-col gap-3">
             <Button
                type="button"
                onClick={handleDemoLogin}
                disabled={loading}
                className="w-full h-12 bg-blue-600 text-white hover:bg-blue-700 font-bold rounded-xl shadow-lg border-b-4 border-blue-800"
              >
                <School className="mr-2 h-5 w-5" />
                Tazama Shule ya Mfano
              </Button>
             <Button asChild className="w-full h-12 bg-green-600 text-white hover:bg-green-700 font-bold rounded-xl shadow-lg border-b-4 border-green-800" disabled={loading}>
                <Link href="/register">Don't have an account? Register Here</Link>
              </Button>
              <Button asChild variant="outline" className="w-full h-12 bg-white/10 text-white border-white/20 hover:bg-white/20 rounded-xl font-bold" disabled={loading}>
                <Link href="/">
                  <Home className="mr-2 h-5 w-5" />
                  Back to Home
                </Link>
              </Button>
           </div>
        </div>
      </div>
    </div>
  );
}
