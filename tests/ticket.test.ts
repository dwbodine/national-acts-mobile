import assert from "node:assert/strict";
import { after, test } from "node:test";
import {
  getTicketId,
  parseCheckIn,
  resultMessage,
} from "../src/features/checkin/ticket.ts";
const previousTimeZone = process.env.TZ;
process.env.TZ = "America/New_York";
after(() => {
  if (previousTimeZone === undefined) delete process.env.TZ;
  else process.env.TZ = previousTimeZone;
});
test("extracts supported QR payloads", () => {
  for (const value of [
    " abc-123 ",
    '{"ticketId":"abc-123"}',
    "https://example.com/?ticketId=abc-123",
  ])
    assert.equal(getTicketId(value), "abc-123");
});
test("rejects malformed QR values instead of posting them", () => {
  for (const value of [
    "",
    "{}",
    "{bad",
    "https://example.com/ticket",
    "../admin",
    '{"ticketId":123}',
    "https://example.com/?ticketId=a%2Fb",
  ])
    assert.throws(() => getTicketId(value));
});
test("maps all integer status values and accepts direct or wrapped responses", () => {
  for (const [status, message] of [
    [1, "Checked in"],
    [2, "Already checked in"],
    [0, "Invalid ticket"],
    [7, "Invalid ticket"],
  ] as const) {
    const ticket = {
      ticketId: "abc",
      checkInStatus: status,
      errorMessage: "Invalid ticket",
    };
    assert.equal(resultMessage(parseCheckIn(ticket)), message);
    assert.deepEqual(parseCheckIn({ ticketCheckIn: ticket }), ticket);
  }
});
test("rejects malformed server responses", () => {
  for (const data of [
    null,
    {},
    { ticketId: "a", checkInStatus: "1", errorMessage: "" },
    { ticketId: "a", checkInStatus: 1.2, errorMessage: "" },
  ])
    assert.throws(() => parseCheckIn(data));
});

test("converts UTC check-in result times to the device time zone", () => {
  for (const [time, expected] of [
    ["16:03:15", "12:03 PM"],
    ["00:03:15", "8:03 PM"],
    ["12:03:15", "8:03 AM"],
  ]) {
    for (const status of [1, 2]) {
      const prefix = status === 1 ? "Checked in" : "Already checked in";
      assert.equal(
        resultMessage({
          ticketId: "abc",
          checkInStatus: status,
          errorMessage: "",
          checkInTime: `2025-07-05 ${time}`,
        }),
        `${prefix} at ${expected} EDT`,
      );
    }
  }
});

test("shows the reported December UTC check-in as 8:47 AM Eastern", (t) => {
  t.mock.method(Date.prototype, "getTimezoneOffset", () => 780);
  for (const checkInStatus of [1, 2]) {
    const prefix = checkInStatus === 1 ? "Checked in" : "Already checked in";
    assert.equal(
      resultMessage({
        ticketId: "abc",
        checkInStatus,
        checkInTime: "2026-12-01 13:47:24",
      }),
      `${prefix} at 8:47 AM EST`,
    );
  }
});

test("invalid tickets include the server error in results and missing-ID responses", () => {
  const errorMessage = "Ticket ID does not match event";
  assert.equal(
    resultMessage({ ticketId: "abc", checkInStatus: 3, errorMessage }),
    `Not a valid ticket number. ${errorMessage}`,
  );
  assert.equal(
    resultMessage({ ticketId: "abc", checkInStatus: 3, errorMessage: "" }),
    "Not a valid ticket number",
  );
  assert.throws(
    () => parseCheckIn({ ticketId: null, checkInStatus: 3, errorMessage }),
    { message: `Invalid ticket - ${errorMessage}` },
  );
  assert.throws(
    () =>
      parseCheckIn({
        ticketCheckIn: { ticketId: null, checkInStatus: 3, errorMessage },
      }),
    { message: `Invalid ticket - ${errorMessage}` },
  );
});
