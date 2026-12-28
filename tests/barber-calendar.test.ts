import assert from "node:assert/strict";
import test from "node:test";
import { barberCalendar } from "../lib/barber-calendar";

test("день мастера определяется по его часовому поясу", () => {
  const now = new Date("2028-02-28T21:15:00Z");
  const calendar = barberCalendar("Asia/Tashkent", "2028-02-30", "day", now);
  assert.equal(calendar.today, "2028-02-29");
  assert.equal(calendar.from.toISOString(), "2028-02-28T19:00:00.000Z");
  assert.equal(calendar.next, "2028-03-01");
});

test("неделя начинается в понедельник, календарь включает високосный день", () => {
  const week = barberCalendar("Asia/Tashkent", "2028-02-29", "week");
  assert.equal(week.days.length, 7);
  assert.equal(week.days[0].date, "2028-02-28");
  assert.equal(week.next, "2028-03-06");
  const month = barberCalendar("Asia/Tashkent", "2028-02-29", "month");
  assert.equal(month.days.length, 29);
  assert.equal(month.days.at(-1)?.date, "2028-02-29");
  assert.equal(month.next, "2028-03-01");
});
