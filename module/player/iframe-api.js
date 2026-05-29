import { warn } from "../utils.js";

/** @type {Promise<any> | null} */
let loadPromise = null;

/**
 * Idempotent loader for the YouTube IFrame Player API. YT injects a single
 * global `window.YT` and invokes `window.onYouTubeIframeAPIReady` exactly once
 * after the script finishes loading. The cached promise lets any number of
 * callers await the load without conflict.
 *
 * @returns {Promise<any>} resolves with `window.YT`
 */
export function loadYoutubeIframeApi() {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = new Promise((resolve, reject) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        previousCallback?.();
      } catch (e) {
        warn("Previous onYouTubeIframeAPIReady threw:", e);
      }
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error("YouTube IFrame API ready callback fired but YT.Player is missing."));
      }
    };

    const existing = document.querySelector('script[data-yiof-yt-api="1"]');
    if (existing) {
      return;
    }

    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.dataset.yiofYtApi = "1";
    script.onerror = () => {
      loadPromise = null;
      reject(new Error("Failed to load https://www.youtube.com/iframe_api"));
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}
