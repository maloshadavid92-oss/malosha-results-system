'use client';

import React, { useEffect, useState } from 'react';
import { ref, update, type DatabaseReference } from 'firebase/database';
import type { SchoolSettings } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import {
  LayoutPanelTop,
  FileImage,
  Plus,
  Trash2,
  Send,
  Save,
  Loader2,
  EyeOff,
  Users,
  GraduationCap,
  ShieldCheck,
  Globe,
  ListOrdered,
  ImageIcon,
  CheckCircle2,
  RotateCcw,
  Radio,
  Move,
  Circle,
  Square,
  Palette,
  Maximize2,
  Crop,
} from 'lucide-react';
import {
  SchoolNoticePoster,
  POSTER_TEMPLATES,
  BREAKING_THEMES,
  type NoticeBoardData,
} from '@/components/school-notice-poster';
import { cn } from '@/lib/utils';

interface SchoolPosterStudioProps {
  settings: SchoolSettings;
  settingsRef: DatabaseReference | null;
  database: any;
  schoolId: string;
  schoolName: string;
  onUpdatePriority: (key: string, value: any) => Promise<void>;
  t: (key: string) => string;
}

type StudioMode = 'poster' | 'breaking_news' | 'image_only';

const AUDIENCE_OPTIONS: {
  value: NonNullable<NoticeBoardData['audience']>;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    value: 'parent_student',
    label: 'Mzazi / Mwanafunzi',
    desc: 'Litaonekana kwenye dashboard ya mwanafunzi na mzazi pekee.',
    icon: GraduationCap,
  },
  {
    value: 'teacher',
    label: 'Mwalimu wa Somo',
    desc: 'Litaonekana kwa walimu wa masomo pekee.',
    icon: Users,
  },
  {
    value: 'teacher_head',
    label: 'Mwalimu & Mkuu wa Shule',
    desc: 'Litaonekana kwa walimu wa masomo na Mkuu wa Shule.',
    icon: ShieldCheck,
  },
  {
    value: 'all',
    label: 'Wote (Shule Nzima)',
    desc: 'Mzazi/Mwanafunzi, Mwalimu wa Somo na Mkuu wa Shule.',
    icon: Globe,
  },
];

function resolveInitialMode(existing?: NoticeBoardData): StudioMode {
  if (!existing?.mode) return 'poster';
  if (existing.mode === 'breaking_news') return 'breaking_news';
  if (existing.mode === 'image_only') return 'image_only';
  if (existing.mode === 'image') {
    return existing.title?.trim() || existing.description?.trim()
      ? 'breaking_news'
      : 'image_only';
  }
  return 'poster';
}

export function SchoolPosterStudio({
  settings,
  database,
  schoolId,
  schoolName,
  onUpdatePriority,
  t,
}: SchoolPosterStudioProps) {
  const existing = settings.noticeBoard;

  const [mode, setMode] = useState<StudioMode>(resolveInitialMode(existing));
  const [posterTemplate, setPosterTemplate] = useState<
    NonNullable<NoticeBoardData['posterTemplate']>
  >(existing?.posterTemplate || 'university_navy');
  const [breakingNewsLabel, setBreakingNewsLabel] = useState(
    existing?.breakingNewsLabel || 'BREAKING NEWS'
  );
  const [badgeText, setBadgeText] = useState(existing?.badgeText || 'TANGAZO RASMI');
  const [subtitle, setSubtitle] = useState(
    existing?.subtitle || 'OFISI YA TAALUMA · ACADEMIC OFFICE'
  );
  const [title, setTitle] = useState(existing?.title || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [points, setPoints] = useState<string[]>(
    existing?.points && existing.points.length > 0 ? existing.points : ['']
  );
  const [eventDate, setEventDate] = useState(existing?.eventDate || '');
  const [venueOrContact, setVenueOrContact] = useState(existing?.venueOrContact || '');
  const [footerNote, setFooterNote] = useState(
    existing?.footerNote || 'Imetolewa na Ofisi ya Taaluma'
  );
  const [audience, setAudience] = useState<NonNullable<NoticeBoardData['audience']>>(
    existing?.audience ||
      (existing?.visibility === 'internal' ? 'teacher_head' : 'parent_student')
  );

  // Uploaded images + interactive resize/drag coordinates
  const [posterImageUrl, setPosterImageUrl] = useState(existing?.posterImageUrl || '');
  const [posterImageScale, setPosterImageScale] = useState(
    existing?.posterImageScale ?? 100
  );
  const [posterImageX, setPosterImageX] = useState(existing?.posterImageX ?? 50);
  const [posterImageY, setPosterImageY] = useState(existing?.posterImageY ?? 50);

  const [featuredPhotoUrl, setFeaturedPhotoUrl] = useState(existing?.featuredPhotoUrl || '');
  const [featuredPhotoScale, setFeaturedPhotoScale] = useState(
    existing?.featuredPhotoScale ?? 100
  );
  const [featuredPhotoX, setFeaturedPhotoX] = useState(existing?.featuredPhotoX ?? 83);
  const [featuredPhotoY, setFeaturedPhotoY] = useState(existing?.featuredPhotoY ?? 26);
  const [featuredPhotoShape, setFeaturedPhotoShape] = useState<'rounded' | 'circle'>(
    existing?.featuredPhotoShape || 'rounded'
  );

  const [noticeBgUrl, setNoticeBgUrl] = useState(existing?.noticeBgUrl || '');
  const [bgOpacity, setBgOpacity] = useState(existing?.bgOpacity ?? 12);

  // Breaking News customization (layout, color themes, auto-fit vs crop, center circle size)
  const [breakingLayout, setBreakingLayout] = useState<
    NonNullable<NoticeBoardData['breakingLayout']>
  >(existing?.breakingLayout || 'split_circle');
  const [breakingTheme, setBreakingTheme] = useState<
    NonNullable<NoticeBoardData['breakingTheme']>
  >(existing?.breakingTheme || 'crimson_broadcast');
  const [breakingBoxColor, setBreakingBoxColor] = useState(
    existing?.breakingBoxColor || BREAKING_THEMES.crimson_broadcast.boxColor
  );
  const [breakingRibbonColor, setBreakingRibbonColor] = useState(
    existing?.breakingRibbonColor || BREAKING_THEMES.crimson_broadcast.ribbonColor
  );
  const [breakingBgColor, setBreakingBgColor] = useState(
    existing?.breakingBgColor || BREAKING_THEMES.crimson_broadcast.bgColor
  );
  const [breakingPhotoFit, setBreakingPhotoFit] = useState<'auto' | 'cover'>(
    existing?.breakingPhotoFit || 'auto'
  );
  const [breakingCircleScale, setBreakingCircleScale] = useState(
    existing?.breakingCircleScale ?? 100
  );
  const [showCirclePhoto, setShowCirclePhoto] = useState(
    existing?.showCirclePhoto ?? true
  );
  const [showCommentCard, setShowCommentCard] = useState(
    Boolean(existing?.showCommentCard)
  );
  const [commentCardText, setCommentCardText] = useState(
    existing?.commentCardText || 'X'
  );
  const [commentCardX, setCommentCardX] = useState(
    existing?.commentCardX ?? 72
  );
  const [commentCardY, setCommentCardY] = useState(
    existing?.commentCardY ?? 38
  );

  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPoster, setIsUploadingPoster] = useState(false);
  const [isUploadingBg, setIsUploadingBg] = useState(false);
  const [isUploadingFeatured, setIsUploadingFeatured] = useState(false);

  useEffect(() => {
    if (!existing) return;
    setMode(resolveInitialMode(existing));
    if (existing.posterTemplate) setPosterTemplate(existing.posterTemplate);
    if (existing.breakingNewsLabel !== undefined)
      setBreakingNewsLabel(existing.breakingNewsLabel);
    if (existing.badgeText !== undefined) setBadgeText(existing.badgeText);
    if (existing.subtitle !== undefined) setSubtitle(existing.subtitle);
    if (existing.title !== undefined) setTitle(existing.title);
    if (existing.description !== undefined) setDescription(existing.description);
    if (existing.points) setPoints(existing.points.length > 0 ? existing.points : ['']);
    if (existing.eventDate !== undefined) setEventDate(existing.eventDate);
    if (existing.venueOrContact !== undefined) setVenueOrContact(existing.venueOrContact);
    if (existing.footerNote !== undefined) setFooterNote(existing.footerNote);
    if (existing.audience) setAudience(existing.audience);
    if (existing.posterImageUrl !== undefined) setPosterImageUrl(existing.posterImageUrl);
    if (existing.posterImageScale !== undefined)
      setPosterImageScale(existing.posterImageScale);
    if (existing.posterImageX !== undefined) setPosterImageX(existing.posterImageX);
    if (existing.posterImageY !== undefined) setPosterImageY(existing.posterImageY);
    if (existing.featuredPhotoUrl !== undefined)
      setFeaturedPhotoUrl(existing.featuredPhotoUrl);
    if (existing.featuredPhotoScale !== undefined)
      setFeaturedPhotoScale(existing.featuredPhotoScale);
    if (existing.featuredPhotoX !== undefined) setFeaturedPhotoX(existing.featuredPhotoX);
    if (existing.featuredPhotoY !== undefined) setFeaturedPhotoY(existing.featuredPhotoY);
    if (existing.featuredPhotoShape) setFeaturedPhotoShape(existing.featuredPhotoShape);
    if (existing.noticeBgUrl !== undefined) setNoticeBgUrl(existing.noticeBgUrl);
    if (existing.bgOpacity !== undefined) setBgOpacity(existing.bgOpacity);
    if (existing.breakingLayout) setBreakingLayout(existing.breakingLayout);
    if (existing.breakingTheme) setBreakingTheme(existing.breakingTheme);
    if (existing.breakingBoxColor) setBreakingBoxColor(existing.breakingBoxColor);
    if (existing.breakingRibbonColor) setBreakingRibbonColor(existing.breakingRibbonColor);
    if (existing.breakingBgColor) setBreakingBgColor(existing.breakingBgColor);
    if (existing.breakingPhotoFit) setBreakingPhotoFit(existing.breakingPhotoFit);
    if (existing.breakingCircleScale !== undefined)
      setBreakingCircleScale(existing.breakingCircleScale);
    if (existing.showCirclePhoto !== undefined)
      setShowCirclePhoto(existing.showCirclePhoto);
    if (existing.showCommentCard !== undefined)
      setShowCommentCard(existing.showCommentCard);
    if (existing.commentCardText !== undefined)
      setCommentCardText(existing.commentCardText);
    if (existing.commentCardX !== undefined) setCommentCardX(existing.commentCardX);
    if (existing.commentCardY !== undefined) setCommentCardY(existing.commentCardY);
  }, [existing?.createdAt]);

  const draftNotice: NoticeBoardData = {
    mode,
    posterTemplate,
    breakingNewsLabel,
    badgeText,
    subtitle,
    title,
    description,
    points,
    eventDate,
    venueOrContact,
    footerNote,
    audience,
    visibility: audience === 'teacher' || audience === 'teacher_head' ? 'internal' : 'public',
    posterImageUrl,
    posterImageScale,
    posterImageX,
    posterImageY,
    featuredPhotoUrl,
    featuredPhotoScale,
    featuredPhotoX,
    featuredPhotoY,
    featuredPhotoShape,
    noticeBgUrl,
    bgOpacity,
    breakingLayout,
    breakingTheme,
    breakingBoxColor,
    breakingRibbonColor,
    breakingBgColor,
    breakingPhotoFit,
    breakingCircleScale,
    showCirclePhoto,
    showCommentCard,
    commentCardText,
    commentCardX,
    commentCardY,
    createdAt: existing?.createdAt || Date.now(),
    isPublished: existing?.isPublished ?? false,
  };

  const uploadImage = async (
    file: File,
    target: 'posterImage' | 'bg' | 'featured'
  ) => {
    const setBusy =
      target === 'posterImage'
        ? setIsUploadingPoster
        : target === 'bg'
        ? setIsUploadingBg
        : setIsUploadingFeatured;

    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', 'malosha');

      const response = await fetch(
        'https://api.cloudinary.com/v1_1/axnd2qj1/image/upload',
        {
          method: 'POST',
          body: formData,
        }
      );

      if (!response.ok) throw new Error('Cloudinary upload failed');
      const data = await response.json();
      if (!data.secure_url) throw new Error('No secure URL returned');

      if (target === 'posterImage') {
        setPosterImageUrl(data.secure_url);
        setPosterImageScale(100);
        setPosterImageX(50);
        setPosterImageY(50);
      } else if (target === 'bg') {
        setNoticeBgUrl(data.secure_url);
      } else {
        setFeaturedPhotoUrl(data.secure_url);
      }

      toast({ title: 'Picha Imepakiwa!', variant: 'success' });
    } catch {
      if (file.size <= 1024 * 1024) {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          if (target === 'posterImage') {
            setPosterImageUrl(result);
            setPosterImageScale(100);
            setPosterImageX(50);
            setPosterImageY(50);
          } else if (target === 'bg') {
            setNoticeBgUrl(result);
          } else {
            setFeaturedPhotoUrl(result);
          }
          toast({ title: 'Picha Imewekwa!', variant: 'success' });
        };
        reader.readAsDataURL(file);
      } else {
        toast({
          variant: 'destructive',
          title: 'Hitilafu ya Kupakia',
          description:
            'Imeshindikana kupakia picha. Tafadhali jaribu picha ndogo (chini ya 1MB).',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const persistNotice = async (publishState: boolean, feedbackTitle: string) => {
    if (!database || !schoolId) return;
    if (mode === 'image_only' && publishState && !posterImageUrl) {
      toast({
        variant: 'destructive',
        title: 'Picha Haijapakiwa',
        description: 'Tafadhali pakia picha ya tangazo kwanza kabla ya kupost.',
      });
      return;
    }
    if (
      mode === 'breaking_news' &&
      publishState &&
      !posterImageUrl &&
      !title.trim() &&
      !description.trim()
    ) {
      toast({
        variant: 'destructive',
        title: 'Taarifa Hazijajazwa',
        description: 'Andika habari au pakia picha kwanza kabla ya kupost Breaking News.',
      });
      return;
    }
    if (
      mode === 'poster' &&
      publishState &&
      !title.trim() &&
      !description.trim() &&
      !points.some((p) => p.trim() !== '')
    ) {
      toast({
        variant: 'destructive',
        title: 'Taarifa Hazijajazwa',
        description: 'Andika kichwa au maelezo ya tangazo kwanza kabla ya kupost.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const payload: NoticeBoardData = {
        mode,
        posterTemplate,
        breakingNewsLabel: breakingNewsLabel.trim() || 'BREAKING NEWS',
        badgeText: badgeText.trim(),
        subtitle: subtitle.trim(),
        title: mode === 'image_only' ? '' : title.trim(),
        description: mode === 'image_only' ? '' : description.trim(),
        points: mode === 'poster' ? points.map((p) => p.trim()).filter(Boolean) : [],
        eventDate: mode === 'poster' ? eventDate.trim() : '',
        venueOrContact: mode === 'poster' ? venueOrContact.trim() : '',
        footerNote: mode === 'image_only' ? '' : footerNote.trim(),
        audience,
        visibility:
          audience === 'teacher' || audience === 'teacher_head' ? 'internal' : 'public',
        posterImageUrl,
        posterImageScale,
        posterImageX,
        posterImageY,
        featuredPhotoUrl,
        featuredPhotoScale,
        featuredPhotoX,
        featuredPhotoY,
        featuredPhotoShape,
        noticeBgUrl,
        bgOpacity,
        breakingLayout,
        breakingTheme,
        breakingBoxColor,
        breakingRibbonColor,
        breakingBgColor,
        breakingPhotoFit,
        breakingCircleScale,
        isPublished: publishState,
        createdAt: publishState ? Date.now() : existing?.createdAt || Date.now(),
      };

      const updates: Record<string, any> = {};
      updates[`schools/${schoolId}/settings/noticeBoard`] = payload;
      updates[`public-school-info/${schoolId}/settings/noticeBoard`] = payload;
      if (publishState) {
        updates[`schools/${schoolId}/settings/hideSchoolNotice`] = false;
        updates[`public-school-info/${schoolId}/hideSchoolNotice`] = false;
      }

      await update(ref(database), updates);
      toast({ title: feedbackTitle, variant: 'success' });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('error'),
        description: error.message || 'Imeshindikana kuhifadhi tangazo.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setTitle('');
    setDescription('');
    setPoints(['']);
    setEventDate('');
    setVenueOrContact('');
    setPosterImageUrl('');
    setPosterImageScale(100);
    setPosterImageX(50);
    setPosterImageY(50);
    setNoticeBgUrl('');
    setFeaturedPhotoUrl('');
    setFeaturedPhotoScale(100);
    setFeaturedPhotoX(83);
    setFeaturedPhotoY(26);
    setBreakingNewsLabel('BREAKING NEWS');
    setBadgeText('TANGAZO RASMI');
    setSubtitle('OFISI YA TAALUMA · ACADEMIC OFFICE');
    setFooterNote('Imetolewa na Ofisi ya Taaluma');
    setBreakingLayout('split_circle');
    setBreakingTheme('crimson_broadcast');
    setBreakingBoxColor(BREAKING_THEMES.crimson_broadcast.boxColor);
    setBreakingRibbonColor(BREAKING_THEMES.crimson_broadcast.ribbonColor);
    setBreakingBgColor(BREAKING_THEMES.crimson_broadcast.bgColor);
    setBreakingPhotoFit('auto');
    setBreakingCircleScale(100);
    setShowCirclePhoto(true);
    setShowCommentCard(false);
    setCommentCardText('X');
    setCommentCardX(72);
    setCommentCardY(38);
  };

  const isCurrentlyLive = Boolean(
    existing?.isPublished !== false &&
      (existing?.title || existing?.posterImageUrl || existing?.description)
  );

  return (
    <Card className="necta-results-container p-0 overflow-hidden bg-white shadow-lg border border-slate-200 rounded-2xl">
      <CardHeader className="p-6 border-b bg-slate-50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg font-black uppercase tracking-tight text-slate-900 flex items-center gap-2">
              <LayoutPanelTop className="h-5 w-5 text-indigo-700" />
              Studio ya Matangazo (Poster · Breaking News · Picha)
            </CardTitle>
            <CardDescription className="text-xs text-slate-600 mt-1">
              Chagua muundo wa poster (4:5 Standard Size), Breaking News au picha tupu bila maneno, buruta & resize picha, kisha chagua walengwa na upost.
            </CardDescription>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold shrink-0">
            <span
              className={cn(
                'inline-flex items-center gap-1.5',
                isCurrentlyLive ? 'text-emerald-700' : 'text-amber-700'
              )}
            >
              <CheckCircle2 className="h-4 w-4" />
              {isCurrentlyLive ? 'Tangazo Lipo Hewani' : 'Rasimu (Halijapostiwa)'}
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-8">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Left: Editor Controls */}
          <div className="xl:col-span-6 space-y-6">
            {/* 3-Mode Switcher */}
            <div className="space-y-2">
              <Label className="text-xs font-bold text-slate-700">
                Chagua Aina ya Tangazo
              </Label>
              <Tabs
                value={mode}
                onValueChange={(v) => setMode(v as StudioMode)}
                className="w-full"
              >
                <TabsList className="grid w-full grid-cols-3 h-auto bg-slate-100 p-1 gap-1">
                  <TabsTrigger
                    value="poster"
                    className="text-[11px] font-bold py-2.5 gap-1.5"
                  >
                    <LayoutPanelTop className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Poster Rasmi</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="breaking_news"
                    className="text-[11px] font-bold py-2.5 gap-1.5"
                  >
                    <Radio className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Breaking News</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="image_only"
                    className="text-[11px] font-bold py-2.5 gap-1.5"
                  >
                    <FileImage className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Picha Tu</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {mode === 'poster' && (
              <div className="space-y-5">
                {/* College Template Selector */}
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-slate-700">
                    Muonekano wa Poster (College Theme)
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      Object.entries(POSTER_TEMPLATES) as [
                        keyof typeof POSTER_TEMPLATES,
                        (typeof POSTER_TEMPLATES)[keyof typeof POSTER_TEMPLATES]
                      ][]
                    ).map(([key, tpl]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPosterTemplate(key)}
                        className={cn(
                          'p-2.5 rounded-lg border text-left transition-all',
                          posterTemplate === key
                            ? 'border-indigo-600 ring-2 ring-indigo-600/20 bg-indigo-50/40'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        )}
                      >
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <span
                            className="h-4 w-4 rounded-sm border border-black/10"
                            style={{ backgroundColor: tpl.shellBg }}
                          />
                          <span
                            className="h-4 w-4 rounded-sm border border-black/10"
                            style={{ backgroundColor: tpl.accentColor }}
                          />
                        </div>
                        <p className="text-[11px] font-bold text-slate-800 leading-tight truncate">
                          {tpl.label.split('&')[0].trim()}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="poster-badge" className="text-xs font-bold text-slate-700">
                      Lebo ya Juu (Kicker)
                    </Label>
                    <Input
                      id="poster-badge"
                      value={badgeText}
                      onChange={(e) => setBadgeText(e.target.value)}
                      placeholder="mf. TANGAZO RASMI"
                      className="necta-input bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="poster-subtitle"
                      className="text-xs font-bold text-slate-700"
                    >
                      Idara / Ofisi
                    </Label>
                    <Input
                      id="poster-subtitle"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="OFISI YA TAALUMA · ACADEMIC OFFICE"
                      className="necta-input bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="poster-title" className="text-xs font-bold text-slate-700">
                    Kichwa Kikuu cha Tangazo (Headline - hupungua size maneno yakizidi)
                  </Label>
                  <Input
                    id="poster-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="mf. RATIBA YA MITIHANI YA MUHULA WA PILI 2026"
                    className="necta-input bg-white font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="poster-desc" className="text-xs font-bold text-slate-700">
                    Maelezo ya Tangazo
                  </Label>
                  <Textarea
                    id="poster-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Andika ujumbe kamili kwa uwazi..."
                    className="necta-input bg-white min-h-[96px]"
                  />
                </div>

                {/* Key Bullet Points */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-slate-700">
                      Hoja Muhimu (Bullet Points)
                    </Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPoints([...points, ''])}
                      className="h-8 text-xs font-bold"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" /> Ongeza Hoja
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {points.map((pt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Input
                          value={pt}
                          onChange={(e) => {
                            const next = [...points];
                            next[idx] = e.target.value;
                            setPoints(next);
                          }}
                          placeholder={`Hoja ya ${idx + 1}...`}
                          className="necta-input bg-white h-9"
                        />
                        {points.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setPoints(points.filter((_, i) => i !== idx))}
                            className="h-9 w-9 text-destructive shrink-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="poster-date" className="text-xs font-bold text-slate-700">
                      Tarehe / Muda (Hiari)
                    </Label>
                    <Input
                      id="poster-date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      placeholder="mf. 15 Disemba 2026"
                      className="necta-input bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="poster-venue" className="text-xs font-bold text-slate-700">
                      Mahali / Simu (Hiari)
                    </Label>
                    <Input
                      id="poster-venue"
                      value={venueOrContact}
                      onChange={(e) => setVenueOrContact(e.target.value)}
                      placeholder="mf. Ukumbi Mkuu · 0785..."
                      className="necta-input bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="poster-footer" className="text-xs font-bold text-slate-700">
                    Maelezo ya Chini (Footer Note)
                  </Label>
                  <Input
                    id="poster-footer"
                    value={footerNote}
                    onChange={(e) => setFooterNote(e.target.value)}
                    placeholder="Imetolewa na Ofisi ya Taaluma"
                    className="necta-input bg-white"
                  />
                </div>

                {/* Draggable & Resizable Overlay Photo + Backdrop */}
                <div className="grid grid-cols-1 gap-4">
                  <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <ImageIcon className="h-4 w-4 text-indigo-700" />
                        Picha ya Pembeni (Buruta & Resize Popote)
                      </Label>
                      {featuredPhotoUrl && (
                        <button
                          type="button"
                          onClick={() => setFeaturedPhotoUrl('')}
                          className="text-[11px] font-bold text-destructive hover:underline"
                        >
                          Ondoa Picha
                        </button>
                      )}
                    </div>

                    <Input
                      type="file"
                      accept="image/*"
                      disabled={isUploadingFeatured}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadImage(f, 'featured');
                      }}
                      className="necta-input bg-white h-9 text-xs"
                    />

                    {isUploadingFeatured && (
                      <p className="text-xs text-indigo-700 flex items-center gap-1.5 font-semibold">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Inapakia picha...
                      </p>
                    )}

                    {featuredPhotoUrl && (
                      <div className="space-y-3 pt-2 border-t border-indigo-200/70">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-indigo-900 flex items-center gap-1">
                            <Move className="h-3.5 w-3.5" />
                            Buruta picha kwenye preview kulia kuweka popote
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setFeaturedPhotoShape('circle')}
                              className={cn(
                                'px-2 py-1 text-[10px] font-bold rounded border flex items-center gap-1',
                                featuredPhotoShape === 'circle'
                                  ? 'bg-indigo-700 text-white border-indigo-700'
                                  : 'bg-white text-slate-700'
                              )}
                            >
                              <Circle className="h-3 w-3" /> Duara
                            </button>
                            <button
                              type="button"
                              onClick={() => setFeaturedPhotoShape('rounded')}
                              className={cn(
                                'px-2 py-1 text-[10px] font-bold rounded border flex items-center gap-1',
                                featuredPhotoShape === 'rounded'
                                  ? 'bg-indigo-700 text-white border-indigo-700'
                                  : 'bg-white text-slate-700'
                              )}
                            >
                              <Square className="h-3 w-3" /> Mraba
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] font-bold text-slate-600">
                            <span>Ukubwa wa Picha (Resize)</span>
                            <span className="font-mono tabular-nums">{featuredPhotoScale}%</span>
                          </div>
                          <Slider
                            value={[featuredPhotoScale]}
                            min={45}
                            max={220}
                            step={2}
                            onValueChange={(v) => setFeaturedPhotoScale(v[0])}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px] font-semibold text-slate-600">
                              <span>Kushoto ↔ Kulia</span>
                              <span className="font-mono tabular-nums">{featuredPhotoX}%</span>
                            </div>
                            <Slider
                              value={[featuredPhotoX]}
                              min={8}
                              max={92}
                              step={1}
                              onValueChange={(v) => setFeaturedPhotoX(v[0])}
                            />
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px] font-semibold text-slate-600">
                              <span>Juu ↕ Chini</span>
                              <span className="font-mono tabular-nums">{featuredPhotoY}%</span>
                            </div>
                            <Slider
                              value={[featuredPhotoY]}
                              min={8}
                              max={92}
                              step={1}
                              onValueChange={(v) => setFeaturedPhotoY(v[0])}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <ImageIcon className="h-3.5 w-3.5" /> Mandhari Nyuma (Hiari)
                      </Label>
                      {noticeBgUrl && (
                        <button
                          type="button"
                          onClick={() => setNoticeBgUrl('')}
                          className="text-[11px] font-bold text-destructive hover:underline"
                        >
                          Ondoa
                        </button>
                      )}
                    </div>
                    <Input
                      type="file"
                      accept="image/*"
                      disabled={isUploadingBg}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadImage(f, 'bg');
                      }}
                      className="necta-input bg-white h-9 text-xs"
                    />
                    {noticeBgUrl && (
                      <div className="space-y-1 pt-1">
                        <Slider
                          value={[bgOpacity]}
                          min={5}
                          max={45}
                          step={1}
                          onValueChange={(v) => setBgOpacity(v[0])}
                        />
                        <p className="text-[10px] font-semibold text-slate-500">
                          Uwazi wa Mandhari: {bgOpacity}%
                        </p>
                      </div>
                    )}
                    {isUploadingBg && (
                      <p className="text-[11px] text-indigo-700 flex items-center gap-1">
                        <Loader2 className="h-3 w-3 animate-spin" /> Inapakia...
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {mode === 'breaking_news' && (
              <div className="space-y-5">
                {/* 1. Layout Selector ("Muundo wa Breaking News") */}
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-slate-700">
                    Chagua Muundo wa Breaking News
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'split_circle', label: 'Split + Duara', desc: 'Picha 2 + Duara Katikati' },
                        { id: 'classic_circle', label: 'Picha + Duara', desc: 'Mandhari + Duara Juu' },
                        { id: 'full_frame', label: 'Fremu Kamili', desc: 'Bila Duara la Kati' },
                        { id: 'lower_third', label: 'Broadcast Chini', desc: 'Picha Yote Nyuma' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setBreakingLayout(item.id)}
                        className={cn(
                          'p-2.5 rounded-lg border text-left transition-all',
                          breakingLayout === item.id
                            ? 'border-red-600 ring-2 ring-red-600/20 bg-red-50/50'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        )}
                      >
                        <p className="text-[11px] font-black text-slate-900 leading-tight truncate">
                          {item.label}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5 truncate">{item.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Color Themes + Custom Pickers ("Rangi za Breaking News") */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Palette className="h-3.5 w-3.5 text-red-600" />
                    Rangi ya Habari & Lebo (Presets au Chagua Mwenyewe)
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {(
                      Object.entries(BREAKING_THEMES) as [
                        keyof typeof BREAKING_THEMES,
                        (typeof BREAKING_THEMES)[keyof typeof BREAKING_THEMES]
                      ][]
                    ).map(([key, th]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setBreakingTheme(key);
                          setBreakingBoxColor(th.boxColor);
                          setBreakingRibbonColor(th.ribbonColor);
                          setBreakingBgColor(th.bgColor);
                        }}
                        className={cn(
                          'p-2 rounded-lg border text-left transition-all bg-white',
                          breakingTheme === key
                            ? 'border-slate-900 ring-2 ring-slate-900/15'
                            : 'border-slate-200 hover:border-slate-300'
                        )}
                      >
                        <div className="flex items-center gap-1 mb-1">
                          <span
                            className="h-3.5 w-3.5 rounded-sm border border-black/15"
                            style={{ backgroundColor: th.boxColor }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-sm border border-black/15"
                            style={{ backgroundColor: th.ribbonColor }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-sm border border-black/15"
                            style={{ backgroundColor: th.bgColor }}
                          />
                        </div>
                        <p className="text-[10px] font-bold text-slate-800 leading-tight truncate">
                          {th.label.split('&')[0].trim()}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-1">
                    <label className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer">
                      <span>Bokisi</span>
                      <input
                        type="color"
                        value={breakingBoxColor}
                        onChange={(e) => {
                          setBreakingTheme('custom');
                          setBreakingBoxColor(e.target.value);
                        }}
                        className="h-6 w-7 rounded border-0 bg-transparent p-0 cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer">
                      <span>Lebo</span>
                      <input
                        type="color"
                        value={breakingRibbonColor}
                        onChange={(e) => {
                          setBreakingTheme('custom');
                          setBreakingRibbonColor(e.target.value);
                        }}
                        className="h-6 w-7 rounded border-0 bg-transparent p-0 cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer">
                      <span>Nyuma</span>
                      <input
                        type="color"
                        value={breakingBgColor}
                        onChange={(e) => {
                          setBreakingTheme('custom');
                          setBreakingBgColor(e.target.value);
                        }}
                        className="h-6 w-7 rounded border-0 bg-transparent p-0 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                {/* 3. Ribbon Label & Top Office Subtitle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="bn-label"
                      className="text-xs font-bold text-red-700 flex items-center gap-1.5"
                    >
                      <Radio className="h-3.5 w-3.5" />
                      Lebo ya Utepe (#BREAKING NEWS / #TRENDING)
                    </Label>
                    <Input
                      id="bn-label"
                      value={breakingNewsLabel}
                      onChange={(e) => setBreakingNewsLabel(e.target.value)}
                      placeholder="BREAKING NEWS / TRENDING"
                      className="necta-input bg-white font-black uppercase border-red-200"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="bn-subtitle"
                      className="text-xs font-bold text-slate-700"
                    >
                      Kichwa cha Juu (Ofisi ya Taaluma)
                    </Label>
                    <Input
                      id="bn-subtitle"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="OFISI YA TAALUMA · ACADEMIC OFFICE"
                      className="necta-input bg-white"
                    />
                  </div>
                </div>

                {/* 4. Main Photo Upload (Auto-Fit by default — Zero Forced Crop) */}
                <div className="p-4 rounded-xl border border-red-200 bg-red-50/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <FileImage className="h-4 w-4 text-red-700" />
                      Picha Kuu ya Habari (Inatosha Moja kwa Moja)
                    </Label>
                    <div className="flex items-center gap-2">
                      <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setBreakingPhotoFit('auto');
                            setPosterImageScale(100);
                            setPosterImageX(50);
                            setPosterImageY(50);
                          }}
                          className={cn(
                            'px-2 py-1 text-[10px] font-bold rounded flex items-center gap-1',
                            breakingPhotoFit === 'auto'
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600'
                          )}
                        >
                          <Maximize2 className="h-3 w-3" /> Auto-Fit
                        </button>
                        <button
                          type="button"
                          onClick={() => setBreakingPhotoFit('cover')}
                          className={cn(
                            'px-2 py-1 text-[10px] font-bold rounded flex items-center gap-1',
                            breakingPhotoFit === 'cover'
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600'
                          )}
                        >
                          <Crop className="h-3 w-3" /> Crop (Hiari)
                        </button>
                      </div>
                      {posterImageUrl && (
                        <button
                          type="button"
                          onClick={() => setPosterImageUrl('')}
                          className="text-[11px] font-bold text-destructive hover:underline"
                        >
                          Ondoa
                        </button>
                      )}
                    </div>
                  </div>

                  <Input
                    type="file"
                    accept="image/*"
                    disabled={isUploadingPoster}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setBreakingPhotoFit('auto');
                        uploadImage(f, 'posterImage');
                      }
                    }}
                    className="necta-input bg-white h-9 text-xs"
                  />

                  {isUploadingPoster && (
                    <p className="text-xs font-bold text-red-700 flex items-center gap-1.5">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Inapakia picha...
                    </p>
                  )}

                  {posterImageUrl && (
                    <div className="space-y-2.5 pt-2 border-t border-red-200/70">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-bold text-slate-700">
                          <span>Kuza / Punguza Picha (Hiari)</span>
                          <span className="font-mono tabular-nums">{posterImageScale}%</span>
                        </div>
                        <Slider
                          value={[posterImageScale]}
                          min={70}
                          max={220}
                          step={2}
                          onValueChange={(v) => setPosterImageScale(v[0])}
                        />
                      </div>
                      <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
                        <Move className="h-3.5 w-3.5 text-red-700" />
                        Picha imetoshea automatic. Ukipenda rekebisha mwenyewe, buruta picha kwenye preview kulia.
                      </p>
                    </div>
                  )}
                </div>

                {/* 5. Optional Center Circle Portrait (for split_circle & classic_circle) */}
                {(breakingLayout === 'split_circle' || breakingLayout === 'classic_circle') && (
                  <div className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Circle className="h-3.5 w-3.5 text-indigo-700" />
                        Weka Picha ya Duara la Katikati?
                      </Label>
                      <button
                        type="button"
                        onClick={() => setShowCirclePhoto(!showCirclePhoto)}
                        className={cn(
                          'px-2.5 py-1 text-[11px] font-bold rounded-md border',
                          showCirclePhoto
                            ? 'bg-indigo-700 text-white border-indigo-700'
                            : 'bg-white text-slate-700 border-slate-300'
                        )}
                      >
                        {showCirclePhoto ? 'Imewashwa (Onyesha)' : 'Imezimwa (Ficha)'}
                      </button>
                    </div>

                    {showCirclePhoto && (
                      <div className="space-y-2.5 pt-1 border-t border-indigo-200">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-slate-700">
                            Picha ya Duara (Hiari — usipoweka itatumia picha kuu)
                          </span>
                          {featuredPhotoUrl && (
                            <button
                              type="button"
                              onClick={() => setFeaturedPhotoUrl('')}
                              className="text-[11px] font-bold text-destructive hover:underline"
                            >
                              Ondoa
                            </button>
                          )}
                        </div>
                        <Input
                          type="file"
                          accept="image/*"
                          disabled={isUploadingFeatured}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) uploadImage(f, 'featured');
                          }}
                          className="necta-input bg-white h-9 text-xs"
                        />
                        {isUploadingFeatured && (
                          <p className="text-[11px] font-bold text-indigo-700 flex items-center gap-1">
                            <Loader2 className="h-3 w-3 animate-spin" /> Inapakia picha ya duara...
                          </p>
                        )}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] font-bold text-slate-600">
                            <span>Ukubwa wa Duara la Katikati</span>
                            <span className="font-mono tabular-nums">{breakingCircleScale}%</span>
                          </div>
                          <Slider
                            value={[breakingCircleScale]}
                            min={70}
                            max={130}
                            step={2}
                            onValueChange={(v) => setBreakingCircleScale(v[0])}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 6. Optional Comment Card / Badge (e.g. X quote card) */}
                <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Radio className="h-3.5 w-3.5 text-amber-600" />
                      Weka Card ya Maoni (Mfano wa X / Quote Badge)
                    </Label>
                    <button
                      type="button"
                      onClick={() => setShowCommentCard(!showCommentCard)}
                      className={cn(
                        'px-2.5 py-1 text-[11px] font-bold rounded-md border',
                        showCommentCard
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white text-slate-700 border-slate-300'
                      )}
                    >
                      {showCommentCard ? 'Imewashwa' : 'Imezimwa'}
                    </button>
                  </div>

                  {showCommentCard && (
                    <div className="space-y-3 pt-1 border-t border-amber-200">
                      <div className="space-y-1">
                        <Label className="text-[11px] font-bold text-slate-700">
                          Andika Ujumbe wa Card (mf. X au ujumbe mfupi)
                        </Label>
                        <Input
                          value={commentCardText}
                          onChange={(e) => setCommentCardText(e.target.value)}
                          placeholder="mf. X · Sauti ya Wanafunzi"
                          className="necta-input bg-white h-9 text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] font-semibold text-slate-600">
                            <span>Nafasi (X ↔)</span>
                            <span className="font-mono tabular-nums">{commentCardX}%</span>
                          </div>
                          <Slider
                            value={[commentCardX]}
                            min={15}
                            max={85}
                            step={1}
                            onValueChange={(v) => setCommentCardX(v[0])}
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] font-semibold text-slate-600">
                            <span>Nafasi (Y ↕)</span>
                            <span className="font-mono tabular-nums">{commentCardY}%</span>
                          </div>
                          <Slider
                            value={[commentCardY]}
                            min={15}
                            max={75}
                            step={1}
                            onValueChange={(v) => setCommentCardY(v[0])}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bn-title" className="text-xs font-bold text-slate-700">
                    Kichwa cha Habari (Kwenye Bokisi la Rangi)
                  </Label>
                  <Input
                    id="bn-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="mf. MATOKEO YA MTIHANI WA KITAIFA YAMETOKA!"
                    className="necta-input bg-white font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bn-desc" className="text-xs font-bold text-slate-700">
                    Maelezo Mafupi ya Habari (Hiari)
                  </Label>
                  <Textarea
                    id="bn-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Andika maelezo ya Breaking News hapa..."
                    className="necta-input bg-white min-h-[84px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bn-footer" className="text-xs font-bold text-slate-700">
                    Maelezo ya Chini Chini ya Jina la Shule (Hiari)
                  </Label>
                  <Input
                    id="bn-footer"
                    value={footerNote}
                    onChange={(e) => setFooterNote(e.target.value)}
                    placeholder="Imetolewa na Ofisi ya Taaluma"
                    className="necta-input bg-white"
                  />
                </div>
              </div>
            )}

            {mode === 'image_only' && (
              <div className="space-y-4">
                <div className="p-5 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 space-y-3">
                  <Label className="text-xs font-bold text-slate-800 flex items-center gap-2">
                    <FileImage className="h-4 w-4 text-indigo-700" />
                    Pakia Picha Tu (Bila Maneno Yoyote)
                  </Label>
                  <p className="text-xs text-slate-600">
                    Ikiwa tayari umetengeneza poster yako nje na hutaki maandishi yoyote ya ziada yaonekane, pakia picha hapa itapostwa kama ilivyo bila kukatwa.
                  </p>
                  <Input
                    type="file"
                    accept="image/*"
                    disabled={isUploadingPoster}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadImage(f, 'posterImage');
                    }}
                    className="necta-input bg-white"
                  />
                  {isUploadingPoster && (
                    <p className="text-xs font-bold text-indigo-700 flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" /> Inapakia picha...
                    </p>
                  )}
                  {posterImageUrl && (
                    <div className="space-y-3 pt-2 border-t border-slate-200">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-bold text-slate-700">
                          <span>Ukubwa wa Picha (Zoom / Resize)</span>
                          <span className="font-mono tabular-nums">{posterImageScale}%</span>
                        </div>
                        <Slider
                          value={[posterImageScale]}
                          min={60}
                          max={220}
                          step={2}
                          onValueChange={(v) => setPosterImageScale(v[0])}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
                          <Move className="h-3.5 w-3.5 text-indigo-700" />
                          Buruta picha kulia kuiweka vizuri
                        </p>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setPosterImageScale(100);
                              setPosterImageX(50);
                              setPosterImageY(50);
                            }}
                            className="h-7 text-[11px] font-bold"
                          >
                            Weka 100%
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setPosterImageUrl('')}
                            className="h-7 text-destructive text-[11px] font-bold"
                          >
                            <Trash2 className="h-3.5 w-3.5 mr-1" /> Ondoa
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <Separator />

            {/* Target Audience Selector */}
            <div className="space-y-3">
              <Label className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Nani Aone Tangazo Hili Ukipost? (Walengwa)
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {AUDIENCE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = audience === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAudience(opt.value)}
                      className={cn(
                        'p-3 rounded-xl border text-left transition-all flex items-start gap-3',
                        active
                          ? 'border-indigo-700 bg-indigo-50/70 ring-2 ring-indigo-600/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      )}
                    >
                      <div
                        className={cn(
                          'h-8 w-8 rounded-lg flex items-center justify-center shrink-0',
                          active
                            ? 'bg-indigo-700 text-white'
                            : 'bg-slate-100 text-slate-600'
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 leading-tight">
                          {opt.label}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {opt.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                type="button"
                onClick={() =>
                  persistNotice(true, 'Tangazo Limepostiwa Kwenye Dashboard!')
                }
                disabled={isSaving || isUploadingPoster || isUploadingBg || isUploadingFeatured}
                className="flex-1 min-w-[180px] h-11 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs uppercase tracking-wider shadow-md"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Post Tangazo Sasa
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  persistNotice(
                    existing?.isPublished ?? false,
                    'Marekebisho Yamehifadhiwa!'
                  )
                }
                disabled={isSaving}
                className="h-11 px-4 font-bold text-xs"
              >
                <Save className="h-4 w-4 mr-2" />
                Hifadhi Marekebisho
              </Button>

              {isCurrentlyLive && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    persistNotice(false, 'Tangazo Limeondolewa Kwenye Dashboard.')
                  }
                  disabled={isSaving}
                  className="h-11 px-4 font-bold text-xs text-red-600 border-red-200 hover:bg-red-50"
                >
                  <EyeOff className="h-4 w-4 mr-2" />
                  Ondoa Hewani
                </Button>
              )}

              <Button
                type="button"
                variant="ghost"
                onClick={handleReset}
                className="h-11 px-3 font-bold text-xs text-slate-500"
              >
                <RotateCcw className="h-4 w-4 mr-1.5" />
                Anza Upya
              </Button>
            </div>
          </div>

          {/* Right: Live Poster Preview (Standard 4:5 Poster Frame + Share + Views) */}
          <div className="xl:col-span-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Muonekano wa Poster (4:5 Standard Size)
              </p>
              <span className="text-[11px] font-semibold text-slate-500">
                Urefu & upana haubadiliki
              </span>
            </div>

            <div className="p-3 sm:p-5 rounded-2xl bg-slate-100 border border-slate-200">
              <SchoolNoticePoster
                notice={draftNotice}
                schoolId={schoolId}
                schoolName={schoolName}
                logoUrl={settings.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg'}
                schoolStampUrl={settings.schoolStampUrl}
                headteacherSignature={settings.headteacherSignature}
                showDownloadActions={true}
                canSeeViews={true}
                posterDomId="academic-studio-poster-preview"
                editableOverlay={mode === 'poster'}
                onOverlayMove={(x, y) => {
                  setFeaturedPhotoX(x);
                  setFeaturedPhotoY(y);
                }}
                editableBreakingPhoto={mode === 'breaking_news' || mode === 'image_only'}
                onBreakingPhotoMove={(x, y) => {
                  setPosterImageX(x);
                  setPosterImageY(y);
                }}
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Dashboard Display Priority */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <ListOrdered className="h-5 w-5 text-indigo-700" />
            <div>
              <h4 className="font-bold text-sm text-slate-900">{t('dashboardOrder')}</h4>
              <p className="text-xs text-slate-500">{t('dashboardOrderDesc')}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">{t('orderNotice')}</Label>
              <Input
                type="number"
                min={1}
                max={3}
                value={settings.priorityNotice ?? 3}
                onChange={(e) =>
                  onUpdatePriority('priorityNotice', parseInt(e.target.value) || 3)
                }
                className="necta-input h-10 text-center font-bold bg-white tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">{t('orderDirector')}</Label>
              <Input
                type="number"
                min={1}
                max={3}
                value={settings.priorityDirector ?? 1}
                onChange={(e) =>
                  onUpdatePriority('priorityDirector', parseInt(e.target.value) || 1)
                }
                className="necta-input h-10 text-center font-bold bg-white tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">{t('orderMotivation')}</Label>
              <Input
                type="number"
                min={1}
                max={3}
                value={settings.priorityMotivation ?? 2}
                onChange={(e) =>
                  onUpdatePriority('priorityMotivation', parseInt(e.target.value) || 2)
                }
                className="necta-input h-10 text-center font-bold bg-white tabular-nums"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
