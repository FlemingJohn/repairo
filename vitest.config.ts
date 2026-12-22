import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      PORT: "3100",
      REPAIRO_API_KEY: "test-repairo-api-key",
      REPAIRO_PUBLIC_URL: "https://repairo.test",
      VIDEO_HELP_LINK_SECRET: "test-video-help-secret",
      KIPPS_API_BASE_URL: "https://kipps.test",
      KIPPS_API_KEY: "test-kipps-api-key",
      KIPPS_WHATSAPP_AGENT_ID: "test-whatsapp-agent",
      KIPPS_CONTACT_UPDATE_WEBHOOK_URL: "https://kipps.test/contact-webhook",
      REPAIRO_GEMINI_API_KEY: "test-gemini-api-key",
      DATABASE_URL: "postgresql://test:test@localhost:5432/test",
      RAZORPAY_KEY_ID: "rzp_test_example",
      RAZORPAY_KEY_SECRET: "test-razorpay-secret",
      RAZORPAY_WEBHOOK_SECRET: "test-webhook-secret",
      REPAIRO_WHATSAPP_NUMBER: "910000000088",
    },
  },
});
