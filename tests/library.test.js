import { assert, test } from "vitest";
import {
  addVideo,
  bumpPlayCount,
  findVideo,
  findVideoByYoutubeId,
  moveVideo,
  removeVideo,
  renameVideo,
} from "../module/library.js";

const VIDEO_A = { id: "vA", youtubeId: "aaaaaaaaaaa", title: "A" };
const VIDEO_B = { id: "vB", youtubeId: "bbbbbbbbbbb", title: "B" };
const VIDEO_C = { id: "vC", youtubeId: "ccccccccccc", title: "C" };

test("addVideo appends to the end and returns a new array", () => {
  const videos = [VIDEO_A];
  const next = addVideo(videos, VIDEO_B);
  assert.deepEqual(next, [VIDEO_A, VIDEO_B]);
  assert.notStrictEqual(next, videos);
});

test("renameVideo updates title without mutating", () => {
  const videos = [VIDEO_A, VIDEO_B];
  const next = renameVideo(videos, "vB", "Renamed");
  assert.equal(next[1].title, "Renamed");
  assert.equal(videos[1].title, "B");
});

test("renameVideo is a no-op when id is missing", () => {
  const videos = [VIDEO_A, VIDEO_B];
  const next = renameVideo(videos, "missing", "x");
  assert.deepEqual(next, videos);
});

test("removeVideo drops the matching entry", () => {
  const next = removeVideo([VIDEO_A, VIDEO_B, VIDEO_C], "vB");
  assert.deepEqual(next, [VIDEO_A, VIDEO_C]);
});

test("removeVideo is a no-op when id is missing", () => {
  const next = removeVideo([VIDEO_A], "missing");
  assert.deepEqual(next, [VIDEO_A]);
});

test("moveVideo shifts by delta", () => {
  const next = moveVideo([VIDEO_A, VIDEO_B, VIDEO_C], "vC", -1);
  assert.deepEqual(next, [VIDEO_A, VIDEO_C, VIDEO_B]);
});

test("moveVideo bounded at start and end", () => {
  assert.deepEqual(moveVideo([VIDEO_A, VIDEO_B], "vA", -1), [VIDEO_A, VIDEO_B]);
  assert.deepEqual(moveVideo([VIDEO_A, VIDEO_B], "vB", 1), [VIDEO_A, VIDEO_B]);
});

test("moveVideo returns the same array when id is missing", () => {
  const videos = [VIDEO_A];
  assert.deepEqual(moveVideo(videos, "missing", 1), videos);
});

test("findVideo returns the entry or null", () => {
  assert.deepEqual(findVideo([VIDEO_A, VIDEO_B], "vB"), VIDEO_B);
  assert.equal(findVideo([VIDEO_A], "missing"), null);
  assert.equal(findVideo([VIDEO_A], null), null);
});

test("findVideoByYoutubeId returns the entry or null", () => {
  assert.deepEqual(findVideoByYoutubeId([VIDEO_A, VIDEO_B], "bbbbbbbbbbb"), VIDEO_B);
  assert.equal(findVideoByYoutubeId([VIDEO_A], "missing"), null);
  assert.equal(findVideoByYoutubeId([VIDEO_A], null), null);
});

test("bumpPlayCount initializes missing field to 1", () => {
  const next = bumpPlayCount([VIDEO_A], "vA");
  assert.equal(next[0].playCount, 1);
});

test("bumpPlayCount increments an existing count without mutating", () => {
  const seeded = [{ ...VIDEO_A, playCount: 3 }, VIDEO_B];
  const next = bumpPlayCount(seeded, "vA");
  assert.equal(next[0].playCount, 4);
  assert.equal(seeded[0].playCount, 3);
  assert.notStrictEqual(next, seeded);
});

test("bumpPlayCount is a no-op when the id is missing", () => {
  const next = bumpPlayCount([VIDEO_A], "missing");
  assert.deepEqual(next, [VIDEO_A]);
});
