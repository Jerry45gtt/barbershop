"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentAdmin } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { parseBarberInput } from "../../../lib/barber-input";

export async function saveBarber(form: FormData) {
  if (!await currentAdmin()) redirect("/admin");
  const input = parseBarberInput(form);
  const rawId = form.get("id");
  const id = typeof rawId === "string" ? rawId : "";
  if (!input || (id && !/^[A-Za-z0-9_-]{1,100}$/.test(id))) redirect("/admin/barbers?status=invalid");
  try {
    await prisma.$transaction(async (tx) => {
      if (input.userId) {
        const user = await tx.user.findUnique({ where: { id: input.userId }, select: { role: true } });
        if (!user || user.role !== "BARBER") throw new Error("Invalid barber account");
      }
      if (id) await tx.barber.update({ where: { id }, data: input });
      else await tx.barber.create({ data: input });
    });
  } catch (error) {
    console.error("Barber update failed", error instanceof Error ? error.name : "unknown error");
    redirect("/admin/barbers?status=error");
  }
  revalidatePath("/admin/barbers");
  redirect("/admin/barbers?status=saved");
}
