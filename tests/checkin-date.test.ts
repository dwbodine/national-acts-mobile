import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCheckInDate } from "../src/features/events/checkin-date.ts";

test("UTC check-ins use the device time zone, including date rollover and daylight saving", () => {
  const previous = process.env.TZ;
  try {
    for (const [zone, winter, summer, midnight] of [
      [
        "America/New_York",
        "11/21/2026 11:23 AM EST",
        "07/21/2026 12:23 PM EDT",
        "11/20/2026 7:00 PM EST",
      ],
      [
        "America/Los_Angeles",
        "11/21/2026 8:23 AM PST",
        "07/21/2026 9:23 AM PDT",
        "11/20/2026 4:00 PM PST",
      ],
      [
        "Asia/Tokyo",
        "11/22/2026 1:23 AM GMT+9",
        "07/22/2026 1:23 AM GMT+9",
        "11/21/2026 9:00 AM GMT+9",
      ],
    ]) {
      process.env.TZ = zone;
      assert.equal(formatCheckInDate("2026-11-21 16:23:45"), winter);
      assert.equal(formatCheckInDate("2026-11-21T16:23:45Z"), winter);
      assert.equal(formatCheckInDate("2026-11-21T08:23:45-08:00"), winter);
      assert.equal(formatCheckInDate("2026-07-21 16:23:45"), summer);
      assert.equal(formatCheckInDate("2026-11-21 00:00:00"), midnight);
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test("date-only and invalid responses retain their existing display", () => {
  assert.equal(formatCheckInDate("2026-11-21"), "11/21/2026");
  assert.equal(formatCheckInDate("invalid"), "Invalid date");
});

test("uses the reported device zone even if the native date offset disagrees", (t) => {
  const previous = process.env.TZ;
  process.env.TZ = "America/New_York";
  t.mock.method(Date.prototype, "getTimezoneOffset", () => 780);
  try {
    assert.equal(
      formatCheckInDate("2026-12-01 13:47:24"),
      "12/01/2026 8:47 AM EST",
    );
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});
