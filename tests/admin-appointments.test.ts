import assert from "node:assert/strict";
import test from "node:test";
import { appointmentPeriod, isAppointmentStatus, nextAppointmentStatuses } from "../lib/admin-appointments";

test("день и неделя используют календарные границы Ташкента", () => {
  const now = new Date("2028-02-28T21:30:00Z");
  const day = appointmentPeriod("2028-02-30", "day", now);
  assert.equal(day.date, "2028-02-29");
  assert.equal(day.start.toISOString(), "2028-02-28T19:00:00.000Z");
  assert.equal(day.end.toISOString(), "2028-02-29T19:00:00.000Z");
  const week = appointmentPeriod(day.date, "week", now);
  assert.equal(week.previous, "2028-02-22");
  assert.equal(week.next, "2028-03-07");
});

test("изменение статуса разрешено только для активных записей", () => {
  assert.equal(isAppointmentStatus("toString"), false);
  assert.equal(isAppointmentStatus("CONFIRMED"), true);
  assert.deepEqual(nextAppointmentStatuses("PENDING"), ["CONFIRMED", "CANCELLED"]);
  assert.deepEqual(nextAppointmentStatuses("CONFIRMED"), ["COMPLETED", "NO_SHOW", "CANCELLED"]);
  for (const status of ["CANCELLED", "COMPLETED", "NO_SHOW"] as const) {
    assert.deepEqual(nextAppointmentStatuses(status), []);
  }
});
