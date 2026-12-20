import sharp from "sharp";
import type { RepairStep } from "../types.js";

const boxColor = "#ffb020";
const badgeTextColor = "#1a1205";

function escapeXml(value: string): string {
  return value.replace(/[<>&]/g, (character) => (character === "<" ? "&lt;" : character === ">" ? "&gt;" : "&amp;"));
}

export async function drawMarkedImage(photo: Buffer, steps: RepairStep[]): Promise<Buffer> {
  const image = sharp(photo).rotate();
  const metadata = await image.metadata();
  const width = metadata.width ?? 1000;
  const height = metadata.height ?? 1000;
  const strokeWidth = Math.max(4, Math.round(width / 260));
  const badgeRadius = Math.max(14, Math.round(width / 55));
  const fontSize = Math.round(badgeRadius * 1.2);

  const shapes = steps
    .map((step, index) => {
      const [ymin, xmin, ymax, xmax] = step.box;
      const x = (xmin / 1000) * width;
      const y = (ymin / 1000) * height;
      const w = ((xmax - xmin) / 1000) * width;
      const h = ((ymax - ymin) / 1000) * height;
      return [
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${strokeWidth * 2}" fill="none" stroke="${boxColor}" stroke-width="${strokeWidth}" />`,
        `<circle cx="${x + badgeRadius}" cy="${y + badgeRadius}" r="${badgeRadius}" fill="${boxColor}" />`,
        `<text x="${x + badgeRadius}" y="${y + badgeRadius + fontSize * 0.35}" text-anchor="middle" font-family="sans-serif" font-size="${fontSize}" font-weight="700" fill="${badgeTextColor}">${escapeXml(String(index + 1))}</text>`,
      ].join("");
    })
    .join("");

  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${shapes}</svg>`;

  return image
    .composite([{ input: Buffer.from(overlay), top: 0, left: 0 }])
    .png()
    .toBuffer();
}
