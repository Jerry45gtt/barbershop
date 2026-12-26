import test from "node:test";
import assert from "node:assert/strict";
import { calculateSlots, type SlotInput } from "../lib/slots";

const base: SlotInput = { date: "2026-12-28", timezone: "Asia/Tashkent", durationMinutes: 60, schedule: { isWorking: true, startMinute: 600, endMinute: 900, breakStart: 720, breakEnd: 780 }, exceptions: [], busy: [], now: new Date("2026-12-27T00:00:00Z") };
const times = (input: SlotInput) => calculateSlots(input).map((slot) => slot.startsAt.toISOString());

test("график, обед и длительность услуги", () => {
  assert.deepEqual(times(base), ["2026-12-28T05:00:00.000Z", "2026-12-28T05:30:00.000Z", "2026-12-28T06:00:00.000Z", "2026-12-28T08:00:00.000Z", "2026-12-28T08:30:00.000Z", "2026-12-28T09:00:00.000Z"]);
});

test("занятый интервал не блокирует прилегающие слоты", () => {
  const result = times({ ...base, busy: [{ startsAt: new Date("2026-12-28T06:00:00Z"), endsAt: new Date("2026-12-28T07:00:00Z") }] });
  assert.deepEqual(result, ["2026-12-28T05:00:00.000Z", "2026-12-28T08:00:00.000Z", "2026-12-28T08:30:00.000Z", "2026-12-28T09:00:00.000Z"]);
});

test("выходной имеет приоритет над дополнительной сменой", () => {
  assert.deepEqual(times({ ...base, exceptions: [{ type: "DAY_OFF", startMinute: null, endMinute: null }, { type: "CUSTOM_HOURS", startMinute: 600, endMinute: 720 }] }), []);
  for (const type of ["VACATION", "SICK_LEAVE"] as const) assert.deepEqual(times({ ...base, exceptions: [{ type, startMinute: null, endMinute: null }] }), []);
});

test("разовая смена в выходной и дополнительный перерыв", () => {
  const result = times({ ...base, schedule: null, exceptions: [{ type: "CUSTOM_HOURS", startMinute: 600, endMinute: 780 }, { type: "EXTRA_BREAK", startMinute: 660, endMinute: 690 }] });
  assert.deepEqual(result, ["2026-12-28T05:00:00.000Z", "2026-12-28T06:30:00.000Z", "2026-12-28T07:00:00.000Z"]);
});

test("время в прошлом не предлагается", () => {
  assert.deepEqual(times({ ...base, now: new Date("2026-12-28T08:00:00Z") }), ["2026-12-28T08:30:00.000Z", "2026-12-28T09:00:00.000Z"]);
});

test("некорректные интервалы, даты и переход часов отклоняются", () => {
  assert.throws(() => calculateSlots({ ...base, stepMinutes: 0 }));
  assert.throws(() => calculateSlots({ ...base, date: "2026-02-30" }));
  assert.throws(() => calculateSlots({ ...base, timezone: "Europe/Berlin", date: "2026-03-29" }));
  assert.throws(() => calculateSlots({ ...base, exceptions: [{ type: "EXTRA_BREAK", startMinute: 100, endMinute: 90 }] }));
  assert.throws(() => calculateSlots({ ...base, exceptions: [{ type: "CUSTOM_HOURS", startMinute: 600, endMinute: 700 }, { type: "CUSTOM_HOURS", startMinute: 800, endMinute: 900 }] }));
});
