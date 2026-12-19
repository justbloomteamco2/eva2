export const DRAG_CLICK_THRESHOLD = 8;

export function clampOffset(value, min, max) {
  if (!Number.isFinite(value)) return 0;
  if (min > max) return 0;
  return Math.min(max, Math.max(min, value));
}

export function applyRubberBand(value, min, max, resistance = 0.28) {
  if (!Number.isFinite(value)) return 0;
  if (value < min) return min + (value - min) * resistance;
  if (value > max) return max + (value - max) * resistance;
  return value;
}

export function stepMomentum({ offset, velocity, min, max, friction = 0.92, bounce = 0.18 }) {
  let nextVelocity = Number.isFinite(velocity) ? velocity * friction : 0;
  let nextOffset = (Number.isFinite(offset) ? offset : 0) + nextVelocity;

  if (nextOffset < min) {
    nextOffset += (min - nextOffset) * bounce;
    nextVelocity *= 0.45;
  } else if (nextOffset > max) {
    nextOffset += (max - nextOffset) * bounce;
    nextVelocity *= 0.45;
  }

  const settledPosition = nextOffset >= min - 0.3 && nextOffset <= max + 0.3;
  const settled = settledPosition && Math.abs(nextVelocity) < 0.08;

  if (settled) {
    return {
      offset: clampOffset(nextOffset, min, max),
      velocity: 0,
      settled: true
    };
  }

  return {
    offset: nextOffset,
    velocity: nextVelocity,
    settled: false
  };
}

export function didDragExceedThreshold(dx, dy, threshold = DRAG_CLICK_THRESHOLD) {
  return Math.hypot(Number(dx) || 0, Number(dy) || 0) > threshold;
}

export function computePanBounds({ contentSize, viewportSize, pad = 0 }) {
  const safeContent = Math.max(0, Number(contentSize) || 0);
  const safeViewport = Math.max(0, Number(viewportSize) || 0);
  const safePad = Math.max(0, Number(pad) || 0);
  const overflow = Math.max(0, safeContent + safePad * 2 - safeViewport);
  const min = overflow === 0 ? 0 : -overflow;
  const max = 0;
  const center = min === 0 ? 0 : min / 2;
  return { min, max, center, overflow };
}

export function clampPoint2D(point, bounds) {
  return {
    x: clampOffset(point?.x ?? 0, bounds?.minX ?? 0, bounds?.maxX ?? 0),
    y: clampOffset(point?.y ?? 0, bounds?.minY ?? 0, bounds?.maxY ?? 0)
  };
}

export function applyRubberBand2D(point, bounds, resistance = 0.28) {
  return {
    x: applyRubberBand(point?.x ?? 0, bounds?.minX ?? 0, bounds?.maxX ?? 0, resistance),
    y: applyRubberBand(point?.y ?? 0, bounds?.minY ?? 0, bounds?.maxY ?? 0, resistance)
  };
}

export function stepMomentum2D({ x, y, vx, vy, bounds, friction = 0.92, bounce = 0.18 }) {
  const stepX = stepMomentum({
    offset: x,
    velocity: vx,
    min: bounds?.minX ?? 0,
    max: bounds?.maxX ?? 0,
    friction,
    bounce
  });
  const stepY = stepMomentum({
    offset: y,
    velocity: vy,
    min: bounds?.minY ?? 0,
    max: bounds?.maxY ?? 0,
    friction,
    bounce
  });

  return {
    x: stepX.offset,
    y: stepY.offset,
    vx: stepX.velocity,
    vy: stepY.velocity,
    settled: stepX.settled && stepY.settled
  };
}

export function computeDragTilt(vx, vy, maxDeg = 2.4) {
  const limit = Math.max(0, Number(maxDeg) || 0);
  const safeVx = Number.isFinite(vx) ? vx : 0;
  const safeVy = Number.isFinite(vy) ? vy : 0;
  const skewX = Math.max(-limit, Math.min(limit, -safeVx * 0.085)) || 0;
  const rotateX = Math.max(-limit, Math.min(limit, safeVy * 0.075)) || 0;
  return { skewX, rotateX };
}
