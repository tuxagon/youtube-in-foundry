import { afterEach, assert, beforeEach, test, vi } from "vitest";
import { createHeartbeat } from "../module/player/heartbeat.js";

beforeEach(() => {
  vi.useFakeTimers();
  globalThis.window = globalThis;
});

afterEach(() => {
  vi.useRealTimers();
  delete globalThis.window;
});

test("start fires tick once per intervalMs", () => {
  let count = 0;
  const hb = createHeartbeat({ intervalMs: 1000, tick: () => count++ });
  hb.start();

  vi.advanceTimersByTime(2500);
  assert.equal(count, 2);

  hb.stop();
});

test("stop halts the timer", () => {
  let count = 0;
  const hb = createHeartbeat({ intervalMs: 100, tick: () => count++ });
  hb.start();

  vi.advanceTimersByTime(300);
  assert.equal(count, 3);

  hb.stop();
  vi.advanceTimersByTime(1000);
  assert.equal(count, 3);
});

test("start is idempotent", () => {
  let count = 0;
  const hb = createHeartbeat({ intervalMs: 100, tick: () => count++ });
  hb.start();
  hb.start();
  hb.start();

  vi.advanceTimersByTime(500);
  assert.equal(count, 5);

  hb.stop();
});

test("sync(true) starts and sync(false) stops", () => {
  let count = 0;
  const hb = createHeartbeat({ intervalMs: 100, tick: () => count++ });

  hb.sync(true);
  vi.advanceTimersByTime(250);
  assert.equal(count, 2);

  hb.sync(false);
  vi.advanceTimersByTime(500);
  assert.equal(count, 2);

  hb.sync(true);
  vi.advanceTimersByTime(150);
  assert.equal(count, 3);

  hb.stop();
});
