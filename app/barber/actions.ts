"use server";

import { redirect } from "next/navigation";
import { currentBarber } from "../../lib/auth";
import { parseBookingInstant } from "../../lib/booking-input";
import { prisma } from "../../lib/prisma";

export async function setVisitOutcome(id: string, expectedStart: string, view: string, date: string, form: FormData) {
  const user = await currentBarber();
  if (!user) redirect("/barber");
  const query = new URLSearchParams({
    view: view === "week" ? "week" : "day",
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
  });
  const back = `/barber?${query}`;
  const status = form.get("status");
  const startsAt = parseBookingInstant(expectedStart);
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id) || !startsAt || (status !== "COMPLETED" && status !== "NO_SHOW")) {
    redirect(`${back}&result=invalid`);
  }

  let count: number;
  try {
    ({ count } = await prisma.appointment.updateMany({
      where: { id, startsAt, status: "CONFIRMED", barber: { userId: user.id, active: true } },
      data: { status },
    }));
  } catch (error) {
    console.error("Barber outcome update failed", error instanceof Error ? error.name : "unknown error");
    redirect(`${back}&result=error`);
  }
  redirect(`${back}&result=${count === 1 ? "saved" : "changed"}`);
}
