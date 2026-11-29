'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Save,
  Loader2,
  Move,
  Upload,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface StudentPhotoCropperDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialSrc?: string | null;
  studentName?: string;
  onSave: (croppedDataUrl: string) => Promise<void> | void;
  lang?: 'sw' | 'en';
}

// Exact 104:132 aspect ratio matching ModernStudentIdCard portrait slot
const PREVIEW_W = 260;
const PREVIEW_H = 330;
const OUT_W = 416;
const OUT_H = 528;

export function StudentPhotoCropperDialog({
  open,
  onOpenChange,
  initialSrc,
  studentName,
  onSave,
  lang = 'sw',
}: StudentPhotoCropperDialogProps) {
  const [src, setSrc] = useState<string>(initialSrc || '');
  const [imgDims, setImgDims] = useState<{ w: number; h: number } | null>(null);
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [zoom, setZoom] = useState<number>(100);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setSrc(initialSrc || '');
      setFitMode('contain');
      setZoom(100);
      setOffsetX(0);
      setOffsetY(0);
    }
  }, [open, initialSrc]);

  useEffect(() => {
    if (!src) {
      setImgDims(null);
      return;
    }
    let cancelled = false;
    const probe = new window.Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      probe.crossOrigin = 'anonymous';
    }
    probe.onload = () => {
      if (!cancelled && probe.naturalWidth && probe.naturalHeight) {
        setImgDims({ w: probe.naturalWidth, h: probe.naturalHeight });
      }
    };
    probe.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  // Base dimensions inside the 260x330 frame so 100% zoom shows exact Original Full (contain) or Fill (cover)
  const baseRenderSize = useMemo(() => {
    if (!imgDims) return { w: PREVIEW_W, h: PREVIEW_H, scaleBase: 1 };
    const scaleBase =
      fitMode === 'contain'
        ? Math.min(PREVIEW_W / imgDims.w, PREVIEW_H / imgDims.h)
        : Math.max(PREVIEW_W / imgDims.w, PREVIEW_H / imgDims.h);
    return {
      w: imgDims.w * scaleBase,
      h: imgDims.h * scaleBase,
      scaleBase,
    };
  }, [imgDims, fitMode]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: 'destructive',
        title: lang === 'sw' ? 'Picha ni kubwa mno' : 'File too large',
        description:
          lang === 'sw'
            ? 'Tafadhali chagua picha isiyozidi 5MB.'
            : 'Please select an image smaller than 5MB.',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSrc(reader.result as string);
      setFitMode('contain');
      setZoom(100);
      setOffsetX(0);
      setOffsetY(0);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!src) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: offsetX,
      oy: offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffsetX(Math.max(-240, Math.min(240, dragStartRef.current.ox + dx)));
    setOffsetY(Math.max(-240, Math.min(240, dragStartRef.current.oy + dy)));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
      setIsDragging(false);
      dragStartRef.current = null;
    }
  };

  const handleSaveCropped = async () => {
    if (!src) return;
    setIsSaving(true);
    try {
      const img = new window.Image();
      if (!src.startsWith('data:') && !src.startsWith('blob:')) {
        img.crossOrigin = 'anonymous';
      }
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = src;
      });

      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const ratioToOut = OUT_W / PREVIEW_W;

      const canvas = document.createElement('canvas');
      canvas.width = OUT_W;
      canvas.height = OUT_H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unsupported');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, OUT_W, OUT_H);

      const scaleBase =
        fitMode === 'contain'
          ? Math.min(PREVIEW_W / iw, PREVIEW_H / ih)
          : Math.max(PREVIEW_W / iw, PREVIEW_H / ih);

      const effectiveScale = scaleBase * (zoom / 100) * ratioToOut;
      const drawW = iw * effectiveScale;
      const drawH = ih * effectiveScale;

      const centerX = OUT_W / 2 + offsetX * ratioToOut;
      const centerY = OUT_H / 2 + offsetY * ratioToOut;

      ctx.drawImage(img, centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);

      const outputUrl = canvas.toDataURL('image/jpeg', 0.92);
      await onSave(outputUrl);
      onOpenChange(false);
    } catch (err) {
      console.error('Crop error:', err);
      toast({
        variant: 'destructive',
        title: lang === 'sw' ? 'Hitilafu' : 'Error',
        description:
          lang === 'sw'
            ? 'Imeshindikana kuhifadhi picha iliyohaririwa.'
            : 'Could not process resized photo.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-[95vw] max-h-[92vh] overflow-y-auto rounded-2xl p-5 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-base font-black uppercase tracking-tight text-slate-900">
            {lang === 'sw'
              ? `Panga & Resize Picha${studentName ? ` (${studentName.split(' ')[0]})` : ''}`
              : 'Resize & Position Passport Photo'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-600 flex items-center gap-1.5">
              <Move className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
              {lang === 'sw'
                ? 'Picha inaonekana full; buruta au tumia slider ku-resize.'
                : 'Full photo shown; drag or resize with slider.'}
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 text-xs font-bold shrink-0"
            >
              <Upload className="h-3.5 w-3.5 mr-1.5" />
              {lang === 'sw' ? 'Chagua Picha' : 'Choose Photo'}
            </Button>
          </div>

          {/* Quick Fit Mode Switch: Original Full vs Fill Frame */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setFitMode('contain');
                setZoom(100);
                setOffsetX(0);
                setOffsetY(0);
              }}
              className={cn(
                'h-9 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors',
                fitMode === 'contain'
                  ? 'bg-emerald-700 border-emerald-700 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              )}
            >
              <Minimize2 className="h-3.5 w-3.5" />
              {lang === 'sw' ? 'Original Full (Yote)' : 'Original Full'}
            </button>
            <button
              type="button"
              onClick={() => {
                setFitMode('cover');
                setZoom(100);
                setOffsetX(0);
                setOffsetY(0);
              }}
              className={cn(
                'h-9 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors',
                fitMode === 'cover'
                  ? 'bg-emerald-700 border-emerald-700 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              )}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              {lang === 'sw' ? 'Jaza Fremu' : 'Fill Frame'}
            </button>
          </div>

          {/* Interactive 1:1 WYSIWYG Frame (260x330 = exact 104:132 ID card ratio) */}
          <div className="flex justify-center">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ width: PREVIEW_W, height: PREVIEW_H }}
              className="relative rounded-xl overflow-hidden border-2 border-emerald-600 bg-white shadow-inner cursor-grab active:cursor-grabbing select-none touch-none shrink-0"
            >
              {src ? (
                <img
                  src={src}
                  alt="Crop preview"
                  crossOrigin={!src.startsWith('data:') && !src.startsWith('blob:') ? 'anonymous' : undefined}
                  draggable={false}
                  onLoad={(e) => {
                    const target = e.currentTarget;
                    if (target.naturalWidth && target.naturalHeight) {
                      setImgDims({ w: target.naturalWidth, h: target.naturalHeight });
                    }
                  }}
                  className="absolute top-1/2 left-1/2 max-w-none pointer-events-none"
                  style={{
                    width: `${baseRenderSize.w}px`,
                    height: `${baseRenderSize.h}px`,
                    transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) scale(${zoom / 100})`,
                    transformOrigin: 'center center',
                  }}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                  <Upload className="h-8 w-8 mb-2 opacity-40" />
                  <span className="text-xs font-bold">
                    {lang === 'sw' ? 'Chagua picha kuanza' : 'Choose a photo to begin'}
                  </span>
                </div>
              )}

              {/* Alignment guide */}
              <div className="pointer-events-none absolute inset-0 border border-slate-300/60 rounded-xl" />
              <div className="pointer-events-none absolute inset-x-4 top-1/3 border-t border-dashed border-emerald-500/30" />
            </div>
          </div>

          {/* Resize / Zoom Controls (40% to 300%) */}
          <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <ZoomIn className="h-3.5 w-3.5 text-emerald-700" />
                {lang === 'sw' ? 'Ukubwa wa Picha (Resize)' : 'Photo Size (Resize)'}
              </Label>
              <span className="text-xs font-mono font-bold text-emerald-700 tabular-nums">
                {zoom}%
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(40, z - 10))}
                className="p-1.5 rounded-md border bg-white text-slate-700 hover:bg-slate-100"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <Slider
                value={[zoom]}
                min={40}
                max={300}
                step={2}
                onValueChange={(v) => setZoom(v[0])}
                className="flex-1"
              />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(300, z + 10))}
                className="p-1.5 rounded-md border bg-white text-slate-700 hover:bg-slate-100"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFitMode('contain');
                  setZoom(100);
                  setOffsetX(0);
                  setOffsetY(0);
                }}
                className="p-1.5 rounded-md border bg-white text-slate-600 hover:bg-slate-100"
                title={lang === 'sw' ? 'Rejesha Original' : 'Reset'}
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
            className="font-bold text-xs"
          >
            {lang === 'sw' ? 'Ghairi' : 'Cancel'}
          </Button>
          <Button
            type="button"
            onClick={handleSaveCropped}
            disabled={!src || isSaving}
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
            ) : (
              <Save className="h-4 w-4 mr-1.5" />
            )}
            {lang === 'sw' ? 'Hifadhi Picha' : 'Save Photo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
