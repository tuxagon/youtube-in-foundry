import { getVolume, setVolume } from "../settings.js";
import { decideAction, YT_PLAYER_STATE } from "../sync-controller.js";
import { error, warn } from "../utils.js";
import { loadYoutubeIframeApi } from "./iframe-api.js";

const APPLYING_GUARD_MS = 500;

/**
 * @typedef {Object} ControllerHooks
 * @property {(override: boolean) => void} [onLocalOverrideChange]
 * @property {() => void} [onUserResumeAfterOverride]
 * @property {(playing: boolean) => void | Promise<void>} [onAuthoritativePauseToggle]
 * @property {() => void | Promise<void>} [onEnded]
 *
 * @typedef {Object} ControllerOptions
 * @property {boolean} isGM
 * @property {object} playerVars
 * @property {ControllerHooks} hooks
 */

/**
 * Owns the YouTube IFrame player runtime: the player instance, the local-pause
 * override, and the applying-remote-state guard. Reports playback events
 * through `hooks`; otherwise it knows nothing about settings, sockets, or
 * coordination.
 *
 * @param {ControllerOptions} opts
 */
export function createPlayerController({ isGM, playerVars, hooks }) {
  /** @type {any | null} */
  let ytPlayer = null;
  let applyingRemoteState = false;
  /** @type {number | null} */
  let applyingGuardTimer = null;
  let localPauseOverride = false;

  function guardApplying() {
    applyingRemoteState = true;
    if (applyingGuardTimer !== null) {
      window.clearTimeout(applyingGuardTimer);
    }
    applyingGuardTimer = window.setTimeout(() => {
      applyingRemoteState = false;
      applyingGuardTimer = null;
    }, APPLYING_GUARD_MS);
  }

  function onYtReady(event) {
    try {
      event.target.setVolume(getVolume());
    } catch (e) {
      warn("Could not apply stored volume:", e);
    }
  }

  function onYtStateChange(event) {
    const ytState = event?.data;

    if (ytState === YT_PLAYER_STATE.ENDED) {
      hooks.onEnded?.();
      return;
    }
    if (applyingRemoteState) {
      return;
    }

    if (isGM) {
      if (ytState === YT_PLAYER_STATE.PAUSED) {
        hooks.onAuthoritativePauseToggle?.(false);
      } else if (ytState === YT_PLAYER_STATE.PLAYING) {
        hooks.onAuthoritativePauseToggle?.(true);
      }
      return;
    }

    if (ytState === YT_PLAYER_STATE.PAUSED && !localPauseOverride) {
      localPauseOverride = true;
      hooks.onLocalOverrideChange?.(true);
    } else if (ytState === YT_PLAYER_STATE.PLAYING && localPauseOverride) {
      localPauseOverride = false;
      hooks.onLocalOverrideChange?.(false);
      hooks.onUserResumeAfterOverride?.();
    }
  }

  function onYtError(event) {
    const message = describeYoutubeError(event?.data);
    warn("YouTube error:", event?.data, message);
    ui.notifications.warn(`YouTube: ${message}`);
  }

  async function mount(embedHost) {
    const playerDiv = document.createElement("div");
    playerDiv.id = `yiof-yt-${foundry.utils.randomID()}`;
    embedHost.replaceChildren(playerDiv);

    let YT;
    try {
      YT = await loadYoutubeIframeApi();
    } catch (e) {
      error("YouTube IFrame API failed to load:", e);
      ui.notifications.error("Could not load the YouTube player. Check your connection.");
      throw e;
    }

    if (!embedHost.isConnected || !embedHost.contains(playerDiv)) {
      return;
    }

    await new Promise((resolve) => {
      ytPlayer = new YT.Player(playerDiv.id, {
        playerVars,
        events: {
          onReady: (event) => {
            onYtReady(event);
            resolve();
          },
          onStateChange: onYtStateChange,
          onError: onYtError,
        },
      });
    });
  }

  function applyRemoteState(remote) {
    if (!ytPlayer) {
      return;
    }
    const localState = readLocalState(ytPlayer);
    const videoIdChanged = localState.currentVideoId !== remote.videoId;

    if (localPauseOverride) {
      if (!videoIdChanged) {
        return;
      }
      localPauseOverride = false;
      hooks.onLocalOverrideChange?.(false);
    }

    const action = decideAction(localState, remote, Date.now());
    guardApplying();
    executeAction(ytPlayer, action, guardApplying);
  }

  function togglePauseFromButton() {
    if (!ytPlayer) {
      return;
    }
    let state = null;
    try {
      state = ytPlayer.getPlayerState?.() ?? null;
    } catch {
      return;
    }
    try {
      if (state === YT_PLAYER_STATE.PLAYING) {
        ytPlayer.pauseVideo?.();
      } else {
        ytPlayer.playVideo?.();
      }
    } catch (e) {
      warn("togglePauseFromButton failed:", e);
    }
  }

  function replayFromZero() {
    if (!ytPlayer) {
      return;
    }
    guardApplying();
    try {
      ytPlayer.seekTo?.(0, true);
      ytPlayer.playVideo?.();
    } catch (e) {
      warn("replayFromZero failed:", e);
    }
  }

  function setYtVolume(v) {
    try {
      ytPlayer?.setVolume?.(v);
    } catch {}
  }

  function getCurrentTime() {
    try {
      const t = ytPlayer?.getCurrentTime?.();
      return typeof t === "number" && Number.isFinite(t) ? t : null;
    } catch {
      return null;
    }
  }

  function getDuration() {
    try {
      const d = ytPlayer?.getDuration?.();
      return typeof d === "number" && Number.isFinite(d) ? d : 0;
    } catch {
      return 0;
    }
  }

  function hasOverride() {
    return localPauseOverride;
  }

  function isMounted() {
    return ytPlayer !== null;
  }

  function isAttached() {
    try {
      return !!ytPlayer?.getIframe?.()?.isConnected;
    } catch {
      return false;
    }
  }

  async function destroy() {
    if (applyingGuardTimer !== null) {
      window.clearTimeout(applyingGuardTimer);
      applyingGuardTimer = null;
    }
    if (ytPlayer) {
      try {
        const v = ytPlayer.getVolume?.();
        if (typeof v === "number" && Number.isFinite(v)) {
          await setVolume(v);
        }
      } catch (e) {
        warn("Could not persist volume on close:", e);
      }
      try {
        ytPlayer.destroy?.();
      } catch {}
      ytPlayer = null;
    }
    applyingRemoteState = false;
    localPauseOverride = false;
  }

  return {
    mount,
    destroy,
    applyRemoteState,
    togglePauseFromButton,
    replayFromZero,
    setYtVolume,
    getCurrentTime,
    getDuration,
    hasOverride,
    isMounted,
    isAttached,
  };
}

/** @param {any} ytPlayer */
function readLocalState(ytPlayer) {
  try {
    return {
      currentVideoId: ytPlayer.getVideoData?.()?.video_id ?? null,
      currentPlayerState: ytPlayer.getPlayerState?.() ?? null,
      currentTimeSeconds: ytPlayer.getCurrentTime?.() ?? 0,
    };
  } catch {
    return { currentVideoId: null, currentPlayerState: null, currentTimeSeconds: 0 };
  }
}

function executeAction(ytPlayer, action, guardApplying) {
  try {
    switch (action.kind) {
      case "noop":
        return;
      case "stop":
        ytPlayer.stopVideo?.();
        return;
      case "load":
        ytPlayer.loadVideoById?.({
          videoId: action.videoId,
          startSeconds: action.startSeconds,
        });
        if (!action.autoplay) {
          window.setTimeout(() => {
            guardApplying();
            try {
              ytPlayer?.pauseVideo?.();
              ytPlayer?.seekTo?.(action.startSeconds, true);
            } catch (e) {
              warn("Could not honor paused load:", e);
            }
          }, 150);
        }
        return;
      case "seekAndPlay":
        ytPlayer.seekTo?.(action.seconds, true);
        ytPlayer.playVideo?.();
        return;
      case "seek":
        ytPlayer.seekTo?.(action.seconds, true);
        return;
      case "pause":
        ytPlayer.pauseVideo?.();
        if (typeof action.seconds === "number") {
          ytPlayer.seekTo?.(action.seconds, true);
        }
        return;
    }
  } catch (e) {
    warn("Failed to execute action:", action, e);
  }
}

/** @param {number | undefined} code */
function describeYoutubeError(code) {
  switch (code) {
    case 2:
      return "Invalid video ID.";
    case 5:
      return "HTML5 player error.";
    case 100:
      return "Video not found or marked private.";
    case 101:
    case 150:
      return "The video owner does not allow embedding.";
    default:
      return `Player error (code ${code ?? "unknown"}).`;
  }
}
