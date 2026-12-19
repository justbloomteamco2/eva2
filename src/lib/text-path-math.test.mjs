import test from "node:test";
import assert from "node:assert/strict";
import { advanceFlow, clampScrollBoost, wrapOffset } from "./text-path-math.js";

test("wrapOffset wraps cleanly into (-period, 0]", () => {
  assert.equal(wrapOffset(0, 500), 0);
  assert.equal(wrapOffset(-520, 500), -20);
  assert.equal(wrapOffset(120, 500), -380);
  assert.equal(wrapOffset(-100, 0), 0);
});

test("clampScrollBoost bounds extreme scroll velocity spikes", () => {
  assert.equal(clampScrollBoost(900, 300), 300);
  assert.equal(clampScrollBoost(-900, 300), -300);
  assert.equal(clampScrollBoost(45, 300), 45);
});

test("advanceFlow moves continuously, decays boost, and slows on hover", () => {
  const normal = advanceFlow({ offset: 0, period: 1000, dtSeconds: 0.016, baseSpeed: 50, scrollBoost: 100, hoverFactor: 1 });
  const hovered = advanceFlow({ offset: 0, period: 1000, dtSeconds: 0.016, baseSpeed: 50, scrollBoost: 100, hoverFactor: 0.25 });

  assert.equal(normal.offset < hovered.offset, true);
  assert.equal(normal.scrollBoost < 100, true);
  assert.equal(normal.offset > -1000 && normal.offset <= 0, true);
});
