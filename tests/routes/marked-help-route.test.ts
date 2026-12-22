import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import sharp from "sharp";
import { findMarkedHelp } from "../../src/database/marked-help-repository.js";
import type { RepairStep } from "../../src/types.js";
import { startTestServer } from "../helpers/start-test-server.js";

vi.mock("../../src/database/marked-help-repository.js", () => ({ findMarkedHelp: vi.fn(), saveMarkedHelp: vi.fn() }));

const token = "2e3c9e05-dee1-4650-b485-9587af55dcad";

const steps: RepairStep[] = [
  { instruction: "Replace the remote batteries", label: "Remote batteries", box: null, point: null },
  { instruction: "Clear leaves around the outdoor unit", label: "Clear outdoor unit", box: [100, 100, 900, 900], point: null },
];

let server: FastifyInstance;
let photoJpeg: Buffer;

beforeAll(async () => {
  server = await startTestServer();
  photoJpeg = await sharp({ create: { width: 400, height: 300, channels: 3, background: "#808080" } }).jpeg().toBuffer();
});

afterAll(async () => {
  await server.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(findMarkedHelp).mockResolvedValue({ token, ticketId: "RP-21", photoJpeg, steps, createdAt: new Date() });
});

describe("photo help page", () => {
  it("serves the page without an API key, with the photo as the link preview", async () => {
    const response = await server.inject({ method: "GET", url: `/marked-help/${token}` });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("Repairo photo help");
    expect(response.body).toContain(`https://repairo.test/marked-help/${token}/preview`);
  });

  it("gives the steps, which ones are marked, and the WhatsApp number to return to", async () => {
    const response = await server.inject({ method: "GET", url: `/marked-help/${token}/data` });

    expect(response.json()).toEqual({
      ticketId: "RP-21",
      whatsappNumber: "910000000088",
      steps: [
        { number: 1, label: "Remote batteries", instruction: "Replace the remote batteries", isMarked: false },
        { number: 2, label: "Clear outdoor unit", instruction: "Clear leaves around the outdoor unit", isMarked: true },
      ],
    });
  });

  it("draws one step on the photo as a JPEG", async () => {
    const response = await server.inject({ method: "GET", url: `/marked-help/${token}/steps/2` });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toBe("image/jpeg");
    expect((await sharp(response.rawPayload).metadata()).width).toBe(400);
  });

  it("refuses a step that does not exist", async () => {
    const response = await server.inject({ method: "GET", url: `/marked-help/${token}/steps/3` });
    expect(response.statusCode).toBe(404);
  });

  it("shows the expired page for an unknown or old link", async () => {
    vi.mocked(findMarkedHelp).mockResolvedValue({
      token,
      ticketId: "RP-21",
      photoJpeg,
      steps,
      createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    });

    const response = await server.inject({ method: "GET", url: `/marked-help/${token}` });

    expect(response.statusCode).toBe(410);
    expect(response.body).toContain("expired");
  });

  it("rejects a link that is not a valid token", async () => {
    const response = await server.inject({ method: "GET", url: "/marked-help/not-a-token/data" });
    expect(response.statusCode).toBe(400);
  });
});
