import type { Prisma, PrismaClient } from "@prisma/client";
import { DateTime } from "luxon";
import { calculateSlots } from "./slots";

type Database = PrismaClient | Prisma.TransactionClient;
export class AvailabilityNotFoundError extends Error {}
export class InvalidAvailabilityDateError extends Error {}

export function isBookableDay(day: DateTime, today: DateTime) {
  return day.isValid && today.isValid && day >= today && day <= today.plus({ days: 90 });
}

export async function getAvailability(db: Database, barberId: string, serviceId: string, date: string, now = new Date()) {
  const link = await db.barberService.findUnique({ where: { barberId_serviceId: { barberId, serviceId } }, include: { barber: true, service: true } });
  if (!link || !link.barber.active || !link.service.active) throw new AvailabilityNotFoundError();
  return getScheduleSlots(db, { barberId, timezone: link.barber.timezone, durationMinutes: link.service.durationMinutes, date, now });
}

export async function getScheduleSlots(db: Database, {
  barberId, timezone, durationMinutes, date, now = new Date(), excludeAppointmentId,
}: {
  barberId: string;
  timezone: string;
  durationMinutes: number;
  date: string;
  now?: Date;
  excludeAppointmentId?: string;
}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new InvalidAvailabilityDateError();
  const day = DateTime.fromISO(date, { zone: timezone }).startOf("day");
  const today = DateTime.fromJSDate(now, { zone: timezone }).startOf("day");
  if (day.toISODate() !== date || !isBookableDay(day, today)) throw new InvalidAvailabilityDateError();
  const [schedule, exceptions, appointments] = await Promise.all([
    db.weeklySchedule.findUnique({ where: { barberId_weekday: { barberId, weekday: day.weekday } } }),
    db.scheduleException.findMany({ where: { barberId, date: new Date(`${date}T00:00:00.000Z`) } }),
    db.appointment.findMany({ where: { barberId, id: excludeAppointmentId ? { not: excludeAppointmentId } : undefined, status: { in: ["PENDING", "CONFIRMED"] }, startsAt: { lt: day.plus({ days: 1 }).toJSDate() }, endsAt: { gt: day.toJSDate() } }, select: { startsAt: true, endsAt: true } }),
  ]);
  const slots = calculateSlots({ date, timezone, durationMinutes, schedule, exceptions, busy: appointments, now });
  return { timezone, slots };
}
