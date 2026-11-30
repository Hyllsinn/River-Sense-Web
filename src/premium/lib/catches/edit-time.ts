const parisDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function catchEditFields(caughtAt: string) {
  const parts = parisDate.formatToParts(new Date(caughtAt));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return {
    date: `${part("year")}-${part("month")}-${part("day")}`,
    time: `${part("hour")}:${part("minute")}`,
  };
}

/** Preserve an unchanged instant, including the repeated autumn DST hour. */
export function editedCatchTime(date: string, time: string, original: string): string | null {
  const previous = catchEditFields(original);
  if (date === previous.date && time === previous.time) return original;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const wall = Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(wall)) return null;
  // French civil time uses UTC+1 or UTC+2. Round-trip rejects nonexistent DST times.
  for (const hours of [1, 2]) {
    const instant = new Date(wall - hours * 3_600_000).toISOString();
    const fields = catchEditFields(instant);
    if (fields.date === date && fields.time === time) return instant;
  }
  return null;
}
