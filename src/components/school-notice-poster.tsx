'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { NoticeViewLog, SchoolSettings } from '@/lib/types';
import { format } from 'date-fns';
import {
  CalendarDays,
  MapPin,
  Download,
  Share2,
  Loader2,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Eye,
  MessageCircle,
  Users,
  Move,
  Radio,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { useDatabase } from '@/firebase';
import { ref, update, onValue } from 'firebase/database';
import html2canvas from 'html2canvas';
import { cn } from '@/lib/utils';

export type NoticeBoardData = NonNullable<SchoolSettings['noticeBoard']>;
export type DashboardViewerRole = 'student' | 'teacher' | 'admin';

const TANZANIA_EMBLEM_URL = 'https://i.imgur.com/LMlW8DE.png';
const CANONICAL_W = 560;
const CANONICAL_H = 700;

export function isNoticeVisibleForRole(
  notice: NoticeBoardData | undefined | null,
  role: DashboardViewerRole
): boolean {
  if (!notice) return false;
  if (notice.isPublished === false) return false;

  const hasPosterText =
    Boolean(notice.title?.trim()) ||
    Boolean(notice.description?.trim()) ||
    Boolean(notice.points?.some((p) => p.trim() !== ''));
  const hasUploadedPoster = Boolean(notice.posterImageUrl);

  if (!hasPosterText && !hasUploadedPoster) return false;

  const audience =
    notice.audience ||
    (notice.visibility === 'internal' ? 'teacher_head' : 'all');

  if (audience === 'all') return true;
  if (audience === 'parent_student') return role === 'student';
  if (audience === 'teacher') return role === 'teacher';
  if (audience === 'teacher_head') return role === 'teacher' || role === 'admin';
  return false;
}

export function formatShortSignature(raw?: string): string {
  const cleaned = (raw || '').trim();
  if (!cleaned) return 'H.M.';
  if (cleaned.length <= 13 && cleaned.includes('.')) return cleaned;
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const firstInitial = parts[0].charAt(0).toUpperCase();
    const last = parts[parts.length - 1];
    const shortLast = last.length > 10 ? last.slice(0, 10) : last;
    return `${firstInitial}. ${shortLast}`;
  }
  return cleaned.length > 12 ? `${cleaned.slice(0, 10)}.` : cleaned;
}

/**
 * Renders any image into an exact aspect-matched, clipped DataURL via Canvas so that:
 * 1. Circle ('circle') overlays NEVER spill outside the circle in html2canvas.
 * 2. Pan/zoom cover ('cover') & contain ('contain') crops NEVER stretch or shift during PNG download.
 * Falls back gracefully to original URL if CORS blocks pixel export.
 */
function useCanvasPreparedImage(opts: {
  src?: string;
  targetW: number;
  targetH: number;
  fit: 'cover' | 'contain';
  shape?: 'circle' | 'rounded' | 'rect';
  borderRadius?: number;
  zoomPct?: number;
  panX?: number;
  panY?: number;
}) {
  const {
    src,
    targetW,
    targetH,
    fit,
    shape = 'rect',
    borderRadius = 0,
    zoomPct = 100,
    panX = 50,
    panY = 50,
  } = opts;

  const [preparedSrc, setPreparedSrc] = useState<string>(src || '');

  useEffect(() => {
    if (!src) {
      setPreparedSrc('');
      return;
    }

    let cancelled = false;
    const img = new window.Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      if (cancelled) return;
      try {
        const dpr = 2;
        const cw = Math.max(20, Math.round(targetW * dpr));
        const ch = Math.max(20, Math.round(targetH * dpr));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setPreparedSrc(src);
          return;
        }

        ctx.clearRect(0, 0, cw, ch);

        ctx.save();
        if (shape === 'circle') {
          const r = Math.min(cw, ch) / 2;
          ctx.beginPath();
          ctx.arc(cw / 2, ch / 2, r, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
        } else if (shape === 'rounded' || borderRadius > 0) {
          const rad = (borderRadius || 16) * dpr;
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(0, 0, cw, ch, rad);
          } else {
            ctx.moveTo(rad, 0);
            ctx.lineTo(cw - rad, 0);
            ctx.quadraticCurveTo(cw, 0, cw, rad);
            ctx.lineTo(cw, ch - rad);
            ctx.quadraticCurveTo(cw, ch, cw - rad, ch);
            ctx.lineTo(rad, ch);
            ctx.quadraticCurveTo(0, ch, 0, ch - rad);
            ctx.lineTo(0, rad);
            ctx.quadraticCurveTo(0, 0, rad, 0);
          }
          ctx.closePath();
          ctx.clip();
        }

        const iw = img.naturalWidth || cw;
        const ih = img.naturalHeight || ch;
        const zoom = Math.max(0.4, zoomPct / 100);
        const baseScale =
          fit === 'cover' ? Math.max(cw / iw, ch / ih) : Math.min(cw / iw, ch / ih);
        const drawW = iw * baseScale * zoom;
        const drawH = ih * baseScale * zoom;

        // panX/panY in 0..100: when drawW > cw, panX moves image smoothly between edges;
        // when drawW <= cw (zoomed out / contain), centers nicely with gentle offset.
        const dx = (cw - drawW) * (panX / 100);
        const dy = (ch - drawH) * (panY / 100);

        ctx.drawImage(img, dx, dy, drawW, drawH);
        ctx.restore();

        const out = canvas.toDataURL('image/png', 1.0);
        if (!cancelled) setPreparedSrc(out);
      } catch {
        if (!cancelled) setPreparedSrc(src);
      }
    };

    img.onerror = () => {
      if (!cancelled) setPreparedSrc(src);
    };

    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src, targetW, targetH, fit, shape, borderRadius, zoomPct, panX, panY]);

  return preparedSrc;
}

export const POSTER_TEMPLATES = {
  university_navy: {
    label: 'University Navy & Gold',
    shellBg: '#0B1736',
    headerBg: 'linear-gradient(135deg, #09132C 0%, #162B5C 100%)',
    accentColor: '#D4A843',
    accentText: '#0B1736',
    bodyBg: '#FFFFFF',
    titleColor: '#0B1736',
    bodyText: '#1E293B',
    mutedText: '#475569',
    panelBg: '#F8FAFC',
    panelBorder: '#E2E8F0',
    footerBg: '#09132C',
    footerText: '#E2E8F0',
  },
  academic_emerald: {
    label: 'Academic Emerald & Ivory',
    shellBg: '#064E3B',
    headerBg: 'linear-gradient(135deg, #04392B 0%, #065F46 100%)',
    accentColor: '#F59E0B',
    accentText: '#042F24',
    bodyBg: '#FFFFFF',
    titleColor: '#064E3B',
    bodyText: '#1E293B',
    mutedText: '#475569',
    panelBg: '#ECFDF5',
    panelBorder: '#A7F3D0',
    footerBg: '#04392B',
    footerText: '#ECFDF5',
  },
  crimson_chancellor: {
    label: 'Crimson & Slate Executive',
    shellBg: '#7F1D1D',
    headerBg: 'linear-gradient(135deg, #5C1111 0%, #991B1B 100%)',
    accentColor: '#FBBF24',
    accentText: '#450A0A',
    bodyBg: '#FFFFFF',
    titleColor: '#7F1D1D',
    bodyText: '#1E293B',
    mutedText: '#475569',
    panelBg: '#FEF2F2',
    panelBorder: '#FECACA',
    footerBg: '#450A0A',
    footerText: '#FEE2E2',
  },
  modern_slate: {
    label: 'Modern Slate & Cyan',
    shellBg: '#0F172A',
    headerBg: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
    accentColor: '#0EA5E9',
    accentText: '#FFFFFF',
    bodyBg: '#FFFFFF',
    titleColor: '#0F172A',
    bodyText: '#334155',
    mutedText: '#64748B',
    panelBg: '#F1F5F9',
    panelBorder: '#CBD5E1',
    footerBg: '#0F172A',
    footerText: '#E2E8F0',
  },
} as const;

export const BREAKING_THEMES = {
  crimson_broadcast: {
    label: 'Red & Sky Broadcast',
    boxColor: '#DC2626',
    ribbonColor: '#0284C7',
    bgColor: '#070B14',
    accentText: '#FDE047',
  },
  royal_navy: {
    label: 'Royal Navy & Gold',
    boxColor: '#1E3A8A',
    ribbonColor: '#D97706',
    bgColor: '#060D21',
    accentText: '#FCD34D',
  },
  emerald_flash: {
    label: 'Emerald & Amber',
    boxColor: '#047857',
    ribbonColor: '#EA580C',
    bgColor: '#041712',
    accentText: '#FDE68A',
  },
  amber_alert: {
    label: 'Gold & Crimson Alert',
    boxColor: '#B45309',
    ribbonColor: '#DC2626',
    bgColor: '#170E06',
    accentText: '#FEF08A',
  },
  violet_prime: {
    label: 'Violet & Magenta',
    boxColor: '#6D28D9',
    ribbonColor: '#DB2777',
    bgColor: '#110921',
    accentText: '#FDE047',
  },
} as const;

interface ViewerInfo {
  id: string;
  name: string;
  role: DashboardViewerRole;
  className?: string;
}

interface SchoolNoticePosterProps {
  notice: NoticeBoardData;
  schoolId?: string;
  schoolName?: string;
  logoUrl?: string;
  schoolStampUrl?: string;
  headteacherSignature?: string;
  showDownloadActions?: boolean;
  posterDomId?: string;
  className?: string;
  viewer?: ViewerInfo;
  canSeeViews?: boolean;
  editableOverlay?: boolean;
  onOverlayMove?: (x: number, y: number) => void;
  editableBreakingPhoto?: boolean;
  onBreakingPhotoMove?: (x: number, y: number) => void;
}

export function SchoolNoticePoster({
  notice,
  schoolId,
  schoolName = 'SHULE',
  logoUrl = 'https://i.imgur.com/2zHHfrt.jpeg',
  schoolStampUrl,
  headteacherSignature,
  showDownloadActions = true,
  posterDomId = 'school-notice-poster-canvas',
  className,
  viewer,
  canSeeViews = false,
  editableOverlay = false,
  onOverlayMove,
  editableBreakingPhoto = false,
  onBreakingPhotoMove,
}: SchoolNoticePosterProps) {
  const database = useDatabase();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const bodyAreaRef = useRef<HTMLDivElement>(null);
  const breakingStageRef = useRef<HTMLDivElement>(null);

  const [displayScale, setDisplayScale] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const [viewsModalOpen, setViewsModalOpen] = useState(false);
  const [primaryViews, setPrimaryViews] = useState<Record<string, NoticeViewLog>>({});
  const [fallbackViews, setFallbackViews] = useState<Record<string, NoticeViewLog>>({});

  // Measure outer container so the canonical 560x700 poster scales identically on every viewport
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setDisplayScale(Math.min(1, w / CANONICAL_W));
      }
    };

    updateScale();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateScale);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  // Resolve legacy 'image' mode seamlessly
  const resolvedMode: 'poster' | 'breaking_news' | 'image_only' =
    notice.mode === 'breaking_news'
      ? 'breaking_news'
      : notice.mode === 'image_only'
      ? 'image_only'
      : notice.mode === 'image'
      ? notice.title?.trim() || notice.description?.trim()
        ? 'breaking_news'
        : 'image_only'
      : 'poster';

  const templateKey = notice.posterTemplate || 'university_navy';
  const theme =
    POSTER_TEMPLATES[templateKey as keyof typeof POSTER_TEMPLATES] ||
    (templateKey === 'scholar_burgundy'
      ? POSTER_TEMPLATES.crimson_chancellor
      : POSTER_TEMPLATES.university_navy);
  const bgOpacity = notice.bgOpacity ?? 12;
  const cleanPoints = (notice.points || []).filter((p) => p.trim() !== '');
  const noticeKey = String(notice.createdAt || 'active');

  // Dynamic density calculation inside fixed 560x700 so text NEVER overflows or cuts at bottom
  const titleLen = (notice.title || '').trim().length;
  const descLen = (notice.description || '').trim().length;
  const descLines = (notice.description || '').split('\n').length;
  const pointsLen = cleanPoints.join(' ').length;
  const totalVolume =
    titleLen * 1.2 +
    descLen +
    descLines * 24 +
    pointsLen +
    cleanPoints.length * 42 +
    (notice.eventDate || notice.venueOrContact ? 70 : 0);

  const isDensePoster = totalVolume > 520 || cleanPoints.length > 4 || descLen > 320;
  const isUltraDensePoster = totalVolume > 780 || cleanPoints.length > 6 || descLen > 520;

  const headlineClass = useMemo(() => {
    if (titleLen > 105) return 'text-[14px] leading-snug';
    if (titleLen > 75) return 'text-[16px] leading-snug';
    if (titleLen > 48) return 'text-[18px] leading-tight';
    if (titleLen > 26) return isDensePoster ? 'text-[19px] leading-tight' : 'text-[22px] leading-tight';
    return isDensePoster ? 'text-[22px] leading-[1.1]' : 'text-[26px] leading-[1.08]';
  }, [titleLen, isDensePoster]);

  const descClass = useMemo(() => {
    if (isUltraDensePoster) return 'text-[10.5px] leading-snug';
    if (isDensePoster) return 'text-[11.5px] leading-snug';
    if (totalVolume > 320) return 'text-[12.5px] leading-relaxed';
    return 'text-[13.5px] leading-relaxed';
  }, [isUltraDensePoster, isDensePoster, totalVolume]);

  // Breaking News dynamic theme, layout, stage height & text sizing so headline/desc/footer never clip
  const bnThemeKey =
    notice.breakingTheme && notice.breakingTheme in BREAKING_THEMES
      ? (notice.breakingTheme as keyof typeof BREAKING_THEMES)
      : 'crimson_broadcast';
  const bnTheme = BREAKING_THEMES[bnThemeKey];
  const bnLayout = notice.breakingLayout || 'split_circle';
  const bnBoxColor =
    notice.breakingTheme === 'custom' && notice.breakingBoxColor
      ? notice.breakingBoxColor
      : notice.breakingBoxColor || bnTheme.boxColor;
  const bnRibbonColor =
    notice.breakingTheme === 'custom' && notice.breakingRibbonColor
      ? notice.breakingRibbonColor
      : notice.breakingRibbonColor || bnTheme.ribbonColor;
  const bnBgColor =
    notice.breakingTheme === 'custom' && notice.breakingBgColor
      ? notice.breakingBgColor
      : notice.breakingBgColor || bnTheme.bgColor;
  const bnPhotoFit = notice.breakingPhotoFit === 'cover' ? 'cover' : 'contain';
  const bnCircleSizePx = Math.round(176 * ((notice.breakingCircleScale ?? 100) / 100));
  const showCircle = notice.showCirclePhoto !== false;
  const showCommentCard = Boolean(notice.showCommentCard);
  const commentCardText = notice.commentCardText || 'X';

  const bnTextWeight = titleLen * 1.4 + descLen + descLines * 20;
  const bnStageHeight =
    bnLayout === 'lower_third'
      ? 560
      : bnTextWeight > 340
      ? 315
      : bnTextWeight > 200
      ? 355
      : 385;

  const breakingHeadlineClass = useMemo(() => {
    if (titleLen > 100) return 'text-[14px] leading-snug';
    if (titleLen > 65) return 'text-[16px] leading-tight';
    if (titleLen > 35) return 'text-[18px] leading-tight';
    return 'text-[21px] leading-[1.12]';
  }, [titleLen]);

  const breakingDescClass = useMemo(() => {
    if (descLen > 240 || descLines > 4) return 'text-[10.5px] leading-snug';
    if (descLen > 140) return 'text-[11.5px] leading-snug';
    return 'text-[12.5px] leading-snug';
  }, [descLen, descLines]);

  // Canonical sizes for images
  const overlaySizePx = Math.round(104 * ((notice.featuredPhotoScale ?? 100) / 100));
  const overlayX = notice.featuredPhotoX ?? 82;
  const overlayY = notice.featuredPhotoY ?? 26;
  const overlayHalf = Math.round(overlaySizePx / 2);

  const breakingImgScale = notice.posterImageScale ?? 100;
  const breakingImgX = notice.posterImageX ?? 50;
  const breakingImgY = notice.posterImageY ?? 50;

  // Canvas-prepared images guarantee zero distortion and zero circle-overflow during preview AND html2canvas PNG save
  const preparedEmblem = useCanvasPreparedImage({
    src: TANZANIA_EMBLEM_URL,
    targetW: 52,
    targetH: 52,
    fit: 'contain',
    shape: 'circle',
  });

  const preparedLogo = useCanvasPreparedImage({
    src: logoUrl,
    targetW: 52,
    targetH: 52,
    fit: 'cover',
    shape: 'circle',
  });

  const preparedStamp = useCanvasPreparedImage({
    src: schoolStampUrl,
    targetW: 48,
    targetH: 48,
    fit: 'cover',
    shape: 'circle',
  });

  const preparedOverlayPhoto = useCanvasPreparedImage({
    src: notice.featuredPhotoUrl,
    targetW: Math.max(40, overlaySizePx),
    targetH: Math.max(40, overlaySizePx),
    fit: 'cover',
    shape: notice.featuredPhotoShape === 'circle' ? 'circle' : 'rounded',
    borderRadius: 16,
  });

  const preparedBreakingPhoto = useCanvasPreparedImage({
    src: resolvedMode === 'breaking_news' ? notice.posterImageUrl : undefined,
    targetW: CANONICAL_W,
    targetH: bnStageHeight,
    fit: bnPhotoFit,
    shape: 'rect',
    zoomPct: breakingImgScale,
    panX: breakingImgX,
    panY: breakingImgY,
  });

  const preparedBreakingSplitPhoto = useCanvasPreparedImage({
    src:
      resolvedMode === 'breaking_news' && bnLayout === 'split_circle'
        ? notice.posterImageUrl
        : undefined,
    targetW: Math.round(CANONICAL_W / 2),
    targetH: bnStageHeight,
    fit: bnPhotoFit,
    shape: 'rect',
    zoomPct: breakingImgScale,
    panX: breakingImgX,
    panY: breakingImgY,
  });

  const preparedBreakingBackdrop = useCanvasPreparedImage({
    src:
      resolvedMode === 'breaking_news' && bnPhotoFit === 'contain'
        ? notice.posterImageUrl
        : undefined,
    targetW: CANONICAL_W,
    targetH: bnStageHeight,
    fit: 'cover',
    shape: 'rect',
    zoomPct: 115,
    panX: 50,
    panY: 40,
  });

  const preparedBreakingCircle = useCanvasPreparedImage({
    src:
      resolvedMode === 'breaking_news' &&
      (bnLayout === 'split_circle' || bnLayout === 'classic_circle')
        ? notice.featuredPhotoUrl || notice.posterImageUrl
        : undefined,
    targetW: Math.max(100, bnCircleSizePx),
    targetH: Math.max(100, bnCircleSizePx),
    fit: 'cover',
    shape: 'circle',
    zoomPct: notice.featuredPhotoUrl ? 100 : breakingImgScale,
    panX: notice.featuredPhotoUrl ? 50 : breakingImgX,
    panY: notice.featuredPhotoUrl ? 35 : breakingImgY,
  });

  const preparedImageOnly = useCanvasPreparedImage({
    src: resolvedMode === 'image_only' ? notice.posterImageUrl : undefined,
    targetW: CANONICAL_W,
    targetH: CANONICAL_H,
    fit: 'contain',
    shape: 'rect',
    zoomPct: breakingImgScale,
    panX: breakingImgX,
    panY: breakingImgY,
  });

  const preparedBackdrop = useCanvasPreparedImage({
    src: resolvedMode === 'poster' ? notice.noticeBgUrl : undefined,
    targetW: CANONICAL_W,
    targetH: 580,
    fit: 'cover',
    shape: 'rect',
  });

  // View logging for published dashboard notices
  useEffect(() => {
    if (
      !database ||
      !schoolId ||
      !viewer?.id ||
      !showDownloadActions ||
      notice.isPublished === false
    ) {
      return;
    }

    const safeViewerId = viewer.id.replace(/[.#$\[\]/]/g, '_');
    const storageKey = `mrs_notice_seen_${schoolId}_${noticeKey}_${safeViewerId}`;
    if (typeof window !== 'undefined' && localStorage.getItem(storageKey)) {
      return;
    }

    const payload: NoticeViewLog = {
      id: safeViewerId,
      name: viewer.name || 'Mtumiaji',
      role: viewer.role,
      className: viewer.className || '',
      timestamp: Date.now(),
    };

    const primaryPath = `schools/${schoolId}/noticeViews/${noticeKey}/${safeViewerId}`;
    const fallbackPath = `schools/${schoolId}/parentMessages/_noticeViews/${noticeKey}/${safeViewerId}`;

    update(ref(database), { [primaryPath]: payload })
      .then(() => {
        if (typeof window !== 'undefined') localStorage.setItem(storageKey, '1');
      })
      .catch(() => {
        update(ref(database), { [fallbackPath]: payload })
          .then(() => {
            if (typeof window !== 'undefined') localStorage.setItem(storageKey, '1');
          })
          .catch(() => {
            // Silently ignore if offline
          });
      });
  }, [
    database,
    schoolId,
    viewer?.id,
    viewer?.name,
    viewer?.role,
    viewer?.className,
    noticeKey,
    notice.isPublished,
    showDownloadActions,
  ]);

  // Listen to views if Headmaster / Teacher / Academic Office
  useEffect(() => {
    if (!database || !schoolId || !canSeeViews) return;

    const r1 = ref(database, `schools/${schoolId}/noticeViews/${noticeKey}`);
    const r2 = ref(database, `schools/${schoolId}/parentMessages/_noticeViews/${noticeKey}`);

    const unsub1 = onValue(
      r1,
      (snap) => setPrimaryViews((snap.val() as Record<string, NoticeViewLog>) || {}),
      () => setPrimaryViews({})
    );
    const unsub2 = onValue(
      r2,
      (snap) => setFallbackViews((snap.val() as Record<string, NoticeViewLog>) || {}),
      () => setFallbackViews({})
    );

    return () => {
      unsub1();
      unsub2();
    };
  }, [database, schoolId, canSeeViews, noticeKey]);

  const mergedViews = useMemo(() => {
    const map = new Map<string, NoticeViewLog>();
    Object.entries(fallbackViews || {}).forEach(([k, v]) => {
      if (v && v.name) map.set(k, v);
    });
    Object.entries(primaryViews || {}).forEach(([k, v]) => {
      if (v && v.name) map.set(k, v);
    });
    return Array.from(map.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }, [primaryViews, fallbackViews]);

  // Pointer drag handler for overlay photo on Poster mode (works accurately at any displayScale)
  const handleOverlayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!editableOverlay || !onOverlayMove || !bodyAreaRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const container = bodyAreaRef.current;

    const updateFromEvent = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const pctX = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
      const pctY = Math.max(8, Math.min(92, ((clientY - rect.top) / rect.height) * 100));
      onOverlayMove(Math.round(pctX), Math.round(pctY));
    };

    const onMove = (ev: PointerEvent) => updateFromEvent(ev.clientX, ev.clientY);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Pointer drag handler for Breaking News / Image Only photo pan
  const handleBreakingPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!editableBreakingPhoto || !onBreakingPhotoMove || !breakingStageRef.current) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const initX = notice.posterImageX ?? 50;
    const initY = notice.posterImageY ?? 50;
    const rect = breakingStageRef.current.getBoundingClientRect();

    const onMove = (ev: PointerEvent) => {
      const dxPct = ((ev.clientX - startX) / Math.max(1, rect.width)) * 100;
      const dyPct = ((ev.clientY - startY) / Math.max(1, rect.height)) * 100;
      onBreakingPhotoMove(
        Math.round(Math.max(0, Math.min(100, initX + dxPct))),
        Math.round(Math.max(0, Math.min(100, initY + dyPct)))
      );
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  /**
   * Captures the exact canonical 560x700 poster with zero scroll offset and zero responsive scale distortion.
   */
  const renderPosterCanvasDataUrl = async (): Promise<string | null> => {
    if (!posterRef.current) return null;
    await new Promise((resolve) => setTimeout(resolve, 180));

    const canvas = await html2canvas(posterRef.current, {
      scale: 3,
      width: CANONICAL_W,
      height: CANONICAL_H,
      windowWidth: 1400,
      windowHeight: 1400,
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      useCORS: true,
      allowTaint: true,
      backgroundColor:
        resolvedMode === 'image_only'
          ? '#020617'
          : resolvedMode === 'breaking_news'
          ? bnBgColor
          : '#ffffff',
      logging: false,
      onclone: (clonedDoc) => {
        const clonedEl = clonedDoc.getElementById(posterDomId);
        if (clonedEl) {
          clonedEl.style.position = 'fixed';
          clonedEl.style.left = '0px';
          clonedEl.style.top = '0px';
          clonedEl.style.width = `${CANONICAL_W}px`;
          clonedEl.style.height = `${CANONICAL_H}px`;
          clonedEl.style.transform = 'none';
          clonedEl.style.margin = '0px';
          clonedEl.style.zIndex = '99999';
          clonedEl.style.borderRadius = '0px';
          // Hide any "Buruta Picha" helper pill inside export
          clonedEl.querySelectorAll('[data-export-hide="true"]').forEach((node) => {
            (node as HTMLElement).style.display = 'none';
          });
        }
      },
    });

    return canvas.toDataURL('image/png', 1.0);
  };

  const handleDownload = async () => {
    setIsExporting(true);
    try {
      const dataUrl = await renderPosterCanvasDataUrl();
      if (!dataUrl) return;
      const link = document.createElement('a');
      link.download = `Tangazo_${(schoolName || 'Shule').replace(/\s+/g, '_')}_${Date.now()}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast({ title: 'Picha ya Tangazo Imehifadhiwa!', variant: 'success' });
    } catch (error) {
      console.error('Poster export failed:', error);
      toast({
        variant: 'destructive',
        title: 'Hitilafu',
        description: 'Imeshindikana kuhifadhi picha ya tangazo.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareWhatsApp = async () => {
    const shareTitle = notice.title || `Tangazo Rasmi - ${schoolName}`;
    const shareSummary = [
      `*${schoolName.toUpperCase()}*`,
      notice.subtitle ? `_${notice.subtitle}_` : '',
      notice.title ? `\n*${notice.title}*` : '',
      notice.description ? `\n${notice.description}` : '',
      cleanPoints.length > 0 ? `\n${cleanPoints.map((p) => `• ${p}`).join('\n')}` : '',
      typeof window !== 'undefined' ? `\n\nSoma zaidi: ${window.location.origin}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    setIsExporting(true);
    try {
      const dataUrl = await renderPosterCanvasDataUrl();
      if (dataUrl && typeof navigator !== 'undefined' && navigator.share) {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], `Tangazo_${Date.now()}.png`, { type: 'image/png' });
        if ((navigator as any).canShare?.({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: shareTitle,
            text: shareSummary,
          });
          setIsExporting(false);
          return;
        }
      }
      if (typeof window !== 'undefined') {
        const waUrl = `https://wa.me/?text=${encodeURIComponent(shareSummary)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }
    } catch {
      if (typeof window !== 'undefined') {
        const waUrl = `https://wa.me/?text=${encodeURIComponent(shareSummary)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareSocial = async () => {
    setIsExporting(true);
    try {
      const dataUrl = await renderPosterCanvasDataUrl();
      if (!dataUrl) return;
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `Tangazo_${Date.now()}.png`, { type: 'image/png' });

      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          files: [file],
          title: notice.title || `Tangazo - ${schoolName}`,
          text: `${schoolName}: ${notice.title || 'Tangazo Rasmi'}`,
        });
      } else {
        const link = document.createElement('a');
        link.download = `Tangazo_${(schoolName || 'Shule').replace(/\s+/g, '_')}_${Date.now()}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
          await navigator.clipboard.writeText(
            `${schoolName} - ${notice.title || 'Tangazo'}\n${notice.description || ''}`
          );
        }
        toast({
          title: 'Picha Imepakuliwa & Ujumbe Umenakiliwa',
          description: 'Unaweza kupakia picha moja kwa moja WhatsApp, Facebook au Instagram.',
          variant: 'success',
        });
      }
    } catch {
      toast({
        variant: 'destructive',
        title: 'Hitilafu',
        description: 'Imeshindikana kushare picha moja kwa moja.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const shortHeadSignature = formatShortSignature(headteacherSignature);

  return (
    <div ref={wrapperRef} className={cn('w-full max-w-[560px] mx-auto space-y-4', className)}>
      {/* Fixed 560x700 canonical frame smoothly scaled to fit any screen without layout shift */}
      <div
        className="mx-auto relative overflow-hidden rounded-2xl shadow-2xl border border-slate-200"
        style={{
          width: `${Math.round(CANONICAL_W * displayScale)}px`,
          height: `${Math.round(CANONICAL_H * displayScale)}px`,
        }}
      >
        {/* MODE 3: IMAGE ONLY (Picha tu bila maneno yoyote) */}
        {resolvedMode === 'image_only' && (
          <div
            ref={posterRef}
            id={posterDomId}
            style={{
              width: `${CANONICAL_W}px`,
              height: `${CANONICAL_H}px`,
              transform: `scale(${displayScale})`,
              transformOrigin: 'top left',
            }}
            className="relative bg-slate-950 flex items-center justify-center overflow-hidden select-none"
          >
            <div
              ref={breakingStageRef}
              onPointerDown={handleBreakingPointerDown}
              className={cn(
                'relative w-full h-full flex items-center justify-center overflow-hidden',
                editableBreakingPhoto && notice.posterImageUrl && 'cursor-grab active:cursor-grabbing'
              )}
            >
              {notice.posterImageUrl ? (
                <img
                  src={preparedImageOnly || notice.posterImageUrl}
                  alt="Tangazo la Shule"
                  draggable={false}
                  style={{ width: `${CANONICAL_W}px`, height: `${CANONICAL_H}px` }}
                  className="block pointer-events-none"
                />
              ) : (
                <div className="text-center text-white/50 p-10 text-sm font-bold">
                  Pakia picha ya tangazo itaonekana hapa bila maneno yoyote.
                </div>
              )}

              {editableBreakingPhoto && notice.posterImageUrl && (
                <div
                  data-export-hide="true"
                  className="absolute top-3 right-3 bg-black/75 text-white text-[11px] font-bold px-3 py-1 rounded-md flex items-center gap-1.5 pointer-events-none"
                >
                  <Move className="h-3.5 w-3.5" /> Buruta Kurekebisha
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODE 2: BREAKING NEWS (Broadcast Reference Design + Auto-Fit + Customizable Colors/Layouts) */}
        {resolvedMode === 'breaking_news' && (
          <div
            ref={posterRef}
            id={posterDomId}
            style={{
              width: `${CANONICAL_W}px`,
              height: `${CANONICAL_H}px`,
              transform: `scale(${displayScale})`,
              transformOrigin: 'top left',
              backgroundColor: bnBgColor,
            }}
            className="relative flex flex-col text-white overflow-hidden select-none"
          >
            {/* Institutional Top Strip: Two Circular Logos + Academic Office Header */}
            <div
              className="relative z-20 px-5 py-2.5 border-b border-white/15 flex items-center justify-between gap-3 shrink-0"
              style={{ backgroundColor: bnBgColor }}
            >
              <div className="h-[44px] w-[44px] rounded-full bg-white p-0.5 shadow-md shrink-0 overflow-hidden">
                <img
                  src={preparedEmblem || TANZANIA_EMBLEM_URL}
                  alt="Nembo ya Taifa"
                  className="h-full w-full block rounded-full"
                />
              </div>

              <div className="flex-1 min-w-0 text-center px-2">
                <p
                  className="text-[11px] font-black uppercase tracking-[0.16em] leading-snug break-words"
                  style={{ color: bnTheme.accentText }}
                >
                  {notice.subtitle || 'OFISI YA TAALUMA · ACADEMIC OFFICE'}
                </p>
                <p className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-white/75 mt-0.5">
                  {notice.createdAt
                    ? format(new Date(notice.createdAt), 'dd MMM yyyy')
                    : format(new Date(), 'dd MMM yyyy')}
                </p>
              </div>

              <div className="h-[44px] w-[44px] rounded-full bg-white p-0.5 shadow-md shrink-0 overflow-hidden border border-white/70">
                <img
                  src={preparedLogo || logoUrl}
                  alt={schoolName}
                  className="h-full w-full block rounded-full"
                />
              </div>
            </div>

            {/* Main Visual Canvas Area */}
            <div className="relative flex-1 min-h-0 flex flex-col justify-end overflow-hidden">
              {/* Photo Stage */}
              <div
                ref={breakingStageRef}
                onPointerDown={handleBreakingPointerDown}
                style={{
                  height: bnLayout === 'lower_third' ? '100%' : `${bnStageHeight}px`,
                  backgroundColor: bnBgColor,
                }}
                className={cn(
                  'w-full overflow-hidden flex items-center justify-center shrink-0',
                  bnLayout === 'lower_third' ? 'absolute inset-0 z-0' : 'relative',
                  editableBreakingPhoto && notice.posterImageUrl && 'cursor-grab active:cursor-grabbing'
                )}
              >
                {notice.posterImageUrl ? (
                  <>
                    {/* Soft Ambient Backdrop when Auto-Fit ('contain') is active so portrait/wide images never look bare */}
                    {bnPhotoFit === 'contain' && preparedBreakingBackdrop && (
                      <img
                        src={preparedBreakingBackdrop}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        style={{ width: `${CANONICAL_W}px`, height: `${bnStageHeight}px` }}
                        className="absolute inset-0 w-full h-full object-cover opacity-25 blur-sm scale-105 pointer-events-none"
                      />
                    )}

                    {bnLayout === 'split_circle' ? (
                      <div className="relative z-10 grid grid-cols-2 w-full h-full">
                        <div className="relative w-full h-full overflow-hidden border-r border-white/10">
                          <img
                            src={preparedBreakingSplitPhoto || notice.posterImageUrl}
                            alt={notice.title || 'Breaking News'}
                            draggable={false}
                            className="w-full h-full block pointer-events-none"
                          />
                        </div>
                        <div className="relative w-full h-full overflow-hidden">
                          <img
                            src={preparedBreakingSplitPhoto || notice.posterImageUrl}
                            alt={notice.title || 'Breaking News'}
                            draggable={false}
                            className="w-full h-full block pointer-events-none"
                          />
                        </div>
                      </div>
                    ) : (
                      <img
                        src={preparedBreakingPhoto || notice.posterImageUrl}
                        alt={notice.title || 'Breaking News'}
                        draggable={false}
                        style={{ width: `${CANONICAL_W}px`, height: `${bnStageHeight}px` }}
                        className="relative z-10 block pointer-events-none"
                      />
                    )}
                  </>
                ) : (
                  <div className="text-center px-8 text-white/55 text-xs font-semibold">
                    Pakia picha hapa — itatosha vizuri bila kulazimika ku-crop
                  </div>
                )}

                {editableBreakingPhoto && notice.posterImageUrl && (
                  <div
                    data-export-hide="true"
                    className="absolute top-3 right-3 z-30 bg-black/75 text-white text-[10px] font-bold px-2.5 py-1 rounded-md flex items-center gap-1 pointer-events-none"
                  >
                    <Move className="h-3 w-3" /> Buruta Picha
                  </div>
                )}

                <div
                  className="absolute inset-x-0 bottom-0 h-20 z-10 pointer-events-none"
                  style={{
                    background: `linear-gradient(to top, ${bnBgColor} 8%, transparent 100%)`,
                  }}
                />
              </div>

              {/* Centered Circular Inset Portrait (Toggleable & Draggable) */}
              {showCircle &&
                (bnLayout === 'split_circle' || bnLayout === 'classic_circle') &&
                (notice.featuredPhotoUrl || notice.posterImageUrl) && (
                  <div
                    className="relative z-20 mx-auto -mb-9 rounded-full shadow-2xl overflow-hidden shrink-0"
                    style={{
                      width: `${bnCircleSizePx}px`,
                      height: `${bnCircleSizePx}px`,
                      border: `4px solid ${bnBoxColor}`,
                      backgroundColor: bnBgColor,
                      marginTop: bnLayout === 'split_circle' ? '-210px' : '-185px',
                    }}
                  >
                    <img
                      src={preparedBreakingCircle || notice.featuredPhotoUrl || notice.posterImageUrl}
                      alt="Picha Kuu"
                      draggable={false}
                      className="w-full h-full block rounded-full pointer-events-none"
                    />
                  </div>
                )}

              {/* Optional Draggable Comment Card / Badge (e.g. X quote card) */}
              {showCommentCard && (
                <div
                  className="absolute z-30 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-amber-400 text-amber-300 shadow-2xl flex items-center gap-1.5 text-xs font-black uppercase tracking-wider backdrop-blur-md select-none"
                  style={{
                    left: `${notice.commentCardX ?? 72}%`,
                    top: `${notice.commentCardY ?? 38}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  <span className="h-5 w-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center font-black text-[11px]">
                    {commentCardText.charAt(0) || 'X'}
                  </span>
                  <span>{commentCardText}</span>
                </div>
              )}

              {/* Angled Ribbon Tag + Framed Bordered Headline Box */}
              <div
                className={cn(
                  'relative z-20 px-5 pb-3 pt-1 shrink-0',
                  bnLayout === 'full_frame' && '-mt-6',
                  bnLayout === 'lower_third' && 'mt-auto pt-4'
                )}
              >
                {/* Angled Ribbon Label (#BREAKING NEWS / #TRENDING) */}
                <div className="relative z-30 flex items-center justify-between mb-[-14px] pl-3 pr-2">
                  <div
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 shadow-lg border border-white/25"
                    style={{
                      backgroundColor: bnRibbonColor,
                      transform: 'skewX(-14deg)',
                    }}
                  >
                    <Radio
                      className="h-3.5 w-3.5 text-white shrink-0"
                      style={{ transform: 'skewX(14deg)' }}
                    />
                    <span
                      className="text-[13px] font-black uppercase tracking-[0.08em] text-white leading-none whitespace-nowrap"
                      style={{ transform: 'skewX(14deg)' }}
                    >
                      #{notice.breakingNewsLabel?.trim() || 'BREAKING NEWS'}
                    </span>
                  </div>
                </div>

                {/* High-Contrast Framed Headline Box */}
                <div
                  className="relative z-20 px-5 pt-6 pb-4 shadow-2xl border-[3px] border-white text-center flex flex-col justify-center"
                  style={{ backgroundColor: bnBoxColor }}
                >
                  {notice.title ? (
                    <h1
                      className={cn(
                        'font-black uppercase tracking-tight text-white text-balance break-words drop-shadow-sm',
                        breakingHeadlineClass
                      )}
                    >
                      {notice.title}
                    </h1>
                  ) : (
                    <p className="text-sm font-black uppercase tracking-wide text-white/80">
                      ANDIKA KICHWA CHA HABARI HAPA
                    </p>
                  )}

                  {notice.description && (
                    <p
                      className={cn(
                        'mt-2 text-white/95 font-medium whitespace-pre-wrap break-words',
                        breakingDescClass
                      )}
                    >
                      {notice.description}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Wave Strip: Prominent School Name + Optional Stamp & Signature */}
            <div
              className="relative z-20 px-5 py-3 border-t border-white/15 overflow-hidden shrink-0"
              style={{ backgroundColor: '#050811' }}
            >
              {/* Subtle Glowing Wave Accent Lines (SVG renders cleanly in html2canvas) */}
              <svg
                className="absolute inset-0 w-full h-full opacity-35 pointer-events-none"
                viewBox="0 0 560 64"
                preserveAspectRatio="none"
              >
                <path
                  d="M0,48 C110,16 190,60 310,28 C410,4 485,48 560,22"
                  fill="none"
                  stroke={bnRibbonColor}
                  strokeWidth="2"
                />
                <path
                  d="M0,56 C135,28 240,62 360,36 C450,18 505,52 560,34"
                  fill="none"
                  stroke={bnBoxColor}
                  strokeWidth="1.6"
                />
              </svg>

              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-black uppercase tracking-wider text-white truncate">
                    {schoolName}
                  </p>
                  {notice.footerNote && (
                    <p
                      className="text-[10px] font-bold uppercase tracking-wider truncate mt-0.5"
                      style={{ color: bnTheme.accentText }}
                    >
                      {notice.footerNote}
                    </p>
                  )}
                </div>

                {(schoolStampUrl || headteacherSignature) && (
                  <div className="flex items-center gap-2 shrink-0">
                    {schoolStampUrl && (
                      <div className="h-[34px] w-[34px] rounded-full bg-white p-0.5 overflow-hidden border border-white/50 shrink-0">
                        <img
                          src={preparedStamp || schoolStampUrl}
                          alt="School Stamp"
                          className="h-full w-full block rounded-full"
                        />
                      </div>
                    )}
                    {headteacherSignature && (
                      <span className="font-signature text-[17px] text-white/95 leading-none">
                        {shortHeadSignature}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MODE 1: COLLEGE POSTER STUDIO (Fixed 560x700 Standard 4:5 Poster Frame) */}
        {resolvedMode === 'poster' && (
          <div
            ref={posterRef}
            id={posterDomId}
            style={{
              width: `${CANONICAL_W}px`,
              height: `${CANONICAL_H}px`,
              transform: `scale(${displayScale})`,
              transformOrigin: 'top left',
              backgroundColor: theme.bodyBg,
            }}
            className="relative flex flex-col overflow-hidden select-none"
          >
            {/* Top Academic Accent Bar */}
            <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: theme.accentColor }} />

            {/* Header: National Emblem Left + Unclipped Center + Circular School Logo Right */}
            <div
              className="relative px-6 py-3.5 text-white overflow-hidden shrink-0"
              style={{ background: theme.headerBg }}
            >
              <svg
                className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <pattern
                    id={`grid-${posterDomId}`}
                    width="28"
                    height="28"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 28 0 L 0 0 0 28"
                      fill="none"
                      stroke="white"
                      strokeWidth="0.8"
                    />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill={`url(#grid-${posterDomId})`} />
              </svg>

              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="h-[52px] w-[52px] rounded-full bg-white p-1 shadow-md shrink-0 overflow-hidden">
                  <img
                    src={preparedEmblem || TANZANIA_EMBLEM_URL}
                    alt="Nembo ya Taifa"
                    className="h-full w-full block rounded-full"
                  />
                </div>

                <div className="flex-1 min-w-0 text-center px-1">
                  <p
                    className="text-[10.5px] font-bold uppercase tracking-[0.14em] leading-snug break-words"
                    style={{ color: theme.accentColor }}
                  >
                    {notice.subtitle || 'OFISI YA TAALUMA · ACADEMIC OFFICE'}
                  </p>
                  <h2 className="text-[16px] font-black uppercase tracking-tight text-white leading-tight break-words mt-0.5">
                    {schoolName}
                  </h2>
                </div>

                <div className="h-[52px] w-[52px] rounded-full bg-white p-0.5 shadow-md shrink-0 overflow-hidden border-2 border-white/80">
                  <img
                    src={preparedLogo || logoUrl}
                    alt={schoolName}
                    className="h-full w-full block rounded-full"
                  />
                </div>
              </div>
            </div>

            {/* Poster Body (Fixed proportional 560px workspace) */}
            <div
              ref={bodyAreaRef}
              className={cn(
                'relative flex-1 min-h-0 px-7 flex flex-col justify-between overflow-hidden',
                isUltraDensePoster ? 'py-3' : isDensePoster ? 'py-3.5' : 'py-5'
              )}
            >
              {notice.noticeBgUrl && (
                <div
                  className="absolute inset-0 z-0 pointer-events-none"
                  style={{ opacity: bgOpacity / 100 }}
                >
                  <img
                    src={preparedBackdrop || notice.noticeBgUrl}
                    alt="Poster Backdrop"
                    className="w-full h-full block"
                  />
                </div>
              )}

              {/* Draggable & Resizable Overlay Photo: Canvas-clipped + exact left/top (no translate(-50%,-50%)) */}
              {notice.featuredPhotoUrl && (
                <div
                  onPointerDown={handleOverlayPointerDown}
                  style={{
                    width: `${overlaySizePx}px`,
                    height: `${overlaySizePx}px`,
                    left: `calc(${overlayX}% - ${overlayHalf}px)`,
                    top: `calc(${overlayY}% - ${overlayHalf}px)`,
                    borderColor: theme.accentColor,
                  }}
                  className={cn(
                    'absolute z-20 overflow-hidden shadow-xl border-[3px] bg-white touch-none',
                    notice.featuredPhotoShape === 'circle' ? 'rounded-full' : 'rounded-2xl',
                    editableOverlay && 'cursor-grab active:cursor-grabbing ring-2 ring-indigo-500/40'
                  )}
                  title={editableOverlay ? 'Buruta picha kuiweka popote' : undefined}
                >
                  <img
                    src={preparedOverlayPhoto || notice.featuredPhotoUrl}
                    alt="Featured"
                    draggable={false}
                    style={{
                      width: `${overlaySizePx}px`,
                      height: `${overlaySizePx}px`,
                    }}
                    className={cn(
                      'block pointer-events-none',
                      notice.featuredPhotoShape === 'circle' ? 'rounded-full' : 'rounded-[13px]'
                    )}
                  />
                </div>
              )}

              {/* Main Copy Content */}
              <div
                className={cn(
                  'relative z-10 min-h-0 overflow-hidden',
                  isUltraDensePoster ? 'space-y-1.5' : isDensePoster ? 'space-y-2' : 'space-y-3'
                )}
              >
                <div className="space-y-1">
                  <span
                    className="inline-block px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em] rounded shadow-sm"
                    style={{
                      backgroundColor: theme.accentColor,
                      color: theme.accentText,
                    }}
                  >
                    {notice.badgeText || 'TANGAZO RASMI'}
                  </span>

                  <h1
                    className={cn(
                      'font-black uppercase tracking-tight text-balance break-words',
                      headlineClass
                    )}
                    style={{ color: theme.titleColor }}
                  >
                    {notice.title || 'TAARIFA MUHIMU YA KITAALUMA'}
                  </h1>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className="h-1 w-12 rounded-full"
                    style={{ backgroundColor: theme.accentColor }}
                  />
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                {notice.description && (
                  <div
                    className={cn('font-medium whitespace-pre-wrap break-words', descClass)}
                    style={{ color: theme.bodyText }}
                  >
                    {notice.description}
                  </div>
                )}

                {cleanPoints.length > 0 && (
                  <div
                    className={cn(
                      'rounded-xl border',
                      isUltraDensePoster ? 'p-2.5 space-y-1' : 'p-3 space-y-1.5'
                    )}
                    style={{
                      backgroundColor: theme.panelBg,
                      borderColor: theme.panelBorder,
                    }}
                  >
                    <p
                      className="text-[10px] font-extrabold uppercase tracking-[0.16em]"
                      style={{ color: theme.titleColor }}
                    >
                      MAMBO MUHIMU YA KUZINGATIA
                    </p>
                    <div className="space-y-1">
                      {cleanPoints.map((point, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <CheckCircle2
                            className="h-3.5 w-3.5 mt-0.5 shrink-0"
                            style={{ color: theme.titleColor }}
                          />
                          <p
                            className={cn(
                              'font-semibold leading-snug break-words',
                              cleanPoints.length > 4 || isUltraDensePoster
                                ? 'text-[10.5px]'
                                : 'text-[12px]'
                            )}
                            style={{ color: theme.bodyText }}
                          >
                            {point}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(notice.eventDate || notice.venueOrContact) && (
                  <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                    {notice.eventDate && (
                      <div
                        className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 border"
                        style={{
                          backgroundColor: theme.panelBg,
                          borderColor: theme.panelBorder,
                        }}
                      >
                        <CalendarDays
                          className="h-4 w-4 shrink-0"
                          style={{ color: theme.titleColor }}
                        />
                        <div className="min-w-0">
                          <p
                            className="text-[9px] font-bold uppercase tracking-wider"
                            style={{ color: theme.mutedText }}
                          >
                            Tarehe / Muda
                          </p>
                          <p
                            className="text-[11px] font-extrabold truncate"
                            style={{ color: theme.titleColor }}
                          >
                            {notice.eventDate}
                          </p>
                        </div>
                      </div>
                    )}

                    {notice.venueOrContact && (
                      <div
                        className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 border"
                        style={{
                          backgroundColor: theme.panelBg,
                          borderColor: theme.panelBorder,
                        }}
                      >
                        <MapPin
                          className="h-4 w-4 shrink-0"
                          style={{ color: theme.titleColor }}
                        />
                        <div className="min-w-0">
                          <p
                            className="text-[9px] font-bold uppercase tracking-wider"
                            style={{ color: theme.mutedText }}
                          >
                            Mahali / Simu
                          </p>
                          <p
                            className="text-[11px] font-extrabold truncate"
                            style={{ color: theme.titleColor }}
                          >
                            {notice.venueOrContact}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom Circular Stamp & Short Signature Row */}
              <div className="relative z-10 mt-2 pt-2.5 border-t border-slate-200 flex items-end justify-between gap-3 shrink-0">
                <div className="space-y-0.5 min-w-0">
                  {notice.footerNote && (
                    <p
                      className="text-[11px] font-bold uppercase tracking-wide truncate"
                      style={{ color: theme.titleColor }}
                    >
                      {notice.footerNote}
                    </p>
                  )}
                  <p className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Clock className="h-3 w-3 shrink-0" />
                    Limetolewa:{' '}
                    {notice.createdAt
                      ? format(new Date(notice.createdAt), 'dd MMM yyyy')
                      : format(new Date(), 'dd MMM yyyy')}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {schoolStampUrl && (
                    <div className="h-[46px] w-[46px] rounded-full overflow-hidden border border-slate-200 bg-white p-0.5 shadow-sm shrink-0">
                      <img
                        src={preparedStamp || schoolStampUrl}
                        alt="School Stamp"
                        className="h-full w-full block rounded-full"
                      />
                    </div>
                  )}
                  {headteacherSignature && (
                    <div className="text-right">
                      <p
                        className="font-signature text-[20px] leading-none"
                        style={{ color: theme.titleColor }}
                      >
                        {shortHeadSignature}
                      </p>
                      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500 mt-0.5">
                        Mkuu wa Shule / Taaluma
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Institutional Footer */}
            <div
              className="px-6 py-2.5 flex items-center justify-between gap-3 text-[9.5px] font-bold uppercase tracking-widest shrink-0"
              style={{ backgroundColor: theme.footerBg, color: theme.footerText }}
            >
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
                <span>Tangazo Rasmi la Shule</span>
              </div>
              <span className="opacity-80 truncate">{schoolName}</span>
            </div>
          </div>
        )}
      </div>

      {/* Action Bar: Download, WhatsApp Share, Social Share, and Views */}
      {(showDownloadActions || canSeeViews) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 no-print">
          {showDownloadActions && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownload}
                disabled={isExporting}
                className="h-9 px-4 rounded-lg font-bold text-xs bg-white text-slate-900 border-slate-300 hover:bg-slate-100 shadow-sm"
              >
                {isExporting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : (
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                )}
                Hifadhi Picha
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleShareWhatsApp}
                disabled={isExporting}
                className="h-9 px-4 rounded-lg font-bold text-xs bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700 shadow-sm"
              >
                <MessageCircle className="h-3.5 w-3.5 mr-1.5" />
                Share WhatsApp
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleShareSocial}
                disabled={isExporting}
                className="h-9 px-4 rounded-lg font-bold text-xs bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-600 hover:text-white shadow-sm"
              >
                <Share2 className="h-3.5 w-3.5 mr-1.5" />
                Share Mitandao
              </Button>
            </>
          )}

          {canSeeViews && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setViewsModalOpen(true)}
              className="h-9 px-4 rounded-lg font-bold text-xs bg-slate-900 text-white border-slate-800 hover:bg-slate-800 shadow-sm tabular-nums"
            >
              <Eye className="h-3.5 w-3.5 mr-1.5 text-amber-400" />
              {mergedViews.length} Views
            </Button>
          )}
        </div>
      )}

      {/* Viewer Analytics Modal */}
      <Dialog open={viewsModalOpen} onOpenChange={setViewsModalOpen}>
        <DialogContent className="max-w-lg w-[94vw] max-h-[80vh] flex flex-col p-0 overflow-hidden rounded-2xl">
          <DialogHeader className="p-5 bg-slate-900 text-white shrink-0">
            <DialogTitle className="flex items-center justify-between gap-2 text-base font-black uppercase">
              <span className="flex items-center gap-2">
                <Users className="h-5 w-5 text-amber-400" />
                Waliotazama Tangazo ({mergedViews.length})
              </span>
            </DialogTitle>
          </DialogHeader>

          <div className="p-4 bg-slate-50 border-b flex items-center justify-around text-center text-xs shrink-0">
            <div>
              <p className="font-mono text-lg font-black text-slate-900 tabular-nums">
                {mergedViews.filter((v) => v.role === 'student').length}
              </p>
              <p className="text-slate-500 font-semibold">Wanafunzi / Wazazi</p>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div>
              <p className="font-mono text-lg font-black text-slate-900 tabular-nums">
                {mergedViews.filter((v) => v.role === 'teacher').length}
              </p>
              <p className="text-slate-500 font-semibold">Walimu</p>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div>
              <p className="font-mono text-lg font-black text-slate-900 tabular-nums">
                {mergedViews.filter((v) => v.role === 'admin').length}
              </p>
              <p className="text-slate-500 font-semibold">Uongozi</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-white">
            {mergedViews.length > 0 ? (
              mergedViews.map((log, i) => (
                <div
                  key={`${log.id}-${i}`}
                  className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-full bg-indigo-100 text-indigo-800 font-black text-xs flex items-center justify-center shrink-0 uppercase">
                      {(log.name || 'U').charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold uppercase text-slate-900 truncate">
                        {log.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {log.role === 'student'
                          ? `Mwanafunzi${log.className ? ` · ${log.className}` : ''}`
                          : log.role === 'teacher'
                          ? 'Mwalimu'
                          : 'Mkuu wa Shule'}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                    {log.timestamp ? format(new Date(log.timestamp), 'dd MMM, HH:mm') : ''}
                  </span>
                </div>
              ))
            ) : (
              <div className="py-12 text-center text-slate-400 text-xs font-semibold">
                Bado hakuna aliyetazama tangazo hili.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
