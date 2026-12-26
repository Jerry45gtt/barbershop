import { DateTime } from "luxon";

export type MinuteInterval = { startMinute: number; endMinute: number };
export type WeeklySchedule = { isWorking: boolean; startMinute: number | null; endMinute: number | null; breakStart: number | null; breakEnd: number | null };
export type ScheduleException = { type: "DAY_OFF" | "VACATION" | "SICK_LEAVE" | "CUSTOM_HOURS" | "EXTRA_BREAK"; startMinute: number | null; endMinute: number | null };
export type BusyInterval = { startsAt: Date; endsAt: Date };
export type Slot = { startsAt: Date; endsAt: Date };
export type SlotInput = { date: string; timezone: string; durationMinutes: number; stepMinutes?: number; schedule: WeeklySchedule | null; exceptions: ScheduleException[]; busy: BusyInterval[]; now?: Date };

function interval(startMinute: number | null, endMinute: number | null): MinuteInterval {
  if (startMinute === null || endMinute === null || !Number.isInteger(startMinute) || !Number.isInteger(endMinute) || startMinute < 0 || endMinute > 1440 || startMinute >= endMinute) throw new Error("Некорректный интервал расписания");
  return { startMinute, endMinute };
}

/** A date with an offset change is rejected until repeated/missing wall times have a business policy. */
function localDay(date: string, timezone: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Некорректная дата");
  const start = DateTime.fromISO(date, { zone: timezone }).startOf("day");
  if (!start.isValid || start.toISODate() !== date) throw new Error("Некорректная дата или часовой пояс");
  const end = start.plus({ days: 1 });
  if (end.diff(start, "minutes").minutes !== 1440) throw new Error("Для дня перехода часов требуется отдельная настройка расписания");
  return start;
}

export function calculateSlots(input: SlotInput): Slot[] {
  const { date, timezone, durationMinutes, schedule, exceptions, busy } = input;
  const step = input.stepMinutes ?? 30;
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0 || durationMinutes > 1440 || !Number.isInteger(step) || step <= 0 || step > 1440) throw new Error("Некорректная длительность или шаг");
  const startOfDay = localDay(date, timezone);
  const now = input.now ?? new Date();
  if (!Number.isFinite(now.getTime())) throw new Error("Некорректное текущее время");
  if (exceptions.some((item) => ["DAY_OFF", "VACATION", "SICK_LEAVE"].includes(item.type))) return [];
  const custom = exceptions.filter((item) => item.type === "CUSTOM_HOURS");
  if (custom.length > 1) throw new Error("Несколько изменений рабочего времени на один день");
  const work = custom.length ? interval(custom[0].startMinute, custom[0].endMinute) : schedule?.isWorking ? interval(schedule.startMinute, schedule.endMinute) : null;
  if (!work) return [];
  const breaks: MinuteInterval[] = exceptions.filter((item) => item.type === "EXTRA_BREAK").map((item) => interval(item.startMinute, item.endMinute));
  if (schedule?.isWorking && (schedule.breakStart !== null || schedule.breakEnd !== null)) breaks.push(interval(schedule.breakStart, schedule.breakEnd));
  const blocked = busy.map((item) => {
    const start = item.startsAt.getTime();
    const end = item.endsAt.getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) throw new Error("Некорректная занятая запись");
    return { start, end };
  });
  const slots: Slot[] = [];
  for (let minute = work.startMinute; minute + durationMinutes <= work.endMinute; minute += step) {
    const endMinute = minute + durationMinutes;
    if (breaks.some((item) => minute < item.endMinute && endMinute > item.startMinute)) continue;
    const startsAt = startOfDay.plus({ minutes: minute }).toJSDate();
    const endsAt = startOfDay.plus({ minutes: endMinute }).toJSDate();
    if (startsAt.getTime() <= now.getTime() || blocked.some((item) => startsAt.getTime() < item.end && endsAt.getTime() > item.start)) continue;
    slots.push({ startsAt, endsAt });
  }
  return slots;
}
