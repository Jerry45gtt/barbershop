import { PrismaClient, Role } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function seedDemoBarber() {
  const email = process.env.SEED_BARBER_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_BARBER_PASSWORD;
  if (!email && !password) return;
  if (!email || !password || password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Укажите SEED_BARBER_EMAIL и SEED_BARBER_PASSWORD длиной не менее 12 символов и не более 72 байт UTF-8.");
  }

  const barberId = "demo-barber-1";
  const passwordHash = await hash(password, 12);
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { email }, update: {}, create: { email, passwordHash, role: Role.BARBER },
      select: { id: true, role: true, passwordHash: true, barber: { select: { id: true } } },
    });
    if (user.role !== Role.BARBER || !user.passwordHash || (user.barber && user.barber.id !== barberId)) {
      throw new Error("Демоаккаунт мастера уже используется в другом профиле.");
    }
    const linked = await tx.barber.updateMany({
      where: { id: barberId, OR: [{ userId: null }, { userId: user.id }] },
      data: { userId: user.id },
    });
    if (linked.count !== 1) throw new Error("У демомастера уже есть другой аккаунт.");
  });
  console.log("Демоаккаунт мастера привязан к профилю.");
}

async function main() {
  const services = [
    { id: "demo-haircut", name: "Мужская стрижка", category: "Стрижки", durationMinutes: 60, priceMinor: 200000, currency: "UZS" },
    { id: "demo-beard", name: "Стрижка и борода", category: "Комплекс", durationMinutes: 90, priceMinor: 300000, currency: "UZS" },
  ];
  for (const service of services) {
    await prisma.service.upsert({ where: { id: service.id }, update: {}, create: service });
  }
  for (const item of [{ id: "demo-barber-1", name: "Алексей", slug: "alexey" }, { id: "demo-barber-2", name: "Тимур", slug: "timur" }]) {
    const barber = await prisma.barber.upsert({ where: { id: item.id }, update: {}, create: { ...item, description: "Демонстрационный профиль мастера" } });
    for (const service of services) {
      await prisma.barberService.upsert({ where: { barberId_serviceId: { barberId: barber.id, serviceId: service.id } }, update: {}, create: { barberId: barber.id, serviceId: service.id } });
    }
    for (let weekday = 1; weekday <= 7; weekday++) {
      const isWorking = weekday <= 5;
      await prisma.weeklySchedule.upsert({ where: { barberId_weekday: { barberId: barber.id, weekday } }, update: {}, create: { barberId: barber.id, weekday, isWorking, startMinute: isWorking ? 600 : null, endMinute: isWorking ? 1200 : null, breakStart: isWorking ? 840 : null, breakEnd: isWorking ? 900 : null } });
    }
    const reviewId = `demo-review-${barber.id}`;
    await prisma.review.upsert({ where: { id: reviewId }, update: {}, create: { id: reviewId, barberId: barber.id, authorName: "Демо-клиент", rating: 5, text: "Отличная работа!", published: false } });
  }
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (email || password) {
    if (!email || !password || password.length < 12 || Buffer.byteLength(password, "utf8") > 72) throw new Error("Укажите SEED_ADMIN_EMAIL и SEED_ADMIN_PASSWORD длиной не менее 12 символов и не более 72 байт UTF-8.");
    await prisma.user.upsert({ where: { email }, update: {}, create: { email, passwordHash: await hash(password, 12), role: Role.ADMIN } });
    console.log("Начальный администратор создан или уже существует.");
  } else {
    console.log("Администратор не создан: задайте SEED_ADMIN_EMAIL и SEED_ADMIN_PASSWORD.");
  }
  await seedDemoBarber();
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => { await prisma.$disconnect(); });

