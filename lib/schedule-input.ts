import type { ScheduleExceptionType } from "@prisma/client";

export const scheduleExceptionLabels = {
  DAY_OFF: "Выходной",
  VACATION: "Отпуск",
  SICK_LEAVE: "Больничный",
  CUSTOM_HOURS: "Разовая смена",
  EXTRA_BREAK: "Дополнительный перерыв",
} satisfies Record<ScheduleExceptionType, string>;

function parseTime(value: FormDataEntryValue | null): number | null {
  if (value === "24:00") return 1440;
  if (typeof value !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function parseScheduleDay(form: FormData) {
  const day = form.get("weekday");
  if (typeof day !== "string" || !/^[1-7]$/.test(day)) return null;
  const weekday = Number(day);
  const isWorking = form.get("isWorking") === "on";
  if (!isWorking) return { weekday, isWorking, startMinute: null, endMinute: null, breakStart: null, breakEnd: null };

  const startMinute = parseTime(form.get("start"));
  const endMinute = parseTime(form.get("end"));
  if (startMinute === null || endMinute === null || startMinute >= endMinute) return null;

  const rawBreakStart = form.get("breakStart");
  const rawBreakEnd = form.get("breakEnd");
  if (rawBreakStart === "" && rawBreakEnd === "") {
    return { weekday, isWorking, startMinute, endMinute, breakStart: null, breakEnd: null };
  }

  const breakStart = parseTime(rawBreakStart);
  const breakEnd = parseTime(rawBreakEnd);
  if (breakStart === null || breakEnd === null || breakStart < startMinute || breakEnd > endMinute || breakStart >= breakEnd) return null;
  return { weekday, isWorking, startMinute, endMinute, breakStart, breakEnd };
}
export function parseScheduleException(form: FormData) {
  const dateString = form.get("date");
  const rawType = form.get("type");
  const rawNote = form.get("note");
  if (typeof dateString !== "string" || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(dateString)) return null;
  if (typeof rawType !== "string" || !Object.hasOwn(scheduleExceptionLabels, rawType)) return null;
  if (rawNote !== null && typeof rawNote !== "string") return null;
  const date = new Date(`${dateString}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dateString) return null;
  const type = rawType as ScheduleExceptionType;
  const note = rawNote?.trim() || null;
  if (note && note.length > 500) return null;

  if (type === "CUSTOM_HOURS" || type === "EXTRA_BREAK") {
    const startMinute = parseTime(form.get("start"));
    const endMinute = parseTime(form.get("end"));
    if (startMinute === null || endMinute === null || startMinute >= endMinute) return null;
    return { date, type, startMinute, endMinute, note };
  }

  return { date, type, startMinute: null, endMinute: null, note };
}
