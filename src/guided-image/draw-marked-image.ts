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

export type NumberedStep = { step: RepairStep; number: number };

const dimOpacity = 0.5;

function spotlightHole(step: RepairStep, dimensions: Dimensions): string {
  const padding = dimensions.badgeRadius;
  if (step.point !== null) {
    const [y, x] = step.point;
    const radius = dimensions.badgeRadius * 3;
    return `<circle cx="${(x / 1000) * dimensions.width}" cy="${(y / 1000) * dimensions.height}" r="${radius}" fill="black"/>`;
  }
  if (step.box !== null) {
    const [ymin, xmin, ymax, xmax] = step.box;
    const x = (xmin / 1000) * dimensions.width - padding;
    const y = (ymin / 1000) * dimensions.height - padding;
    const boxWidth = ((xmax - xmin) / 1000) * dimensions.width + padding * 2;
    const boxHeight = ((ymax - ymin) / 1000) * dimensions.height + padding * 2;
    return `<rect x="${x}" y="${y}" width="${boxWidth}" height="${boxHeight}" rx="${padding}" fill="black"/>`;
  }
  return "";
}

const largestPhotoWidth = 1280;
const photoQuality = 82;

export async function shrinkPhoto(photo: Buffer): Promise<Buffer> {
  return sharp(photo).rotate().resize({ width: largestPhotoWidth, withoutEnlargement: true }).jpeg({ quality: photoQuality }).toBuffer();
}

async function readPhotoSize(photoJpeg: Buffer): Promise<{ width: number; height: number }> {
  const metadata = await sharp(photoJpeg).metadata();
  if (metadata.width === undefined || metadata.height === undefined) {
    throw new Error("The stored photo has no size");
  }
  return { width: metadata.width, height: metadata.height };
}

export async function drawStepsOnPhoto(photoJpeg: Buffer, numberedSteps: NumberedStep[]): Promise<Buffer> {
  const { width, height } = await readPhotoSize(photoJpeg);
  const dimensions: Dimensions = {
    width,
    height,
    strokeWidth: Math.max(6, Math.round(width / 140)),
    badgeRadius: Math.max(18, Math.round(width / 38)),
    fontSize: Math.round(Math.max(18, Math.round(width / 38)) * 1.2),
  };

  const shapes = numberedSteps.map((numbered) => stepShape(numbered.step, numbered.number - 1, dimensions)).join("");
  const spotlightHoles = numberedSteps.map((numbered) => spotlightHole(numbered.step, dimensions)).join("");
  const spotlight = spotlightHoles.length === 0
    ? ""
    : `<defs><mask id="spotlight"><rect width="${width}" height="${height}" fill="white"/>${spotlightHoles}</mask></defs>` +
      `<rect width="${width}" height="${height}" fill="#000000" opacity="${dimOpacity}" mask="url(#spotlight)"/>`;
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${spotlight}${shapes}</svg>`;

  return sharp(photoJpeg)
    .composite([{ input: Buffer.from(overlay), top: 0, left: 0 }])
    .jpeg({ quality: photoQuality })
    .toBuffer();
}
