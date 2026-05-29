/**
 * Pure-ish helpers for deciding what a follower should do given a remote state
 * snapshot and the local YT.Player's observed state. Kept free of YT/Foundry
 * imports so the math is easy to reason about.
 *
 * @typedef {import("./settings.js").SyncState} SyncState
 */

export const DRIFT_TOLERANCE_SECONDS = 2;

/** Matches YT.PlayerState. Kept local to avoid coupling to the YT global. */
export const YT_PLAYER_STATE = Object.freeze({
  UNSTARTED: -1,
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
});

/**
 * Predicted GM playback position right now, given a state snapshot's
 * positionSeconds + emittedAt and the playing flag.
 *
 * @param {SyncState} state
 * @param {number} nowMs
 * @returns {number} seconds
 */
export function predictGmTime(state, nowMs) {
  if (!state.playing) {
    return state.positionSeconds;
  }
  const elapsed = Math.max(0, (nowMs - state.emittedAt) / 1000);
  return state.positionSeconds + elapsed;
}

/**
 * @typedef {{
 *   currentVideoId: string | null,
 *   currentPlayerState: number | null,
 *   currentTimeSeconds: number,
 * }} LocalPlayerView
 *
 * @typedef {(
 *   | { kind: "noop" }
 *   | { kind: "stop" }
 *   | { kind: "load", videoId: string, startSeconds: number, autoplay: boolean }
 *   | { kind: "seekAndPlay", seconds: number }
 *   | { kind: "seek", seconds: number }
 *   | { kind: "pause", seconds: number }
 * )} SyncAction
 */

/**
 * @param {LocalPlayerView} local
 * @param {SyncState} remote
 * @param {number} nowMs
 * @returns {SyncAction}
 */
export function decideAction(local, remote, nowMs) {
  if (!remote.videoId) {
    return local.currentVideoId ? { kind: "stop" } : { kind: "noop" };
  }

  if (local.currentVideoId !== remote.videoId) {
    const startSeconds = Math.max(0, predictGmTime(remote, nowMs));
    return {
      kind: "load",
      videoId: remote.videoId,
      startSeconds,
      autoplay: remote.playing,
    };
  }

  const predicted = Math.max(0, predictGmTime(remote, nowMs));
  const isPlaying = local.currentPlayerState === YT_PLAYER_STATE.PLAYING;
  const isPaused = local.currentPlayerState === YT_PLAYER_STATE.PAUSED;

  if (remote.playing) {
    if (!isPlaying) {
      return { kind: "seekAndPlay", seconds: predicted };
    }
    const drift = Math.abs(predicted - local.currentTimeSeconds);
    if (drift > DRIFT_TOLERANCE_SECONDS) {
      return { kind: "seek", seconds: predicted };
    }
    return { kind: "noop" };
  }

  if (!isPaused) {
    return { kind: "pause", seconds: Math.max(0, remote.positionSeconds) };
  }
  const staticDrift = Math.abs(remote.positionSeconds - local.currentTimeSeconds);
  if (staticDrift > DRIFT_TOLERANCE_SECONDS) {
    return { kind: "seek", seconds: Math.max(0, remote.positionSeconds) };
  }
  return { kind: "noop" };
}
