import { assert, test } from "vitest";
import {
  openOptionsForCurrentUser,
  playerVarsForCurrentUser,
} from "../module/player/presentation.js";

test("openOptionsForCurrentUser returns {} for GM", () => {
  assert.deepEqual(openOptionsForCurrentUser({ isGM: true, innerHeight: 800 }), {});
});

test("openOptionsForCurrentUser returns a positioned object for non-GM", () => {
  const opts = openOptionsForCurrentUser({ isGM: false, innerHeight: 800 });
  assert.equal(opts.position.width, 360);
  assert.equal(opts.position.height, 220);
  assert.equal(opts.position.left, 15);
  assert.equal(opts.position.top, 500);
});

test("openOptionsForCurrentUser top clamps to 50 when viewport is short", () => {
  const opts = openOptionsForCurrentUser({ isGM: false, innerHeight: 100 });
  assert.equal(opts.position.top, 50);
});

test("playerVarsForCurrentUser returns full vars for GM", () => {
  const vars = playerVarsForCurrentUser({ isGM: true });
  assert.equal(vars.playsinline, 1);
  assert.equal(vars.rel, 0);
  assert.equal(vars.modestbranding, 1);
  assert.equal(vars.controls, undefined);
  assert.equal(vars.disablekb, undefined);
  assert.equal(vars.fs, undefined);
});

test("playerVarsForCurrentUser returns stripped vars for non-GM", () => {
  const vars = playerVarsForCurrentUser({ isGM: false });
  assert.equal(vars.playsinline, 1);
  assert.equal(vars.rel, 0);
  assert.equal(vars.modestbranding, 1);
  assert.equal(vars.controls, 0);
  assert.equal(vars.disablekb, 1);
  assert.equal(vars.fs, 0);
  assert.equal(vars.iv_load_policy, 3);
});
