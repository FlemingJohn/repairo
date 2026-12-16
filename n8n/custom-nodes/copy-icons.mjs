import { cpSync } from "node:fs";

const iconFiles = [
  "nodes/RepairoGemini/gemini.svg",
  "nodes/Repairo/repairo.svg",
  "credentials/repairo.svg",
];

for (const iconFile of iconFiles) {
  cpSync(`src/${iconFile}`, `dist/${iconFile}`);
}
console.log(`copied ${iconFiles.length} icons`);
