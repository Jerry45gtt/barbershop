import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { DateTime } from "luxon";
import { createBooking, SlotUnavailableError } from "../../lib/booking";

const url = process.env.TEST_DATABASE_URL;

test("два клиента не могут одновременно занять один слот", async () => {
  if (!url) throw new Error("Укажите TEST_DATABASE_URL отдельной тестовой базы с применёнными миграциями.");
  const databaseName = decodeURIComponent(new URL(url).pathname.slice(1));
  if (!/test/i.test(databaseName)) throw new Error("В целях безопасности имя тестовой базы должно содержать test.");
  const prisma = new PrismaClient({ datasources: { db: { url } } });
  const id = `integration-${randomUUID()}`;
  const start = DateTime.now().setZone("Asia/Tashkent").plus({ days: 14 }).startOf("day").plus({ hours: 10 });
  try {
    await prisma.barber.create({ data: { id, name: "Тест", slug: id, timezone: "Asia/Tashkent", schedules: { create: { weekday: start.weekday, isWorking: true, startMinute: 600, endMinute: 1080 } } } });
    await prisma.service.create({ data: { id, name: "Тест", category: "Тест", durationMinutes: 60, priceMinor: 1000, currency: "UZS", barbers: { create: { barberId: id } } } });
    await prisma.client.createMany({ data: [{ id: `${id}-1`, name: "Тест 1" }, { id: `${id}-2`, name: "Тест 2" }] });
    const results = await Promise.allSettled([1, 2].map((i) => createBooking(prisma, { barberId: id, serviceId: id, clientId: `${id}-${i}`, startsAt: start.toJSDate() })));
    assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
    const rejected = results.find((result): result is PromiseRejectedResult => result.status === "rejected");
    assert.ok(rejected?.reason instanceof SlotUnavailableError, `Ожидался конфликт слота, получено: ${String(rejected?.reason)}`);
    assert.equal(await prisma.appointment.count({ where: { barberId: id, status: { in: ["PENDING", "CONFIRMED"] } } }), 1);
  } finally {
    await prisma.appointment.deleteMany({ where: { barberId: id } });
    await prisma.barber.deleteMany({ where: { id } });
    await prisma.service.deleteMany({ where: { id } });
    await prisma.client.deleteMany({ where: { id: { in: [`${id}-1`, `${id}-2`] } } });
    await prisma.$disconnect();
  }
});
