import { randomUUID } from "node:crypto";

type StoredImage = {
  png: Buffer;
  expiresAtMs: number;
};

const imageLifetimeMs = 30 * 60 * 1000;
const store = new Map<string, StoredImage>();

function removeExpired() {
  const now = Date.now();
  for (const [token, image] of store) {
    if (image.expiresAtMs <= now) {
      store.delete(token);
    }
  }
}

export function storeMarkedImage(png: Buffer): string {
  removeExpired();
  const token = randomUUID();
  store.set(token, { png, expiresAtMs: Date.now() + imageLifetimeMs });
  return token;
}

export function readMarkedImage(token: string): Buffer | null {
  const image = store.get(token);
  if (image === undefined || image.expiresAtMs <= Date.now()) {
    store.delete(token);
    return null;
  }
  return image.png;
}
