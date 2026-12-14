import React, { useEffect, useRef, useState } from 'react';
import { PenTool, Trash2, Upload } from 'lucide-react';

interface SignaturePadProps {
  title: string;
  roleLabel: string;
  value: string | null;
  onChange: (dataUrl: string | null) => void;
}

const LOGICAL_WIDTH = 640;
const LOGICAL_HEIGHT = 220;

export const SignaturePad: React.FC<SignaturePadProps> = ({
  title,
  roleLabel,
  value,
  onChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const skipNextSyncRef = useRef(false);

  const [mode, setMode] = useState<'draw' | 'upload'>('draw');
  const [hasStrokes, setHasStrokes] = useState(false);

  // Sync external reset or restored value onto canvas if needed
  useEffect(() => {
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    if (!value) {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      setHasStrokes(false);
      setMode('draw');
      return;
    }

    // If restored from localStorage while canvas is empty, paint it onto canvas
    if (mode === 'draw' && !hasStrokes && canvasRef.current) {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setHasStrokes(true);
      };
      img.src = value;
    }
  }, [value, mode, hasStrokes]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getCanvasPoint(e);
    isDrawingRef.current = true;
    lastPointRef.current = pt;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = e.pointerType === 'pen' ? Math.max(2, e.pressure * 4.2) : 3.2;

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    setHasStrokes(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || mode !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx || !lastPointRef.current) return;

    const pt = getCanvasPoint(e);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = e.pointerType === 'pen' ? Math.max(2, e.pressure * 4.2) : 3.2;

    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    lastPointRef.current = pt;
  };

  const finishStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      skipNextSyncRef.current = true;
      onChange(canvas.toDataURL('image/png'));
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasStrokes(false);
    setMode('draw');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onChange(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMode('upload');
        setHasStrokes(true);
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col gap-2.5 min-w-0">
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-slate-900 truncate">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5 truncate">{roleLabel}</p>
      </div>

      {/* Action Buttons Row */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Unggah Gambar TTD</span>
        </button>
        <button
          type="button"
          onClick={handleClear}
          disabled={!value && !hasStrokes}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-rose-700 hover:bg-rose-50 disabled:opacity-40 disabled:pointer-events-none border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Hapus Tanda Tangan</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={handleFileChange}
        className="sr-only"
        aria-label={`Unggah file gambar tanda tangan untuk ${title}`}
      />

      <div className="relative rounded-xl border border-dashed border-slate-300 bg-slate-50/70 overflow-hidden transition-colors focus-within:border-teal-500">
        {mode === 'upload' && value ? (
          <div className="h-36 flex flex-col items-center justify-center p-3 bg-white">
            <img
              src={value}
              alt={`Tanda tangan ${title}`}
              referrerPolicy="no-referrer"
              className="max-h-24 w-auto object-contain"
            />
            <button
              type="button"
              onClick={handleClear}
              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:underline cursor-pointer"
            >
              <PenTool className="w-3 h-3" aria-hidden="true" />
              <span>Ganti dengan tanda tangan manual</span>
            </button>
          </div>
        ) : (
          <>
            <canvas
              ref={canvasRef}
              width={LOGICAL_WIDTH}
              height={LOGICAL_HEIGHT}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishStroke}
              onPointerCancel={finishStroke}
              className="w-full h-36 block touch-none cursor-crosshair bg-white"
              aria-label={`Kanvas tanda tangan ${title}`}
            />
            {!hasStrokes && !value && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-slate-400 select-none px-4 text-center">
                <PenTool className="w-4 h-4 mb-1 opacity-70" aria-hidden="true" />
                <span className="text-xs">Tanda tangan di area ini menggunakan mouse atau sentuhan</span>
              </div>
            )}
            {/* Subtle signature baseline */}
            <div className="pointer-events-none absolute bottom-5 left-8 right-8 border-b border-slate-200/80" />
          </>
        )}
      </div>
    </div>
  );
};
