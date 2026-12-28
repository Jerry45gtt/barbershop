import Link from "next/link";
import { DateTime } from "luxon";
import { redirect } from "next/navigation";
import { currentBarber } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { saveDescription, savePhotoOrder } from "./actions";

export const dynamic = "force-dynamic";

export default async function BarberProfile({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const user = await currentBarber();
  if (!user) redirect("/barber");
  const barber = await prisma.barber.findFirst({
    where: { userId: user.id, active: true },
    select: { id: true, name: true, timezone: true, description: true, photos: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] } },
  });
  if (!barber) redirect("/barber");
  const start = DateTime.now().setZone(barber.timezone).startOf("month");
  const end = start.plus({ months: 1 });
  const owned = { barberId: barber.id, barber: { userId: user.id, active: true } };
  const [completed, noShow, reviews] = await Promise.all([
    prisma.appointment.count({ where: { ...owned, status: "COMPLETED", startsAt: { gte: start.toJSDate(), lt: end.toJSDate() } } }),
    prisma.appointment.count({ where: { ...owned, status: "NO_SHOW", startsAt: { gte: start.toJSDate(), lt: end.toJSDate() } } }),
    prisma.review.findMany({ where: { ...owned, published: true }, select: { id: true, authorName: true, rating: true, text: true, createdAt: true }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50 }),
  ]);
  const { result } = await searchParams;
  const message = result === "saved" ? "Изменения сохранены." : result === "invalid" ? "Проверьте введённые данные." : result === "missing" ? "Профиль или фотография недоступны." : "";
  return <main className="admin-page">
    <header className="admin-header"><Link className="logo" href="/barber">brava<span>✳</span></Link><span>ПРОФИЛЬ / МАСТЕР</span></header>
    <div className="admin-content">
      <Link className="barber-profile-link" href="/barber">← МОИ ЗАПИСИ</Link>
      <div className="admin-services-heading"><h1>Мой профиль<span className="dot">.</span></h1><p>{barber.name}</p></div>
      {message && <p className="admin-service-notice" role={result === "saved" ? "status" : "alert"}>{message}</p>}
      <section className="barber-agenda"><h2 className="barber-calendar-heading">Описание</h2>
        <form action={saveDescription} className="service-admin-form">
          <div className="admin-form-grid"><label className="admin-description">О СЕБЕ<textarea name="description" maxLength={2000} rows={5} defaultValue={barber.description} /></label></div>
          <button className="admin-save" type="submit">СОХРАНИТЬ <span>↗</span></button>
        </form>
      </section>
      <section className="barber-agenda"><h2 className="barber-calendar-heading">Портфолио</h2>
        <p className="admin-field-help">Задайте порядок фотографий числом. Меньшие числа показываются первыми.</p>
        {barber.photos.length === 0 && <p>Фотографий пока нет.</p>}
        {barber.photos.map((photo, index) => <form action={savePhotoOrder.bind(null, photo.id)} className="service-admin-form" key={photo.id}>
          <p>Фотография {index + 1}</p><a className="barber-client-link" href={photo.url} target="_blank" rel="noreferrer">Открыть фотографию ↗</a>
          <div className="admin-form-grid"><label>ПОРЯДОК<input type="number" name="order" min={0} max={999999999} required defaultValue={photo.sortOrder} /></label></div>
          <button className="admin-save" type="submit">СОХРАНИТЬ ПОРЯДОК <span>↗</span></button>
        </form>)}
      </section>
      <section className="barber-agenda"><h2 className="barber-calendar-heading">Этот месяц</h2>
        <p>Завершено визитов — {completed}</p><p>Неявок — {noShow}</p>
      </section>
      <section className="barber-agenda"><h2 className="barber-calendar-heading">Отзывы</h2>
        {reviews.length === 0 && <p>Опубликованных отзывов пока нет.</p>}
        {reviews.map((review) => <article className="barber-agenda" key={review.id}>
          <strong>{review.authorName} · {review.rating}/5</strong>
          <p>{review.text}</p>
          <time dateTime={review.createdAt.toISOString()}>{new Intl.DateTimeFormat("ru-RU", { timeZone: barber.timezone, dateStyle: "medium" }).format(review.createdAt)}</time>
        </article>)}
        {reviews.length === 50 && <p>Показаны последние 50 отзывов.</p>}
      </section>
    </div>
  </main>;
}
