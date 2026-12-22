import sharp from "sharp";
import type { RepairStep } from "../types.js";

const boxColor = "#ffb020";
const badgeTextColor = "#1a1205";

type Dimensions = { width: number; height: number; strokeWidth: number; badgeRadius: number; fontSize: number };

function escapeXml(value: string): string {
  return value.replace(/[<>&]/g, (character) => (character === "<" ? "&lt;" : character === ">" ? "&gt;" : "&amp;"));
}

function numberBadge(centerX: number, centerY: number, index: number, dimensions: Dimensions): string {
  return [
    `<circle cx="${centerX}" cy="${centerY}" r="${dimensions.badgeRadius}" fill="${boxColor}" />`,
    `<text x="${centerX}" y="${centerY + dimensions.fontSize * 0.35}" text-anchor="middle" font-family="sans-serif" font-size="${dimensions.fontSize}" font-weight="700" fill="${badgeTextColor}">${escapeXml(String(index + 1))}</text>`,
  ].join("");
}

function boxShape(box: [number, number, number, number], index: number, dimensions: Dimensions): string {
  const [ymin, xmin, ymax, xmax] = box;
  const x = (xmin / 1000) * dimensions.width;
  const y = (ymin / 1000) * dimensions.height;
  const w = ((xmax - xmin) / 1000) * dimensions.width;
  const h = ((ymax - ymin) / 1000) * dimensions.height;
  return [
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${dimensions.strokeWidth * 2}" fill="none" stroke="${boxColor}" stroke-width="${dimensions.strokeWidth}" />`,
    numberBadge(x + dimensions.badgeRadius, y + dimensions.badgeRadius, index, dimensions),
  ].join("");
}

function arrowShape(point: [number, number], index: number, dimensions: Dimensions): string {
  const [y, x] = point;
  const targetX = (x / 1000) * dimensions.width;
  const targetY = (y / 1000) * dimensions.height;
  const ringRadius = dimensions.badgeRadius;
  const arrowLength = dimensions.badgeRadius * 4;
  const angle = Math.PI / 4;
  const tipX = targetX - Math.cos(angle) * (ringRadius + dimensions.strokeWidth);
  const tipY = targetY - Math.sin(angle) * (ringRadius + dimensions.strokeWidth);
  const startX = targetX - Math.cos(angle) * (ringRadius + arrowLength);
  const startY = targetY - Math.sin(angle) * (ringRadius + arrowLength);
  const headSize = dimensions.badgeRadius;
  const back = angle + Math.PI;
  return [
    `<circle cx="${targetX}" cy="${targetY}" r="${ringRadius}" fill="none" stroke="${boxColor}" stroke-width="${dimensions.strokeWidth}" />`,
    `<line x1="${startX}" y1="${startY}" x2="${tipX}" y2="${tipY}" stroke="${boxColor}" stroke-width="${dimensions.strokeWidth}" stroke-linecap="round" />`,
    `<line x1="${tipX}" y1="${tipY}" x2="${tipX + Math.cos(back + 0.4) * headSize}" y2="${tipY + Math.sin(back + 0.4) * headSize}" stroke="${boxColor}" stroke-width="${dimensions.strokeWidth}" stroke-linecap="round" />`,
    `<line x1="${tipX}" y1="${tipY}" x2="${tipX + Math.cos(back - 0.4) * headSize}" y2="${tipY + Math.sin(back - 0.4) * headSize}" stroke="${boxColor}" stroke-width="${dimensions.strokeWidth}" stroke-linecap="round" />`,
    numberBadge(startX, startY, index, dimensions),
  ].join("");
}

function stepShape(step: RepairStep, index: number, dimensions: Dimensions): string {
  if (step.point !== null) {
    return arrowShape(step.point, index, dimensions);
  }
  if (step.box !== null) {
    return boxShape(step.box, index, dimensions);
  }
  return "";
}

export function hasMarkedSpot(step: RepairStep): boolean {
  return step.point !== null || step.box !== null;
}

export async function drawMarkedImage(photo: Buffer, steps: RepairStep[]): Promise<Buffer> {
  const image = sharp(photo).rotate();
  const metadata = await image.metadata();
  const width = metadata.width ?? 1000;
  const height = metadata.height ?? 1000;
  const dimensions: Dimensions = {
    width,
    height,
    strokeWidth: Math.max(4, Math.round(width / 260)),
    badgeRadius: Math.max(14, Math.round(width / 55)),
    fontSize: Math.round(Math.max(14, Math.round(width / 55)) * 1.2),
  };

  const shapes = steps.map((step, index) => stepShape(step, index, dimensions)).join("");

  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${shapes}</svg>`;

  return image
    .composite([{ input: Buffer.from(overlay), top: 0, left: 0 }])
    .png()
    .toBuffer();
}
