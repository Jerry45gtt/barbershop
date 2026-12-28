"use server";

import { redirect } from "next/navigation";
import { appointmentPeriod, isAppointmentStatus, nextAppointmentStatuses } from "../../../lib/admin-appointments";
import { currentAdmin } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";

export async function updateAppointmentStatus(id: string, form: FormData) {
  if (!await currentAdmin()) redirect("/admin");
  const current = form.get("currentStatus");
  const next = form.get("nextStatus");
  const period = appointmentPeriod(form.get("date"), form.get("view"));
  const query = new URLSearchParams({ date: period.date, view: period.view });
  const barber = form.get("barber");
  if (typeof barber === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(barber)) query.set("barber", barber);
  const status = form.get("status");
  if (isAppointmentStatus(status)) query.set("status", status);
  const page = form.get("page");
  if (typeof page === "string" && /^[1-9]\d{0,3}$/.test(page)) query.set("page", page);
  const url = `/admin/appointments?${query}`;

  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id) || !isAppointmentStatus(current) || !isAppointmentStatus(next)
    || !nextAppointmentStatuses(current).includes(next)) redirect(`${url}&result=invalid`);

  let count: number;
  try {
    ({ count } = await prisma.appointment.updateMany({
      where: { id, status: current },
      data: { status: next },
    }));
  } catch (error) {
    console.error("Appointment status update failed", error instanceof Error ? error.name : "unknown error");
    redirect(`${url}&result=error`);
  }
  redirect(`${url}&result=${count ? "saved" : "changed"}`);
}
