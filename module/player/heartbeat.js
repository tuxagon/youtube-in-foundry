/**
 * @typedef {Object} HeartbeatOptions
 * @property {number} intervalMs
 * @property {() => void | Promise<void>} tick
 */

/** @param {HeartbeatOptions} opts */
export function createHeartbeat({ intervalMs, tick }) {
  /** @type {number | null} */
  let timer = null;

  function start() {
    if (timer === null) {
      timer = window.setInterval(tick, intervalMs);
    }
  }

  function stop() {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  function sync(shouldRun) {
    if (shouldRun) {
      start();
    } else {
      stop();
    }
  }

  return { start, stop, sync };
}
