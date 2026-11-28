import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  ImageOff,
  RotateCcw,
  WifiOff,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { isValidHttpsUrl } from '../../utils/validators';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  ZOOM_STEP,
  clampPan,
  clampScale,
  getTouchDistance,
  getTouchMidpoint,
  zoomAtPoint,
} from '../../utils/zoomMath';

export default function ImageLightbox({
  isOpen,
  imageSrc,
  imageBlob,
  ownsObjectUrl = false,
  photoLink,
  title,
  onClose,
}) {
  const { t } = useTranslation();
  const viewportRef = useRef(null);
  const imgRef = useRef(null);
  const activePointersRef = useRef(new Map());
  const revokedUrlsRef = useRef(new Set());

  const [scale, setScale] = useState(MIN_ZOOM);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState(false);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [linkNotice, setLinkNotice] = useState('');
  const [blobObjectUrl, setBlobObjectUrl] = useState('');

  // Keep live transform state in a ref so pointer/wheel bursts never read stale values
  const transformRef = useRef({ scale: MIN_ZOOM, x: 0, y: 0 });
  const baseSizeRef = useRef({ width: 0, height: 0 });

  const updateTransform = useCallback((nextScale, nextX, nextY) => {
    const safeScale = clampScale(nextScale);
    const safePan =
      safeScale <= MIN_ZOOM
        ? { x: 0, y: 0 }
        : { x: Number.isFinite(nextX) ? nextX : 0, y: Number.isFinite(nextY) ? nextY : 0 };
    transformRef.current = { scale: safeScale, x: safePan.x, y: safePan.y };
    setScale(safeScale);
    setPan(safePan);
  }, []);

  const resetZoom = useCallback(() => {
    updateTransform(MIN_ZOOM, 0, 0);
  }, [updateTransform]);

  // Create and revoke internal blob URL when imageBlob is provided
  useEffect(() => {
    if (!isOpen || !imageBlob) {
      setBlobObjectUrl('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(imageBlob);
    setBlobObjectUrl(objectUrl);

    return () => {
      if (!revokedUrlsRef.current.has(objectUrl)) {
        revokedUrlsRef.current.add(objectUrl);
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [isOpen, imageBlob]);

  // Revoke caller-owned temporary blob: URL when closed, changed, or unmounted
  useEffect(() => {
    if (!isOpen || !ownsObjectUrl || typeof imageSrc !== 'string' || !imageSrc.startsWith('blob:')) {
      return undefined;
    }

    const targetUrl = imageSrc;
    return () => {
      if (!revokedUrlsRef.current.has(targetUrl)) {
        revokedUrlsRef.current.add(targetUrl);
        URL.revokeObjectURL(targetUrl);
      }
    };
  }, [isOpen, ownsObjectUrl, imageSrc]);

  const resolvedSrc = blobObjectUrl || imageSrc || '';

  // Reset zoom/error state whenever lightbox opens or image changes
  useEffect(() => {
    if (!isOpen) {
      activePointersRef.current.clear();
      setIsInteracting(false);
      return;
    }
    resetZoom();
    setHasLoadError(false);
    setLinkNotice('');
    baseSizeRef.current = { width: 0, height: 0 };
  }, [isOpen, resolvedSrc, resetZoom]);

  const measureGeometry = useCallback(() => {
    const viewport = viewportRef.current;
    const img = imgRef.current;
    if (!viewport) {
      return {
        viewportWidth: 0,
        viewportHeight: 0,
        contentWidth: 0,
        contentHeight: 0,
      };
    }

    const viewportRect = viewport.getBoundingClientRect();
    let contentWidth = baseSizeRef.current.width;
    let contentHeight = baseSizeRef.current.height;

    if (img && (!contentWidth || !contentHeight)) {
      contentWidth = img.offsetWidth || 0;
      contentHeight = img.offsetHeight || 0;
      if (contentWidth > 0 && contentHeight > 0) {
        baseSizeRef.current = { width: contentWidth, height: contentHeight };
      }
    }

    return {
      viewportWidth: viewportRect.width,
      viewportHeight: viewportRect.height,
      contentWidth,
      contentHeight,
      viewportLeft: viewportRect.left,
      viewportTop: viewportRect.top,
    };
  }, []);

  const handleImageLoad = useCallback(() => {
    setHasLoadError(false);
    const img = imgRef.current;
    if (img) {
      baseSizeRef.current = {
        width: img.offsetWidth || img.naturalWidth || 0,
        height: img.offsetHeight || img.naturalHeight || 0,
      };
    }
  }, []);

  // Re-measure and clamp pan on window resize
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleResize = () => {
      const img = imgRef.current;
      if (img) {
        baseSizeRef.current = {
          width: img.offsetWidth || baseSizeRef.current.width,
          height: img.offsetHeight || baseSizeRef.current.height,
        };
      }
      const geom = measureGeometry();
      const current = transformRef.current;
      const clamped = clampPan({
        x: current.x,
        y: current.y,
        scale: current.scale,
        ...geom,
      });
      updateTransform(current.scale, clamped.x, clamped.y);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen, measureGeometry, updateTransform]);

  const applyZoomDelta = useCallback(
    (nextScale, clientX, clientY) => {
      const geom = measureGeometry();
      const current = transformRef.current;
      const pointerX =
        typeof clientX === 'number' ? clientX - (geom.viewportLeft || 0) : geom.viewportWidth / 2;
      const pointerY =
        typeof clientY === 'number' ? clientY - (geom.viewportTop || 0) : geom.viewportHeight / 2;

      const result = zoomAtPoint({
        currentScale: current.scale,
        nextScale,
        panX: current.x,
        panY: current.y,
        pointerX,
        pointerY,
        viewportWidth: geom.viewportWidth,
        viewportHeight: geom.viewportHeight,
        contentWidth: geom.contentWidth,
        contentHeight: geom.contentHeight,
      });

      updateTransform(result.scale, result.x, result.y);
    },
    [measureGeometry, updateTransform]
  );

  // Non-passive wheel listener for smooth 1x-5x desktop zoom
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!isOpen || !viewport || !resolvedSrc || hasLoadError) return undefined;

    const handleWheel = (event) => {
      event.preventDefault();
      const current = transformRef.current;
      const zoomFactor = Math.exp(-event.deltaY * 0.0022);
      const nextScale = clampScale(current.scale * zoomFactor);
      applyZoomDelta(nextScale, event.clientX, event.clientY);
    };

    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', handleWheel);
  }, [isOpen, resolvedSrc, hasLoadError, applyZoomDelta]);

  // Keyboard shortcuts: Esc to close, +/- to zoom, 0 to reset
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose?.();
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        applyZoomDelta(transformRef.current.scale + ZOOM_STEP);
      } else if (event.key === '-') {
        event.preventDefault();
        applyZoomDelta(transformRef.current.scale - ZOOM_STEP);
      } else if (event.key === '0') {
        event.preventDefault();
        resetZoom();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, applyZoomDelta, resetZoom]);

  // Body scroll lock while open
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const handlePointerDown = (event) => {
    if (!resolvedSrc || hasLoadError) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    event.currentTarget.setPointerCapture?.(event.pointerId);
    activePointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    setIsInteracting(true);
  };

  const handlePointerMove = (event) => {
    const pointers = activePointersRef.current;
    if (!pointers.has(event.pointerId)) return;

    const prevPoint = pointers.get(event.pointerId);
    const nextPoint = { x: event.clientX, y: event.clientY };

    if (pointers.size === 1) {
      pointers.set(event.pointerId, nextPoint);
      const current = transformRef.current;
      if (current.scale <= MIN_ZOOM) return;

      const geom = measureGeometry();
      const clamped = clampPan({
        x: current.x + (nextPoint.x - prevPoint.x),
        y: current.y + (nextPoint.y - prevPoint.y),
        scale: current.scale,
        ...geom,
      });
      updateTransform(current.scale, clamped.x, clamped.y);
      return;
    }

    if (pointers.size >= 2) {
      const entries = Array.from(pointers.entries());
      const [firstId, firstPrev] = entries[0];
      const [secondId, secondPrev] = entries[1];

      const isFirst = event.pointerId === firstId;
      const isSecond = event.pointerId === secondId;
      pointers.set(event.pointerId, nextPoint);

      if (!isFirst && !isSecond) return;

      const firstNext = isFirst ? nextPoint : firstPrev;
      const secondNext = isSecond ? nextPoint : secondPrev;

      const prevDist = getTouchDistance(firstPrev, secondPrev);
      const nextDist = getTouchDistance(firstNext, secondNext);
      if (prevDist <= 0 || nextDist <= 0) return;

      const prevMid = getTouchMidpoint(firstPrev, secondPrev);
      const nextMid = getTouchMidpoint(firstNext, secondNext);

      const geom = measureGeometry();
      const current = transformRef.current;
      const nextScale = clampScale(current.scale * (nextDist / prevDist));

      const shiftedPanX = current.x + (nextMid.x - prevMid.x);
      const shiftedPanY = current.y + (nextMid.y - prevMid.y);

      const result = zoomAtPoint({
        currentScale: current.scale,
        nextScale,
        panX: shiftedPanX,
        panY: shiftedPanY,
        pointerX: nextMid.x - (geom.viewportLeft || 0),
        pointerY: nextMid.y - (geom.viewportTop || 0),
        viewportWidth: geom.viewportWidth,
        viewportHeight: geom.viewportHeight,
        contentWidth: geom.contentWidth,
        contentHeight: geom.contentHeight,
      });

      updateTransform(result.scale, result.x, result.y);
    }
  };

  const handlePointerUpOrCancel = (event) => {
    activePointersRef.current.delete(event.pointerId);
    if (activePointersRef.current.size === 0) {
      setIsInteracting(false);
    }
  };

  const handleDoubleClick = (event) => {
    if (!resolvedSrc || hasLoadError) return;
    const current = transformRef.current;
    if (current.scale > MIN_ZOOM + 0.05) {
      resetZoom();
    } else {
      applyZoomDelta(2.5, event.clientX, event.clientY);
    }
  };

  const handleOpenExternalLink = () => {
    if (!photoLink) return;
    if (!isValidHttpsUrl(photoLink)) {
      setLinkNotice(t('lightbox.invalidLinkError'));
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setLinkNotice(t('lightbox.offlineLinkNotice'));
      return;
    }
    setLinkNotice('');
    window.open(photoLink.trim(), '_blank', 'noopener,noreferrer');
  };

  if (!isOpen) return null;

  const zoomPercent = Math.round(scale * 100);
  const canZoomOut = scale > MIN_ZOOM + 0.01;
  const canZoomIn = scale < MAX_ZOOM - 0.01;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || t('lightbox.title')}
      className="fixed inset-0 z-50 flex select-none flex-col bg-slate-950/95 text-white"
    >
      {/* Top Toolbar */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-slate-950/80 px-4 py-3 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2.5">
          <h2 className="truncate text-sm font-bold text-white sm:text-base">
            {title || t('lightbox.title')}
          </h2>
          {resolvedSrc && !hasLoadError && (
            <span className="shrink-0 rounded-lg border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-200">
              {zoomPercent}%
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {photoLink && (
            <button
              type="button"
              onClick={handleOpenExternalLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{t('lightbox.openExternalLink')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label={t('ui.close')}
            title={t('ui.close')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-200 transition hover:bg-white/20 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Inline Offline / Invalid Link Banner */}
      {linkNotice && (
        <div className="mx-auto mt-3 flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-medium text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-300" />
          <span>{linkNotice}</span>
        </div>
      )}

      {/* Interactive Zoom/Pan Canvas */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onDoubleClick={handleDoubleClick}
        className={`relative flex flex-1 touch-none items-center justify-center overflow-hidden p-4 ${
          scale > MIN_ZOOM
            ? isInteracting
              ? 'cursor-grabbing'
              : 'cursor-grab'
            : 'cursor-default'
        }`}
      >
        {resolvedSrc && !hasLoadError ? (
          <img
            ref={imgRef}
            src={resolvedSrc}
            alt={title || t('lightbox.title')}
            draggable={false}
            onLoad={handleImageLoad}
            onError={() => setHasLoadError(true)}
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
              transformOrigin: 'center center',
              transition: isInteracting ? 'none' : 'transform 140ms ease-out',
            }}
            className="max-h-full max-w-full rounded-lg object-contain shadow-2xl will-change-transform"
          />
        ) : (
          <div className="flex max-w-sm flex-col items-center rounded-2xl border border-white/15 bg-slate-900/90 p-6 text-center shadow-xl">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-slate-300">
              <ImageOff className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-white">
              {hasLoadError ? t('lightbox.loadError') : t('lightbox.noImageTitle')}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {photoLink ? t('lightbox.externalFallbackHint') : t('lightbox.noImageHint')}
            </p>
            {photoLink && (
              <button
                type="button"
                onClick={handleOpenExternalLink}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>{t('lightbox.openExternalLink')}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom Floating Zoom Controls */}
      {resolvedSrc && !hasLoadError && (
        <div className="flex flex-col items-center gap-1.5 pb-4 pt-1">
          <div className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-900/90 px-2.5 py-1.5 shadow-xl backdrop-blur-md">
            <button
              type="button"
              onClick={() => applyZoomDelta(transformRef.current.scale - ZOOM_STEP)}
              disabled={!canZoomOut}
              aria-label={t('lightbox.zoomOut')}
              title={t('lightbox.zoomOut')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-200 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ZoomOut className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={resetZoom}
              aria-label={t('lightbox.resetZoom')}
              title={t('lightbox.resetZoom')}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-bold tabular-nums text-white transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            >
              <RotateCcw className="h-3.5 w-3.5 text-emerald-400" />
              <span>{t('lightbox.resetZoomLabel')}</span>
            </button>

            <button
              type="button"
              onClick={() => applyZoomDelta(transformRef.current.scale + ZOOM_STEP)}
              disabled={!canZoomIn}
              aria-label={t('lightbox.zoomIn')}
              title={t('lightbox.zoomIn')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-200 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
          <p className="text-[11px] text-slate-400">{t('lightbox.zoomHint')}</p>
        </div>
      )}
    </div>
  );
}
