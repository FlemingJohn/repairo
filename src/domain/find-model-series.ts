export function findModelSeries(applianceModel: string): string | null {
  const leadingLetters = applianceModel.trim().match(/^[A-Za-z]+/);
  return leadingLetters === null ? null : leadingLetters[0].toUpperCase();
}
