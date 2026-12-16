const oneDayInMilliseconds = 24 * 60 * 60 * 1000;

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * oneDayInMilliseconds);
}

export function toDateText(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayInIndia(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

export function isAfterToday(dateText: string, todayText: string): boolean {
  return dateText > todayText;
}
