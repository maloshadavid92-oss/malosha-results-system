
'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useDatabase, useList } from '@/firebase';
import { ref, push, serverTimestamp, remove, update } from 'firebase/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Megaphone, Trash2, Loader2, Save, Image as ImageIcon, Plus, LayoutPanelTop, FileImage, ShieldCheck, Sparkles, X, Eye, Monitor, Clock, Maximize2, Sliders, Type, ChevronUp, Search, Pencil, Move, User, SwitchCamera, Download, Send, EyeOff, Globe, Video, Play, Volume2, VolumeX, ListChecks, History, Link as LinkIcon, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import type { DirectorAnnouncement, AnnouncementViewLog } from '@/lib/types';
import Image from 'next/image';
import { format } from 'date-fns';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import html2canvas from 'html2canvas';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export function DirectorAnnouncementManager() {
    const database = useDatabase();
    
    // Core States
    const [editingId, setEditingId] = useState<string | null>(null);
    const [title, setTitle] = useState('MALOSHA RESULTS SYSTEM');
    const [subTitle, setSubTitle] = useState('OFFICIAL ANNOUNCEMENT');
    const [message, setMessage] = useState('UONGOZI WA MRS UNAWATAKIA KILA LA KHERI KATIKA ZOEZI LA UINGIZAJI WA MATOKEO.');
    const [linkUrl, setLinkUrl] = useState('');
    
    // Visual States
    const [mode, setMode] = useState<'designer' | 'image' | 'text' | 'video'>('designer');
    const [imageUrl, setImageUrl] = useState('');
    const [videoUrl, setVideoUrl] = useState('');
    const [imageScale, setImageScale] = useState(100);
    const [bgOpacity, setBgOpacity] = useState(10);
    const [hideTitle, setHideTitle] = useState(false);
    const [messageFontSize, setMessageFontSize] = useState(100);
    
    // Circular Overlay States
    const [secondaryImageUrl, setSecondaryImageUrl] = useState('');
    const [secondaryImageScale, setSecondaryImageScale] = useState(100);
    const [secondaryImageX, setSecondaryImageX] = useState(50);
    const [secondaryImageY, setSecondaryImageY] = useState(80);

    const [isSaving, setIsSaving] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [isVideoUploading, setIsVideoUploading] = useState(false);
    const [isSecondaryUploading, setIsSecondaryUploading] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);

    const announcementsRef = ref(database, 'directorAnnouncements');
    const { data: announcements, loading } = useList<DirectorAnnouncement>(announcementsRef);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, uploadType: 'image' | 'video' | 'secondary' = 'image') => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (uploadType === 'secondary') setIsSecondaryUploading(true); 
        else if (uploadType === 'video') setIsVideoUploading(true);
        else setIsUploading(true);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', 'malosha');

        const resourceType = uploadType === 'video' ? 'video' : 'image';

        try {
            const response = await fetch(`https://api.cloudinary.com/v1_1/axnd2qj1/${resourceType}/upload`, {
                method: 'POST',
                body: formData,
            });
            
            if (!response.ok) throw new Error('Upload failed');
            
            const data = await response.json();
            if (uploadType === 'secondary') {
                setSecondaryImageUrl(data.secure_url);
            } else if (uploadType === 'video') {
                setVideoUrl(data.secure_url);
            } else {
                setImageUrl(data.secure_url);
                setImageScale(100);
            }
            toast({ title: `${resourceType.toUpperCase()} Imepakiwa!`, variant: 'success' });
        } catch (error: any) {
            console.error("Cloudinary Upload Error:", error);
            toast({ variant: 'destructive', title: 'Hitilafu ya Kupakia', description: 'Imeshindikana kupakia faili.' });
        } finally {
            if (uploadType === 'secondary') setIsSecondaryUploading(false); 
            else if (uploadType === 'video') setIsVideoUploading(false);
            else setIsUploading(false);
        }
    };

    const handleDownloadElement = async (elementId: string, fileName: string) => {
        if (mode === 'video') {
            toast({ title: "Video Download", description: "Download link in school dashboard is optimized for video clips.", variant: "default" });
            return;
        }
        const element = document.getElementById(elementId);
        if (!element) return;

        setIsDownloading(true);
        try {
            const canvas = await html2canvas(element, {
                scale: 4, 
                useCORS: true,
                allowTaint: true,
                backgroundColor: '#ffffff',
                logging: false,
                imageTimeout: 0,
            });
            
            const dataUrl = canvas.toDataURL('image/png', 1.0);
            const link = document.createElement('a');
            link.download = `${fileName}_${Date.now()}.png`;
            link.href = dataUrl;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            toast({ title: 'Poster Imesaviwa!', variant: 'success' });
        } catch (error) {
            console.error("Download error:", error);
            toast({ variant: 'destructive', title: 'Hitilafu', description: 'Imeshindikana kuhifadhi picha.' });
        } finally {
            setIsDownloading(false);
        }
    };

    const handleAddAnnouncement = async () => {
        if (mode === 'image' && !imageUrl) {
            toast({ variant: 'destructive', title: 'Picha Missing', description: 'Pakia picha kwanza.' });
            return;
        }
        if (mode === 'video' && !videoUrl) {
            toast({ variant: 'destructive', title: 'Video Missing', description: 'Pakia clip ya video kwanza.' });
            return;
        }
        if (mode === 'text' && !message.trim()) {
            toast({ variant: 'destructive', title: 'Ujumbe Missing', description: 'Andika ujumbe kwanza.' });
            return;
        }

        setIsSaving(true);
        try {
            const announcementData = {
                title: title.trim(),
                subTitle: subTitle.trim(),
                message: message.trim(),
                linkUrl: linkUrl.trim(),
                imageUrl: (mode === 'text' || mode === 'video') ? '' : imageUrl,
                videoUrl: mode === 'video' ? videoUrl : '',
                imageScale: imageScale,
                bgOpacity: bgOpacity,
                secondaryImageUrl: secondaryImageUrl,
                secondaryImageScale: secondaryImageScale,
                secondaryImageX: secondaryImageX,
                secondaryImageY: secondaryImageY,
                messageFontSize: messageFontSize,
                useTemplate: mode === 'designer',
                hideTitle: hideTitle,
                mode: mode,
                isPublished: editingId ? (announcements?.find(a => a.id === editingId)?.isPublished || false) : false, 
                timestamp: editingId ? (announcements?.find(a => a.id === editingId)?.timestamp || Date.now()) : serverTimestamp()
            };

            if (editingId) {
                await update(ref(database, `directorAnnouncements/${editingId}`), announcementData);
                toast({ title: 'Marekebisho Yamehifadhiwa!', variant: 'success' });
            } else {
                await push(announcementsRef, { ...announcementData, views: 0 });
                toast({ title: 'Hifadhi Imekamilika!', description: 'Tangazo limehifadhiwa kwenye Archive.' });
            }
            
            resetForm();
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Hitilafu', description: 'Imeshindikana kuhifadhi.' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleTogglePublish = async (id: string, currentState: boolean) => {
        if (!database) return;
        try {
            const updates: Record<string, any> = { isPublished: !currentState };
            
            // Saa 24 Logic: Unapoposti, Muda unaanza upya kuanzia sekunde hiyo.
            if (!currentState) {
                updates.timestamp = Date.now();
            }

            await update(ref(database, `directorAnnouncements/${id}`), updates);
            toast({ 
                title: !currentState ? 'Tangazo Limepostiwa!' : 'Tangazo Liliondolewa!', 
                variant: !currentState ? 'success' : 'default' 
            });
        } catch (e) {
            toast({ variant: 'destructive', title: 'Hitilafu', description: 'Imeshindikana kubadili hadhi.' });
        }
    };

    const resetForm = () => {
        setEditingId(null);
        setTitle('MALOSHA RESULTS SYSTEM');
        setSubTitle('OFFICIAL ANNOUNCEMENT');
        setMessage('UONGOZI WA MRS UNAWATAKIA KILA LA KHERI KATIKA ZOEZI LA UINGIZAJI WA MATOKEO.');
        setLinkUrl('');
        setImageUrl('');
        setVideoUrl('');
        setSecondaryImageUrl('');
        setImageScale(100);
        setBgOpacity(10);
        setSecondaryImageScale(100);
        setSecondaryImageX(50);
        setSecondaryImageY(80);
        setMessageFontSize(100);
        setHideTitle(false);
    };

    const handleLoadForEdit = (ann: DirectorAnnouncement) => {
        setEditingId(ann.id);
        setTitle(ann.title);
        setSubTitle(ann.subTitle || '');
        setMessage(ann.message);
        setLinkUrl(ann.linkUrl || '');
        setMode(ann.mode || (ann.useTemplate ? 'designer' : 'image'));
        setImageUrl(ann.imageUrl || '');
        setVideoUrl(ann.videoUrl || '');
        setImageScale(ann.imageScale || 100);
        setBgOpacity(ann.bgOpacity ?? 10);
        setHideTitle(ann.hideTitle ?? false);
        setMessageFontSize(ann.messageFontSize ?? 100);
        setSecondaryImageUrl(ann.secondaryImageUrl || '');
        setSecondaryImageScale(ann.secondaryImageScale || 100);
        setSecondaryImageX(ann.secondaryImageX ?? 50);
        setSecondaryImageY(ann.secondaryImageY ?? 80);
        
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (id: string) => {
        if (!database) return;
        try {
            await remove(ref(database, `directorAnnouncements/${id}`));
            if (editingId === id) resetForm();
            toast({ title: 'Tangazo Limefutwa', variant: 'destructive' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Hitilafu', description: 'Imeshindikana kufuta tangazo.' });
        }
    };

    const getBaseFontSize = (text: string) => {
        const charCount = text.length;
        if (charCount > 500) return 12;
        if (charCount > 300) return 14;
        if (charCount > 150) return 18;
        return 20;
    };

    return (
        <div className="flex flex-col gap-10 no-print animate-in fade-in duration-700 w-full overflow-hidden">
            
            <div className="space-y-4 max-w-2xl mx-auto w-full px-2 sm:px-0">
                <div className="flex items-center justify-between px-2">
                        <Label className="text-[10px] font-black uppercase text-indigo-400 tracking-[0.3em] flex items-center gap-2">
                        <Monitor className="h-3 w-3" /> Live Editor Preview
                        </Label>
                        <div className="flex items-center gap-2">
                             <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => handleDownloadElement('announcement-preview-card', 'MRS_Draft')} 
                                disabled={isDownloading}
                                className="h-7 text-[8px] font-black uppercase tracking-widest bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500 hover:text-white rounded-full px-4"
                            >
                                {isDownloading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Download className="h-3 w-3 mr-1" />}
                                Download HD Draft
                            </Button>
                            <Badge className="bg-indigo-600 text-[8px] font-black tracking-widest px-2 uppercase">
                                {mode} MODE
                            </Badge>
                        </div>
                </div>
                
                <div id="announcement-preview-card" className="relative w-full aspect-[4/5] bg-white rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-white/10 flex flex-col transition-all duration-500 min-h-[500px]">
                    {/* Watermark Logo (Chata ya Mfumo) */}
                    <div className="absolute top-4 right-4 z-40 opacity-30 pointer-events-none">
                        <img src="https://i.imgur.com/2zHHfrt.jpeg" alt="Watermark" className="h-10 w-10 rounded-full border border-white" />
                    </div>

                    {secondaryImageUrl && (
                        <div 
                            className="absolute z-[5] shadow-2xl border-4 border-white bg-slate-200"
                            style={{ 
                                width: `${80 * (secondaryImageScale / 100)}px`, 
                                height: `${80 * (secondaryImageScale / 100)}px`,
                                left: `${secondaryImageX}%`,
                                top: `${secondaryImageY}%`,
                                transform: 'translate(-50%, -50%)',
                                borderRadius: '50%',
                                overflow: 'hidden',
                            }}
                        >
                            <img src={secondaryImageUrl} alt="S" className="w-full h-full object-cover" crossOrigin="anonymous" />
                        </div>
                    )}

                    {imageUrl && mode === 'designer' && (
                        <div className="absolute inset-0 z-0" style={{ opacity: bgOpacity / 100 }}>
                            <img 
                                src={imageUrl} 
                                alt="BG" 
                                className="absolute inset-0 w-full h-full object-cover grayscale" 
                                style={{ transform: `scale(${imageScale / 100})` }}
                                crossOrigin="anonymous"
                            />
                        </div>
                    )}
                    
                    {mode === 'designer' && (
                        <div className="relative z-10 flex-1 flex flex-col h-full overflow-hidden">
                            <div className="p-8 md:p-12 flex-1 flex flex-col relative z-20">
                                {!hideTitle && (
                                    <div className="mb-6 relative z-10">
                                        <h3 className="text-4xl md:text-5xl font-black uppercase leading-[0.85] tracking-tighter text-slate-900 text-left">
                                            {title || 'HEADER'}
                                        </h3>
                                    </div>
                                )}

                                <div className="mb-6 relative z-10">
                                    <Badge className="bg-indigo-600 text-white rounded-full px-6 py-2 text-xs font-black uppercase tracking-[0.1em] shadow-lg">
                                        {subTitle || 'SUB-HEADER'}
                                    </Badge>
                                </div>

                                <div className="flex-1 space-y-1 relative z-10">
                                    {message.split('\n').filter(p => p.trim() !== '').map((point, i) => (
                                        <div key={i} className="flex gap-4 items-start animate-in slide-in-from-left-4" style={{ animationDelay: `${i * 100}ms` }}>
                                            <div className="h-2 w-2 rounded-full bg-indigo-600 mt-1.5 shrink-0"></div>
                                            <p 
                                                className="font-bold text-slate-700 leading-none uppercase tracking-tight text-left"
                                                style={{ fontSize: `${getBaseFontSize(message) * (messageFontSize / 100)}px` }}
                                            >
                                                {point}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                {linkUrl && (
                                    <div className="mt-auto pt-6 relative z-10">
                                        <div className="inline-flex items-center gap-2 bg-indigo-600 text-white px-8 py-3 rounded-2xl font-black text-xs uppercase shadow-xl hover:scale-105 transition-transform">
                                            <ExternalLink className="h-4 w-4" /> FUNGUA LINK HAPA
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="relative z-20 bg-gradient-to-r from-indigo-600 to-indigo-800 p-8 flex items-center justify-between mt-auto">
                                <div className="bg-white text-indigo-900 px-6 py-2.5 rounded-full font-black text-xs uppercase shadow-xl">
                                    MRS SYSTEM
                                </div>
                                <div className="text-right text-indigo-100/60 font-bold text-[9px] uppercase tracking-widest">
                                    OFFICIAL BROADCAST
                                </div>
                            </div>
                        </div>
                    )}

                    {mode === 'image' && (
                        <div className="flex-1 flex flex-col h-full bg-slate-950 z-20 relative">
                            <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center">
                                {imageUrl ? (
                                    <img src={imageUrl} alt="Full" className="max-w-full max-h-full object-contain" style={{ transform: `scale(${imageScale / 100})` }} crossOrigin="anonymous" />
                                ) : (
                                    <div className="flex flex-col items-center gap-2 opacity-20">
                                        <ImageIcon className="h-10 w-10 text-white" />
                                        <p className="text-[8px] font-black uppercase tracking-widest text-white">Attach Image</p>
                                    </div>
                                )}
                            </div>
                            {linkUrl && (
                                <div className="absolute bottom-10 left-0 right-0 flex justify-center z-30">
                                    <div className="bg-indigo-600/80 backdrop-blur-xl text-white px-8 py-3 rounded-2xl font-black text-xs uppercase shadow-2xl border border-white/20">
                                        FUNGUA LINK HAPA
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {mode === 'video' && (
                        <div className="flex-1 flex flex-col h-full bg-black relative z-20">
                            <div className="absolute top-8 left-8 z-30 max-w-[80%] pointer-events-none">
                                <h3 className="text-2xl font-black text-white uppercase tracking-tighter drop-shadow-lg leading-none mb-2">{title}</h3>
                                <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest bg-black/40 backdrop-blur-md px-3 py-1 rounded-full w-fit border border-white/10">{subTitle}</p>
                            </div>
                            
                            <div className="absolute bottom-8 left-8 z-30 max-w-[90%] pointer-events-none">
                                <p className="text-sm font-bold text-white uppercase leading-tight drop-shadow-md">{message}</p>
                            </div>

                            {linkUrl && (
                                <div className="absolute bottom-20 left-8 z-40">
                                    <div className="bg-indigo-600/60 backdrop-blur-md text-white px-6 py-2 rounded-xl font-black text-[10px] uppercase shadow-2xl border border-white/10">
                                        FUNGUA LINK HAPA
                                    </div>
                                </div>
                            )}

                            <div className="flex-1 relative overflow-hidden flex items-center justify-center">
                                {videoUrl ? (
                                    <video src={videoUrl} autoPlay muted loop playsInline className="w-full h-full object-cover" />
                                ) : (
                                    <div className="flex flex-col items-center gap-2 opacity-20">
                                        {isVideoUploading ? <Loader2 className="h-10 w-10 text-white animate-spin" /> : <Video className="h-10 w-10 text-white" />}
                                        <p className="text-[8px] font-black uppercase tracking-widest text-white">Upload Short Clip</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {mode === 'text' && (
                        <div className="flex-1 p-10 flex flex-col items-center justify-center text-center space-y-8 bg-gradient-to-br from-indigo-600 to-indigo-900 relative z-20">
                            <div className="h-20 w-20 bg-white/20 rounded-[2rem] flex items-center justify-center border border-white/30 backdrop-blur-xl">
                                <Megaphone className="h-10 w-10 text-white" />
                            </div>
                            <h3 
                                className="font-black text-white uppercase tracking-tighter leading-none px-4 whitespace-pre-wrap relative z-10"
                                style={{ fontSize: `${(getBaseFontSize(message) + 15) * (messageFontSize / 100)}px` }}
                            >
                                {message}
                            </h3>
                            {linkUrl && (
                                <div className="bg-white text-indigo-900 px-10 py-4 rounded-[1.5rem] font-black uppercase text-sm shadow-2xl relative z-10">
                                    FUNGUA LINK HAPA
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="max-w-2xl mx-auto w-full px-2 sm:px-0">
                <Card className="necta-results-container p-0 border-indigo-600 border-2 shadow-2xl bg-white overflow-hidden rounded-[2.5rem]">
                    <CardHeader className="bg-indigo-600 text-white p-6">
                        <CardTitle className="flex items-center justify-between">
                            <div className="flex items-center gap-3 text-lg uppercase font-black tracking-tighter text-white">
                                <Megaphone className="h-6 w-6" /> National Broadcast Console
                            </div>
                            {editingId && (
                                <Button variant="ghost" size="sm" onClick={resetForm} className="text-white hover:bg-white/20 h-7 text-[8px] font-black uppercase">
                                    <X className="mr-1 h-3 w-3" /> Cancel Edit
                                </Button>
                            )}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-8 space-y-10">
                        
                        <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Select Poster Format</label>
                            <Tabs value={mode} onValueChange={(v: any) => setMode(v)} className="w-full">
                                <TabsList className="grid w-full grid-cols-4 h-14 bg-muted/20 p-1">
                                    <TabsTrigger value="designer" className="flex flex-col gap-1 py-2">
                                        <LayoutPanelTop className="h-4 w-4" />
                                        <span className="text-[9px] font-black uppercase">Poster</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="image" className="flex flex-col gap-1 py-2">
                                        <FileImage className="h-4 w-4" />
                                        <span className="text-[9px] font-black uppercase">Image</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="video" className="flex flex-col gap-1 py-2">
                                        <Video className="h-4 w-4" />
                                        <span className="text-[9px] font-black uppercase">Video Clip</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="text" className="flex flex-col gap-1 py-2">
                                        <Type className="h-4 w-4" />
                                        <span className="text-[9px] font-black uppercase">Text Only</span>
                                    </TabsTrigger>
                                </TabsList>
                            </Tabs>
                        </div>

                        <div className="space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-indigo-600 tracking-widest">Headline</label>
                                    <Input value={title} onChange={e => setTitle(e.target.value)} className="necta-input h-11 uppercase font-black" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-indigo-600 tracking-widest">Badge Text</label>
                                    <Input value={subTitle} onChange={e => setSubTitle(e.target.value)} className="necta-input h-11 uppercase font-bold" />
                                </div>
                            </div>

                            <div className="space-y-4">
                                <label className="text-[10px] font-black uppercase text-indigo-600 tracking-widest">
                                    {mode === 'video' ? 'Video Overlay Text' : 'Message Points (New line = new bullet)'}
                                </label>
                                <Textarea value={message} onChange={e => setMessage(e.target.value)} className="necta-input min-h-[100px] uppercase" />
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
                                    <LinkIcon className="h-3 w-3" /> Clickable Link URL (Optional)
                                </label>
                                <div className="relative">
                                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                    <Input value={linkUrl} onChange={e => setLinkUrl(e.target.value)} placeholder="https://..." className="necta-input h-11 pl-10" />
                                </div>
                                <p className="text-[9px] text-muted-foreground italic font-medium px-2">Ukijaza hapa, kitatokea kitufe cha "FUNGUA LINK HAPA" kwenye tangazo.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                {mode === 'video' ? (
                                    <div className="space-y-4">
                                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] flex items-center gap-2"><Video className="h-3 w-3" /> Upload Video Clip</label>
                                        <div className="p-4 bg-muted/20 rounded-2xl border-2 border-dashed flex flex-col gap-4">
                                            <div className="flex items-center gap-4">
                                                {videoUrl ? (
                                                    <div className="h-14 w-14 relative rounded-xl border-2 border-primary overflow-hidden bg-black flex items-center justify-center">
                                                        <Video className="text-white h-6 w-6" />
                                                    </div>
                                                ) : <div className="h-14 w-14 rounded-xl border-2 flex items-center justify-center bg-slate-50"><Video className="opacity-20" /></div>}
                                                <input type="file" accept="video/*" onChange={(e) => handleFileUpload(e, 'video')} disabled={isVideoUploading} className="text-[9px] flex-1" />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    mode !== 'text' && (
                                        <div className="space-y-4">
                                            <label className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] flex items-center gap-2"><ImageIcon className="h-3 w-3" /> Background Image</label>
                                            <div className="p-4 bg-muted/20 rounded-2xl border-2 border-dashed flex flex-col gap-4">
                                                <div className="flex items-center gap-4">
                                                    {imageUrl ? (
                                                        <div className="h-14 w-14 relative rounded-xl border-2 border-primary overflow-hidden shadow-lg"><img src={imageUrl} alt="T" className="w-full h-full object-cover" crossOrigin="anonymous" /></div>
                                                    ) : <div className="h-14 w-14 rounded-xl border-2 flex items-center justify-center bg-slate-50"><ImageIcon className="opacity-20" /></div>}
                                                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e)} disabled={isUploading} className="text-[9px] flex-1" />
                                                </div>
                                                {imageUrl && mode === 'designer' && (
                                                    <div className="space-y-4 pt-4 border-t border-dashed">
                                                        <div className="space-y-1"><Slider value={[imageScale]} min={10} max={200} onValueChange={(v) => setImageScale(v[0])} /><p className="text-[8px] font-bold text-center">ZOOM: {imageScale}%</p></div>
                                                        <div className="space-y-1"><Slider value={[bgOpacity]} min={0} max={100} onValueChange={(v) => setBgOpacity(v[0])} /><p className="text-[8px] font-bold text-center">OPACITY: {bgOpacity}%</p></div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )
                                )}

                                <div className={cn("space-y-4", mode === 'text' ? "md:col-span-2" : "")}>
                                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] flex items-center gap-2"><Plus className="h-3 w-3" /> Overlay Circle (Photo)</label>
                                    <div className="p-4 bg-indigo-50/50 border-2 border-indigo-100 rounded-2xl flex flex-col gap-4">
                                        <div className="flex items-center gap-4">
                                            {secondaryImageUrl ? (
                                                <div className="h-14 w-14 relative rounded-full border-2 border-primary overflow-hidden shadow-lg"><img src={secondaryImageUrl} alt="T" className="w-full h-full object-cover" crossOrigin="anonymous" /></div>
                                            ) : <div className="h-14 w-14 rounded-full border-2 flex items-center justify-center bg-white"><User className="opacity-20" /></div>}
                                            <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'secondary')} disabled={isSecondaryUploading} className="text-[9px] flex-1" />
                                        </div>
                                        {secondaryImageUrl && (
                                            <div className="space-y-4 pt-4 border-t border-dashed">
                                                <Slider value={[secondaryImageScale]} min={20} max={400} onValueChange={(v) => setSecondaryImageScale(v[0])} />
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div className="space-y-1"><Slider value={[secondaryImageX]} min={0} max={100} onValueChange={(v) => setSecondaryImageX(v[0])} /><p className="text-[8px] text-center">X: {secondaryImageX}%</p></div>
                                                    <div className="space-y-1"><Slider value={[secondaryImageY]} min={0} max={100} onValueChange={(v) => setSecondaryImageY(v[0])} /><p className="text-[8px] text-center">Y: {secondaryImageY}%</p></div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <Button 
                            onClick={handleAddAnnouncement} 
                            disabled={isSaving || isUploading || isSecondaryUploading || isVideoUploading}
                            className="w-full bg-slate-900 hover:bg-slate-800 h-16 text-lg font-black shadow-xl rounded-2xl transition-all text-white border-b-4 border-primary"
                        >
                            {isSaving ? <Loader2 className="animate-spin h-6 w-6 mr-3" /> : <Save className="mr-3 h-6 w-6" />}
                            {editingId ? 'UPDATE ANNOUNCEMENT' : 'SAVE TO ARCHIVE'}
                        </Button>
                    </CardContent>
                </Card>
            </div>

            <div className="max-w-4xl mx-auto w-full px-2 sm:px-0">
                <Card className="necta-results-container p-0 border-slate-200 shadow-2xl bg-white rounded-[2.5rem] overflow-hidden">
                    <CardHeader className="p-6 border-b bg-muted/5 flex flex-row items-center justify-between">
                        <CardTitle className="text-lg necta-header !text-left font-black uppercase">Broadcast Archive</CardTitle>
                        <Badge variant="secondary" className="font-black px-2 py-0.5 text-[10px]">{announcements?.length || 0} ITEMS</Badge>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="divide-y">
                            {announcements?.sort((a, b) => b.timestamp - a.timestamp).map(ann => {
                                const views = ann.viewLogs ? Object.keys(ann.viewLogs).length : (ann.views || 0);
                                const viewLogs = ann.viewLogs ? Object.values(ann.viewLogs).sort((a, b) => b.timestamp - a.timestamp) : [];

                                return (
                                <div key={ann.id} className={cn("p-6 transition-colors group", ann.isPublished ? "bg-green-50/50" : "bg-white")}>
                                    <div className="flex flex-col md:flex-row gap-6">
                                        <div className="relative shrink-0 flex flex-col items-center gap-2">
                                            <div className="relative w-[150px] aspect-[4/5] bg-black rounded-2xl overflow-hidden shadow-md border flex items-center justify-center">
                                                {ann.mode === 'video' ? <Video className="text-white h-12 w-12" /> : (ann.imageUrl || ann.secondaryImageUrl) ? <img src={ann.imageUrl || ann.secondaryImageUrl} className="w-full h-full object-cover" crossOrigin="anonymous" /> : <Megaphone className="text-white h-12 w-12" />}
                                            </div>
                                            <div className="flex flex-col items-center gap-1">
                                                <Badge className={cn("text-[8px] font-black tracking-widest w-full justify-center", ann.isPublished ? "bg-green-600" : "bg-slate-400")}>
                                                    {ann.isPublished ? "LIVE" : "DRAFT"}
                                                </Badge>
                                                
                                                <Dialog>
                                                    <DialogTrigger asChild>
                                                        <button className="flex items-center gap-1.5 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-full border border-indigo-100 transition-colors">
                                                            <Eye className="h-3 w-3" />
                                                            <span className="text-[10px] font-black">{views} Views</span>
                                                        </button>
                                                    </DialogTrigger>
                                                    <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col p-0 rounded-[2rem]">
                                                        <DialogHeader className="p-6 bg-indigo-600 text-white shrink-0">
                                                            <DialogTitle className="flex items-center gap-2 uppercase font-black tracking-tighter">
                                                                <ListChecks className="h-6 w-6" /> Viewer Analytics: {ann.title}
                                                            </DialogTitle>
                                                        </DialogHeader>
                                                        <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                                                            {viewLogs.length > 0 ? (
                                                                <div className="space-y-3">
                                                                    {viewLogs.map((log, lidx) => (
                                                                        <div key={lidx} className="p-4 bg-white rounded-2xl border shadow-sm flex items-center justify-between gap-4">
                                                                            <div className="flex items-center gap-3">
                                                                                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black uppercase text-sm">{log.name.charAt(0)}</div>
                                                                                <div>
                                                                                    <p className="font-black text-xs uppercase text-slate-800">{log.name}</p>
                                                                                    <p className="text-[9px] font-bold text-muted-foreground uppercase">{log.schoolName}</p>
                                                                                </div>
                                                                            </div>
                                                                            <div className="text-right">
                                                                                <Badge variant="outline" className="text-[8px] font-black uppercase mb-1">{log.role}</Badge>
                                                                                <p className="text-[9px] font-mono text-slate-400">{log.timestamp ? format(new Date(log.timestamp), 'dd MMM, HH:mm') : ''}</p>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            ) : (
                                                                <div className="py-20 text-center opacity-30 italic flex flex-col items-center gap-4">
                                                                    <History className="h-12 w-12" />
                                                                    <p className="font-black uppercase text-sm">No views recorded yet.</p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </DialogContent>
                                                </Dialog>
                                            </div>
                                        </div>

                                        <div className="min-w-0 flex-1 space-y-4">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <h5 className="font-black text-sm uppercase text-indigo-950 mb-1">{ann.title}</h5>
                                                    <p className="text-[10px] font-mono text-muted-foreground">{ann.timestamp ? format(new Date(ann.timestamp), 'dd MMM yyyy') : 'NOW'}</p>
                                                </div>
                                                <div className="flex flex-wrap gap-2 justify-end">
                                                    <Button 
                                                        size="sm" 
                                                        className={cn("h-9 px-4 font-black text-[10px] uppercase", ann.isPublished ? "bg-red-50 text-red-600" : "bg-green-600 text-white")}
                                                        onClick={() => handleTogglePublish(ann.id, !!ann.isPublished)}
                                                    >
                                                        {ann.isPublished ? 'Remove from Schools' : 'Post to Schools'}
                                                    </Button>
                                                    <Button variant="outline" size="sm" className="h-9 px-3" onClick={() => handleLoadForEdit(ann)}><Pencil className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="sm" className="h-9 px-3 text-destructive" onClick={() => handleDelete(ann.id)}><Trash2 className="h-4 w-4" /></Button>
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <p className="text-xs text-slate-600 font-medium line-clamp-2 italic">"{ann.message}"</p>
                                                {ann.linkUrl && (
                                                    <Badge variant="outline" className="h-5 gap-1.5 font-bold text-primary border-primary/20 bg-primary/5">
                                                        <LinkIcon className="h-3 w-3" /> {ann.linkUrl}
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )})}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
