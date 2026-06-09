import { getCurrentState, getLibrarySort, getQueue, getVideos, getVolume } from "../settings.js";
import { emitRequestState, SOCKET_TYPES } from "../socket.js";
import { MODULE_ID } from "../utils.js";
import {
  addVideoSubmit,
  broadcastEmbedAction,
  clearQueue,
  emitHeartbeatTick,
  handleEnded,
  playerTogglePause,
  queueAppend,
  queuePlayNext,
  queuePlayNow,
  removeFromQueue,
  removeLibraryVideo,
  renameVideoPrompt,
  reorderQueue,
  resetAll,
  respondToStateRequest,
  setLibrarySortChoice,
  skip,
  stop,
  toggleLoop,
  togglePlay,
} from "./actions.js";
import { createPlayerController } from "./controller.js";
import { createHeartbeat } from "./heartbeat.js";
import {
  openOptionsForCurrentUser,
  playerVarsForCurrentUser,
  preparePlayerContext,
} from "./presentation.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const EMBED_TEMPLATE = `modules/${MODULE_ID}/templates/embed.hbs`;
const PANEL_TEMPLATE = `modules/${MODULE_ID}/templates/panel.hbs`;
const HEARTBEAT_MS = 10_000;

const gmOnly = (fn) =>
  async function (...args) {
    if (!game.user?.isGM) return;
    return fn.apply(this, args);
  };

export class YoutubePlayerApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-player`,
    tag: "section",
    classes: [MODULE_ID, "yt-player-app"],
    window: {
      title: "YouTube Player",
      icon: "fa-brands fa-youtube",
      resizable: true,
    },
    position: { width: 720, height: 820 },
    actions: {
      togglePlay: gmOnly(togglePlay),
      toggleLoop: gmOnly(toggleLoop),
      stop: gmOnly(stop),
      skip: gmOnly(skip),
      resetAll: gmOnly(resetAll),
      queuePlayNow: gmOnly(queuePlayNow),
      queuePlayNext: gmOnly(queuePlayNext),
      queueAppend: gmOnly(queueAppend),
      clearQueue: gmOnly(clearQueue),
      removeFromQueue: gmOnly(removeFromQueue),
      addVideoSubmit: gmOnly(addVideoSubmit),
      renameVideoPrompt: gmOnly(renameVideoPrompt),
      removeVideo: gmOnly(removeLibraryVideo),
      playerTogglePause,
    },
  };

  static PARTS = {
    embed: { template: EMBED_TEMPLATE },
    panel: { template: PANEL_TEMPLATE },
  };

  /** @type {YoutubePlayerApp | null} */
  static #instance = null;

  /** @type {ReturnType<typeof createPlayerController> | null} */
  controller = null;
  /** @type {ReturnType<typeof createHeartbeat> | null} */
  heartbeat = null;

  static get instance() {
    return YoutubePlayerApp.#instance;
  }

  static open() {
    if (!YoutubePlayerApp.#instance) {
      const env = { isGM: !!game.user?.isGM, innerHeight: window.innerHeight };
      YoutubePlayerApp.#instance = new YoutubePlayerApp(openOptionsForCurrentUser(env));
    }
    YoutubePlayerApp.#instance.render({ force: true });
  }

  refreshPanel() {
    return this.render({ parts: ["panel"] });
  }

  async applyRemoteMessage(msg) {
    if (msg?.type === SOCKET_TYPES.STATE && msg.state) {
      const incomingHasVideo = !!msg.state.videoId;
      const controllerActive = !!this.controller;
      if (incomingHasVideo !== controllerActive) {
        await this.render({ force: true });
        this.controller?.applyRemoteState(msg.state);
        return;
      }
      this.controller?.applyRemoteState(msg.state);
      this.refreshPanel();
    } else if (msg?.type === SOCKET_TYPES.REQUEST_STATE) {
      respondToStateRequest.call(this);
    }
  }

  async _prepareContext(_options) {
    const isGM = !!game.user?.isGM;
    return preparePlayerContext({
      isGM,
      state: getCurrentState(),
      videos: getVideos(),
      queue: getQueue(),
      localPauseOverride: !!this.controller?.hasOverride(),
      sortKey: getLibrarySort(),
    });
  }

  async _onRender(_context, _options) {
    if (!game.user?.isGM) {
      this.element.classList.add("yt-player-app--compact");
    }
    const embedHost = this.element.querySelector("[data-yt-embed]");
    if (embedHost) {
      if (this.controller && !this.controller.isAttached()) {
        await this.#teardownRuntime();
      }
      if (!this.controller) {
        await this.#bootRuntime(embedHost);
      }
    } else if (this.controller) {
      await this.#teardownRuntime();
    }
    wireVolumeSlider(this.element);
    wireAddForm(this.element, this);
    wireSortSelect(this.element, this);
    wireQueueDragDrop(this.element, this);
  }

  async _onClose(_options) {
    await this.#teardownRuntime();
    YoutubePlayerApp.#instance = null;
  }

  async #teardownRuntime() {
    this.heartbeat?.stop();
    await this.controller?.destroy();
    this.controller = null;
    this.heartbeat = null;
  }

  async #bootRuntime(embedHost) {
    const isGM = !!game.user?.isGM;

    this.heartbeat = createHeartbeat({
      intervalMs: HEARTBEAT_MS,
      tick: emitHeartbeatTick.bind(this),
    });

    this.controller = createPlayerController({
      isGM,
      playerVars: playerVarsForCurrentUser({ isGM }),
      hooks: {
        onLocalOverrideChange: () => this.refreshPanel(),
        onUserResumeAfterOverride: () => this.controller?.applyRemoteState(getCurrentState()),
        onAuthoritativePauseToggle: broadcastEmbedAction.bind(this),
        onEnded: handleEnded.bind(this),
      },
    });

    try {
      await this.controller.mount(embedHost);
    } catch {
      this.controller = null;
      return;
    }

    const state = getCurrentState();
    this.controller.applyRemoteState(state);
    this.heartbeat.sync(isGM && state.playing && !!state.videoId);

    if (!isGM) {
      emitRequestState();
    }
  }
}

function wireVolumeSlider(rootEl) {
  const input = /** @type {HTMLInputElement | null} */ (rootEl.querySelector("[data-yiof-volume]"));
  if (!input) return;
  input.value = String(getVolume());
  input.addEventListener("input", (ev) => {
    const val = Number(/** @type {HTMLInputElement} */ (ev.target).value);
    if (!Number.isFinite(val)) return;
    const app = YoutubePlayerApp.instance;
    app?.controller?.setYtVolume(val);
  });
}

function wireAddForm(rootEl, app) {
  const form = rootEl.querySelector("[data-yiof-add-form]");
  if (!form) return;
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    addVideoSubmit.call(app);
  });
}

function wireSortSelect(rootEl, app) {
  const select = /** @type {HTMLSelectElement | null} */ (
    rootEl.querySelector("[data-yiof-library-sort]")
  );
  if (!select) return;
  select.addEventListener("change", (ev) => {
    const value = /** @type {HTMLSelectElement} */ (ev.target).value;
    setLibrarySortChoice.call(app, value);
  });
}

function wireQueueDragDrop(rootEl, app) {
  const list = rootEl.querySelector("[data-yiof-queue]");
  if (!list || !game.user?.isGM) return;

  const readIndex = (el) => {
    const value = Number(el?.dataset?.queueIndex);
    return Number.isInteger(value) ? value : null;
  };

  const clearDropTargets = () => {
    for (const el of list.querySelectorAll(".yt-player__queue-item--drop-target")) {
      el.classList.remove("yt-player__queue-item--drop-target");
    }
  };

  list.addEventListener("dragstart", (ev) => {
    const item = ev.target.closest("[data-queue-index]");
    const fromIndex = readIndex(item);
    if (fromIndex === null) return;
    ev.dataTransfer.effectAllowed = "move";
    ev.dataTransfer.setData("text/plain", String(fromIndex));
    item.classList.add("yt-player__queue-item--dragging");
  });

  list.addEventListener("dragend", (ev) => {
    const item = ev.target.closest("[data-queue-index]");
    item?.classList.remove("yt-player__queue-item--dragging");
    clearDropTargets();
  });

  list.addEventListener("dragover", (ev) => {
    ev.preventDefault();
    ev.dataTransfer.dropEffect = "move";
    const overItem = ev.target.closest("[data-queue-index]");
    clearDropTargets();
    if (overItem) overItem.classList.add("yt-player__queue-item--drop-target");
  });

  list.addEventListener("dragleave", (ev) => {
    const overItem = ev.target.closest("[data-queue-index]");
    overItem?.classList.remove("yt-player__queue-item--drop-target");
  });

  list.addEventListener("drop", (ev) => {
    ev.preventDefault();
    const fromIndex = Number(ev.dataTransfer.getData("text/plain"));
    if (!Number.isInteger(fromIndex)) return;
    const overItem = ev.target.closest("[data-queue-index]");
    const items = list.querySelectorAll("[data-queue-index]");
    const toIndex = overItem ? readIndex(overItem) : items.length - 1;
    clearDropTargets();
    if (toIndex === null || toIndex === fromIndex) return;
    reorderQueue.call(app, fromIndex, toIndex);
  });
}
