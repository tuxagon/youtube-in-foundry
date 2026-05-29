import { setCurrentState } from "./settings.js";
import { MODULE_ID } from "./utils.js";

/** @typedef {import("./settings.js").SyncState} SyncState */

const CHANNEL = `module.${MODULE_ID}`;
const SCOPE = "youtube-sync";

export const SOCKET_TYPES = Object.freeze({
  STATE: "state",
  REQUEST_STATE: "requestState",
});

/**
 * Broadcast a state snapshot. By default also writes the world setting so late
 * joiners (or page reloads) can rehydrate without an active GM action.
 *
 * @param {SyncState} state
 * @param {{ persist?: boolean }} [opts]
 */
export async function emitState(state, { persist = true } = {}) {
  if (persist) {
    await setCurrentState(state);
  }
  game.socket.emit(CHANNEL, {
    scope: SCOPE,
    type: SOCKET_TYPES.STATE,
    state,
  });
}

export function emitRequestState() {
  game.socket.emit(CHANNEL, {
    scope: SCOPE,
    type: SOCKET_TYPES.REQUEST_STATE,
  });
}

/**
 * Register a handler for `module.youtube-in-foundry` socket messages scoped to youtube-sync.
 * @param {(msg: object) => void} handler
 */
export function onModuleMessage(handler) {
  game.socket.on(CHANNEL, (msg) => {
    if (msg?.scope === SCOPE) {
      handler(msg);
    }
  });
}
