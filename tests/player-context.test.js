import { assert, test } from "vitest";
import { preparePlayerContext } from "../module/player/presentation.js";

const VIDEO_A = { id: "vA", youtubeId: "aaaaaaaaaaa", title: "Aria" };
const VIDEO_B = { id: "vB", youtubeId: "bbbbbbbbbbb", title: "ballad" };
const VIDEO_C = { id: "vC", youtubeId: "ccccccccccc", title: "Coda", playCount: 3 };

const STATE_PLAYING_A = {
  videoId: VIDEO_A.youtubeId,
  loop: false,
  playing: true,
  positionSeconds: 15,
  emittedAt: 0,
};

const STATE_IDLE = {
  videoId: null,
  loop: false,
  playing: false,
  positionSeconds: 0,
  emittedAt: 0,
};

test("GM context flags compactView=false and exposes library entries", () => {
  const ctx = preparePlayerContext({
    isGM: true,
    state: STATE_PLAYING_A,
    videos: [VIDEO_A, VIDEO_B],
    queue: [],
    localPauseOverride: false,
    sortKey: "recent",
  });
  assert.equal(ctx.isGM, true);
  assert.equal(ctx.compactView, false);
  assert.equal(ctx.hasVideos, true);
  assert.equal(ctx.videos.length, 2);
  const aEntry = ctx.videos.find((v) => v.id === "vA");
  const bEntry = ctx.videos.find((v) => v.id === "vB");
  assert.equal(aEntry.isActive, true);
  assert.equal(bEntry.isActive, false);
});

test("non-GM context flags compactView=true", () => {
  const ctx = preparePlayerContext({
    isGM: false,
    state: STATE_PLAYING_A,
    videos: [VIDEO_A],
    queue: [],
    localPauseOverride: false,
    sortKey: "recent",
  });
  assert.equal(ctx.compactView, true);
});

test("playPauseIcon is fa-pause when playing without override", () => {
  const ctx = preparePlayerContext({
    isGM: true,
    state: STATE_PLAYING_A,
    videos: [VIDEO_A],
    queue: [],
    localPauseOverride: false,
    sortKey: "recent",
  });
  assert.equal(ctx.playPauseIcon, "fa-pause");
  assert.equal(ctx.playPauseLabel, "Pause");
});

test("playPauseIcon is fa-play when localPauseOverride is set", () => {
  const ctx = preparePlayerContext({
    isGM: false,
    state: STATE_PLAYING_A,
    videos: [VIDEO_A],
    queue: [],
    localPauseOverride: true,
    sortKey: "recent",
  });
  assert.equal(ctx.playPauseIcon, "fa-play");
});

test("queue resolves library ids to titles in order with stable indices", () => {
  const ctx = preparePlayerContext({
    isGM: true,
    state: STATE_PLAYING_A,
    videos: [VIDEO_A, VIDEO_B, VIDEO_C],
    queue: ["vB", "vC"],
    localPauseOverride: false,
    sortKey: "recent",
  });
  assert.equal(ctx.hasQueue, true);
  assert.equal(ctx.hasNext, true);
  assert.deepEqual(ctx.queue, [
    { id: "vB", title: "ballad", index: 0 },
    { id: "vC", title: "Coda", index: 1 },
  ]);
});

test("queue drops ids that are no longer in the library", () => {
  const ctx = preparePlayerContext({
    isGM: true,
    state: STATE_PLAYING_A,
    videos: [VIDEO_A],
    queue: ["vGone", "vAlsoGone"],
    localPauseOverride: false,
    sortKey: "recent",
  });
  assert.equal(ctx.hasQueue, false);
  assert.equal(ctx.hasNext, false);
  assert.deepEqual(ctx.queue, []);
});

test("showOverrideBanner is true only for non-GM with localPauseOverride", () => {
  const gmCtx = preparePlayerContext({
    isGM: true,
    state: STATE_PLAYING_A,
    videos: [VIDEO_A],
    queue: [],
    localPauseOverride: true,
    sortKey: "recent",
  });
  assert.equal(gmCtx.showOverrideBanner, false);

  const playerCtx = preparePlayerContext({
    isGM: false,
    state: STATE_PLAYING_A,
    videos: [VIDEO_A],
    queue: [],
    localPauseOverride: true,
    sortKey: "recent",
  });
  assert.equal(playerCtx.showOverrideBanner, true);
});

test("idle state reports hasActiveVideo=false and empty library renders empty", () => {
  const ctx = preparePlayerContext({
    isGM: true,
    state: STATE_IDLE,
    videos: [],
    queue: [],
    localPauseOverride: false,
    sortKey: "recent",
  });
  assert.equal(ctx.hasActiveVideo, false);
  assert.equal(ctx.hasVideos, false);
  assert.equal(ctx.videos.length, 0);
});

test("hasAnything is true when there is an active video OR a queue", () => {
  const idleEmpty = preparePlayerContext({
    isGM: true,
    state: STATE_IDLE,
    videos: [],
    queue: [],
    localPauseOverride: false,
    sortKey: "recent",
  });
  assert.equal(idleEmpty.hasAnything, false);

  const idleWithQueue = preparePlayerContext({
    isGM: true,
    state: STATE_IDLE,
    videos: [VIDEO_A],
    queue: ["vA"],
    localPauseOverride: false,
    sortKey: "recent",
  });
  assert.equal(idleWithQueue.hasAnything, true);

  const playingEmptyQueue = preparePlayerContext({
    isGM: true,
    state: STATE_PLAYING_A,
    videos: [VIDEO_A],
    queue: [],
    localPauseOverride: false,
    sortKey: "recent",
  });
  assert.equal(playingEmptyQueue.hasAnything, true);
});

test("sortKey=recent reverses insertion order", () => {
  const ctx = preparePlayerContext({
    isGM: true,
    state: STATE_IDLE,
    videos: [VIDEO_A, VIDEO_B, VIDEO_C],
    queue: [],
    localPauseOverride: false,
    sortKey: "recent",
  });
  assert.deepEqual(
    ctx.videos.map((v) => v.id),
    ["vC", "vB", "vA"],
  );
  assert.equal(ctx.sortIsRecent, true);
  assert.equal(ctx.sortIsTitle, false);
});

test("sortKey=title sorts case-insensitively", () => {
  const ctx = preparePlayerContext({
    isGM: true,
    state: STATE_IDLE,
    videos: [VIDEO_A, VIDEO_B, VIDEO_C],
    queue: [],
    localPauseOverride: false,
    sortKey: "title",
  });
  assert.deepEqual(
    ctx.videos.map((v) => v.id),
    ["vA", "vB", "vC"],
  );
  assert.equal(ctx.sortIsTitle, true);
  assert.equal(ctx.sortIsRecent, false);
});

test("playCount flows through to library rows, defaulting to 0", () => {
  const ctx = preparePlayerContext({
    isGM: true,
    state: STATE_IDLE,
    videos: [VIDEO_A, VIDEO_C],
    queue: [],
    localPauseOverride: false,
    sortKey: "title",
  });
  const aEntry = ctx.videos.find((v) => v.id === "vA");
  const cEntry = ctx.videos.find((v) => v.id === "vC");
  assert.equal(aEntry.playCount, 0);
  assert.equal(cEntry.playCount, 3);
});
