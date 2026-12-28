"use server";

import { Prisma } from "@prisma/client";
import { DateTime } from "luxon";
import { redirect } from "next/navigation";
import { currentBarber } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { parseScheduleException } from "../../../lib/schedule-input";

export async function addException(form: FormData) {
  const user = await currentBarber();
  if (!user) redirect("/barber");
  const input = parseScheduleException(form);
  if (!input) redirect("/barber/schedule?result=invalid");
  let result: string;
  try {
    result = await prisma.$transaction(async (tx) => {
      const barber = await tx.barber.findFirst({ where: { userId: user.id, active: true }, select: { id: true, timezone: true } });
      if (!barber) return "missing";
      const date = input.date.toISOString().slice(0, 10);
      const start = DateTime.fromISO(date, { zone: barber.timezone }).startOf("day");
      const end = start.plus({ days: 1 });
      if (!start.isValid || end.diff(start, "minutes").minutes !== 1440) return "invalid";
      if (input.type === "CUSTOM_HOURS" && await tx.scheduleException.findFirst({
        where: { barberId: barber.id, date: input.date, type: "CUSTOM_HOURS" }, select: { id: true },
      })) return "duplicate";
      const visits = await tx.appointment.findMany({
        where: { barberId: barber.id, status: { in: ["PENDING", "CONFIRMED"] }, startsAt: { lt: end.toJSDate() }, endsAt: { gt: start.toJSDate() } },
        select: { startsAt: true, endsAt: true },
      });
      const conflicts = visits.some((visit) => {
        const from = (visit.startsAt.getTime() - start.toMillis()) / 60000;
        const to = (visit.endsAt.getTime() - start.toMillis()) / 60000;
        if (input.type === "CUSTOM_HOURS") return from < input.startMinute! || to > input.endMinute!;
        if (input.type === "EXTRA_BREAK") return from < input.endMinute! && to > input.startMinute!;
        return true;
      });
      if (conflicts) return "conflict";
      await tx.scheduleException.create({ data: { barberId: barber.id, ...input } });
      return "saved";
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    console.error("Barber schedule exception failed", error instanceof Error ? error.name : "unknown error");
    redirect("/barber/schedule?result=error");
  }
  redirect(`/barber/schedule?result=${result}`);
}

export async function removeException(id: string) {
  const user = await currentBarber();
  if (!user) redirect("/barber");
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) redirect("/barber/schedule?result=invalid");
  try {
    const removed = await prisma.scheduleException.deleteMany({
      where: { id, barber: { userId: user.id, active: true } },
    });
    redirect(`/barber/schedule?result=${removed.count ? "removed" : "missing"}`);
  } catch (error) {
    if (error instanceof Error && "digest" in error && typeof error.digest === "string" && error.digest.startsWith("NEXT_REDIRECT")) throw error;
    console.error("Barber schedule exception delete failed", error instanceof Error ? error.name : "unknown error");
    redirect("/barber/schedule?result=error");
  }
}
