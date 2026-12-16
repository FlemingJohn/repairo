export function findModelSeries(applianceModel: string): string {
  const leadingLetters = applianceModel.trim().match(/^[A-Za-z]+/);
  if (leadingLetters === null) {
    throw new Error(`Cannot find a model series in "${applianceModel}"`);
  }
  return leadingLetters[0].toUpperCase();
}
