const YT_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

/**
 * Pull an 11-char YouTube video ID out of common URL shapes, or pass through a bare ID.
 * @param {string | null | undefined} input
 * @returns {string | null}
 */
export function parseYoutubeId(input) {
  const trimmed = String(input ?? "").trim();
  if (!trimmed) {
    return null;
  }
  if (YT_ID_REGEX.test(trimmed)) {
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes("youtu.be")) {
      const id = url.pathname.split("/").filter(Boolean)[0] ?? "";
      return YT_ID_REGEX.test(id) ? id : null;
    }
    if (url.hostname.includes("youtube.com")) {
      const v = url.searchParams.get("v");
      if (v && YT_ID_REGEX.test(v)) {
        return v;
      }
      const match = url.pathname.match(/\/(?:embed|shorts|v|live)\/([A-Za-z0-9_-]{11})/);
      if (match) {
        return match[1];
      }
    }
  } catch {
    // Not a URL
  }
  return null;
}
