import "server-only";
import { prisma } from "./prisma";

export async function listPublicBarbers() {
  return prisma.barber.findMany({
    where: { active: true },
    select: { id: true, slug: true, name: true, description: true, photoUrl: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }, { id: "asc" }],
  });
}

export async function publicBarber(slug: string) {
  return prisma.barber.findFirst({
    where: { slug, active: true },
    select: {
      name: true, slug: true, description: true, photoUrl: true,
      photos: { select: { id: true, url: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
    },
  });
}

export function safePhotoUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
