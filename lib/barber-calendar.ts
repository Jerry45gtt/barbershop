import { DateTime } from "luxon";

export function barberCalendar(timezone: string, rawDay: unknown, rawView: unknown, now = new Date()) {
  const today = DateTime.fromJSDate(now, { zone: timezone }).startOf("day");
  const input = typeof rawDay === "string" && /^(?!0000)\d{4}-\d{2}-\d{2}$/.test(rawDay)
    ? DateTime.fromISO(rawDay, { zone: timezone })
    : today;
  const selected = input.isValid ? input : today;
  const view = rawView === "week" || rawView === "month" ? rawView : "day";
  const from = view === "month" ? selected.startOf("month") : view === "week" ? selected.startOf("week") : selected;
  const interval = view === "month" ? { months: 1 } : { days: view === "week" ? 7 : 1 };
  const until = from.plus(interval);
  const days = [];
  for (let day = from; day < until; day = day.plus({ days: 1 })) {
    days.push({ date: day.toISODate()!, number: day.day, weekday: day.weekday });
  }
  return {
    view, days, from: from.toJSDate(), until: until.toJSDate(),
    today: today.toISODate()!, selected: selected.toISODate()!,
    previous: from.minus(interval).toISODate()!, next: until.toISODate()!,
  };
}
