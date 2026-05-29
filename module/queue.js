/**
 * The queue holds upcoming video ids. The currently playing video is tracked
 * separately as `SyncState.videoId`; it is not part of the queue.
 */

export function clear() {
  return [];
}

/** @param {string[]} queue @param {string} videoId */
export function prepend(queue, videoId) {
  return [videoId, ...queue];
}

/** @param {string[]} queue @param {string} videoId */
export function append(queue, videoId) {
  return [...queue, videoId];
}

/**
 * Take the head of the queue and return the remainder.
 *
 * @param {string[]} queue
 * @returns {{ queue: string[], nextId: string | null }}
 */
export function advance(queue) {
  if (queue.length === 0) {
    return { queue: [], nextId: null };
  }
  return { queue: queue.slice(1), nextId: queue[0] };
}

/** @param {string[]} queue @param {string[]} validIds */
export function dropMissing(queue, validIds) {
  const set = new Set(validIds);
  return queue.filter((id) => set.has(id));
}

/** @param {string[]} queue @param {number} fromIndex @param {number} toIndex */
export function move(queue, fromIndex, toIndex) {
  if (fromIndex === toIndex) return queue;
  if (fromIndex < 0 || fromIndex >= queue.length) return queue;
  const clamped = Math.max(0, Math.min(queue.length - 1, toIndex));
  const next = [...queue];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(clamped, 0, moved);
  return next;
}

/** @param {string[]} queue @param {number} index */
export function removeAt(queue, index) {
  if (index < 0 || index >= queue.length) return queue;
  return queue.slice(0, index).concat(queue.slice(index + 1));
}
