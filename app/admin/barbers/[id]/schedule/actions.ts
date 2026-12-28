"use server";

import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { currentAdmin } from "../../../../../lib/auth";
import { prisma } from "../../../../../lib/prisma";
import { parseScheduleDay, parseScheduleException } from "../../../../../lib/schedule-input";

const idPattern = /^[A-Za-z0-9_-]{1,100}$/;

export async function saveScheduleDay(barberId: string, form: FormData) {
  if (!await currentAdmin()) redirect("/admin");
  if (!idPattern.test(barberId)) redirect("/admin/barbers");

  const url = `/admin/barbers/${barberId}/schedule`;
  const day = parseScheduleDay(form);
  if (!day) redirect(`${url}?status=invalid`);

  const { weekday, ...hours } = day;
  try {
    await prisma.weeklySchedule.upsert({
      where: { barberId_weekday: { barberId, weekday } },
      create: { barberId, weekday, ...hours },
      update: hours,
    });
  } catch (error) {
    console.error("Weekly schedule update failed", error instanceof Error ? error.name : "unknown error");
    redirect(`${url}?status=error`);
  }
  redirect(`${url}?status=saved`);
}

export async function saveScheduleException(barberId: string, exceptionId: string | null, form: FormData) {
  if (!await currentAdmin()) redirect("/admin");
  if (!idPattern.test(barberId)) redirect("/admin/barbers");
  const url = `/admin/barbers/${barberId}/schedule`;
  const exception = parseScheduleException(form);
  if (!exception || (exceptionId !== null && !idPattern.test(exceptionId))) redirect(`${url}?status=exception-invalid#exceptions`);

  let result: "exception-saved" | "exception-duplicate" | "exception-missing";
  try {
    result = await prisma.$transaction(async (tx) => {
      if (exception.type === "CUSTOM_HOURS") {
        const existingShift = await tx.scheduleException.findFirst({
          where: { barberId, date: exception.date, type: "CUSTOM_HOURS", id: exceptionId ? { not: exceptionId } : undefined },
          select: { id: true },
        });
        if (existingShift) return "exception-duplicate";
      }
      if (exceptionId) {
        const update = await tx.scheduleException.updateMany({
          where: { id: exceptionId, barberId },
          data: exception,
        });
        if (update.count === 0) return "exception-missing";
      } else {
        await tx.scheduleException.create({ data: { barberId, ...exception } });
      }
      return "exception-saved";
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      redirect(`${url}?status=exception-retry#exceptions`);
    }
    console.error("Schedule exception update failed", error instanceof Error ? error.name : "unknown error");
    redirect(`${url}?status=exception-error#exceptions`);
  }
  redirect(`${url}?status=${result}#exceptions`);
}

export async function removeScheduleException(barberId: string, exceptionId: string) {
  if (!await currentAdmin()) redirect("/admin");
  if (!idPattern.test(barberId)) redirect("/admin/barbers");
  const url = `/admin/barbers/${barberId}/schedule`;
  if (!idPattern.test(exceptionId)) redirect(`${url}?status=exception-invalid#exceptions`);
  let count: number;
  try {
    ({ count } = await prisma.scheduleException.deleteMany({ where: { id: exceptionId, barberId } }));
  } catch (error) {
    console.error("Schedule exception delete failed", error instanceof Error ? error.name : "unknown error");
    redirect(`${url}?status=exception-error#exceptions`);
  }
  redirect(`${url}?status=${count ? "exception-removed" : "exception-missing"}#exceptions`);
}
