import assert from "node:assert/strict";
import test from "node:test";
import { parseScheduleDay, parseScheduleException } from "../lib/schedule-input";

function scheduleForm(overrides: Record<string, string> = {}) {
  const form = new FormData();
  const data = { weekday: "2", isWorking: "on", start: "14:00", end: "24:00", breakStart: "17:00", breakEnd: "18:00", ...overrides };
  for (const [key, value] of Object.entries(data)) form.set(key, value);
  return form;
}

test("недельный график сохраняет местное время и допускает полночь в конце смены", () => {
  assert.deepEqual(parseScheduleDay(scheduleForm()), {
    weekday: 2, isWorking: true, startMinute: 840, endMinute: 1440, breakStart: 1020, breakEnd: 1080,
  });
  assert.equal(parseScheduleDay(scheduleForm({ breakStart: "", breakEnd: "" }))?.breakStart, null);
});

function exceptionForm(overrides: Record<string, string> = {}) {
  const form = new FormData();
  const data = { date: "2028-02-29", type: "CUSTOM_HOURS", start: "18:00", end: "24:00", note: " Вечерняя смена ", ...overrides };
  for (const [key, value] of Object.entries(data)) form.set(key, value);
  return form;
}

test("исключения сохраняют календарную дату и время разовой смены или перерыва", () => {
  assert.deepEqual(parseScheduleException(exceptionForm()), {
    date: new Date("2028-02-29T00:00:00.000Z"), type: "CUSTOM_HOURS", startMinute: 1080, endMinute: 1440, note: "Вечерняя смена",
  });
  assert.equal(parseScheduleException(exceptionForm({ type: "EXTRA_BREAK", end: "18:30" }))?.endMinute, 1110);
  for (const type of ["DAY_OFF", "VACATION", "SICK_LEAVE"]) {
    const closed = parseScheduleException(exceptionForm({ type }));
    assert.equal(closed?.type, type);
    assert.equal(closed?.startMinute, null);
    assert.equal(closed?.endMinute, null);
  }
});

test("исключения отклоняют несуществующие даты, неверные типы и интервалы", () => {
  assert.equal(parseScheduleException(exceptionForm({ date: "2027-02-29" })), null);
  assert.equal(parseScheduleException(exceptionForm({ type: "toString" })), null);
  assert.equal(parseScheduleException(exceptionForm({ type: "EXTRA_BREAK", end: "" })), null);
  assert.equal(parseScheduleException(exceptionForm({ end: "17:00" })), null);
  assert.equal(parseScheduleException(exceptionForm({ note: "x".repeat(501) })), null);
});

test("выходной очищает часы, а некорректные смены и перерывы отклоняются", () => {
  const dayOff = scheduleForm();
  dayOff.delete("isWorking");
  assert.deepEqual(parseScheduleDay(dayOff), {
    weekday: 2, isWorking: false, startMinute: null, endMinute: null, breakStart: null, breakEnd: null,
  });
  assert.equal(parseScheduleDay(scheduleForm({ start: "24:00" })), null);
  assert.equal(parseScheduleDay(scheduleForm({ breakStart: "13:00" })), null);
  assert.equal(parseScheduleDay(scheduleForm({ breakEnd: "" })), null);
  assert.equal(parseScheduleDay(scheduleForm({ weekday: "8" })), null);
});
