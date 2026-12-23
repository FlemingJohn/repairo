export const helpLanguages = ["english", "tamil", "hindi", "tamil_english", "hindi_english"] as const;

export type HelpLanguage = (typeof helpLanguages)[number];

export const liveVoiceName = "Sulafat";

export const speechLanguageCode: Record<HelpLanguage, string> = {
  english: "en-IN",
  tamil: "ta-IN",
  hindi: "hi-IN",
  tamil_english: "ta-IN",
  hindi_english: "hi-IN",
};

const languageRule: Record<HelpLanguage, string> = {
  english: "Speak only in English. Do not use Tamil, Hindi or any other language, even if the customer says a few words in one.",
  tamil:
    "Speak only in Tamil. Keep everyday appliance words such as AC, remote, filter and power button in English, " +
    "the way people say them, but every sentence is Tamil.",
  hindi:
    "Speak only in Hindi. Keep everyday appliance words such as AC, remote, filter and power button in English, " +
    "the way people say them, but every sentence is Hindi.",
  tamil_english:
    "Speak in a natural Tamil and English mix (Tanglish), the way people in Tamil Nadu talk: Tamil sentences with " +
    "common English words. Keep this same mix for the whole call.",
  hindi_english:
    "Speak in a natural Hindi and English mix (Hinglish), the way people in North India talk: Hindi sentences with " +
    "common English words. Keep this same mix for the whole call.",
};

const tamilLetters = /[\u0B80-\u0BFF]/;
const hindiLetters = /[\u0900-\u097F]/;

export function languageFromCustomerText(text: string): HelpLanguage {
  if (tamilLetters.test(text)) {
    return "tamil";
  }
  if (hindiLetters.test(text)) {
    return "hindi";
  }
  return "english";
}

export function languageInstructions(language: HelpLanguage): string {
  return [
    "LANGUAGE",
    `- ${languageRule[language]}`,
    "- Use the same language from your first word to your last. Never switch on your own.",
    "- Change language only if the customer clearly asks you to, for example \"please speak in English\".",
    "- The problem text below may be written in another language. Ignore its language.",
  ].join("\n");
}
