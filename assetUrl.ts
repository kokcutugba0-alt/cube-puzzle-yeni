// itch.io alt yolları ve APK/WebView paketleri için göreli varlık URL çözümleyici
const ASSET_BASE =
  typeof import.meta !== "undefined" &&
  import.meta.env?.BASE_URL &&
  import.meta.env.BASE_URL !== "/"
    ? import.meta.env.BASE_URL.replace(/\/$/, "")
    : "";

export function resolveAssetUrl(path: string): string {
  if (!path) return path;
  if (/^(?:https?:|data:|blob:|\/\/)/i.test(path)) return path;
  if (path.startsWith("./")) return path;
  return path.startsWith("/") ? `${ASSET_BASE}${path}` : `${ASSET_BASE}/${path}`;
}
