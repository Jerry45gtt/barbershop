import { prisma } from "../../../lib/prisma";

export async function GET() {
  try {
    const [services, barbers] = await Promise.all([
      prisma.service.findMany({ where: { active: true, barbers: { some: { barber: { active: true } } } }, orderBy: [{ category: "asc" }, { name: "asc" }], select: { id: true, name: true, category: true, durationMinutes: true, priceMinor: true, currency: true } }),
      prisma.barber.findMany({ where: { active: true, services: { some: { service: { active: true } } } }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, slug: true, timezone: true, services: { where: { service: { active: true } }, select: { serviceId: true } } } }),
    ]);
    return Response.json({ services, barbers: barbers.map(({ services: links, ...barber }) => ({ ...barber, serviceIds: links.map(({ serviceId }) => serviceId) })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Catalog lookup failed", error instanceof Error ? error.name : "unknown error");
    return Response.json({ error: "Не удалось загрузить список услуг и мастеров. Попробуйте позже." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
