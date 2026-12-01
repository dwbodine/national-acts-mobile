import moment from "moment";
import { formatCheckInTimestamp } from "../checkin/checkin-time.ts";

export function formatCheckInDate(value: string): string {
  const text = value.trim();
  const dateOnly = moment(text, "YYYY-MM-DD", true);
  if (dateOnly.isValid()) return `${dateOnly.format("MM/DD/YYYY")}`;
  return formatCheckInTimestamp(text, true);
}
