import { findIndex, map, propEq, reject } from "rambda";

/**
 * @typedef {{ id: string, youtubeId: string, title: string, playCount?: number }} Video
 */

const byId = (id) => propEq(id, "id");

/** @param {Video[]} videos @param {Video} video */
export function addVideo(videos, video) {
  return [...videos, video];
}

/** @param {Video[]} videos @param {string} id @param {string} title */
export function renameVideo(videos, id, title) {
  return map((v) => (v.id === id ? { ...v, title } : v))(videos);
}

/** @param {Video[]} videos @param {string} id */
export function removeVideo(videos, id) {
  return reject(byId(id))(videos);
}

/** @param {Video[]} videos @param {string} id @param {number} delta */
export function moveVideo(videos, id, delta) {
  const idx = findIndex(byId(id))(videos);
  const target = idx + delta;
  if (idx < 0 || target < 0 || target >= videos.length) {
    return videos;
  }
  const next = [...videos];
  [next[idx], next[target]] = [next[target], next[idx]];
  return next;
}

/** @param {Video[]} videos @param {string | null | undefined} id @returns {Video | null} */
export function findVideo(videos, id) {
  if (!id) return null;
  return videos.find((v) => v.id === id) ?? null;
}

/** @param {Video[]} videos @param {string | null | undefined} youtubeId @returns {Video | null} */
export function findVideoByYoutubeId(videos, youtubeId) {
  if (!youtubeId) return null;
  return videos.find((v) => v.youtubeId === youtubeId) ?? null;
}

/** @param {Video[]} videos @param {string} id */
export function bumpPlayCount(videos, id) {
  return map((v) => (v.id === id ? { ...v, playCount: (v.playCount ?? 0) + 1 } : v))(videos);
}
