import { AvailabilityNotFoundError, getAvailability, InvalidAvailabilityDateError } from "../../../lib/availability";
import { prisma } from "../../../lib/prisma";

const headers = { "Cache-Control": "no-store" };
const idPattern = /^[a-zA-Z0-9_-]{1,100}$/;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const barberId = params.get("barberId") ?? "";
  const serviceId = params.get("serviceId") ?? "";
  const date = params.get("date") ?? "";
  if (!idPattern.test(barberId) || !idPattern.test(serviceId) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return Response.json({ error: "Укажите мастера, услугу и дату в формате YYYY-MM-DD." }, { status: 400, headers });
  try {
    const result = await getAvailability(prisma, barberId, serviceId, date);
    return Response.json(result, { headers });
  } catch (error) {
    if (error instanceof InvalidAvailabilityDateError) return Response.json({ error: "Выберите дату в пределах ближайших 90 дней." }, { status: 400, headers });
    if (error instanceof AvailabilityNotFoundError) return Response.json({ error: "Мастер или услуга недоступны." }, { status: 404, headers });
    console.error("Availability lookup failed", error instanceof Error ? error.name : "unknown error");
    return Response.json({ error: "Не удалось получить доступное время. Попробуйте позже." }, { status: 503, headers });
  }
}
