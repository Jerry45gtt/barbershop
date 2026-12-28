import { DateTime } from "luxon";
import { appointmentCalendarZone } from "../../../../../../lib/admin-appointments";
import { authOrigin, currentAdmin } from "../../../../../../lib/auth";
import { InvalidAvailabilityDateError } from "../../../../../../lib/availability";
import { SlotUnavailableError } from "../../../../../../lib/booking";
import { parseBookingInstant } from "../../../../../../lib/booking-input";
import { prisma } from "../../../../../../lib/prisma";
import { getRescheduleSlots, getVisitForReschedule, rescheduleVisit, VisitChangedError, VisitNotFoundError } from "../../../../../../lib/reschedule";

const headers = { "Cache-Control": "no-store" };
const idPattern = /^[A-Za-z0-9_-]{1,100}$/;
type Context = { params: Promise<{ id: string }> };

function failure(error: string, status: number, code?: string) {
  return Response.json({ error, code }, { status, headers });
}

function handleFailure(error: unknown) {
  if (error instanceof VisitNotFoundError) return failure("Запись не найдена.", 404);
  if (error instanceof VisitChangedError) return failure("Запись изменилась или её больше нельзя перенести. Откройте её заново.", 409, "VISIT_CHANGED");
  if (error instanceof InvalidAvailabilityDateError) return failure("Выберите дату в пределах ближайших 90 дней.", 400);
  if (error instanceof SlotUnavailableError) return failure("Это время уже недоступно. Выберите другое.", 409, "SLOT_UNAVAILABLE");
  console.error("Reschedule request failed", error instanceof Error ? error.name : "unknown error");
  return failure("Не удалось обработать перенос. Попробуйте позже.", 503);
}

export async function GET(request: Request, { params }: Context) {
  try {
    if (!await currentAdmin()) return failure("Войдите в админ-панель.", 401);
    const { id } = await params;
    if (!idPattern.test(id)) return failure("Запись не найдена.", 404);
    const date = new URL(request.url).searchParams.get("date") ?? "";
    const visit = await getVisitForReschedule(prisma, id);
    return Response.json(await getRescheduleSlots(prisma, visit, date), { headers });
  } catch (error) {
    return handleFailure(error);
  }
}

export async function POST(request: Request, { params }: Context) {
  try {
    if (!await currentAdmin()) return failure("Войдите в админ-панель.", 401);
    if (request.headers.get("origin") !== authOrigin()) return failure("Откройте форму переноса в BRAVA.", 403);
    const { id } = await params;
    if (!idPattern.test(id)) return failure("Запись не найдена.", 404);
    const body: { expectedStart?: unknown; startsAt?: unknown } | null = await request.json().catch(() => null);
    const expectedStart = parseBookingInstant(body?.expectedStart);
    const startsAt = parseBookingInstant(body?.startsAt);
    if (!expectedStart || !startsAt) return failure("Укажите новое время визита.", 400);

    const saved = await rescheduleVisit(prisma, id, expectedStart, startsAt);
    const calendarDate = DateTime.fromJSDate(saved.startsAt, { zone: appointmentCalendarZone }).toISODate();
    return Response.json({ ...saved, calendarDate }, { headers });
  } catch (error) {
    return handleFailure(error);
  }
}
