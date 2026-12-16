const dangerWords = [
  "safety risk",
  "burning",
  "smoke",
  "spark",
  "fire",
  "shock",
  "pugai",
  "theepori",
  "current adikkudhu",
  "dhuan",
  "jal raha",
];

export function detectSafetyRisk(problemDescription: string): boolean {
  const text = problemDescription.toLowerCase();
  return dangerWords.some((dangerWord) => text.includes(dangerWord));
}
