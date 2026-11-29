'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Student, SchoolSettings } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import html2canvas from 'html2canvas';
import {
  Download,
  Loader2,
  ShieldCheck,
  User,
  Camera,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { StudentPhotoCropperDialog } from '@/components/student-photo-cropper-dialog';

interface ModernStudentIdCardProps {
  student: Student;
  schoolName: string;
  settings: SchoolSettings | null;
  lang?: 'sw' | 'en';
  onUpdatePhoto?: (croppedDataUrl: string) => Promise<void>;
}

const TANZANIA_EMBLEM_URL = 'https://i.imgur.com/LMlW8DE.png';

function formatShortSignature(raw?: string): string {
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
 * Pre-renders circular/rounded ID card images at exact pixel ratio via Canvas so html2canvas
 * never stretches object-cover images or leaks outside rounded-full containers.
 */
function useCardCanvasImage(
  src: string | undefined,
  w: number,
  h: number,
  fit: 'cover' | 'contain',
  shape: 'circle' | 'rounded',
  radius = 10
) {
  const [outSrc, setOutSrc] = useState<string>(src || '');

  useEffect(() => {
    if (!src) {
      setOutSrc('');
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
        const dpr = 3;
        const cw = w * dpr;
        const ch = h * dpr;
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setOutSrc(src);
          return;
        }
        ctx.clearRect(0, 0, cw, ch);
        ctx.save();
        if (shape === 'circle') {
          ctx.beginPath();
          ctx.arc(cw / 2, ch / 2, Math.min(cw, ch) / 2, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
        } else {
          const r = radius * dpr;
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(0, 0, cw, ch, r);
          } else {
            ctx.rect(0, 0, cw, ch);
          }
          ctx.closePath();
          ctx.clip();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, cw, ch);
        }

        const iw = img.naturalWidth || cw;
        const ih = img.naturalHeight || ch;
        const scale = fit === 'cover' ? Math.max(cw / iw, ch / ih) : Math.min(cw / iw, ch / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
        ctx.restore();
        const url = canvas.toDataURL('image/png', 1.0);
        if (!cancelled) setOutSrc(url);
      } catch {
        if (!cancelled) setOutSrc(src);
      }
    };
    img.onerror = () => {
      if (!cancelled) setOutSrc(src);
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src, w, h, fit, shape, radius]);

  return outSrc;
}

function TanzaniaFlagSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 48" className={className} aria-label="Bendera ya Tanzania">
      <defs>
        <clipPath id="tz-flag-clip">
          <rect width="72" height="48" rx="3" />
        </clipPath>
      </defs>
      <g clipPath="url(#tz-flag-clip)">
        <polygon points="0,0 72,0 0,48" fill="#1EB53A" />
        <polygon points="72,0 72,48 0,48" fill="#00A3DD" />
        <polygon points="0,48 0,38 57,0 72,0 72,10 15,48" fill="#FCD116" />
        <polygon points="0,48 0,41 61,0 72,0 72,7 11,48" fill="#000000" />
      </g>
    </svg>
  );
}

function DottedMapOverlay({ idSuffix }: { idSuffix: string }) {
  return (
    <svg
      viewBox="0 0 360 155"
      className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
      aria-hidden="true"
    >
      <defs>
        <pattern id={`tz-dot-map-${idSuffix}`} width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.25" fill="#FFFFFF" />
        </pattern>
      </defs>
      <g fill={`url(#tz-dot-map-${idSuffix})`}>
        <path d="M25,18 Q55,10 72,26 Q80,45 64,62 Q52,70 68,85 Q82,100 66,132 Q50,145 45,115 Q38,95 45,75 Q22,58 25,18 Z" />
        <path d="M138,14 Q175,8 205,18 Q215,35 190,46 Q172,50 155,44 Q138,38 138,14 Z" />
        <path d="M135,54 Q175,48 198,64 Q212,82 195,115 Q178,144 166,142 Q156,120 148,96 Q128,80 135,54 Z" />
        <path d="M202,22 Q268,14 318,32 Q328,55 298,74 Q266,85 245,76 Q216,66 202,22 Z" />
        <path d="M274,98 Q312,92 324,114 Q314,138 282,134 Q266,120 274,98 Z" />
      </g>
    </svg>
  );
}

function SecurityGuillocheSvg({ idSuffix }: { idSuffix: string }) {
  return (
    <svg
      viewBox="0 0 432 272"
      className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.17]"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id={`chevrons-l-${idSuffix}`} width="24" height="14" patternUnits="userSpaceOnUse">
          <path d="M0,10 L24,0 L24,6 L0,16 Z" fill="#A7F3D0" />
        </pattern>
      </defs>
      <rect x="0" y="54" width="20" height="218" fill={`url(#chevrons-l-${idSuffix})`} />
      <rect x="412" y="54" width="20" height="218" fill={`url(#chevrons-l-${idSuffix})`} />

      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path
          key={i}
          d={`M -20 ${26 + i * 34} Q 110 ${i % 2 === 0 ? 4 : 50}, 216 ${26 + i * 34} T 452 ${26 + i * 34}`}
          fill="none"
          stroke="#ECFDF5"
          strokeWidth="0.85"
        />
      ))}
    </svg>
  );
}

/**
 * Authentic stylized Map of Tanzania + Mount Kilimanjaro scenic security illustration for Back Card
 */
function TanzaniaMapAndKilimanjaroSvg({ idSuffix }: { idSuffix: string }) {
  return (
    <svg
      viewBox="0 0 432 220"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`kibo-grad-${idSuffix}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="38%" stopColor="#A7F3D0" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#022C22" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id={`tz-map-fill-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#FBBF24" stopOpacity="0.16" />
        </linearGradient>
      </defs>

      {/* Topographic Guilloche Security Contours */}
      {[1, 2, 3, 4, 5].map((r) => (
        <ellipse
          key={r}
          cx="216"
          cy="115"
          rx={55 + r * 36}
          ry={25 + r * 18}
          fill="none"
          stroke="#A7F3D0"
          strokeOpacity="0.12"
          strokeWidth="0.7"
          strokeDasharray="4 3"
        />
      ))}

      {/* Stylized Tanzania National Map Silhouette (Left-Center) */}
      <g transform="translate(132, 18) scale(0.98)">
        {/* Mainland Tanzania outline with Lake Victoria notch, Lake Tanganyika west curve, Indian Ocean coast & Ruvuma south */}
        <path
          d="M 48,14
             C 56,8 70,12 78,24
             L 94,16
             C 110,16 122,26 132,36
             L 150,48
             C 158,56 164,74 160,92
             C 156,110 154,126 164,142
             C 168,150 158,158 144,158
             C 122,158 102,152 84,158
             C 74,162 66,154 62,142
             C 56,124 44,120 34,114
             C 22,106 16,88 12,70
             C 10,56 18,44 26,34
             C 34,26 40,18 48,14 Z"
          fill={`url(#tz-map-fill-${idSuffix})`}
          stroke="#6EE7B7"
          strokeOpacity="0.55"
          strokeWidth="1.35"
        />
        {/* Lake Victoria inner basin */}
        <path
          d="M 52,18 C 62,15 74,19 78,29 C 72,38 56,37 49,28 Z"
          fill="#022C22"
          fillOpacity="0.55"
          stroke="#6EE7B7"
          strokeOpacity="0.45"
          strokeWidth="0.8"
        />
        {/* Zanzibar (Unguja) & Pemba Islands */}
        <ellipse cx="168" cy="82" rx="3" ry="6.5" fill="#FDE68A" fillOpacity="0.65" />
        <ellipse cx="171" cy="65" rx="2.4" ry="5" fill="#FDE68A" fillOpacity="0.6" />
        {/* Kilimanjaro Peak Pin (North-East) */}
        <circle cx="129" cy="36" r="3.5" fill="#FBBF24" fillOpacity="0.85" />
        <circle cx="129" cy="36" r="7" fill="none" stroke="#FDE68A" strokeOpacity="0.5" strokeWidth="0.8" />
        <text
          x="136"
          y="39"
          fontSize="6"
          fontWeight="800"
          fill="#FDE68A"
          fillOpacity="0.85"
          letterSpacing="0.8"
        >
          TANZANIA
        </text>
      </g>

      {/* Mount Kilimanjaro Scenic Horizon (Lower Right & Center-Back) */}
      <g transform="translate(8, 108)">
        {/* Foothills */}
        <path
          d="M 0,108 L 58,76 L 106,88 L 154,68 L 210,84 L 258,48 L 302,16 L 348,44 L 380,34 L 424,108 Z"
          fill={`url(#kibo-grad-${idSuffix})`}
          stroke="#6EE7B7"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        {/* Kibo Dome Snow Cap (Uhuru Peak 5,895m) */}
        <path
          d="M 278,34 L 302,16 L 325,33 L 314,38 L 308,32 L 301,39 L 293,32 L 285,37 Z"
          fill="#FFFFFF"
          fillOpacity="0.48"
        />
        {/* Mawenzi Secondary Peak Snow Ridge */}
        <path
          d="M 366,44 L 380,34 L 392,46 L 384,48 L 379,43 L 373,47 Z"
          fill="#FFFFFF"
          fillOpacity="0.35"
        />
        <text
          x="266"
          y="63"
          fontSize="5.8"
          fontWeight="800"
          fill="#ECFDF5"
          fillOpacity="0.55"
          letterSpacing="1"
        >
          MT. KILIMANJARO · 5,895M
        </text>
      </g>
    </svg>
  );
}

/**
 * Iridescent Security Hologram Seal SVG
 */
function HologramSealSvg({ idSuffix }: { idSuffix: string }) {
  return (
    <svg viewBox="0 0 64 64" className="w-10 h-10 shrink-0" aria-label="Security Hologram">
      <defs>
        <linearGradient id={`holo-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="35%" stopColor="#34D399" />
          <stop offset="70%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="29" fill={`url(#holo-${idSuffix})`} fillOpacity="0.22" stroke={`url(#holo-${idSuffix})`} strokeWidth="2" />
      <circle cx="32" cy="32" r="23" fill="none" stroke="#FDE68A" strokeWidth="0.9" strokeDasharray="3 2" />
      <polygon
        points="32,12 36,24 49,24 38,32 42,44 32,37 22,44 26,32 15,24 28,24"
        fill={`url(#holo-${idSuffix})`}
        fillOpacity="0.72"
      />
      <text x="32" y="54" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#FEF3C7" letterSpacing="1">
        VERIFIED
      </text>
    </svg>
  );
}

/**
 * Deterministic Security Linear Barcode
 */
function SecurityBarcodeSvg({ value, className }: { value: string; className?: string }) {
  const bars = useMemo(() => {
    const out: { x: number; w: number }[] = [];
    let x = 2;
    let seed = 2166136261;
    for (let i = 0; i < value.length; i++) {
      seed ^= value.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    for (let i = 0; i < 36; i++) {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      const w = (seed % 3) + 1;
      const gap = ((seed >> 3) % 2) + 1.4;
      if (x + w < 138) {
        out.push({ x, w });
        x += w + gap;
      }
    }
    return out;
  }, [value]);

  return (
    <svg viewBox="0 0 140 20" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect width="140" height="20" rx="2" fill="#FFFFFF" fillOpacity="0.92" />
      {bars.map((b, idx) => (
        <rect key={idx} x={b.x} y={2.5} width={b.w} height={15} fill="#022C22" />
      ))}
    </svg>
  );
}

function DeterministicQrSvg({ value, className }: { value: string; className?: string }) {
  const size = 21;
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = isBorder || isCenter;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let seed = Math.abs(hash) || 1337;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= size - 8;
        const inBottomLeft = r >= size - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        grid[r][c] = seed % 10 > 4;
      }
    }
    return grid;
  }, [value]);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className={className}
      shapeRendering="crispEdges"
      aria-label="Verification QR"
    >
      <rect width={size} height={size} fill="#ffffff" />
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#064E3B" />
          ) : null
        )
      )}
    </svg>
  );
}

function SignatureWithFlourish({
  name,
  textClassName,
  strokeColor,
}: {
  name: string;
  textClassName?: string;
  strokeColor: string;
}) {
  return (
    <div className="inline-flex flex-col items-end overflow-visible">
      <p className={cn('font-signature leading-[1.15] pb-0.5 whitespace-nowrap', textClassName)}>
        {name}
      </p>
      <svg viewBox="0 0 92 10" className="w-[74px] h-[8px] -mt-1" aria-hidden="true">
        <path
          d="M2,6 Q28,1 56,5 T90,3"
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.35"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function ModernStudentIdCard({
  student,
  schoolName,
  settings,
  lang = 'sw',
  onUpdatePhoto,
}: ModernStudentIdCardProps) {
  const combinedRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);

  const [isDownloading, setIsDownloading] = useState<'all' | 'front' | 'back' | null>(null);
  const [viewTab, setViewTab] = useState<'both' | 'front' | 'back'>('both');
  const [cropOpen, setCropOpen] = useState(false);

  const logoUrl = settings?.schoolLogoUrl || 'https://i.imgur.com/2zHHfrt.jpeg';
  const safeName = student.name.replace(/\s+/g, '_');
  const qrSeed = `${schoolName}|${student.id}|${student.examId || ''}|${student.serialNumber || ''}`;
  const validYear = Number(student.year) || new Date().getFullYear();
  const shortSignature = formatShortSignature(settings?.headteacherSignature);

  // Pre-rendered canvas images so logos/stamps/portraits never distort in html2canvas
  const preparedLogo = useCardCanvasImage(logoUrl, 40, 40, 'cover', 'circle');
  const preparedEmblem = useCardCanvasImage(TANZANIA_EMBLEM_URL, 40, 40, 'contain', 'circle');
  const preparedStamp = useCardCanvasImage(settings?.schoolStampUrl, 40, 40, 'cover', 'circle');
  const preparedPortrait = useCardCanvasImage(student.passportPhotoUrl, 104, 132, 'contain', 'rounded', 12);

  const captureNode = async (
    node: HTMLElement | null,
    fileName: string,
    mode: 'all' | 'front' | 'back'
  ) => {
    if (!node) return;
    setIsDownloading(mode);
    try {
      await new Promise((resolve) => setTimeout(resolve, 160));
      const rect = node.getBoundingClientRect();
      const targetId = `id-capture-${mode}-${Date.now()}`;
      node.setAttribute('data-capture-id', targetId);

      const canvas = await html2canvas(node, {
        scale: 3,
        width: Math.ceil(rect.width),
        height: Math.ceil(rect.height),
        scrollX: 0,
        scrollY: 0,
        useCORS: true,
        allowTaint: true,
        backgroundColor: mode === 'all' ? '#ECFDF5' : null,
        logging: false,
        onclone: (clonedDoc) => {
          const clonedEl = clonedDoc.querySelector(`[data-capture-id="${targetId}"]`) as HTMLElement | null;
          if (clonedEl) {
            clonedEl.style.transform = 'none';
          }
        },
      });
      node.removeAttribute('data-capture-id');

      const link = document.createElement('a');
      link.download = fileName;
      link.href = canvas.toDataURL('image/png', 1.0);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast({
        title: lang === 'sw' ? 'Kitambulisho Kimehifadhiwa!' : 'ID Card Saved!',
        variant: 'success',
      });
    } catch (error) {
      console.error('ID download error:', error);
      toast({
        variant: 'destructive',
        title: lang === 'sw' ? 'Hitilafu' : 'Error',
        description:
          lang === 'sw'
            ? 'Imeshindikana kuhifadhi picha ya kitambulisho.'
            : 'Could not save ID card image.',
      });
    } finally {
      setIsDownloading(null);
    }
  };

  const FrontCard = (
    <div
      ref={frontRef}
      className="w-[432px] h-[272px] rounded-2xl overflow-hidden shadow-2xl border border-emerald-800/30 flex flex-col relative select-none shrink-0"
      style={{
        background: 'linear-gradient(135deg, #008B5E 0%, #009B68 50%, #007A53 100%)',
      }}
    >
      <SecurityGuillocheSvg idSuffix={`front-${student.id}`} />

      {/* Top Header Band */}
      <div className="relative z-10 px-4 pt-2.5 pb-2 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          {/* Circular School Logo */}
          <div className="h-10 w-10 rounded-full bg-white p-0.5 shadow-md ring-2 ring-white/40 shrink-0 overflow-hidden">
            <img
              src={preparedLogo || logoUrl}
              alt={schoolName}
              className="h-full w-full block rounded-full"
            />
          </div>
          <div className="flex-1 min-w-0 text-left overflow-visible">
            <h4 className="text-[16.5px] font-black uppercase tracking-wide text-white leading-[1.15] pb-0.5 drop-shadow-sm whitespace-nowrap">
              STUDENT IDENTITY
            </h4>
            <p className="text-[8px] font-bold uppercase tracking-[0.11em] text-emerald-100 leading-[1.35] pb-0.5 whitespace-normal break-words">
              {settings?.educationLevel || 'TANZANIA'} ACADEMIC CREDENTIAL
            </p>
          </div>
        </div>

        {/* Stacked Academic Year */}
        <div className="text-right shrink-0 leading-[1.1]">
          <p className="text-[14.5px] font-black font-mono tabular-nums text-white">{validYear}</p>
          <p className="text-[14.5px] font-black font-mono tabular-nums text-emerald-100">
            {validYear + 1}
          </p>
        </div>
      </div>

      {/* Middle Security Panel with Dotted World/Continent Map */}
      <div className="relative z-10 mx-4 flex-1 rounded-md overflow-hidden border border-white/30 bg-[#D1F5E5]/88 flex items-stretch px-3.5 py-2 gap-3">
        <DottedMapOverlay idSuffix={student.id} />

        {/* Left Info Fields */}
        <div className="relative z-10 flex-1 min-w-0 flex flex-col justify-between text-left">
          <div className="space-y-1">
            <div>
              <p className="text-[7px] font-bold uppercase tracking-wider text-slate-700 leading-[1.2]">
                FULL NAME
              </p>
              <p
                className={cn(
                  'font-black uppercase text-slate-950 leading-tight mt-0.5 break-words',
                  student.name.length > 26 ? 'text-[10.5px]' : 'text-[12px]'
                )}
              >
                {student.name}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="min-w-0">
                <p className="text-[7px] font-bold uppercase tracking-wider text-slate-700 leading-[1.2]">
                  CLASS & STREAM
                </p>
                <p className="text-[10px] font-black uppercase text-slate-950 leading-[1.25] pb-0.5 mt-0.5 break-words">
                  {student.class} {student.stream || ''}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[7px] font-bold uppercase tracking-wider text-slate-700 leading-[1.2]">
                  SEX / GENDER
                </p>
                <p className="text-[10px] font-black uppercase text-slate-950 leading-[1.25] pb-0.5 mt-0.5">
                  {student.gender || 'N/A'}
                </p>
              </div>
            </div>

            <div>
              <p className="text-[7px] font-bold uppercase tracking-wider text-slate-700 leading-[1.2]">
                PLACE OF STUDY
              </p>
              <p className="text-[10px] font-black uppercase text-slate-950 leading-[1.25] pb-0.5 mt-0.5 break-words">
                {schoolName}
              </p>
            </div>
          </div>

          {/* Bottom of inner panel: Exam Number + Short Authorized Signature */}
          <div className="flex items-end justify-between gap-2 pt-1">
            <div>
              <p className="text-[6.8px] font-bold uppercase tracking-wider text-slate-700 leading-[1.2]">
                EXAM NUMBER
              </p>
              <p className="text-[10px] font-mono font-black text-emerald-950 leading-[1.25] pb-0.5 mt-0.5 tabular-nums">
                {student.examId || 'NOT SET'}
              </p>
            </div>

            <div className="text-right shrink-0">
              <p className="text-[6.8px] font-bold uppercase tracking-wider text-slate-700 leading-[1.2]">
                AUTHORIZED SIGNATURE
              </p>
              <div className="mt-0.5">
                <SignatureWithFlourish
                  name={shortSignature}
                  textClassName="text-[16px] text-slate-900"
                  strokeColor="#065F46"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Portrait Photo Slot + Security Seal Corner */}
        <div className="relative z-10 w-[104px] h-full flex items-center justify-center shrink-0">
          <div className="w-[104px] h-[132px] rounded-xl overflow-hidden bg-white shadow-md border-2 border-white flex items-center justify-center relative">
            {student.passportPhotoUrl ? (
              <img
                src={preparedPortrait || student.passportPhotoUrl}
                alt={student.name}
                className="w-[104px] h-[132px] block"
              />
            ) : (
              <User className="h-11 w-11 text-slate-400" />
            )}
            <div className="absolute bottom-1 right-1 bg-emerald-800/85 text-amber-300 text-[6px] font-mono font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
              {validYear}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Security Bar (Emblem left, Serial/Dates middle, Tanzania Flag right) */}
      <div className="relative z-10 mx-4 mt-1.5 mb-2.5 px-3 py-1.5 rounded-md bg-white/25 backdrop-blur-sm border border-white/25 flex items-center justify-between gap-2 text-white">
        <div className="h-9 w-9 rounded-full bg-white p-0.5 shadow shrink-0 overflow-hidden">
          <img
            src={preparedEmblem || TANZANIA_EMBLEM_URL}
            alt="Nembo ya Taifa Tanzania"
            className="h-full w-full block rounded-full"
          />
        </div>

        <div className="text-left min-w-0">
          <p className="text-[6.8px] font-bold uppercase tracking-wider text-emerald-100 leading-[1.2]">
            SERIAL NUMBER
          </p>
          <p className="text-[10px] font-mono font-black text-white leading-[1.25] pb-0.5 mt-0.5 tabular-nums whitespace-nowrap">
            {student.serialNumber || 'N/A'}
          </p>
        </div>

        <div className="text-left shrink-0">
          <p className="text-[6.8px] font-bold uppercase tracking-wider text-emerald-100 leading-[1.2]">
            YEAR OF ISSUE
          </p>
          <p className="text-[10px] font-mono font-black text-white leading-[1.25] pb-0.5 mt-0.5 tabular-nums">
            {validYear}
          </p>
        </div>

        <div className="text-left shrink-0">
          <p className="text-[6.8px] font-bold uppercase tracking-wider text-emerald-100 leading-[1.2]">
            DATE OF EXPIRY
          </p>
          <p className="text-[10px] font-mono font-black text-white leading-[1.25] pb-0.5 mt-0.5 tabular-nums">
            31/12/{validYear + 1}
          </p>
        </div>

        <div className="shrink-0 rounded-[4px] overflow-hidden shadow-md border border-white/70">
          <TanzaniaFlagSvg className="w-11 h-7 block" />
        </div>
      </div>
    </div>
  );

  const BackCard = (
    <div
      ref={backRef}
      className="w-[432px] h-[272px] rounded-2xl overflow-hidden shadow-2xl border border-emerald-950/40 text-white flex flex-col relative select-none shrink-0"
      style={{
        background: 'linear-gradient(145deg, #064E3B 0%, #04392B 55%, #022C22 100%)',
      }}
    >
      <SecurityGuillocheSvg idSuffix={`back-${student.id}`} />

      {/* Magnetic Security Band */}
      <div className="relative z-10 mt-3 h-7 w-full bg-slate-950 border-y border-emerald-400/35 shrink-0 flex items-center justify-between px-4">
        <span className="text-[7px] font-mono tracking-[0.22em] text-emerald-300/80 uppercase">
          UNITED REPUBLIC OF TANZANIA · SECURED STUDENT ID
        </span>
        <TanzaniaFlagSvg className="w-6 h-4 rounded-[2px] border border-white/40" />
      </div>

      {/* Main Back Content with Tanzania Map & Mount Kilimanjaro Background */}
      <div className="relative z-10 flex-1 px-4 py-2.5 flex flex-col justify-between overflow-hidden">
        <TanzaniaMapAndKilimanjaroSvg idSuffix={student.id} />

        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="space-y-1.5 flex-1 min-w-0 text-left">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-full bg-white p-0.5 overflow-hidden shrink-0">
                <img
                  src={preparedLogo || logoUrl}
                  alt={schoolName}
                  className="h-full w-full block rounded-full"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[7.5px] font-extrabold uppercase tracking-[0.14em] text-amber-300 leading-[1.25]">
                  OFFICIAL VERIFICATION
                </p>
                <p className="text-[9.5px] font-bold text-white leading-[1.3] pb-0.5 break-words">{schoolName}</p>
              </div>
            </div>

            <p className="text-[8px] leading-relaxed text-emerald-50/95 max-w-[245px]">
              Kitambulisho hiki ni mali halali ya{' '}
              <span className="font-bold text-amber-200">{schoolName}</span>. Kikionekana kimepotea
              tafadhali kirudishe katika ofisi ya shule au kituo cha polisi kilicho karibu.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[8.5px] font-mono tabular-nums text-emerald-200">
              <span>
                CLASS: <strong className="text-white">{student.class} {student.stream || ''}</strong>
              </span>
              <span>
                VALID: <strong className="text-amber-300">DEC {validYear + 1}</strong>
              </span>
            </div>
          </div>

          {/* Right Security Block: Hologram + QR Code */}
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <HologramSealSvg idSuffix={student.id} />
              <div className="p-1 rounded-lg bg-white shadow-lg">
                <DeterministicQrSvg value={qrSeed} className="w-14 h-14" />
              </div>
            </div>
          </div>
        </div>

        {/* Circular National Emblem, Circular Stamp, Security Barcode & Short Signature */}
        <div className="relative z-10 flex items-end justify-between gap-2 pt-1.5 border-t border-white/15">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-9 w-9 rounded-full bg-white p-0.5 overflow-hidden shrink-0 shadow">
              <img
                src={preparedEmblem || TANZANIA_EMBLEM_URL}
                alt="Nembo ya Taifa"
                className="h-full w-full block rounded-full"
              />
            </div>
            {settings?.schoolStampUrl && (
              <div className="h-9 w-9 rounded-full bg-white p-0.5 overflow-hidden shrink-0 shadow border border-emerald-200">
                <img
                  src={preparedStamp || settings.schoolStampUrl}
                  alt="School Stamp"
                  className="h-full w-full block rounded-full"
                />
              </div>
            )}
            <div className="text-left min-w-0 space-y-0.5">
              <p className="text-[7px] font-extrabold uppercase text-amber-300 flex items-center gap-1 truncate">
                <ShieldCheck className="h-2.5 w-2.5 shrink-0" /> {schoolName}
              </p>
              <SecurityBarcodeSvg value={qrSeed} className="w-24 h-3.5 block" />
            </div>
          </div>

          <div className="text-right shrink-0">
            <SignatureWithFlourish
              name={shortSignature}
              textClassName="text-[17px] text-amber-300"
              strokeColor="#FBBF24"
            />
            <p className="text-[6.8px] font-bold uppercase tracking-widest text-emerald-200/85 leading-[1.25] pb-0.5 mt-0.5">
              HEAD OF SCHOOL
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Security Microprint Bar */}
      <div className="relative z-10 px-4 py-1 bg-slate-950/80 flex items-center justify-between text-[7.5px] font-mono tabular-nums text-emerald-200/85 shrink-0">
        <span>EXAM NO: {student.examId || student.id}</span>
        <span className="tracking-widest text-amber-300/85">TZ-EDU-SECURED</span>
        <span>SERIAL: {student.serialNumber || 'MRS-VERIFIED'}</span>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      {/* Side Toggle */}
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 no-print">
        <button
          type="button"
          onClick={() => setViewTab('both')}
          className={cn(
            'px-3 py-1.5 text-xs font-bold rounded-md transition-colors',
            viewTab === 'both'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          )}
        >
          {lang === 'sw' ? 'Mbele & Nyuma' : 'Both Sides'}
        </button>
        <button
          type="button"
          onClick={() => setViewTab('front')}
          className={cn(
            'px-3 py-1.5 text-xs font-bold rounded-md transition-colors',
            viewTab === 'front'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          )}
        >
          {lang === 'sw' ? 'Mbele' : 'Front'}
        </button>
        <button
          type="button"
          onClick={() => setViewTab('back')}
          className={cn(
            'px-3 py-1.5 text-xs font-bold rounded-md transition-colors',
            viewTab === 'back'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          )}
        >
          {lang === 'sw' ? 'Nyuma' : 'Back'}
        </button>
      </div>

      {/* Unscaled Preview Container for 1:1 HD export */}
      <div className="w-full overflow-x-auto pb-2">
        <div
          ref={combinedRef}
          className="mx-auto w-fit p-4 sm:p-6 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col lg:flex-row items-center justify-center gap-6"
        >
          {(viewTab === 'both' || viewTab === 'front') && FrontCard}
          {(viewTab === 'both' || viewTab === 'back') && BackCard}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3 no-print">
        <Button
          type="button"
          onClick={() => captureNode(combinedRef.current, `Kitambulisho_${safeName}.png`, 'all')}
          disabled={isDownloading !== null}
          className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl h-11 px-6 font-bold text-xs uppercase tracking-wider shadow-lg"
        >
          {isDownloading === 'all' ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-2 h-4 w-4" />
          )}
          {lang === 'sw' ? 'Hifadhi Picha (Mbele & Nyuma)' : 'Save Full ID Image'}
        </Button>

        {(viewTab === 'both' || viewTab === 'front') && (
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              captureNode(frontRef.current, `Kitambulisho_Mbele_${safeName}.png`, 'front')
            }
            disabled={isDownloading !== null}
            className="rounded-xl h-11 px-5 font-bold text-xs bg-white border-slate-300"
          >
            {isDownloading === 'front' ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            {lang === 'sw' ? 'Hifadhi Mbele Tu' : 'Save Front Only'}
          </Button>
        )}

        {(viewTab === 'both' || viewTab === 'back') && (
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              captureNode(backRef.current, `Kitambulisho_Nyuma_${safeName}.png`, 'back')
            }
            disabled={isDownloading !== null}
            className="rounded-xl h-11 px-5 font-bold text-xs bg-white border-slate-300"
          >
            {isDownloading === 'back' ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            {lang === 'sw' ? 'Hifadhi Nyuma Tu' : 'Save Back Only'}
          </Button>
        )}

        {onUpdatePhoto && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setCropOpen(true)}
            className="rounded-xl h-11 px-5 font-bold text-xs bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
          >
            <Camera className="mr-2 h-4 w-4" />
            {lang === 'sw' ? 'Pakia / Resize Picha' : 'Upload / Resize Photo'}
          </Button>
        )}
      </div>

      {onUpdatePhoto && (
        <StudentPhotoCropperDialog
          open={cropOpen}
          onOpenChange={setCropOpen}
          initialSrc={student.passportPhotoUrl}
          studentName={student.name}
          onSave={onUpdatePhoto}
          lang={lang}
        />
      )}
    </div>
  );
}
