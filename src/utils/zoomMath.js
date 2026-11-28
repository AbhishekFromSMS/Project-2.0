export const MIN_ZOOM = 1;
export const MAX_ZOOM = 5;
export const ZOOM_STEP = 0.5;

export function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  if (min > max) return min;
  return Math.min(Math.max(value, min), max);
}

export function clampScale(scale, min = MIN_ZOOM, max = MAX_ZOOM) {
  return clamp(scale, min, max);
}

function readX(point) {
  return point?.clientX ?? point?.x ?? 0;
}

function readY(point) {
  return point?.clientY ?? point?.y ?? 0;
}

export function getTouchDistance(pointA, pointB) {
  const dx = readX(pointB) - readX(pointA);
  const dy = readY(pointB) - readY(pointA);
  return Math.hypot(dx, dy);
}

export function getTouchMidpoint(pointA, pointB) {
  return {
    x: (readX(pointA) + readX(pointB)) / 2,
    y: (readY(pointA) + readY(pointB)) / 2,
  };
}

export function getMaxPan({
  scale = 1,
  viewportWidth = 0,
  viewportHeight = 0,
  contentWidth = 0,
  contentHeight = 0,
}) {
  const safeScale = clampScale(scale);
  const scaledWidth = Math.max(0, contentWidth) * safeScale;
  const scaledHeight = Math.max(0, contentHeight) * safeScale;

  return {
    maxX: Math.max(0, (scaledWidth - Math.max(0, viewportWidth)) / 2),
    maxY: Math.max(0, (scaledHeight - Math.max(0, viewportHeight)) / 2),
  };
}

export function clampPan({
  x = 0,
  y = 0,
  scale = 1,
  viewportWidth = 0,
  viewportHeight = 0,
  contentWidth = 0,
  contentHeight = 0,
}) {
  const { maxX, maxY } = getMaxPan({
    scale,
    viewportWidth,
    viewportHeight,
    contentWidth,
    contentHeight,
  });

  return {
    x: clamp(x, -maxX, maxX),
    y: clamp(y, -maxY, maxY),
  };
}

export function zoomAtPoint({
  currentScale = 1,
  nextScale = 1,
  panX = 0,
  panY = 0,
  pointerX = 0,
  pointerY = 0,
  viewportWidth = 0,
  viewportHeight = 0,
  contentWidth = 0,
  contentHeight = 0,
}) {
  const safeCurrent = clampScale(currentScale);
  const clampedNext = clampScale(nextScale);

  if (clampedNext <= MIN_ZOOM || viewportWidth <= 0 || viewportHeight <= 0) {
    return {
      scale: clampedNext,
      x: 0,
      y: 0,
    };
  }

  const dx = pointerX - viewportWidth / 2;
  const dy = pointerY - viewportHeight / 2;

  const contentOffsetX = (dx - panX) / safeCurrent;
  const contentOffsetY = (dy - panY) / safeCurrent;

  const rawX = dx - contentOffsetX * clampedNext;
  const rawY = dy - contentOffsetY * clampedNext;

  const clamped = clampPan({
    x: rawX,
    y: rawY,
    scale: clampedNext,
    viewportWidth,
    viewportHeight,
    contentWidth,
    contentHeight,
  });

  return {
    scale: clampedNext,
    x: clamped.x,
    y: clamped.y,
  };
}
