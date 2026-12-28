"use server";

import { Prisma } from "@prisma/client";
import { notFound, redirect } from "next/navigation";
import { currentBarber } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";

export async function saveClientNote(clientId: string, form: FormData) {
  const user = await currentBarber();
  if (!user) redirect("/barber");
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(clientId)) notFound();
  const url = `/barber/clients/${clientId}`;
  const raw = form.get("note");
  if (typeof raw !== "string" || raw.length > 2000 || raw.includes("\0")) redirect(`${url}?result=invalid`);
  const text = raw.trim();

  let saved: boolean;
  try {
    saved = await prisma.$transaction(async (tx) => {
      const visit = await tx.appointment.findFirst({
        where: { clientId, barber: { userId: user.id, active: true } },
        select: { barberId: true },
      });
      if (!visit) return false;
      const key = { barberId: visit.barberId, clientId };
      if (text) {
        await tx.clientNote.upsert({
          where: { barberId_clientId: key },
          create: { ...key, text },
          update: { text },
        });
      } else {
        await tx.clientNote.deleteMany({ where: key });
      }
      return true;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    console.error("Barber client note update failed", error instanceof Error ? error.name : "unknown error");
    redirect(`${url}?result=error`);
  }
  if (!saved) notFound();
  redirect(`${url}?result=${text ? "saved" : "cleared"}`);
}
