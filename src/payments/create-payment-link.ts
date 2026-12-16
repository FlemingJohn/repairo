import { environmentVariables } from "../config/environment-variables.js";

export type PaymentLink = {
  paymentLinkId: string;
  paymentLinkUrl: string;
};

type RazorpayPaymentLinkResponse = {
  id: string;
  short_url: string;
};

const paiseInOneRupee = 100;

export async function createPaymentLink(
  ticketId: string,
  customerPhone: string,
  amountRupees: number,
  description: string,
): Promise<PaymentLink> {
  const credentials = Buffer.from(`${environmentVariables.razorpayKeyId}:${environmentVariables.razorpayKeySecret}`).toString(
    "base64",
  );

  const response = await fetch("https://api.razorpay.com/v1/payment_links", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountRupees * paiseInOneRupee,
      currency: "INR",
      description,
      reference_id: ticketId,
      customer: { contact: customerPhone },
      notify: { sms: false, email: false },
      reminder_enable: false,
      notes: { ticket_id: ticketId },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Razorpay payment link failed with status ${response.status}: ${errorText}`);
  }

  const paymentLink = (await response.json()) as RazorpayPaymentLinkResponse;
  return { paymentLinkId: paymentLink.id, paymentLinkUrl: paymentLink.short_url };
}
