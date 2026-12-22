export const visitOnlyPartKey = "no_part";

export function partToQuote(likelyPart: string | null): string {
  return likelyPart === null ? visitOnlyPartKey : likelyPart;
}
