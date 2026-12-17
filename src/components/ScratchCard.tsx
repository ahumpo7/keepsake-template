import React, { useRef, useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, X, Heart } from 'lucide-react';
import { Memory } from '../types';
import { useBodyScrollLock } from '../utils/scrollLock';

interface ScratchCardProps {
  memory: Memory;
  onClose: () => void;
  onScratchedComplete: (memoryId: string) => void;
}

export const ScratchCard: React.FC<ScratchCardProps> = ({
  memory,
  onClose,
  onScratchedComplete,
}) => {
  // Lock background body scroll while secret scratch card is popped up
  useBodyScrollLock(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isRevealed, setIsRevealed] = useState(memory.isSecretScratched || false);
  const [scratchPercent, setScratchPercent] = useState(0);
  const isDrawingRef = useRef(false);
  const revealedRef = useRef(memory.isSecretScratched || false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (isRevealed) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;

    const initCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.round(rect.width || canvas.offsetWidth);
      height = Math.round(rect.height || canvas.offsetHeight);
      if (width <= 0 || height <= 0) {
        rafId = requestAnimationFrame(initCanvas);
        return;
      }

      canvas.width = width;
      canvas.height = height;

      // Draw shimmering foil overlay (metallic rose gold)
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, '#f472b6');
      gradient.addColorStop(0.3, '#fb7185');
      gradient.addColorStop(0.5, '#fde047');
      gradient.addColorStop(0.7, '#fb7185');
      gradient.addColorStop(1, '#ec4899');
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Add playful text pattern onto foil
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✨ Scratch with mouse or finger to reveal ✨', width / 2, height / 2 - 10);
      ctx.font = '24px sans-serif';
      ctx.fillText('💖 💖 💖', width / 2, height / 2 + 25);
    };

    initCanvas();

    const calculatePercent = () => {
      if (width <= 0 || height <= 0 || revealedRef.current) return;
      const imgData = ctx.getImageData(0, 0, width, height);
      let transparentSamples = 0;
      let totalSamples = 0;

      for (let i = 3; i < imgData.data.length; i += 4 * 8) {
        totalSamples++;
        if (imgData.data[i] < 128) {
          transparentSamples++;
        }
      }

      if (totalSamples === 0) return;
      const percent = Math.min(100, Math.round((transparentSamples / totalSamples) * 100));
      setScratchPercent(percent);

      if (percent >= 85 && !revealedRef.current) {
        revealedRef.current = true;
        setScratchPercent(100);
        setIsRevealed(true);
        onScratchedComplete(memory.id);
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.5 },
          colors: ['#f43f5e', '#ec4899', '#fde047', '#a855f7'],
        });
      }
    };

    // Scratching logic with continuous stroke interpolation
    const scratch = (clientX: number, clientY: number) => {
      if (width <= 0 || height <= 0 || revealedRef.current) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = ((clientX - rect.left) / rect.width) * width;
      const y = ((clientY - rect.top) / rect.height) * height;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 48;

      if (lastPointRef.current) {
        ctx.beginPath();
        ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      lastPointRef.current = { x, y };

      calculatePercent();
    };

    // Mouse handlers
    const handleMouseDown = (e: MouseEvent) => {
      isDrawingRef.current = true;
      lastPointRef.current = null;
      scratch(e.clientX, e.clientY);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDrawingRef.current) return;
      scratch(e.clientX, e.clientY);
    };

    const handleMouseUp = () => {
      isDrawingRef.current = false;
      lastPointRef.current = null;
    };

    // Touch handlers
    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      isDrawingRef.current = true;
      lastPointRef.current = null;
      if (e.touches[0]) {
        scratch(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDrawingRef.current) return;
      e.preventDefault();
      if (e.touches[0]) {
        scratch(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handleTouchEnd = () => {
      isDrawingRef.current = false;
      lastPointRef.current = null;
    };

    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);

      canvas.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isRevealed, memory.id, onScratchedComplete]);

  const secretText = memory.secretNote || 'I love every single second I get to spend with you.';
  const noteSizeClass =
    secretText.length > 160
      ? 'text-lg sm:text-xl'
      : secretText.length > 80
      ? 'text-xl sm:text-2xl'
      : 'text-2xl sm:text-3xl';

  return (
    <div
      className="fixed inset-0 z-[100001] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overscroll-contain animate-fade-in overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md bg-[#faf7f2] rounded-3xl p-6 sm:p-8 shadow-2xl border-4 border-rose-200 my-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-4">
          <div className="inline-flex p-2 bg-rose-100 text-rose-600 rounded-full mb-2">
            <Heart className="w-6 h-6 fill-rose-500" />
          </div>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
            A Secret Love Note
          </h3>
          <p className="text-xs text-stone-500 font-handwriting text-base">
            From {memory.writtenBy} • For {memory.title}
          </p>
        </div>

        {/* Scratch Area */}
        <div
          className={`relative w-full min-h-64 max-h-[55vh] rounded-2xl border-2 border-dashed border-rose-300 bg-white shadow-inner flex p-5 sm:p-6 text-center select-none ${
            isRevealed ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden'
          }`}
        >
          {/* Hidden Message Underneath */}
          <div className="w-full my-auto flex flex-col items-center justify-center">
            <Sparkles className="w-7 h-7 sm:w-8 sm:h-8 text-amber-500 mb-2 shrink-0 animate-bounce" />
            <p className={`font-handwriting ${noteSizeClass} font-bold text-rose-900 leading-snug break-words whitespace-pre-wrap max-w-full`}>
              "{secretText}"
            </p>
            <span className="font-script text-xl text-rose-400 mt-3 shrink-0">
              love, {memory.writtenBy} ❤️
            </span>
          </div>

          {/* Interactive Scratch Foil Overlay */}
          {!isRevealed && (
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full cursor-pointer touch-none z-10"
            />
          )}
        </div>

        {/* Scratch Progress or Status */}
        <div className="mt-4 text-center">
          {isRevealed ? (
            <div className="text-xs font-semibold text-rose-600 bg-rose-50 py-1.5 px-3 rounded-full inline-flex items-center gap-1.5 border border-rose-200">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Surprise Revealed! Keep this memory close to your heart.</span>
            </div>
          ) : (
            <div className="text-xs text-stone-500">
              Scratched: <span className="font-bold text-rose-500">{scratchPercent}%</span>
              <button
                onClick={() => {
                  setIsRevealed(true);
                  onScratchedComplete(memory.id);
                }}
                className="ml-3 underline text-stone-400 hover:text-stone-700"
              >
                (Reveal now)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
