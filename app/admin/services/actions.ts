"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentAdmin } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { parseServiceInput } from "../../../lib/service-input";

export async function saveService(form: FormData) {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin");
  const input = parseServiceInput(form);
  const rawId = form.get("id");
  const id = typeof rawId === "string" ? rawId : "";
  if (!input || (id && !/^[A-Za-z0-9_-]{1,100}$/.test(id))) redirect("/admin/services?status=invalid");
  const { barberIds, ...data } = input;
  try {
    await prisma.$transaction(async (tx) => {
      const count = await tx.barber.count({ where: { id: { in: barberIds } } });
      if (count !== barberIds.length) throw new Error("Invalid barber selection");
      const service = id ? await tx.service.update({ where: { id }, data }) : await tx.service.create({ data });
      await tx.barberService.deleteMany({ where: { serviceId: service.id } });
      if (barberIds.length) await tx.barberService.createMany({ data: barberIds.map((barberId) => ({ barberId, serviceId: service.id })) });
    });
  } catch (error) {
    console.error("Service update failed", error instanceof Error ? error.name : "unknown error");
    redirect("/admin/services?status=error");
  }
  revalidatePath("/admin/services");
  redirect("/admin/services?status=saved");
}
