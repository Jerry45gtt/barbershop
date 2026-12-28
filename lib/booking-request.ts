import { appOrigin } from "./auth";
import { createBooking, SlotUnavailableError } from "./booking";
import { parseBookingRequest, parseBookingSlot } from "./booking-input";
import { prisma } from "./prisma";

const headers = { "Cache-Control": "no-store" };

function bookingError(error: string, status: number) {
  return Response.json({ error }, { status, headers });
}

export async function handleBookingRequest(request: Request, status: "PENDING" | "CONFIRMED") {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim();
  const origin = request.headers.get("origin");
  const url = new URL(request.url);
  const expectedOrigin = appOrigin() ?? `${url.protocol}//${request.headers.get("host") ?? url.host}`;
  if (origin && origin !== expectedOrigin) {
    return bookingError("Отправьте заявку со страницы записи BRAVA.", 403);
  }
  if (contentType !== "application/json") return bookingError("Некорректный формат заявки.", 415);

  try {
    const body = await request.json().catch(() => null);
    const clientId: unknown = status === "CONFIRMED" ? body?.clientId : undefined;
    const slot = parseBookingSlot(body);
    if (clientId !== undefined) {
      if (!slot || typeof clientId !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(clientId)) {
        return bookingError("Проверьте клиента и выбранное время.", 400);
      }
      if (!await prisma.client.findUnique({ where: { id: clientId }, select: { id: true } })) {
        return bookingError("Клиент не найден. Откройте список записей заново.", 404);
      }
      const booking = await createBooking(prisma, { ...slot, clientId }, status);
      return Response.json({ status: booking.status }, { status: 201, headers });
    }
    const input = parseBookingRequest(body);
    if (!input) return bookingError("Проверьте имя, номер телефона и выбранное время.", 400);
    const booking = await createBooking(prisma, input, status);
    return Response.json({ status: booking.status }, { status: 201, headers });
  } catch (error) {
    if (error instanceof SlotUnavailableError) return bookingError(error.message, 409);
    console.error("Booking request failed", error instanceof Error ? error.name : "unknown error");
    return bookingError("Не удалось сохранить заявку. Попробуйте ещё раз.", 503);
  }
}
