import { LIBRARY_SORT_TITLE } from "../settings.js";

/**
 * @typedef {import("../settings.js").SyncState} SyncState
 * @typedef {import("../library.js").Video} Video
 */

const COMPACT_WIDTH = 360;
const COMPACT_HEIGHT = 220;
const COMPACT_MARGIN = 15;
const COMPACT_HOTBAR_SAFE = 80;

/** @param {{ isGM: boolean, innerHeight: number }} env */
export function openOptionsForCurrentUser({ isGM, innerHeight }) {
  if (isGM) {
    return {};
  }
  return {
    position: {
      width: COMPACT_WIDTH,
      height: COMPACT_HEIGHT,
      left: COMPACT_MARGIN,
      top: Math.max(50, innerHeight - COMPACT_HEIGHT - COMPACT_HOTBAR_SAFE),
    },
  };
}

/** @param {{ isGM: boolean }} env */
export function playerVarsForCurrentUser({ isGM }) {
  if (isGM) {
    return {
      playsinline: 1,
      rel: 0,
      modestbranding: 1,
    };
  }
  return {
    playsinline: 1,
    rel: 0,
    modestbranding: 1,
    controls: 0,
    disablekb: 1,
    fs: 0,
    iv_load_policy: 3,
  };
}

/**
 * @param {Video[]} videos
 * @param {string} sortKey
 * @returns {Video[]}
 */
function sortLibrary(videos, sortKey) {
  if (sortKey === LIBRARY_SORT_TITLE) {
    return [...videos].sort((a, b) =>
      String(a.title ?? "").localeCompare(String(b.title ?? ""), undefined, {
        sensitivity: "base",
      }),
    );
  }
  return [...videos].reverse();
}

/**
 * Build the Handlebars context for both embed and controls.
 *
 * @param {{
 *   isGM: boolean,
 *   state: SyncState,
 *   videos: Video[],
 *   queue: string[],
 *   localPauseOverride: boolean,
 *   sortKey: string,
 * }} args
 */
export function preparePlayerContext({ isGM, state, videos, queue, localPauseOverride, sortKey }) {
  const videosById = new Map(videos.map((v) => [v.id, v]));
  const queueEntries = queue
    .map((id, index) => {
      const v = videosById.get(id);
      return v ? { id: v.id, title: v.title, index } : null;
    })
    .filter((entry) => entry !== null);

  const isLocallyPlaying = state.playing && !localPauseOverride;
  const activeYoutubeId = state.videoId;

  const libraryEntries = sortLibrary(videos, sortKey).map((v) => ({
    id: v.id,
    youtubeId: v.youtubeId,
    title: v.title,
    playCount: v.playCount ?? 0,
    isActive: !!activeYoutubeId && v.youtubeId === activeYoutubeId,
  }));

  const hasActiveVideo = !!state.videoId;
  const hasQueue = queueEntries.length > 0;

  return {
    isGM,
    compactView: !isGM,
    loop: !!state.loop,
    playing: !!state.playing,
    playPauseIcon: isLocallyPlaying ? "fa-pause" : "fa-play",
    playPauseLabel: isLocallyPlaying ? "Pause" : "Play",
    hasActiveVideo,
    hasNext: hasQueue,
    hasAnything: hasActiveVideo || hasQueue,
    showOverrideBanner: !isGM && localPauseOverride,
    videos: libraryEntries,
    hasVideos: libraryEntries.length > 0,
    queue: queueEntries,
    hasQueue,
    sortKey,
    sortIsRecent: sortKey !== LIBRARY_SORT_TITLE,
    sortIsTitle: sortKey === LIBRARY_SORT_TITLE,
  };
}
