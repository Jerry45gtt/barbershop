import { handleBookingRequest } from "../../../lib/booking-request";

export async function POST(request: Request) {
  return handleBookingRequest(request, "PENDING");
}
