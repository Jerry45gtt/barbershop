import type { AppointmentStatus } from "@prisma/client";
import { DateTime } from "luxon";

export const appointmentCalendarZone = "Asia/Tashkent";

export const appointmentStatusLabels: Record<AppointmentStatus, string> = {
  PENDING: "Ожидает подтверждения",
  CONFIRMED: "Подтверждена",
  CANCELLED: "Отменена",
  COMPLETED: "Завершена",
  NO_SHOW: "Неявка",
};

const statusTransitions: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "NO_SHOW", "CANCELLED"],
  CANCELLED: [],
  COMPLETED: [],
  NO_SHOW: [],
};

export function isAppointmentStatus(value: unknown): value is AppointmentStatus {
  return typeof value === "string" && Object.hasOwn(appointmentStatusLabels, value);
}

export function nextAppointmentStatuses(status: AppointmentStatus): readonly AppointmentStatus[] {
  return statusTransitions[status];
}

export function appointmentPeriod(date: unknown, view: unknown, now = new Date()) {
  const today = DateTime.fromJSDate(now, { zone: appointmentCalendarZone }).startOf("day");
  const parsed = typeof date === "string" && /^(?!0000)\d{4}-\d{2}-\d{2}$/.test(date)
    ? DateTime.fromISO(date, { zone: appointmentCalendarZone })
    : today;
  const days = view === "week" ? 7 : 1;
  const start = parsed.isValid ? parsed : today;
  const end = start.plus({ days });
  return {
    date: start.toISODate()!,
    today: today.toISODate()!,
    view: days === 7 ? "week" : "day",
    previous: start.minus({ days }).toISODate()!,
    next: end.toISODate()!,
    start: start.toJSDate(),
    end: end.toJSDate(),
  };
}
