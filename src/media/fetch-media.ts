export type FetchedMedia = {
  mimeType: string;
  base64: string;
};

const maxMediaBytes = 20 * 1024 * 1024;
const allowedMediaPrefixes = ["image/", "video/", "audio/", "application/pdf"];

function isAllowedMedia(mimeType: string): boolean {
  return allowedMediaPrefixes.some((prefix) => mimeType.startsWith(prefix));
}

export async function fetchMedia(urls: string[]): Promise<FetchedMedia[]> {
  const media: FetchedMedia[] = [];
  for (const url of urls) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Media fetch failed with status ${response.status} for ${url}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > maxMediaBytes) {
      throw new Error(`Media is too large at ${buffer.byteLength} bytes for ${url}`);
    }
    const contentType = response.headers.get("content-type") ?? "application/octet-stream";
    const mimeType = contentType.split(";")[0]?.trim() ?? "application/octet-stream";
    if (!isAllowedMedia(mimeType)) {
      throw new Error(`Media type ${mimeType} is not an image, video, voice note or PDF for ${url}`);
    }
    media.push({ mimeType, base64: buffer.toString("base64") });
  }
  return media;
}
