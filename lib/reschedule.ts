import { Prisma, type PrismaClient } from "@prisma/client";
import { DateTime } from "luxon";
import { getScheduleSlots } from "./availability";
import { isBookingConflict, SlotUnavailableError } from "./booking";

export class VisitNotFoundError extends Error {}
export class VisitChangedError extends Error {}

type Database = PrismaClient | Prisma.TransactionClient;

export async function getVisitForReschedule(db: Database, id: string) {
  const visit = await db.appointment.findUnique({
    where: { id },
    select: {
      id: true, barberId: true, startsAt: true, endsAt: true, status: true,
      barber: { select: { name: true, timezone: true, active: true } },
      service: { select: { name: true } },
    },
  });
  if (!visit) throw new VisitNotFoundError();
  if (!visit.barber.active || (visit.status !== "PENDING" && visit.status !== "CONFIRMED")) {
    throw new VisitChangedError();
  }
  return visit;
}

type ReschedulableVisit = Awaited<ReturnType<typeof getVisitForReschedule>>;

export async function getRescheduleSlots(db: Database, visit: ReschedulableVisit, date: string) {
  const { timezone, slots } = await getScheduleSlots(db, {
    barberId: visit.barberId,
    timezone: visit.barber.timezone,
    date,
    durationMinutes: (visit.endsAt.getTime() - visit.startsAt.getTime()) / 60_000,
    excludeAppointmentId: visit.id,
  });
  return { timezone, slots: slots.filter((slot) => slot.startsAt.getTime() !== visit.startsAt.getTime()) };
}

export async function rescheduleVisit(prisma: PrismaClient, id: string, expectedStart: Date, startsAt: Date) {
  try {
    return await prisma.$transaction(async (tx) => {
      const visit = await getVisitForReschedule(tx, id);
      if (visit.startsAt.getTime() !== expectedStart.getTime()) throw new VisitChangedError();

      const date = DateTime.fromJSDate(startsAt, { zone: visit.barber.timezone }).toISODate();
      if (!date) throw new SlotUnavailableError();
      const { slots } = await getRescheduleSlots(tx, visit, date);
      const slot = slots.find((option) => option.startsAt.getTime() === startsAt.getTime());
      if (!slot) throw new SlotUnavailableError();

      const { count } = await tx.appointment.updateMany({
        where: { id, status: visit.status, startsAt: expectedStart },
        data: { startsAt: slot.startsAt, endsAt: slot.endsAt },
      });
      if (count !== 1) throw new VisitChangedError();
      return slot;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (isBookingConflict(error)) throw new SlotUnavailableError();
    throw error;
  }
}
