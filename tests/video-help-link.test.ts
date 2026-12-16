import { describe, expect, it } from "vitest";
import { checkVideoHelpLinkToken, createVideoHelpLinkToken } from "../src/video-help/video-help-link.js";

const secret = "test-secret";
const createdAt = 1_800_000_000;

describe("video help link", () => {
  it("accepts a fresh link and returns its ticket", () => {
    const linkToken = createVideoHelpLinkToken("RP-123", createdAt, secret);
    expect(checkVideoHelpLinkToken(linkToken, createdAt + 60, secret)).toEqual({ isValid: true, ticketId: "RP-123" });
  });

  it("rejects a link after 30 minutes", () => {
    const linkToken = createVideoHelpLinkToken("RP-123", createdAt, secret);
    expect(checkVideoHelpLinkToken(linkToken, createdAt + 31 * 60, secret)).toEqual({ isValid: false, reason: "expired" });
  });

  it("rejects a link whose ticket was changed", () => {
    const linkToken = createVideoHelpLinkToken("RP-123", createdAt, secret).replace("RP-123", "RP-999");
    expect(checkVideoHelpLinkToken(linkToken, createdAt + 60, secret)).toEqual({ isValid: false, reason: "wrong_signature" });
  });

  it("rejects a link signed with another secret", () => {
    const linkToken = createVideoHelpLinkToken("RP-123", createdAt, "another-secret");
    expect(checkVideoHelpLinkToken(linkToken, createdAt + 60, secret)).toEqual({ isValid: false, reason: "wrong_signature" });
  });

  it("rejects a malformed link", () => {
    expect(checkVideoHelpLinkToken("not-a-link", createdAt, secret)).toEqual({ isValid: false, reason: "malformed" });
  });
});
