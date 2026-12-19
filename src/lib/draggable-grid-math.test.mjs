import test from "node:test";
import assert from "node:assert/strict";
import {
  applyRubberBand,
  applyRubberBand2D,
  clampOffset,
  clampPoint2D,
  computeDragTilt,
  computePanBounds,
  didDragExceedThreshold,
  stepMomentum,
  stepMomentum2D
} from "./draggable-grid-math.js";

test("clampOffset bounds offsets and handles inverted limits safely", () => {
  assert.equal(clampOffset(-120, -100, 0), -100);
  assert.equal(clampOffset(40, -100, 0), 0);
  assert.equal(clampOffset(-45, -100, 0), -45);
  assert.equal(clampOffset(-20, 10, -10), 0);
  assert.equal(clampOffset(Number.NaN, -100, 0), 0);
});

test("applyRubberBand adds resistance strictly past bounds", () => {
  assert.equal(applyRubberBand(-50, -100, 0, 0.25), -50);
  assert.equal(applyRubberBand(20, -100, 0, 0.25), 5);
  assert.equal(applyRubberBand(-120, -100, 0, 0.25), -105);
});

test("stepMomentum glides, decays velocity, bounces back, and settles", () => {
  const moving = stepMomentum({ offset: -10, velocity: -20, min: -200, max: 0 });
  assert.equal(moving.settled, false);
  assert.equal(moving.offset < -10, true);
  assert.equal(Math.abs(moving.velocity) < 20, true);

  let state = { offset: 25, velocity: 4, settled: false };
  for (let i = 0; i < 60 && !state.settled; i += 1) {
    state = stepMomentum({ offset: state.offset, velocity: state.velocity, min: -200, max: 0 });
  }
  assert.equal(state.settled, true);
  assert.equal(state.offset, 0);
  assert.equal(state.velocity, 0);
});

test("didDragExceedThreshold separates taps from drags", () => {
  assert.equal(didDragExceedThreshold(2, 3), false);
  assert.equal(didDragExceedThreshold(6, 6), true);
  assert.equal(didDragExceedThreshold(12, 0), true);
});

test("computePanBounds calculates overflow and centered rest point", () => {
  const wide = computePanBounds({ contentSize: 1600, viewportSize: 1000, pad: 40 });
  assert.equal(wide.min, -680);
  assert.equal(wide.max, 0);
  assert.equal(wide.center, -340);

  const fits = computePanBounds({ contentSize: 600, viewportSize: 1000, pad: 0 });
  assert.equal(fits.min, 0);
  assert.equal(fits.center, 0);
  assert.equal(fits.overflow, 0);
});

test("2D clamp, rubber-band, and momentum settle independently on both axes", () => {
  const bounds = { minX: -400, maxX: 0, minY: -200, maxY: 0 };
  assert.deepEqual(clampPoint2D({ x: 30, y: -250 }, bounds), { x: 0, y: -200 });
  assert.deepEqual(applyRubberBand2D({ x: 40, y: -240 }, bounds, 0.25), { x: 10, y: -210 });

  let state = { x: 30, y: -240, vx: 6, vy: -8, settled: false };
  for (let i = 0; i < 80 && !state.settled; i += 1) {
    state = stepMomentum2D({
      x: state.x,
      y: state.y,
      vx: state.vx,
      vy: state.vy,
      bounds
    });
  }
  assert.equal(state.settled, true);
  assert.equal(state.x, 0);
  assert.equal(state.y, -200);
});

test("computeDragTilt stays bounded for extreme drag velocities", () => {
  const tilt = computeDragTilt(200, -200, 2.5);
  assert.equal(tilt.skewX, -2.5);
  assert.equal(tilt.rotateX, -2.5);
  assert.deepEqual(computeDragTilt(0, 0, 2.5), { skewX: 0, rotateX: 0 });
});
