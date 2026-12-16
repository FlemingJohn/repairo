import type { ApplianceName } from "./illustrations/ApplianceIcon";

export const navigationLinks = [
  { label: "How it works", target: "#how-it-works" },
  { label: "Video help", target: "#video-help" },
  { label: "Appliances", target: "#appliances" },
  { label: "Safety", target: "#safety" },
];

export const repairSteps = [
  {
    title: "Speak the problem",
    text: "A WhatsApp voice note in Tamil, Hindi or English, with a photo of the display and the invoice.",
  },
  {
    title: "Instant diagnosis",
    text: "The error code is read, the warranty is checked from the invoice and the likely fault is found.",
  },
  {
    title: "Fix it together",
    text: "Simple problems are solved with you on a guided call or a live video, one step at a time.",
  },
  {
    title: "Right part, first visit",
    text: "When a technician is needed, they arrive knowing the fault and carrying the right part.",
  },
  {
    title: "Follow-up",
    text: "A reminder before the visit, updates on the day and a quick check that it still works.",
  },
];

export const appliances: ApplianceName[] = ["Air conditioner", "Refrigerator", "Washing machine", "Television", "Inverter"];

export const videoHelpPoints = [
  { title: "It sees what you see", text: "Point your phone at the appliance. The expert reads the display and spots the problem." },
  { title: "It points at the right button", text: "A box appears around exactly what to press, open or clean." },
  { title: "It knows your model", text: "Every answer comes from the manual for your appliance, in your language." },
];

export const ticketProgress = [
  { label: "Voice note received", detail: "Tamil and English, 12 seconds", state: "done" },
  { label: "Diagnosed", detail: "E4 — blocked air filter", state: "done" },
  { label: "Video help", detail: "Filter cleaned with the customer", state: "current" },
  { label: "Resolved", detail: "No technician visit needed", state: "next" },
] as const;

export const diagnosisChecks = [
  { label: "Customer can fix it", value: 98 },
  { label: "Safety risk", value: 1 },
];
