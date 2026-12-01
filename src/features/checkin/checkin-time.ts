import moment from "moment";

export function formatCheckInTimestamp(
  value: string,
  includeDate = false,
): string {
  const timestamp = moment.utc(
    value.trim(),
    [moment.ISO_8601, "YYYY-MM-DD HH:mm:ss", "YYYY-MM-DD HH:mm:ss.SSS"],
    true,
  );
  if (!timestamp.isValid()) return "Invalid date";

  const timeZone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
    ...(includeDate
      ? ({ year: "numeric", month: "2-digit", day: "2-digit" } as const)
      : {}),
  }).formatToParts(timestamp.toDate());
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  const time = `${part("hour")}:${part("minute")} ${part("dayPeriod")} ${part("timeZoneName")}`;
  const formatted = includeDate
    ? `${part("month")}/${part("day")}/${part("year")} ${time}`
    : time;
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    console.info(
      "[check-in time]",
      JSON.stringify({
        raw: value,
        utc: timestamp.toISOString(),
        timeZone,
        formatted,
      }),
    );
  }
  return formatted;
}
