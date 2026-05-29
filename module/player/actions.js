import {
  addVideo,
  bumpPlayCount,
  findVideo,
  findVideoByYoutubeId,
  removeVideo,
  renameVideo,
} from "../library.js";
import { advance, append, clear, dropMissing, move, prepend, removeAt } from "../queue.js";
import {
  DEFAULT_STATE,
  getCurrentState,
  getQueue,
  getVideos,
  setLibrarySort,
  setQueue,
  setVideos,
} from "../settings.js";
import { emitState } from "../socket.js";
import { parseYoutubeId } from "../youtube-id.js";

const { DialogV2 } = foundry.applications.api;

function buildPlayState(state, youtubeId) {
  return {
    ...DEFAULT_STATE,
    loop: state.loop,
    videoId: youtubeId,
    playing: true,
    positionSeconds: 0,
    emittedAt: Date.now(),
  };
}

function buildIdleState(state) {
  return {
    ...DEFAULT_STATE,
    loop: state.loop,
    emittedAt: Date.now(),
  };
}

async function markPlayed(videoId) {
  await setVideos(bumpPlayCount(getVideos(), videoId));
}

/** Toolbar play/pause toggle. GM only. */
export async function togglePlay() {
  const state = getCurrentState();
  if (!state.videoId) {
    ui.notifications.info("Pick a video first.");
    return;
  }
  const pos = this.controller?.getCurrentTime() ?? state.positionSeconds;
  const next = {
    ...state,
    playing: !state.playing,
    positionSeconds: pos,
    emittedAt: Date.now(),
  };
  await emitState(next);
  this.controller?.applyRemoteState(next);
  this.heartbeat?.sync(next.playing && !!next.videoId);
  this.refreshPanel();
}

/** Toolbar loop toggle. GM only. */
export async function toggleLoop() {
  const state = getCurrentState();
  const next = { ...state, loop: !state.loop, emittedAt: Date.now() };
  await emitState(next);
  this.refreshPanel();
}

/** Toolbar stop: pause and rewind to 0. Keeps videoId and queue. GM only. */
export async function stop() {
  const state = getCurrentState();
  if (!state.videoId) return;
  const next = {
    ...state,
    playing: false,
    positionSeconds: 0,
    emittedAt: Date.now(),
  };
  await emitState(next);
  this.controller?.applyRemoteState(next);
  this.heartbeat?.sync(false);
  this.refreshPanel();
}

/** Toolbar skip. Advances the queue head, plays it, or idles if empty. GM only. */
export async function skip() {
  await advanceToNext.call(this);
}

/** Toolbar reset super action. Clears queue, unloads video, pauses. GM only. */
export async function resetAll() {
  const state = getCurrentState();
  await setQueue(clear());
  const next = buildIdleState(state);
  await emitState(next);
  this.controller?.applyRemoteState(next);
  this.heartbeat?.sync(false);
  this.render({ force: true });
}

export async function queuePlayNow(_event, target) {
  const video = findLibraryVideo(target);
  if (!video) return;
  const state = getCurrentState();
  const wasIdle = !state.videoId;
  await markPlayed(video.id);
  const next = buildPlayState(state, video.youtubeId);
  await emitState(next);
  this.controller?.applyRemoteState(next);
  this.heartbeat?.sync(true);
  if (wasIdle) {
    this.render({ force: true });
  } else {
    this.refreshPanel();
  }
}

export async function queuePlayNext(_event, target) {
  const video = findLibraryVideo(target);
  if (!video) return;
  const state = getCurrentState();
  if (!state.videoId) {
    await queuePlayNow.call(this, _event, target);
    return;
  }
  await setQueue(prepend(getQueue(), video.id));
  this.refreshPanel();
}

export async function queueAppend(_event, target) {
  const video = findLibraryVideo(target);
  if (!video) return;
  const state = getCurrentState();
  if (!state.videoId) {
    await queuePlayNow.call(this, _event, target);
    return;
  }
  await setQueue(append(getQueue(), video.id));
  this.refreshPanel();
}

export async function clearQueue() {
  await setQueue(clear());
  this.refreshPanel();
}

export async function removeFromQueue(_event, target) {
  const index = Number(target?.dataset?.queueIndex);
  if (!Number.isInteger(index)) return;
  await setQueue(removeAt(getQueue(), index));
  this.refreshPanel();
}

export async function reorderQueue(fromIndex, toIndex) {
  if (!Number.isInteger(fromIndex) || !Number.isInteger(toIndex)) return;
  await setQueue(move(getQueue(), fromIndex, toIndex));
  this.refreshPanel();
}

export async function addVideoSubmit() {
  const form = this.element.querySelector("[data-yiof-add-form]");
  const urlInput = form?.querySelector('[name="videoUrl"]');
  const nameInput = form?.querySelector('[name="videoName"]');
  const youtubeId = parseYoutubeId(urlInput?.value);
  if (!youtubeId) {
    ui.notifications.warn("Enter a YouTube URL or 11-character video ID.");
    return;
  }
  const existing = findVideoByYoutubeId(getVideos(), youtubeId);
  if (existing) {
    ui.notifications.warn(`Already in your library as "${existing.title}".`);
    return;
  }
  const title = nameInput?.value?.trim();
  if (!title) {
    ui.notifications.warn("Please give the video a display name.");
    return;
  }
  const id = foundry.utils.randomID();
  await setVideos(addVideo(getVideos(), { id, youtubeId, title, playCount: 0 }));
  if (urlInput) urlInput.value = "";
  if (nameInput) nameInput.value = "";
  this.refreshPanel();
}

export async function renameVideoPrompt(_event, target) {
  const id = target.dataset.videoId;
  const video = findVideo(getVideos(), id);
  if (!video) return;
  const next = await promptForString("Rename video", "Title", video.title);
  if (!next) return;
  await setVideos(renameVideo(getVideos(), id, next));
  this.refreshPanel();
}

export async function removeLibraryVideo(_event, target) {
  const id = target.dataset.videoId;
  const video = findVideo(getVideos(), id);
  if (!video) return;
  const confirmed = await DialogV2.confirm({
    window: { title: "Remove video" },
    content: `<p>Remove <strong>${foundry.utils.escapeHTML(video.title)}</strong>?</p>`,
    rejectClose: false,
  });
  if (!confirmed) return;
  const nextVideos = removeVideo(getVideos(), id);
  await setVideos(nextVideos);
  const nextQueue = dropMissing(
    getQueue(),
    nextVideos.map((v) => v.id),
  );
  await setQueue(nextQueue);
  const state = getCurrentState();
  if (state.videoId === video.youtubeId) {
    await advanceToNext.call(this);
    return;
  }
  this.refreshPanel();
}

export async function setLibrarySortChoice(value) {
  await setLibrarySort(value);
  this.refreshPanel();
}

/** Compact-view play/pause button. Non-GM. */
export function playerTogglePause() {
  this.controller?.togglePauseFromButton();
}

/**
 * Controller hook: GM toggled play/pause inside the embed itself. Treat it
 * as authoritative and broadcast.
 *
 * @this {{ controller: any, heartbeat: any, refreshPanel: () => unknown }}
 * @param {boolean} playing
 */
export async function broadcastEmbedAction(playing) {
  const state = getCurrentState();
  if (!state.videoId) {
    return;
  }
  const pos = this.controller?.getCurrentTime() ?? state.positionSeconds;
  if (state.playing === playing && Math.abs(state.positionSeconds - pos) < 0.5) {
    return;
  }
  const next = { ...state, playing, positionSeconds: pos, emittedAt: Date.now() };
  await emitState(next);
  this.heartbeat?.sync(next.playing && !!next.videoId);
  this.refreshPanel();
}

/** Controller hook: YT reported ENDED. GM only. */
export async function handleEnded() {
  if (!game.user?.isGM) return;
  const state = getCurrentState();
  if (state.loop && state.videoId) {
    const video = findVideoByYoutubeId(getVideos(), state.videoId);
    if (video) {
      await markPlayed(video.id);
    }
    const next = { ...state, positionSeconds: 0, emittedAt: Date.now(), playing: true };
    this.controller?.replayFromZero();
    await emitState(next);
    this.refreshPanel();
    return;
  }
  await advanceToNext.call(this);
}

/** Heartbeat tick (every 10s while playing). GM only. */
export async function emitHeartbeatTick() {
  if (!this.controller?.isMounted()) return;
  const state = getCurrentState();
  if (!state.playing || !state.videoId) {
    this.heartbeat?.stop();
    return;
  }
  const pos = this.controller.getCurrentTime() ?? state.positionSeconds;
  const next = { ...state, positionSeconds: pos, emittedAt: Date.now() };
  await emitState(next, { persist: false });
}

/** Reply to a player's late-join requestState with a fresh snapshot. GM only. */
export async function respondToStateRequest() {
  if (!game.user?.isGM) return;
  const state = getCurrentState();
  if (!state.videoId) return;
  const pos = state.playing
    ? (this.controller?.getCurrentTime() ?? state.positionSeconds)
    : state.positionSeconds;
  const next = { ...state, positionSeconds: pos, emittedAt: Date.now() };
  await emitState(next, { persist: false });
}

async function advanceToNext() {
  const { queue: nextQueue, nextId } = advance(getQueue());
  await setQueue(nextQueue);
  const state = getCurrentState();
  if (!nextId) {
    const idle = buildIdleState(state);
    await emitState(idle);
    this.controller?.applyRemoteState(idle);
    this.heartbeat?.sync(false);
    this.render({ force: true });
    return;
  }
  const video = findVideo(getVideos(), nextId);
  if (!video) {
    await advanceToNext.call(this);
    return;
  }
  await markPlayed(video.id);
  const next = buildPlayState(state, video.youtubeId);
  await emitState(next);
  this.controller?.applyRemoteState(next);
  this.heartbeat?.sync(true);
  this.refreshPanel();
}

function findLibraryVideo(target) {
  return findVideo(getVideos(), target?.dataset?.videoId);
}

async function promptForString(title, label, defaultValue) {
  try {
    const result = await DialogV2.prompt({
      window: { title },
      content: `
        <div class="form-group">
          <label>${foundry.utils.escapeHTML(label)}</label>
          <input type="text" name="value" value="${foundry.utils.escapeHTML(defaultValue ?? "")}" autofocus />
        </div>
      `,
      ok: {
        label: "OK",
        callback: (_event, button) => button.form?.elements?.value?.value ?? "",
      },
      rejectClose: false,
    });
    const trimmed = String(result ?? "").trim();
    return trimmed || null;
  } catch {
    return null;
  }
}
