import { Prisma, PrismaClient } from "@prisma/client";
import { DateTime } from "luxon";
import { calculateSlots } from "./slots";

export class SlotUnavailableError extends Error {
  readonly status = 409;
  constructor() { super("Это время уже недоступно. Выберите другое время, день или мастера."); this.name = "SlotUnavailableError"; }
}

export type CreateBookingInput = { barberId: string; serviceId: string; clientId: string; startsAt: Date };

/** Server-side entry point; callers must validate identity and access before calling. */
export async function createBooking(prisma: PrismaClient, input: CreateBookingInput) {
  if (!input.barberId || !input.serviceId || !input.clientId || !Number.isFinite(input.startsAt.getTime())) throw new Error("Некорректные данные записи");
  try {
    return await prisma.$transaction(async (tx) => {
      const link = await tx.barberService.findUnique({ where: { barberId_serviceId: { barberId: input.barberId, serviceId: input.serviceId } }, include: { barber: true, service: true } });
      if (!link || !link.barber.active || !link.service.active) throw new SlotUnavailableError();
      const local = DateTime.fromJSDate(input.startsAt, { zone: link.barber.timezone });
      if (!local.isValid) throw new Error("Некорректный часовой пояс мастера");
      const date = local.toISODate();
      if (!date) throw new Error("Некорректная дата записи");
      const dayStart = local.startOf("day");
      const [schedule, exceptions, appointments] = await Promise.all([
        tx.weeklySchedule.findUnique({ where: { barberId_weekday: { barberId: input.barberId, weekday: local.weekday } } }),
        tx.scheduleException.findMany({ where: { barberId: input.barberId, date: new Date(`${date}T00:00:00.000Z`) } }),
        tx.appointment.findMany({ where: { barberId: input.barberId, status: { in: ["PENDING", "CONFIRMED"] }, startsAt: { lt: dayStart.plus({ days: 1 }).toJSDate() }, endsAt: { gt: dayStart.toJSDate() } }, select: { startsAt: true, endsAt: true } }),
      ]);
      const available = calculateSlots({ date, timezone: link.barber.timezone, durationMinutes: link.service.durationMinutes, schedule, exceptions, busy: appointments });
      const slot = available.find((item) => item.startsAt.getTime() === input.startsAt.getTime());
      if (!slot) throw new SlotUnavailableError();
      return tx.appointment.create({ data: { barberId: input.barberId, serviceId: input.serviceId, clientId: input.clientId, startsAt: slot.startsAt, endsAt: slot.endsAt, status: "PENDING", priceMinor: link.service.priceMinor, currency: link.service.currency } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof SlotUnavailableError) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && (error.code === "P2034" || /appointment_no_overlap|23P01/i.test(`${error.message} ${JSON.stringify(error.meta ?? {})}`))) throw new SlotUnavailableError();
    throw error;
  }
}
