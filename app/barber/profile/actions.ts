"use server";

import { redirect } from "next/navigation";
import { currentBarber } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";

export async function saveDescription(form: FormData) {
  const user = await currentBarber();
  if (!user) redirect("/barber");
  const description = form.get("description");
  if (typeof description !== "string" || description.length > 2000 || description.includes("\0")) redirect("/barber/profile?result=invalid");
  const updated = await prisma.barber.updateMany({
    where: { userId: user.id, active: true },
    data: { description: description.trim() },
  });
  redirect(`/barber/profile?result=${updated.count ? "saved" : "missing"}`);
}

export async function savePhotoOrder(id: string, form: FormData) {
  const user = await currentBarber();
  if (!user) redirect("/barber");
  const order = form.get("order");
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id) || typeof order !== "string" || !/^\d{1,9}$/.test(order)) redirect("/barber/profile?result=invalid");
  const updated = await prisma.barberPhoto.updateMany({
    where: { id, barber: { userId: user.id, active: true } },
    data: { sortOrder: Number(order) },
  });
  redirect(`/barber/profile?result=${updated.count ? "saved" : "missing"}`);
}
