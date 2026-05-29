import { assert, test } from "vitest";
import { parseYoutubeId } from "../module/youtube-id.js";

test("returns null for empty / nullish input", () => {
  assert.equal(parseYoutubeId(null), null);
  assert.equal(parseYoutubeId(undefined), null);
  assert.equal(parseYoutubeId(""), null);
  assert.equal(parseYoutubeId("   "), null);
});

test("passes a bare 11-char ID through", () => {
  assert.equal(parseYoutubeId("dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYoutubeId("  dQw4w9WgXcQ  "), "dQw4w9WgXcQ");
});

test("rejects bare strings that are not 11 chars or use illegal chars", () => {
  assert.equal(parseYoutubeId("short"), null);
  assert.equal(parseYoutubeId("toolongtoolongtoolong"), null);
  assert.equal(parseYoutubeId("invalid!!@@"), null);
});

test("extracts ID from youtu.be short URLs", () => {
  assert.equal(parseYoutubeId("https://youtu.be/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYoutubeId("https://youtu.be/dQw4w9WgXcQ?t=42"), "dQw4w9WgXcQ");
});

test("extracts ID from youtube.com watch URLs (v= param)", () => {
  assert.equal(parseYoutubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYoutubeId("https://youtube.com/watch?v=dQw4w9WgXcQ&list=PL123"), "dQw4w9WgXcQ");
});

test("extracts ID from /embed, /shorts, /v, /live paths", () => {
  assert.equal(parseYoutubeId("https://www.youtube.com/embed/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYoutubeId("https://www.youtube.com/shorts/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYoutubeId("https://www.youtube.com/v/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYoutubeId("https://www.youtube.com/live/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
});

test("returns null for unrelated URLs", () => {
  assert.equal(parseYoutubeId("https://example.com/watch?v=dQw4w9WgXcQ"), null);
  assert.equal(parseYoutubeId("https://www.youtube.com/results?search_query=foo"), null);
});

test("returns null when youtu.be path has wrong-length ID", () => {
  assert.equal(parseYoutubeId("https://youtu.be/tooshort"), null);
});
