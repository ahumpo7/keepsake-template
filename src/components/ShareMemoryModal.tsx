import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import {
  X,
  Download,
  Share2,
  MapPin,
  FileText,
  Heart,
  Sparkles,
  Check,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import type { Memory, PhotoFilter } from '../types';
import { formatImageUrl, isVideoMedia, getVideoEmbedDetails } from '../utils/imageUrl';
import { useBodyScrollLock } from '../utils/scrollLock';

interface ShareMemoryModalProps {
  memory: Memory | null;
  isOpen: boolean;
  onClose: () => void;
  coupleName?: string;
  isHolidayMode?: boolean;
}

type ShareFormat = 'story' | 'post' | 'card';
type ShareLayout = 'single' | 'pip' | 'split' | 'stack' | 'collage' | 'scrapbook';

const LAYOUT_OPTIONS: { id: ShareLayout; label: string; count: 1 | 2 | 3 }[] = [
  { id: 'single', label: '1 Photo', count: 1 },
  { id: 'pip', label: 'Overlap', count: 2 },
  { id: 'split', label: 'Side Split', count: 2 },
  { id: 'stack', label: 'Top/Bottom', count: 2 },
  { id: 'collage', label: '3-Grid', count: 3 },
  { id: 'scrapbook', label: '3-Overlap', count: 3 },
];

const BACKDROPS = [
  { id: 'oatmeal', label: 'Oatmeal', hex: '#f4f0ea', darkText: true },
  { id: 'blush', label: 'Blush', hex: '#fae8eb', darkText: true },
  { id: 'latte', label: 'Latte', hex: '#ebe3d8', darkText: true },
  { id: 'sage', label: 'Sage', hex: '#e6ebe0', darkText: true },
  { id: 'midnight', label: 'Midnight', hex: '#141416', darkText: false },
];

const HOLIDAY_BACKDROPS = [
  { id: 'cranberry', label: '🎁 Cranberry', hex: '#6b1426', darkText: false },
  { id: 'evergreen', label: '🎄 Evergreen', hex: '#113325', darkText: false },
  { id: 'frost', label: '❄️ Winter Frost', hex: '#e8f4fc', darkText: true },
];

const FILTERS: { id: PhotoFilter; label: string }[] = [
  { id: 'normal', label: 'Original' },
  { id: 'warm', label: 'Warm' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'bw', label: 'B&W' },
];

const STICKER_EMOJIS: Record<string, string> = {
  stars: '✨',
  sparkle: '💫',
  camera: '📷',
  coffee: '☕',
  kiss: '💋',
  ticket: '🎟️',
  wine: '🍷',
  heart: '💖',
};

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): { lines: string[]; truncated: boolean } {
  const paragraphs = text.replace(/\r/g, '').split('\n');
  const lines: string[] = [];
  let truncated = false;

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const words = paragraphs[pIdx].trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    let currentLine = words[0];
    for (let i = 1; i < words.length; i++) {
      const testLine = `${currentLine} ${words[i]}`;
      if (ctx.measureText(testLine).width <= maxWidth) {
        currentLine = testLine;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
        if (lines.length >= maxLines) {
          truncated = true;
          break;
        }
      }
    }

    if (lines.length >= maxLines) {
      truncated = true;
      break;
    }

    lines.push(currentLine);
    if (lines.length >= maxLines && pIdx < paragraphs.length - 1) {
      // Check if remaining paragraphs have any non-empty content
      const hasMore = paragraphs.slice(pIdx + 1).some((p) => p.trim().length > 0);
      if (hasMore) truncated = true;
      break;
    }
  }

  if (truncated && lines.length > 0) {
    const lastIdx = lines.length - 1;
    let last = lines[lastIdx];
    while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[lastIdx] = `${last}…`;
  }

  return { lines, truncated };
}

function loadCanvasImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(img);
    img.src = url;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  filter: PhotoFilter
) {
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  if (img.width && img.height) {
    const imgRatio = img.width / img.height;
    const targetRatio = w / h;
    let sx = 0;
    let sy = 0;
    let sWidth = img.width;
    let sHeight = img.height;

    if (imgRatio > targetRatio) {
      sWidth = img.height * targetRatio;
      sx = (img.width - sWidth) / 2;
    } else {
      sHeight = img.width / targetRatio;
      sy = (img.height - sHeight) / 2;
    }

    if (filter === 'bw') {
      ctx.filter = 'grayscale(100%) contrast(115%)';
    } else if (filter === 'warm') {
      ctx.filter = 'saturate(122%) contrast(106%) sepia(14%)';
    } else if (filter === 'vintage') {
      ctx.filter = 'sepia(32%) contrast(108%) brightness(96%)';
    }

    ctx.drawImage(img, sx, sy, sWidth, sHeight, x, y, w, h);
    ctx.filter = 'none';
  }
  ctx.restore();
}

function drawPolaroidOverlay(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  centerX: number,
  centerY: number,
  frameW: number,
  frameH: number,
  angleRad: number,
  filter: PhotoFilter
) {
  const pad = 12;
  const botPad = 28;
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(angleRad);

  // Drop shadow behind mini Polaroid
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#fdfcf9';
  ctx.beginPath();
  ctx.roundRect(-frameW / 2, -frameH / 2, frameW, frameH, 16);
  ctx.fill();
  ctx.restore();

  // Draw photo inside tilted mini Polaroid
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(angleRad);
  ctx.strokeStyle = 'rgba(214, 211, 209, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-frameW / 2, -frameH / 2, frameW, frameH, 16);
  ctx.stroke();

  drawCoverImage(
    ctx,
    img,
    -frameW / 2 + pad,
    -frameH / 2 + pad,
    frameW - pad * 2,
    frameH - pad - botPad,
    10,
    filter
  );
  ctx.restore();
}

export const ShareMemoryModal: React.FC<ShareMemoryModalProps> = ({
  memory,
  isOpen,
  onClose,
  coupleName = 'Partner 1 & Partner 2',
  isHolidayMode = false,
}) => {
  const allBackdrops = useMemo(
    () => (isHolidayMode ? [...BACKDROPS, ...HOLIDAY_BACKDROPS] : BACKDROPS),
    [isHolidayMode]
  );
  useBodyScrollLock(isOpen && !!memory);

  const [format, setFormat] = useState<ShareFormat>('story');
  const [layoutStyle, setLayoutStyle] = useState<ShareLayout>('single');
  const [selectedPhotoIndices, setSelectedPhotoIndices] = useState<number[]>([0]);

  const layoutCount = (LAYOUT_OPTIONS.find((l) => l.id === layoutStyle)?.count || 1) as 1 | 2 | 3;
  const [backdropHex, setBackdropHex] = useState('#f4f0ea');
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>('normal');
  const [showLocation, setShowLocation] = useState(true);
  const [showNote, setShowNote] = useState(false);
  const [showCoupleTag, setShowCoupleTag] = useState(true);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const availablePhotos = useMemo(() => {
    if (!memory) return [];
    return (memory.photos || [])
      .map((p) => {
        const isVideo = isVideoMedia(p.url, p.mediaType);
        const ytThumb = p.url ? getVideoEmbedDetails(p.url)?.thumbnail : null;
        return {
          ...p,
          resolvedUrl: ytThumb || formatImageUrl(p.url),
          isVideo,
        };
      })
      .filter((p) => !p.isVideo || p.resolvedUrl.startsWith('http'));
  }, [memory]);

  useEffect(() => {
    const count = availablePhotos.length;
    setLayoutStyle(count >= 2 ? 'pip' : 'single');
    setSelectedPhotoIndices(
      Array.from({ length: Math.min(3, Math.max(1, count)) }, (_, i) => i)
    );
    setStatusMessage(null);
  }, [memory?.id, availablePhotos.length]);

  const handleTogglePhotoSelection = (idx: number) => {
    if (layoutCount === 1) {
      setSelectedPhotoIndices([idx]);
      return;
    }
    setSelectedPhotoIndices((prev) => {
      if (prev.includes(idx)) {
        if (prev.length <= 1) return prev;
        return prev.filter((i) => i !== idx);
      }
      const next = [...prev, idx];
      if (next.length > layoutCount) {
        next.shift();
      }
      return next;
    });
  };

  // Render high-res 1080p canvas whenever options change
  useEffect(() => {
    if (!isOpen || !memory) return;
    let cancelled = false;

    const renderCard = async () => {
      setIsRendering(true);
      try {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvasRef.current = canvas;

        const targetW = 1080;
        const cardW = format === 'card' ? targetW : format === 'story' ? 900 : 880;
        const cardPad = format === 'card' ? 64 : 48;
        const photoSize = cardW - cardPad * 2;
        const hasNote = showNote && Boolean(memory.note?.trim());

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Pre-measure Title, Date/Location Pills, and Handwritten Note so nothing ever clips!
        ctx.font = 'bold 46px Georgia, serif';
        const { lines: titleLines } = wrapTextLines(ctx, memory.title, photoSize, 3);
        const titleLineH = 54;
        const titleBlockH = titleLines.length * titleLineH;

        ctx.font = 'bold 24px monospace';
        const dateLabel = `📅 ${memory.date}`;
        const dateW = ctx.measureText(dateLabel).width + 36;

        let locText = '';
        let locW = 0;
        let locOnSecondRow = false;
        if (showLocation && memory.location?.name) {
          ctx.font = 'bold 24px sans-serif';
          locText = `📍 ${memory.location.name}`;
          locW = ctx.measureText(locText).width + 36;
          if (dateW + 16 + locW > photoSize) {
            locOnSecondRow = true;
            if (locW > photoSize) {
              while (ctx.measureText(locText).width + 36 > photoSize && locText.length > 6) {
                locText = locText.slice(0, -2) + '…';
              }
              locW = ctx.measureText(locText).width + 36;
            }
          }
        }
        const pillsBlockH = locOnSecondRow ? 104 : 48;

        // Measure Note with adaptive font sizing so longer notes fit completely without clipping
        let noteFontSize = 28;
        let noteLineH = 38;
        let noteLines: string[] = [];
        if (hasNote) {
          const noteRaw = `"${memory.note.trim()}"`;
          const maxNoteLines = format === 'post' ? 8 : 12;
          for (const candidateSize of [28, 24, 21]) {
            noteFontSize = candidateSize;
            noteLineH = Math.round(candidateSize * 1.35);
            ctx.font = `italic ${noteFontSize}px Georgia, serif`;
            const measured = wrapTextLines(ctx, noteRaw, photoSize, maxNoteLines);
            noteLines = measured.lines;
            if (!measured.truncated) break;
          }
        }
        const noteBlockH = hasNote && noteLines.length > 0 ? 28 + noteLines.length * noteLineH : 0;

        const footerTagH = format === 'card' && showCoupleTag ? 54 : 0;
        const metaH = 42 + titleBlockH + 20 + pillsBlockH + noteBlockH + 36 + footerTagH;

        let targetH = format === 'story' ? 1920 : format === 'post' ? 1350 : cardPad + photoSize + metaH;
        let photoBoxH = photoSize;

        if (format === 'post') {
          // Keep 4:5 (1080x1350) fixed while shrinking photo height gracefully if note is very long
          const maxCardH = targetH - 120; // leave room for shadow + bottom couple name
          const maxPhotoH = maxCardH - cardPad - metaH;
          photoBoxH = Math.max(460, Math.min(photoSize, maxPhotoH));
        } else if (format === 'story') {
          const maxCardH = targetH - 220;
          const maxPhotoH = maxCardH - cardPad - metaH;
          photoBoxH = Math.max(520, Math.min(photoSize, maxPhotoH));
        }

        canvas.width = targetW;
        canvas.height = targetH;

        const activeBackdrop = allBackdrops.find((b) => b.hex === backdropHex) || allBackdrops[0];

        // 1. Background
        if (format === 'card') {
          ctx.fillStyle = '#fdfcf9';
          ctx.fillRect(0, 0, targetW, targetH);
        } else {
          ctx.fillStyle = backdropHex;
          ctx.fillRect(0, 0, targetW, targetH);

          // Subtle aesthetic dot/grain texture
          ctx.fillStyle = activeBackdrop.darkText
            ? 'rgba(120, 100, 90, 0.045)'
            : 'rgba(255, 255, 255, 0.04)';
          for (let gx = 40; gx < targetW; gx += 48) {
            for (let gy = 40; gy < targetH; gy += 48) {
              ctx.beginPath();
              ctx.arc(gx, gy, 2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // 2. Polaroid Card Frame Geometry
        const cardH = format === 'card' ? targetH : cardPad + photoBoxH + metaH;
        const cardX = format === 'card' ? 0 : (targetW - cardW) / 2;
        const cardY =
          format === 'card'
            ? 0
            : format === 'story'
            ? Math.max(70, (targetH - cardH) / 2 - 24)
            : Math.max(36, (targetH - cardH) / 2 - 14);

        // Drop shadow for Polaroid card on Story/Post
        if (format !== 'card') {
          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
          ctx.shadowBlur = 48;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 20;
          ctx.fillStyle = '#fdfcf9';
          ctx.beginPath();
          ctx.roundRect(cardX, cardY, cardW, cardH, 36);
          ctx.fill();
          ctx.restore();

          // Card border
          ctx.strokeStyle = 'rgba(214, 211, 209, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(cardX, cardY, cardW, cardH, 36);
          ctx.stroke();

          // Washi tape at top center of card
          ctx.save();
          ctx.translate(targetW / 2, cardY - 4);
          ctx.rotate(-0.03);
          ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
          ctx.beginPath();
          ctx.roundRect(-110, -24, 220, 48, 6);
          ctx.fill();
          ctx.restore();
        }

        // 3. Load & Draw Photo(s) (1-Photo, 2-Photo Split, or 3-Photo Collage)
        const fallbackUrl =
          'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=1000&q=80';
        const effectiveCount = Math.min(layoutCount, Math.max(1, availablePhotos.length));
        const chosenIndices = Array.from({ length: effectiveCount }, (_, slot) => {
          const picked = selectedPhotoIndices[slot];
          if (picked !== undefined && availablePhotos[picked]) return picked;
          return slot % Math.max(1, availablePhotos.length);
        });

        const loadedImgs = await Promise.all(
          chosenIndices.map((idx) =>
            loadCanvasImage(availablePhotos[idx]?.resolvedUrl || fallbackUrl)
          )
        );

        if (cancelled) return;

        const photoX = cardX + cardPad;
        const photoY = cardY + cardPad;
        const collageGap = 14;

        if (effectiveCount === 1 || loadedImgs.length === 1 || layoutStyle === 'single') {
          drawCoverImage(ctx, loadedImgs[0], photoX, photoY, photoSize, photoBoxH, 24, photoFilter);
        } else if (layoutStyle === 'pip') {
          // Large main photo + smaller tilted Polaroid overlapping bottom-right
          drawCoverImage(ctx, loadedImgs[0], photoX, photoY, photoSize, photoBoxH, 24, photoFilter);
          const miniW = Math.round(photoSize * 0.38);
          const miniH = Math.round(miniW * 1.15);
          drawPolaroidOverlay(
            ctx,
            loadedImgs[1],
            photoX + photoSize - miniW * 0.56,
            photoY + photoBoxH - miniH * 0.54,
            miniW,
            miniH,
            0.09,
            photoFilter
          );
        } else if (layoutStyle === 'split') {
          const halfW = (photoSize - collageGap) / 2;
          drawCoverImage(ctx, loadedImgs[0], photoX, photoY, halfW, photoBoxH, 20, photoFilter);
          drawCoverImage(ctx, loadedImgs[1], photoX + halfW + collageGap, photoY, halfW, photoBoxH, 20, photoFilter);
        } else if (layoutStyle === 'stack') {
          const halfH = (photoBoxH - collageGap) / 2;
          drawCoverImage(ctx, loadedImgs[0], photoX, photoY, photoSize, halfH, 20, photoFilter);
          drawCoverImage(ctx, loadedImgs[1], photoX, photoY + halfH + collageGap, photoSize, halfH, 20, photoFilter);
        } else if (layoutStyle === 'scrapbook' && loadedImgs.length >= 3) {
          // Large main photo + TWO smaller tilted Polaroids overlapping bottom-left and bottom-right
          drawCoverImage(ctx, loadedImgs[0], photoX, photoY, photoSize, photoBoxH, 24, photoFilter);
          const miniW = Math.round(photoSize * 0.34);
          const miniH = Math.round(miniW * 1.15);
          drawPolaroidOverlay(
            ctx,
            loadedImgs[1],
            photoX + miniW * 0.54,
            photoY + photoBoxH - miniH * 0.52,
            miniW,
            miniH,
            -0.1,
            photoFilter
          );
          drawPolaroidOverlay(
            ctx,
            loadedImgs[2],
            photoX + photoSize - miniW * 0.54,
            photoY + photoBoxH - miniH * 0.52,
            miniW,
            miniH,
            0.09,
            photoFilter
          );
        } else {
          // 3-Photo Grid: 1 wide hero photo on top + 2 side-by-side photos on bottom
          const topH = Math.round((photoBoxH - collageGap) * 0.56);
          const botH = photoBoxH - collageGap - topH;
          const halfW = (photoSize - collageGap) / 2;
          drawCoverImage(ctx, loadedImgs[0], photoX, photoY, photoSize, topH, 20, photoFilter);
          drawCoverImage(ctx, loadedImgs[1], photoX, photoY + topH + collageGap, halfW, botH, 18, photoFilter);
          drawCoverImage(ctx, loadedImgs[2], photoX + halfW + collageGap, photoY + topH + collageGap, halfW, botH, 18, photoFilter);
        }

        // Sticker in top-right corner of card
        const sticker = STICKER_EMOJIS[memory.sticker || 'heart'] || '💖';
        ctx.font = '64px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sticker, cardX + cardW - cardPad + 10, cardY + cardPad + 10);

        // 4. Title, Date, Location & Optional Note
        const textStartY = photoY + photoBoxH + 54;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        // Title
        ctx.fillStyle = '#1c1917';
        ctx.font = 'bold 46px Georgia, serif';
        titleLines.forEach((line, i) => {
          ctx.fillText(line, photoX, textStartY + i * titleLineH);
        });

        const pillsY = textStartY + (titleLines.length - 1) * titleLineH + 54;

        // Date Pill
        ctx.font = 'bold 24px monospace';
        ctx.fillStyle = '#f5f5f4';
        ctx.beginPath();
        ctx.roundRect(photoX, pillsY - 30, dateW, 44, 12);
        ctx.fill();
        ctx.fillStyle = '#57534e';
        ctx.fillText(dateLabel, photoX + 18, pillsY);

        // Location Pill (wraps cleanly to second row if needed)
        if (locText) {
          const locX = locOnSecondRow ? photoX : photoX + dateW + 16;
          const locY = locOnSecondRow ? pillsY + 56 : pillsY;
          ctx.font = 'bold 24px sans-serif';
          ctx.fillStyle = '#fff1f2';
          ctx.beginPath();
          ctx.roundRect(locX, locY - 30, locW, 44, 12);
          ctx.fill();
          ctx.fillStyle = '#be123c';
          ctx.fillText(locText, locX + 18, locY);
        }

        // Optional Handwritten Note (with full dynamic height)
        if (hasNote && noteLines.length > 0) {
          const noteStartY = (locOnSecondRow ? pillsY + 56 : pillsY) + 56;
          ctx.fillStyle = '#44403c';
          ctx.font = `italic ${noteFontSize}px Georgia, serif`;
          noteLines.forEach((line, i) => {
            ctx.fillText(line, photoX, noteStartY + i * noteLineH);
          });
        }

        // 5. Optional Couple Watermark (NO website URL!)
        if (showCoupleTag) {
          const tagY =
            format === 'card'
              ? targetH - 30
              : Math.min(targetH - 36, cardY + cardH + Math.max(46, (targetH - (cardY + cardH)) / 2 + 8));
          ctx.textAlign = 'center';
          ctx.font = 'bold 26px Georgia, serif';
          ctx.fillStyle =
            format !== 'card' && !activeBackdrop.darkText
              ? 'rgba(255, 255, 255, 0.72)'
              : 'rgba(87, 83, 78, 0.72)';
          ctx.fillText(`❤️ ${coupleName}`, targetW / 2, tagY);
        }

        const dataUrl = canvas.toDataURL('image/png');
        if (!cancelled) {
          setPreviewDataUrl(dataUrl);
        }
      } catch (err) {
        console.error('Error rendering share card:', err);
        if (!cancelled) {
          setStatusMessage('This photo host blocked canvas export. Try another photo or screenshot the card.');
        }
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    };

    renderCard();
    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    memory,
    format,
    layoutStyle,
    layoutCount,
    selectedPhotoIndices,
    backdropHex,
    photoFilter,
    showLocation,
    showNote,
    showCoupleTag,
    coupleName,
    availablePhotos,
  ]);

  if (!isOpen || !memory) return null;

  const getFileName = () => {
    const slug = memory.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    return `${slug || 'date-memory'}-${format}.png`;
  };

  const handleDownload = () => {
    if (!canvasRef.current) return;
    try {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = getFileName();
      link.href = dataUrl;
      link.click();

      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.65 },
        colors: ['#f43f5e', '#ec4899', '#fde047'],
      });
      setStatusMessage('Saved PNG! Ready to post to Instagram, TikTok, or Messages.');
    } catch {
      setStatusMessage('Could not export image due to photo host permissions.');
    }
  };

  const handleNativeShare = async () => {
    if (!canvasRef.current) return;
    setIsSharing(true);
    setStatusMessage(null);

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvasRef.current?.toBlob(resolve, 'image/png')
      );

      if (!blob) {
        handleDownload();
        return;
      }

      const file = new File([blob], getFileName(), { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: memory.title,
        });
        confetti({
          particleCount: 45,
          spread: 55,
          origin: { y: 0.65 },
        });
      } else {
        // Desktop fallback: download the image cleanly
        handleDownload();
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        handleDownload();
      }
    } finally {
      setIsSharing(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[100000] overflow-y-auto p-3 sm:p-6 bg-stone-950/80 backdrop-blur-md flex items-center justify-center animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#fdfcf9] border-2 border-stone-200 rounded-3xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl relative my-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 cursor-pointer"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="pr-10 mb-4">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Private Export • No Website Link Included</span>
          </div>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
            Share Date Card to Socials ✨
          </h3>
          <p className="text-xs text-stone-600 mt-0.5">
            Exports this memory as a standalone image for Instagram Stories, Posts, Snapchat, or iMessage.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Live Preview */}
          <div className="lg:col-span-6 bg-stone-100/90 border border-stone-200 rounded-2xl p-4 flex flex-col items-center justify-center min-h-[340px]">
            {isRendering && !previewDataUrl ? (
              <div className="flex flex-col items-center gap-2 text-stone-500">
                <Loader2 className="w-6 h-6 animate-spin text-rose-500" />
                <span className="text-xs font-bold">Rendering 1080p card...</span>
              </div>
            ) : previewDataUrl ? (
              <img
                src={previewDataUrl}
                alt="Share preview"
                className="max-h-[400px] w-auto rounded-xl shadow-xl object-contain"
              />
            ) : null}
          </div>

          {/* Right: Controls */}
          <div className="lg:col-span-6 space-y-4">
            {/* Format Picker */}
            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1.5">Format</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'story', label: 'IG Story', sub: '9:16' },
                  { id: 'post', label: 'IG Post', sub: '4:5' },
                  { id: 'card', label: 'Card Only', sub: 'Clean' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormat(opt.id as ShareFormat)}
                    className={`py-2 px-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      format === opt.id
                        ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.label}</div>
                    <div className={`text-[10px] ${format === opt.id ? 'text-rose-100' : 'text-stone-400'}`}>
                      {opt.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Multi-Photo Layout & Photo Picker (if card has multiple photos) */}
            {availablePhotos.length > 1 && (
              <div className="space-y-2.5">
                <div>
                  <label className="block text-xs font-bold text-stone-800 mb-1.5">
                    Photo Layout
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {LAYOUT_OPTIONS.map((opt) => {
                      const isDisabled = availablePhotos.length < opt.count;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => {
                            setLayoutStyle(opt.id);
                            setSelectedPhotoIndices((prev) => {
                              const next = [...prev];
                              for (let i = 0; i < availablePhotos.length && next.length < opt.count; i++) {
                                if (!next.includes(i)) next.push(i);
                              }
                              return next.slice(0, opt.count);
                            });
                          }}
                          className={`py-1.5 px-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            layoutStyle === opt.id
                              ? 'bg-stone-900 text-white border-stone-900'
                              : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-800 mb-1.5">
                    Choose {layoutCount === 1 ? 'Photo' : `up to ${layoutCount} Photos`} ({availablePhotos.length} on this date)
                  </label>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {availablePhotos.map((p, idx) => {
                      const slotPos = selectedPhotoIndices.slice(0, layoutCount).indexOf(idx);
                      const isSelected = slotPos !== -1;
                      return (
                        <button
                          key={p.id || idx}
                          type="button"
                          onClick={() => handleTogglePhotoSelection(idx)}
                          className={`relative w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-rose-500 scale-105 shadow-md'
                              : 'border-stone-200 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img src={p.resolvedUrl} alt="" className="w-full h-full object-cover" />
                          {isSelected && (
                            <span className="absolute top-0.5 right-0.5 bg-rose-500 text-white rounded-full w-4 h-4 text-[10px] font-bold flex items-center justify-center">
                              {layoutCount === 1 ? <Check className="w-2.5 h-2.5" /> : slotPos + 1}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Backdrop Color (for Story / Post) */}
            {format !== 'card' && (
              <div>
                <label className="block text-xs font-bold text-stone-800 mb-1.5">Backdrop</label>
                <div className="flex items-center gap-2 flex-wrap">
                  {allBackdrops.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => setBackdropHex(bg.hex)}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-bold transition-all cursor-pointer ${
                        backdropHex === bg.hex
                          ? 'border-rose-500 ring-2 ring-rose-200 bg-white text-stone-900'
                          : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-stone-300"
                        style={{ backgroundColor: bg.hex }}
                      />
                      <span>{bg.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Photo Filter */}
            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1.5">Photo Filter</label>
              <div className="grid grid-cols-4 gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPhotoFilter(f.id)}
                    className={`py-1.5 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      photoFilter === f.id
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Privacy / Details Toggles */}
            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1.5">What to Include</label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowLocation((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all cursor-pointer ${
                    showLocation
                      ? 'bg-rose-50 text-rose-700 border-rose-300'
                      : 'bg-stone-100 text-stone-500 border-stone-200'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Location</span>
                </button>

                {memory.note?.trim() && (
                  <button
                    type="button"
                    onClick={() => setShowNote((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all cursor-pointer ${
                      showNote
                        ? 'bg-rose-50 text-rose-700 border-rose-300'
                        : 'bg-stone-100 text-stone-500 border-stone-200'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Written Note</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowCoupleTag((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all cursor-pointer ${
                    showCoupleTag
                      ? 'bg-rose-50 text-rose-700 border-rose-300'
                      : 'bg-stone-100 text-stone-500 border-stone-200'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>Names</span>
                </button>
              </div>
            </div>

            {statusMessage && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleNativeShare}
                disabled={isRendering || isSharing || !previewDataUrl}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-sm font-bold shadow-md shadow-rose-200 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              >
                <Share2 className="w-4 h-4" />
                <span>{isSharing ? 'Opening Share...' : 'Share Image'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={isRendering || !previewDataUrl}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-bold shadow-sm transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>Save PNG</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
