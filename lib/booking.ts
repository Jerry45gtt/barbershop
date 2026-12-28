import { Prisma, PrismaClient } from "@prisma/client";
import { DateTime } from "luxon";
import { getScheduleSlots, InvalidAvailabilityDateError } from "./availability";

export class SlotUnavailableError extends Error {
  readonly status = 409;
  constructor() { super("Это время уже недоступно. Выберите другое время, день или мастера."); this.name = "SlotUnavailableError"; }
}

export function isBookingConflict(error: unknown) {
  if (error instanceof SlotUnavailableError || error instanceof InvalidAvailabilityDateError) return true;
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") return true;
  if (error instanceof Prisma.PrismaClientKnownRequestError || error instanceof Prisma.PrismaClientUnknownRequestError) {
    const details = error instanceof Prisma.PrismaClientKnownRequestError
      ? `${error.message} ${JSON.stringify(error.meta ?? {})}`
      : error.message;
    return /\b(?:appointment_no_overlap|23P01|40001)\b/i.test(details);
  }
  return false;
}

type BookingContact = { name: string; phone: string };
export type CreateBookingInput = { barberId: string; serviceId: string; startsAt: Date } & (
  { clientId: string; contact?: never } | { clientId?: never; contact: BookingContact }
);

/** Server-side entry point; callers must validate identity and access before calling. */
export async function createBooking(prisma: PrismaClient, input: CreateBookingInput, status: "PENDING" | "CONFIRMED" = "PENDING") {
  if (!input.barberId || !input.serviceId || !(input.clientId || input.contact) || !Number.isFinite(input.startsAt.getTime())) throw new Error("Некорректные данные записи");
  try {
    return await prisma.$transaction(async (tx) => {
      const link = await tx.barberService.findUnique({ where: { barberId_serviceId: { barberId: input.barberId, serviceId: input.serviceId } }, include: { barber: true, service: true } });
      if (!link || !link.barber.active || !link.service.active) throw new SlotUnavailableError();
      const local = DateTime.fromJSDate(input.startsAt, { zone: link.barber.timezone });
      if (!local.isValid) throw new Error("Некорректный часовой пояс мастера");
      const date = local.toISODate();
      if (!date) throw new Error("Некорректная дата записи");
      const { slots } = await getScheduleSlots(tx, {
        date, barberId: input.barberId, timezone: link.barber.timezone, durationMinutes: link.service.durationMinutes,
      });
      const slot = slots.find((item) => item.startsAt.getTime() === input.startsAt.getTime());
      if (!slot) throw new SlotUnavailableError();
      const client = input.contact
        ? await tx.client.create({ data: input.contact, select: { id: true } })
        : { id: input.clientId };
      return tx.appointment.create({ data: { barberId: input.barberId, serviceId: input.serviceId, clientId: client.id, startsAt: slot.startsAt, endsAt: slot.endsAt, status, priceMinor: link.service.priceMinor, currency: link.service.currency } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (isBookingConflict(error)) throw new SlotUnavailableError();
    throw error;
  }
}
