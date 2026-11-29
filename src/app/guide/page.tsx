'use client';

import { useRouter } from 'next/navigation';
import { useDatabase, useObject } from '@/firebase';
import { useMemo, useState, useEffect } from 'react';
import { ref } from 'firebase/database';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  Globe,
  Zap,
  Lock,
  Smartphone,
  Users,
  CreditCard,
  CheckCircle2,
  Settings,
  BookUser,
  MessageSquare,
  FileText,
  LayoutDashboard,
  ArrowLeftRight,
  BarChart3,
  Inbox,
  ShieldCheck,
  Loader2,
  ArrowRight,
  Info,
  ChevronRight,
  Award,
  Database,
  CloudLightning,
  UserCheck,
  Sparkles
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import Link from 'next/link';
import type { SystemConfig } from '@/lib/types';

export default function GuideBookPage() {
  const router = useRouter();
  const database = useDatabase();

  const configRef = useMemo(() => (database ? ref(database, 'systemConfig') : null), [database]);
  const { data: systemConfig, loading: configLoading } = useObject<SystemConfig>(configRef);

  const currentPrice = systemConfig?.price?.toLocaleString() || '30,000';

  return (
    <main className="min-h-screen bg-[#020617] pb-24 font-sans selection:bg-primary/20 text-slate-200">
      {/* Premium Sticky Header */}
      <header className="sticky top-0 z-50 bg-[#020617]/80 backdrop-blur-md border-b border-white/10 p-4 shadow-xl">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              className="rounded-full border-white/20 text-white hover:bg-white/10 transition-colors"
              onClick={() => router.back()}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
                <h1 className="text-lg font-black uppercase tracking-tighter text-white leading-none">MRS Guide Book</h1>
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em] mt-1">Official User Manual v2.5</p>
            </div>
          </div>
          <Link href="/">
            <Image
                src="https://i.imgur.com/2zHHfrt.jpeg"
                alt="Logo"
                width={45}
                height={45}
                className="rounded-full border-2 border-primary/40 shadow-lg shadow-primary/20"
            />
          </Link>
        </div>
      </header>

      {/* Dynamic Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-32">
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-500/20 via-transparent to-transparent"></div>
        <div className="container relative z-10 mx-auto px-4 text-center space-y-8">
            <div className="inline-flex items-center gap-2 bg-white/5 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10">
                <Sparkles className="h-4 w-4 text-yellow-400" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Ufahamu Kamili wa Mfumo</span>
            </div>
            <h2 className="text-5xl md:text-7xl font-black uppercase tracking-tighter leading-[0.85] text-white">
                Mwongozo Kamili wa <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">Mfumo wa MRS</span>
            </h2>
            <p className="text-slate-400 text-lg md:text-xl max-w-3xl mx-auto font-medium leading-relaxed">
                Jifunze namna ya kuendesha shule yako kidijitali kwa kutumia mfumo wa Malosha (MRS). Mwongozo huu unakupa hatua zote muhimu kuanzia kujiunga hadi kutoa ripoti.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
                <Button asChild size="lg" className="rounded-full h-14 px-8 bg-indigo-600 hover:bg-indigo-700 font-bold shadow-xl shadow-indigo-500/20">
                    <Link href="#joining">Anza Kusoma <ChevronRight className="ml-2 h-5 w-5"/></Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="rounded-full h-14 px-8 border-white/10 bg-white/5 hover:bg-white/10 text-white font-bold">
                    <Link href="/register">Jisajili Sasa</Link>
                </Button>
            </div>
        </div>
      </section>

      <div className="container mx-auto -mt-16 px-4 max-w-6xl space-y-24">
        
        {/* Quick Benefits Grid */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <SmallBenefitCard icon={<CloudLightning className="text-amber-400"/>} title="Kasi ya Ajabu" desc="Takwimu zinatoka papo kwa hapo bila kusubiri." />
            <SmallBenefitCard icon={<ShieldCheck className="text-emerald-400"/>} title="Usalama wa Data" desc="Data zote zinalindwa na seva za Google." />
            <SmallBenefitCard icon={<Smartphone className="text-blue-400"/>} title="Mobile First" desc="Tumia mfumo popote pale kupitia simu yako." />
            <SmallBenefitCard icon={<Award className="text-purple-400"/>} title="Ubora wa NECTA" desc="Mpangilio wa gredi na ripoti ni wa kimataifa." />
        </section>

        {/* 1. Kujiunga na Malipo */}
        <section id="joining" className="space-y-10">
            <div className="flex flex-col items-center text-center space-y-4">
                <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 uppercase px-4 py-1">Step by Step Guide</Badge>
                <h3 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tighter">01. Namna ya Kujiunga na Malipo</h3>
            </div>

            <Card className="border-none shadow-2xl rounded-[3rem] overflow-hidden bg-white/5 backdrop-blur-xl border border-white/10">
                <div className="grid grid-cols-1 lg:grid-cols-5">
                    <div className="lg:col-span-2 bg-indigo-600 p-12 text-white flex flex-col justify-between relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10"><CreditCard className="h-40 w-40 rotate-12" /></div>
                        <div className="relative z-10 space-y-6">
                            <p className="text-xs font-black text-indigo-100 uppercase tracking-[0.3em]">Membership Access</p>
                            <h4 className="text-4xl font-black leading-tight">Gharama <br />Nafuu ya <br />Maisha Yote</h4>
                            <div className="pt-8">
                                {configLoading ? <Loader2 className="animate-spin h-10 w-10 text-white"/> : (
                                    <div className="space-y-1">
                                        <p className="text-6xl font-black text-white">TSh {currentPrice}/=</p>
                                        <div className="flex items-center gap-2 text-indigo-100 font-bold uppercase text-xs">
                                            <CheckCircle2 className="h-4 w-4"/> Lifetime License
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        <p className="relative z-10 text-xs text-indigo-100/70 font-medium mt-12 leading-relaxed">
                            Mfumo wa MRS hauna ada za kila mwezi wala kila mwaka. Ukilipia mara moja, unamiliki mfumo milele kwa ajili ya shule yako.
                        </p>
                    </div>
                    <div className="lg:col-span-3 p-12 space-y-10">
                        <div className="space-y-8">
                            <StepRow number="01" title="Usajili wa Awali (Registration)" desc="Bofya kitufe cha 'Register' kwenye ukurasa wa mwanzo. Jaza jina la shule, email, namba yako ya simu, na uchague ngazi ya shule (Msingi, O-Level, au A-Level)." />
                            <StepRow number="02" title="Kufanya Malipo ya Mfumo" desc={`Tuma kiasi cha TSh ${currentPrice}/= kwenda namba 0785 197 452 (David Malosha) au Benki ya NBC Account: 028216015475 (David Malosha Amosi).`} />
                            <StepRow number="03" title="Uthibitisho na Activation" desc="Piga picha ya muamala (Screenshot) na uitume WhatsApp kwenda namba 0785 197 452. Akaunti yako itawashwa na kuanza kufanya kazi ndani ya dakika 5." />
                        </div>
                        <div className="p-6 bg-amber-500/10 rounded-3xl border border-amber-500/20 flex gap-4">
                            <Info className="h-6 w-6 text-amber-400 shrink-0" />
                            <p className="text-xs text-amber-100 font-bold leading-relaxed uppercase">
                                Angalizo: Hakikisha unatumia namba ya simu inayopatikana muda wote wakati wa usajili ili kurahisisha mawasiliano na Mkurugenzi wa Mfumo.
                            </p>
                        </div>
                    </div>
                </div>
            </Card>
        </section>

        {/* 2. Jukumu la Mkuu wa Shule (6 Points) */}
        <section className="space-y-12">
            <div className="flex flex-col items-center text-center space-y-4">
                <Badge className="bg-indigo-500/10 text-indigo-400 border-indigo-500/20 uppercase px-4 py-1">Administrator Role</Badge>
                <h3 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tighter">02. Mwongozo wa Mkuu wa Shule (Admin)</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <DetailPointCard 
                    icon={<Settings className="text-blue-400" />} 
                    title="Usimamizi wa Shule (System Settings)" 
                    points={[
                        "Kuweka Nembo (Logo) na Mhuri wa Shule kidijitali.",
                        "Kusanidi Madarasa na Mikondo (mf. Form 1A, 1B).",
                        "Kuweka orodha ya Masomo yanayofundishwa shuleni.",
                        "Kufafanua Aina za Mitihani (mf. Mid-Term, Monthly).",
                        "Kuweka tarehe rasmi za kufunga na kufungua shule.",
                        "Kubadilisha nenosiri la usalama la kurasa za utawala."
                    ]}
                />
                <DetailPointCard 
                    icon={<BookUser className="text-purple-400" />} 
                    title="Ofisi ya Taaluma (Academic Office)" 
                    points={[
                        "Idhini ya Walimu: Kuhakiki na kuruhusu walimu wapya.",
                        "Ulinzi: Kuzuia (Block) mwalimu ambaye amehama shule.",
                        "System Lock: Kufunga mfumo kwa wazazi wakati wa matengenezo.",
                        "Control Password: Kuweka nenosiri la siri la kuingilia ofisini.",
                        "Kusimamia Miaka: Kuwasha au kuzima miaka ya masomo.",
                        "Kusaini Ripoti: Kuweka saini ya mwalimu mkuu kidijitali."
                    ]}
                />
                <DetailPointCard 
                    icon={<MessageSquare className="text-emerald-400" />} 
                    title="Mawasiliano (Parent Messaging)" 
                    points={[
                        "Kutuma matokeo ya mwanafunzi moja kwa moja kwa SMS.",
                        "Kutuma vikumbusho vya ada kwa wazazi wote au mmoja.",
                        "Kutuma taarifa za vikao vya wazazi (Meeting Alerts).",
                        "Kutengeneza ujumbe maalum (Custom SMS templates).",
                        "Kurekebisha namba za simu za wazazi zilizokosewa.",
                        "Ujumbe wa matangazo ya shule (Notice Board Management)."
                    ]}
                />
            </div>
        </section>

        {/* 3. Jukumu la Mwalimu wa Somo (6 Points) */}
        <section className="space-y-12">
            <div className="flex flex-col items-center text-center space-y-4">
                <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20 uppercase px-4 py-1">Subject Teacher Role</Badge>
                <h3 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tighter">03. Mwongozo wa Mwalimu wa Somo</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <DetailPointCard 
                    icon={<FileText className="text-blue-400" />} 
                    title="Uingizaji wa Alama (Result Entry)" 
                    points={[
                        "Kuingiza alama kwa mkono kwa kila mwanafunzi.",
                        "Kupakia alama kwa pamoja (Bulk Upload) kupitia Excel.",
                        "Kukokotoa Gredi (Grade) kiotomatiki kulingana na alama.",
                        "Kuweka alama za deshi (-) kwa mwanafunzi aliyekosa mtihani.",
                        "Kuhariri alama zilizokosewa wakati wowote kabla ya kufunga.",
                        "Kutoa maoni ya mwalimu wa somo kwa kila mwanafunzi."
                    ]}
                />
                <DetailPointCard 
                    icon={<LayoutDashboard className="text-indigo-400" />} 
                    title="Ufuatiliaji (Progress Tracking)" 
                    points={[
                        "Dashboard binafsi ya mwalimu kuona masomo yake tu.",
                        "Asilimia (%) ya ukamilifu wa uingizaji matokeo (Progress Ring).",
                        "Kuona orodha ya masomo yaliyobaki (Pending Subjects).",
                        "Uchambuzi wa ufaulu wa somo lake kwa kila darasa.",
                        "Kulinganisha ufaulu wa wavulana na wasichana katika somo lake.",
                        "Kuhifadhi picha ya pasipoti ya wanafunzi anaowafundisha."
                    ]}
                />
                <DetailPointCard 
                    icon={<ArrowLeftRight className="text-pink-400" />} 
                    title="Makabidhiano (Transfer System)" 
                    points={[
                        "Kutengeneza Barua Rasmi ya Kuhama (Transfer Letter).",
                        "Kukabidhi masomo yote kwa mwalimu mpya kidijitali.",
                        "Kupata saini ya Mkuu wa Shule katika barua ya kuhama.",
                        "Kukokotoa muda wa kufundisha shuleni (Teaching Tenure).",
                        "Usalama wa data hata baada ya mwalimu mmoja kuondoka.",
                        "Kuzuia uingiliaji wa matokeo yaliyopita na mwalimu mpya."
                    ]}
                />
            </div>
        </section>

        {/* 4. Jukumu la Mzazi/Mwanafunzi (6 Points) */}
        <section className="space-y-12">
            <div className="flex flex-col items-center text-center space-y-4">
                <Badge className="bg-orange-500/10 text-orange-400 border-orange-500/20 uppercase px-4 py-1">Parent & Student Role</Badge>
                <h3 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tighter">04. Mwongozo wa Mzazi na Mwanafunzi</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <DetailPointCard 
                    icon={<Users className="text-orange-400" />} 
                    title="Ufikiaji Matokeo (View Results)" 
                    points={[
                        "Kuingia kwa kutumia Namba Siri (Serial Number) pekee.",
                        "Kuona 'Provisional Statement of Results' ya kila mtihani.",
                        "Kupata ripoti ya maendeleo (Report Card) yenye picha.",
                        "Kuona nafasi ya mwanafunzi darasani (Position/Rank).",
                        "Kupata maoni ya mwalimu na mkuu wa shule moja kwa moja.",
                        "Hifadhi ya matokeo ya nyuma (Past results history)."
                    ]}
                />
                <DetailPointCard 
                    icon={<BarChart3 className="text-sky-400" />} 
                    title="Uchambuzi (Performance Analysis)" 
                    points={[
                        "Michoro inayonyesha ufaulu kwa masomo (Charts).",
                        "Kulinganisha wastani wa mwanafunzi na wastani wa darasa.",
                        "Kuona mgawanyo wa madaraja (Division Distribution).",
                        "Ujumbe wa motisha (Motivation Quotes) kila siku.",
                        "Tathmini ya mwenendo wa kitabia (Character Traits).",
                        "Kupata uchambuzi wa uimara na udhaifu (Subject Profiling)."
                    ]}
                />
                <DetailPointCard 
                    icon={<Info className="text-emerald-400" />} 
                    title="Taarifa za Shule (School Info)" 
                    points={[
                        "Kupata Maelekezo ya Kujiunga (Joining Instructions).",
                        "Kuona matangazo ya shule kupitia Ubao wa Kidijitali.",
                        "Kujua tarehe za kufunga na kufungua shule kwa usahihi.",
                        "Kupata namba za mawasiliano za walimu wa masomo yote.",
                        "Kuona picha na wasifu wa viongozi wa shule (Leadership).",
                        "Pakua ripoti kama picha au PDF kwa ajili ya uchapishaji."
                    ]}
                />
            </div>
        </section>

        {/* 5. Ubora wa Mfumo (6 Points) */}
        <section className="space-y-12">
            <div className="flex flex-col items-center text-center space-y-4">
                <Badge className="bg-slate-500/10 text-slate-400 border-slate-500/20 uppercase px-4 py-1">Technical Excellence</Badge>
                <h3 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tighter">05. Kwa Nini MRS Ni Bora Zaidi?</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <Card className="rounded-[3rem] border-none shadow-2xl bg-white/5 backdrop-blur-xl border border-white/10 text-white p-12 overflow-hidden relative group">
                    <div className="absolute -right-20 -bottom-20 bg-primary/20 h-80 w-80 rounded-full blur-[100px] group-hover:scale-110 transition-transform duration-1000"></div>
                    <div className="relative z-10 space-y-8">
                        <div className="h-16 w-16 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-md">
                            <Database className="h-8 w-8 text-blue-400"/>
                        </div>
                        <h4 className="text-3xl font-black uppercase leading-tight">Uthabiti na Usalama <br />wa Hali ya Juu</h4>
                        <ul className="space-y-4">
                            <PointRow text="Google Infrastructure: Data zote zinalindwa na seva za Google Firebase." />
                            <PointRow text="Zero Data Loss: Kila alama unayoingiza inajihifadhi kila sekunde (Real-time)." />
                            <PointRow text="Automatic Backup: Huna haja ya flash; kila kitu kipo kwenye 'Cloud' milele." />
                            <PointRow text="Multi-User Access: Mamia ya walimu wanaweza kuingiza alama kwa wakati mmoja." />
                            <PointRow text="Secure Login: Ulinzi wa nenosiri na uthibitisho wa barua pepe (Email Auth)." />
                            <PointRow text="Data Encryption: Mawasiliano ya data yamesimbwa ili kuzuia wadukuzi." />
                        </ul>
                    </div>
                </Card>

                <Card className="rounded-[3rem] border-none shadow-2xl bg-white/5 backdrop-blur-xl border border-white/10 p-12 flex flex-col justify-between">
                    <div className="space-y-8">
                        <div className="h-16 w-16 rounded-2xl bg-indigo-500/20 flex items-center justify-center">
                            <Zap className="h-8 w-8 text-indigo-400"/>
                        </div>
                        <h4 className="text-3xl font-black uppercase text-white leading-tight">Kasi na <br />Urahisi wa Matumizi</h4>
                        <ul className="space-y-4">
                            <PointRow text="Extreme Speed: Kurasa zinapakia kwa haraka hata ukiwa na internet hafifu." />
                            <PointRow text="Excel Integration: Pakia orodha ya matokeo ya shule nzima kwa sekunde." />
                            <PointRow text="Mobile Optimized: Imetengenezwa kufanya kazi vizuri kwenye simu kama App." />
                            <PointRow text="User Friendly: Hakuna haja ya mafunzo; kila kipengele kimeandikwa kwa Kiswahili/Kiingereza." />
                            <PointRow text="Auto-Analysis: Uchambuzi wote (Charts/Tables) unajijenga wenyewe." />
                            <PointRow text="Professional Output: Ripoti na Broadsheets zina mwonekano wa kitaalamu wa kiofisi." />
                        </ul>
                    </div>
                </Card>
            </div>
        </section>

        {/* Final CTA */}
        <section className="text-center space-y-8 pt-10">
            <div className="max-w-2xl mx-auto space-y-4">
                <h3 className="text-3xl font-black uppercase text-white">Uko Tayari Kuleta Mapinduzi?</h3>
                <p className="text-slate-400 font-medium leading-relaxed">
                    Jiunge na mamia ya shule zinazotumia MRS kurahisisha kazi zao. Usipoteze muda na makaratasi, anza kutumia teknolojia leo.
                </p>
            </div>
            <div className="flex flex-col items-center gap-6">
                <Button asChild size="lg" className="h-20 px-12 rounded-full bg-white text-[#020617] hover:bg-slate-200 font-black text-xl shadow-2xl group transition-all">
                    <Link href="/register" className="flex items-center gap-4">
                        TENEGENEZA AKAUNTI SASA
                        <ArrowRight className="h-6 w-6 group-hover:translate-x-2 transition-transform"/>
                    </Link>
                </Button>
                <div className="flex items-center gap-8 text-slate-500 font-bold uppercase tracking-widest text-xs">
                    <div className="flex items-center gap-2 text-emerald-400"><CheckCircle2 className="h-4 w-4"/> Verified Solution</div>
                    <div className="flex items-center gap-2 text-blue-400"><CheckCircle2 className="h-4 w-4"/> 24/7 Support</div>
                    <div className="flex items-center gap-2 text-purple-400"><CheckCircle2 className="h-4 w-4"/> Secure Data</div>
                </div>
            </div>
        </section>

      </div>
    </main>
  );
}

function SmallBenefitCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
    return (
        <Card className="border-none shadow-lg rounded-[2rem] bg-white/5 backdrop-blur-md border border-white/10 p-6 space-y-3 hover:scale-[1.05] transition-transform duration-300">
            <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center">{icon}</div>
            <h5 className="font-black text-xs uppercase text-white tracking-tight">{title}</h5>
            <p className="text-[10px] text-slate-400 font-medium leading-tight">{desc}</p>
        </Card>
    );
}

function StepRow({ number, title, desc }: { number: string, title: string, desc: string }) {
    return (
        <div className="flex gap-6 group">
            <div className="flex-shrink-0 text-3xl font-black text-white/20 group-hover:text-emerald-400/40 transition-colors">{number}</div>
            <div className="space-y-1">
                <h5 className="font-black text-white uppercase text-sm tracking-tight">{title}</h5>
                <p className="text-sm text-slate-400 leading-relaxed font-medium">{desc}</p>
            </div>
        </div>
    );
}

function DetailPointCard({ icon, title, points }: { icon: React.ReactNode, title: string, points: string[] }) {
    return (
        <Card className="border-none shadow-xl rounded-[2.5rem] bg-white/5 backdrop-blur-md border border-white/10 p-8 flex flex-col gap-6 hover:shadow-2xl hover:bg-white/10 transition-all duration-300">
            <div className="h-14 w-14 rounded-2xl bg-white/10 flex items-center justify-center shadow-inner">
                {icon}
            </div>
            <div className="space-y-4">
                <h4 className="font-black text-white uppercase text-base tracking-tight leading-tight">{title}</h4>
                <ul className="space-y-3">
                    {points.map((p, i) => (
                        <li key={i} className="flex gap-3 text-sm text-slate-400 font-medium leading-snug">
                            <span className="flex-shrink-0 mt-1 h-1.5 w-1.5 rounded-full bg-primary/60"></span>
                            {p}
                        </li>
                    ))}
                </ul>
            </div>
        </Card>
    );
}

function PointRow({ text }: { text: string }) {
    return (
        <li className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 mt-0.5 shrink-0 text-emerald-400" />
            <span className="text-sm font-medium leading-tight text-slate-300">{text}</span>
        </li>
    );
}
