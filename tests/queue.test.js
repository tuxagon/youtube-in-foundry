import { assert, test } from "vitest";
import { advance, append, clear, dropMissing, move, prepend, removeAt } from "../module/queue.js";

test("clear returns an empty queue", () => {
  assert.deepEqual(clear(), []);
});

test("prepend places the id at the head", () => {
  assert.deepEqual(prepend(["x", "y"], "a"), ["a", "x", "y"]);
  assert.deepEqual(prepend([], "a"), ["a"]);
});

test("append puts the id at the tail", () => {
  assert.deepEqual(append(["x", "y"], "a"), ["x", "y", "a"]);
  assert.deepEqual(append([], "a"), ["a"]);
});

test("advance returns the head id and the remaining queue", () => {
  assert.deepEqual(advance(["x", "y", "z"]), { queue: ["y", "z"], nextId: "x" });
});

test("advance on a single-entry queue empties it", () => {
  assert.deepEqual(advance(["only"]), { queue: [], nextId: "only" });
});

test("advance on an empty queue stays empty", () => {
  assert.deepEqual(advance([]), { queue: [], nextId: null });
});

test("dropMissing filters by the valid id set", () => {
  assert.deepEqual(dropMissing(["a", "b", "c"], ["a", "c"]), ["a", "c"]);
  assert.deepEqual(dropMissing(["a", "b"], []), []);
  assert.deepEqual(dropMissing([], ["a"]), []);
});

test("move shifts an entry between positions", () => {
  assert.deepEqual(move(["a", "b", "c"], 0, 2), ["b", "c", "a"]);
  assert.deepEqual(move(["a", "b", "c"], 2, 0), ["c", "a", "b"]);
});

test("move is a no-op when from and to are equal", () => {
  const q = ["a", "b", "c"];
  assert.strictEqual(move(q, 1, 1), q);
});

test("move clamps the target index into range", () => {
  assert.deepEqual(move(["a", "b", "c"], 0, 99), ["b", "c", "a"]);
  assert.deepEqual(move(["a", "b", "c"], 2, -5), ["c", "a", "b"]);
});

test("move is a no-op when the source index is out of range", () => {
  const q = ["a", "b"];
  assert.strictEqual(move(q, 5, 0), q);
  assert.strictEqual(move(q, -1, 0), q);
});

test("removeAt drops the entry at index", () => {
  assert.deepEqual(removeAt(["a", "b", "c"], 1), ["a", "c"]);
  assert.deepEqual(removeAt(["a"], 0), []);
});

test("removeAt is a no-op when index is out of range", () => {
  const q = ["a", "b"];
  assert.strictEqual(removeAt(q, -1), q);
  assert.strictEqual(removeAt(q, 5), q);
});
