import { assert, test } from "vitest";
import {
  DRIFT_TOLERANCE_SECONDS,
  decideAction,
  predictGmTime,
  YT_PLAYER_STATE,
} from "../module/sync-controller.js";

const NOW = 1_700_000_000_000;

function remote(overrides = {}) {
  return {
    videoId: "dQw4w9WgXcQ",
    playlistId: "p1",
    videoIndex: 0,
    loop: false,
    playing: true,
    positionSeconds: 10,
    emittedAt: NOW,
    ...overrides,
  };
}

function local(overrides = {}) {
  return {
    currentVideoId: "dQw4w9WgXcQ",
    currentPlayerState: YT_PLAYER_STATE.PLAYING,
    currentTimeSeconds: 10,
    ...overrides,
  };
}

test("predictGmTime returns positionSeconds when paused", () => {
  const state = remote({ playing: false, positionSeconds: 42, emittedAt: NOW - 5000 });
  assert.equal(predictGmTime(state, NOW), 42);
});

test("predictGmTime extrapolates while playing", () => {
  const state = remote({ playing: true, positionSeconds: 10, emittedAt: NOW - 5000 });
  assert.equal(predictGmTime(state, NOW), 15);
});

test("noop when nothing is loaded remotely or locally", () => {
  const action = decideAction(local({ currentVideoId: null }), remote({ videoId: null }), NOW);
  assert.deepEqual(action, { kind: "noop" });
});

test("stop when remote clears but local still has a video", () => {
  const action = decideAction(local(), remote({ videoId: null }), NOW);
  assert.deepEqual(action, { kind: "stop" });
});

test("load when remote video differs from local", () => {
  const action = decideAction(
    local({ currentVideoId: "other000000" }),
    remote({ positionSeconds: 30, emittedAt: NOW, playing: true }),
    NOW,
  );
  assert.equal(action.kind, "load");
  assert.equal(action.videoId, "dQw4w9WgXcQ");
  assert.equal(action.autoplay, true);
  assert.equal(action.startSeconds, 30);
});

test("seekAndPlay when remote says playing but local is paused/stopped", () => {
  const action = decideAction(
    local({ currentPlayerState: YT_PLAYER_STATE.PAUSED, currentTimeSeconds: 0 }),
    remote({ positionSeconds: 12, emittedAt: NOW }),
    NOW,
  );
  assert.equal(action.kind, "seekAndPlay");
  assert.equal(action.seconds, 12);
});

test("seek when drift exceeds tolerance during playback", () => {
  const action = decideAction(
    local({ currentTimeSeconds: 10 }),
    remote({ positionSeconds: 10 + DRIFT_TOLERANCE_SECONDS + 1, emittedAt: NOW }),
    NOW,
  );
  assert.equal(action.kind, "seek");
});

test("noop when local playback is within drift tolerance", () => {
  const action = decideAction(
    local({ currentTimeSeconds: 10 }),
    remote({ positionSeconds: 10 + DRIFT_TOLERANCE_SECONDS - 0.1, emittedAt: NOW }),
    NOW,
  );
  assert.deepEqual(action, { kind: "noop" });
});

test("pause when remote says paused but local is still playing", () => {
  const action = decideAction(
    local({ currentPlayerState: YT_PLAYER_STATE.PLAYING, currentTimeSeconds: 20 }),
    remote({ playing: false, positionSeconds: 18, emittedAt: NOW }),
    NOW,
  );
  assert.equal(action.kind, "pause");
  assert.equal(action.seconds, 18);
});

test("seek when paused and drifted from remote position", () => {
  const action = decideAction(
    local({ currentPlayerState: YT_PLAYER_STATE.PAUSED, currentTimeSeconds: 100 }),
    remote({ playing: false, positionSeconds: 18, emittedAt: NOW }),
    NOW,
  );
  assert.equal(action.kind, "seek");
  assert.equal(action.seconds, 18);
});
