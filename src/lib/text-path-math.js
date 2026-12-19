export function wrapOffset(offset, period) {
  const safePeriod = Number(period);
  if (!Number.isFinite(safePeriod) || safePeriod <= 0) return 0;
  const safeOffset = Number.isFinite(offset) ? offset : 0;
  const wrapped = safeOffset % safePeriod;
  return wrapped > 0 ? wrapped - safePeriod : wrapped;
}

export function clampScrollBoost(boost, maxBoost = 420) {
  const safeMax = Math.max(0, Number(maxBoost) || 0);
  const safeBoost = Number.isFinite(boost) ? boost : 0;
  return Math.max(-safeMax, Math.min(safeMax, safeBoost));
}

export function advanceFlow({
  offset,
  period,
  dtSeconds,
  baseSpeed = 36,
  scrollBoost = 0,
  hoverFactor = 1,
  boostDecay = 0.9
}) {
  const safeDt = Math.max(0, Math.min(0.05, Number(dtSeconds) || 0));
  const safeHover = Math.max(0.08, Math.min(1, Number(hoverFactor) || 1));
  const safeBoost = Number.isFinite(scrollBoost) ? scrollBoost : 0;
  const velocity = (baseSpeed + safeBoost) * safeHover;
  const nextOffset = wrapOffset((Number(offset) || 0) - velocity * safeDt, period);
  const decayedBoost = Math.abs(safeBoost * boostDecay) < 0.5 ? 0 : safeBoost * boostDecay;

  return {
    offset: nextOffset,
    scrollBoost: decayedBoost
  };
}
