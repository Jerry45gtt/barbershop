import { currentAdmin } from "../../../../lib/auth";
import { handleBookingRequest } from "../../../../lib/booking-request";

export async function POST(request: Request) {
  if (!await currentAdmin()) {
    return Response.json({ error: "Войдите в админ-панель и попробуйте снова." }, {
      status: 401, headers: { "Cache-Control": "no-store" },
    });
  }

  return handleBookingRequest(request, "CONFIRMED");
}
