const monthNumberByName: Record<string, string> = {
  jan: "01",
  january: "01",
  feb: "02",
  february: "02",
  mar: "03",
  march: "03",
  apr: "04",
  april: "04",
  may: "05",
  jun: "06",
  june: "06",
  jul: "07",
  july: "07",
  aug: "08",
  august: "08",
  sep: "09",
  sept: "09",
  september: "09",
  oct: "10",
  october: "10",
  nov: "11",
  november: "11",
  dec: "12",
  december: "12",
};

const fullDatePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const yearMonthPattern = /^(\d{4})-(\d{2})$/;
const monthSlashYearPattern = /^(\d{1,2})\/(\d{4})$/;
const monthNameYearPattern = /^([a-z]+) (\d{4})$/;

export const purchaseDateFormatHint = "Use a purchase date like 2024-03-15, 2024-03, 03/2024 or March 2024";

function isRealDate(dateText: string): boolean {
  const date = new Date(`${dateText}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(dateText);
}

function firstDayOfMonth(year: string, month: string): string | null {
  const dateText = `${year}-${month}-01`;
  return isRealDate(dateText) ? dateText : null;
}

export function parsePurchaseDate(text: string): string | null {
  const cleanedText = text.trim().toLowerCase().replace(/,/g, " ").replace(/\s+/g, " ");

  if (fullDatePattern.test(cleanedText)) {
    return isRealDate(cleanedText) ? cleanedText : null;
  }

  if (yearMonthPattern.test(cleanedText)) {
    const [year, month] = cleanedText.split("-") as [string, string];
    return firstDayOfMonth(year, month);
  }

  if (monthSlashYearPattern.test(cleanedText)) {
    const [month, year] = cleanedText.split("/") as [string, string];
    return firstDayOfMonth(year, month.padStart(2, "0"));
  }

  if (monthNameYearPattern.test(cleanedText)) {
    const [monthName, year] = cleanedText.split(" ") as [string, string];
    const monthNumber = monthNumberByName[monthName];
    return monthNumber === undefined ? null : firstDayOfMonth(year, monthNumber);
  }

  return null;
}
