import { MODULE_ID } from "./utils.js";

export const SETTING_VIDEOS = "youtube-videos";
export const SETTING_QUEUE = "youtube-queue";
export const SETTING_CURRENT_STATE = "youtube-current-state";
export const SETTING_VOLUME = "youtube-volume";
export const SETTING_LIBRARY_SORT = "youtube-library-sort";

export const LIBRARY_SORT_RECENT = "recent";
export const LIBRARY_SORT_TITLE = "title";

/**
 * @typedef {import("./library.js").Video} Video
 */

/**
 * @typedef {{
 *   videoId: string | null,
 *   loop: boolean,
 *   playing: boolean,
 *   positionSeconds: number,
 *   emittedAt: number
 * }} SyncState
 */

export const DEFAULT_STATE = Object.freeze({
  videoId: null,
  loop: false,
  playing: false,
  positionSeconds: 0,
  emittedAt: 0,
});

export function registerSettings() {
  game.settings.register(MODULE_ID, SETTING_VIDEOS, {
    scope: "world",
    config: false,
    type: Array,
    default: [],
  });

  game.settings.register(MODULE_ID, SETTING_QUEUE, {
    scope: "world",
    config: false,
    type: Array,
    default: [],
  });

  game.settings.register(MODULE_ID, SETTING_CURRENT_STATE, {
    scope: "world",
    config: false,
    type: Object,
    default: { ...DEFAULT_STATE },
  });

  game.settings.register(MODULE_ID, SETTING_VOLUME, {
    scope: "client",
    config: false,
    type: Number,
    default: 25,
    range: { min: 0, max: 100, step: 1 },
  });

  game.settings.register(MODULE_ID, SETTING_LIBRARY_SORT, {
    scope: "client",
    config: false,
    type: String,
    default: LIBRARY_SORT_RECENT,
  });
}

/** @returns {Video[]} */
export function getVideos() {
  return game.settings.get(MODULE_ID, SETTING_VIDEOS) ?? [];
}

/** @param {Video[]} videos */
export async function setVideos(videos) {
  await game.settings.set(MODULE_ID, SETTING_VIDEOS, videos);
}

/** @returns {string[]} */
export function getQueue() {
  return game.settings.get(MODULE_ID, SETTING_QUEUE) ?? [];
}

/** @param {string[]} queue */
export async function setQueue(queue) {
  await game.settings.set(MODULE_ID, SETTING_QUEUE, queue);
}

/** @returns {SyncState} */
export function getCurrentState() {
  return game.settings.get(MODULE_ID, SETTING_CURRENT_STATE) ?? { ...DEFAULT_STATE };
}

/** @param {SyncState} state */
export async function setCurrentState(state) {
  await game.settings.set(MODULE_ID, SETTING_CURRENT_STATE, state);
}

/** @returns {number} 0-100 */
export function getVolume() {
  return game.settings.get(MODULE_ID, SETTING_VOLUME) ?? 25;
}

/** @param {number} volume 0-100 */
export async function setVolume(volume) {
  const clamped = Math.max(0, Math.min(100, Math.round(volume)));
  await game.settings.set(MODULE_ID, SETTING_VOLUME, clamped);
}

/** @returns {string} */
export function getLibrarySort() {
  const value = game.settings.get(MODULE_ID, SETTING_LIBRARY_SORT);
  return value === LIBRARY_SORT_TITLE ? LIBRARY_SORT_TITLE : LIBRARY_SORT_RECENT;
}

/** @param {string} sort */
export async function setLibrarySort(sort) {
  const normalized = sort === LIBRARY_SORT_TITLE ? LIBRARY_SORT_TITLE : LIBRARY_SORT_RECENT;
  await game.settings.set(MODULE_ID, SETTING_LIBRARY_SORT, normalized);
}
