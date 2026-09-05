import { Directory, File, Paths } from "expo-file-system";

const SAFE_EXT = new Set(["png", "jpg", "jpeg", "gif", "webp", "heic", "bmp"]);

/**
 * Cache a remote markdown image to a local `file://` URI so Expo UI
 * `Image` `uiImage` can display it. Local files pass through.
 */
export async function cacheMarkdownImage(url: string): Promise<string | null> {
  if (url.startsWith("file:")) return url;
  if (!isHttpUrl(url)) return null;

  try {
    const dir = new Directory(Paths.cache, "markdown-images");
    if (!dir.exists) {
      dir.create();
    }
    const file = new File(dir, cacheName(url));
    if (file.exists) return file.uri;
    const downloaded = await File.downloadFileAsync(url, file);
    return downloaded.exists ? downloaded.uri : null;
  } catch {
    return null;
  }
}

export function isHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

function cacheName(url: string): string {
  let hash = 5381;
  for (let i = 0; i < url.length; i++) {
    hash = ((hash << 5) + hash) ^ url.charCodeAt(i);
  }
  const ext = extensionOf(url);
  return `${(hash >>> 0).toString(16)}.${ext}`;
}

function extensionOf(url: string): string {
  try {
    const path = new URL(url).pathname;
    const raw = path.split(".").pop()?.toLowerCase() ?? "";
    return SAFE_EXT.has(raw) ? raw : "img";
  } catch {
    return "img";
  }
}
