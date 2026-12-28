import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { appointmentStatusLabels } from "../../../../lib/admin-appointments";
import { currentBarber } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { saveClientNote } from "./actions";

export const dynamic = "force-dynamic";

const historyPageSize = 20;
const noteMessages = new Map([
  ["saved", "Заметка сохранена."],
  ["cleared", "Заметка удалена."],
  ["invalid", "Заметка должна содержать не более 2000 символов."],
  ["error", "Не удалось сохранить заметку. Попробуйте ещё раз."],
]);

export default async function BarberClientPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await currentBarber();
  if (!user) redirect("/barber");
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) notFound();
  const { page, result } = await searchParams;
  const pageNumber = typeof page === "string" && /^[1-9]\d{0,3}$/.test(page) ? Number(page) : 1;
  const ownedBarber = { userId: user.id, active: true };

  const client = await prisma.client.findUnique({
    where: { id, appointments: { some: { barber: ownedBarber } } },
    select: {
      name: true,
      notes: { where: { barber: ownedBarber }, select: { text: true }, take: 1 },
      appointments: {
        where: { barber: ownedBarber },
        select: {
          id: true, startsAt: true, status: true,
          barber: { select: { timezone: true } },
          service: { select: { name: true } },
        },
        orderBy: [{ startsAt: "desc" }, { id: "desc" }],
        skip: (pageNumber - 1) * historyPageSize,
        take: historyPageSize + 1,
      },
    },
  });
  if (!client) notFound();

  const appointments = client.appointments.slice(0, historyPageSize);
  const hasNext = client.appointments.length > historyPageSize && pageNumber < 9999;
  const noteMessage = typeof result === "string" ? noteMessages.get(result) : undefined;

  return <main className="admin-page">
    <header className="admin-header"><Link className="logo" href="/barber">brava<span>✳</span></Link><span>КЛИЕНТ / МАСТЕР</span></header>
    <div className="admin-content">
      <Link className="barber-profile-link" href="/barber">← К МОИМ ЗАПИСЯМ</Link>
      <div className="admin-services-heading"><h1>{client.name}<span className="dot">.</span></h1></div>
      <section aria-labelledby="client-note-heading" className="barber-agenda">
        <h2 id="client-note-heading" className="barber-calendar-heading">Личная заметка</h2>
        <form action={saveClientNote.bind(null, id)} className="service-admin-form">
          <div className="admin-form-grid">
            <label className="admin-description">ЗАМЕТКА<textarea name="note" rows={5} maxLength={2000} defaultValue={client.notes[0]?.text ?? ""} /></label>
          </div>
          <p className="admin-field-help">Заметку видите только вы. Чтобы удалить её, сохраните пустое поле.</p>
          {noteMessage && <p className="admin-field-help" role={result === "saved" || result === "cleared" ? "status" : "alert"}>{noteMessage}</p>}
          <button className="admin-save" type="submit">СОХРАНИТЬ ЗАМЕТКУ <span>↗</span></button>
        </form>
      </section>
      <section aria-labelledby="client-visits-heading" className="barber-agenda">
        <h2 id="client-visits-heading" className="barber-calendar-heading">Визиты к вам</h2>
        {appointments.length > 0 ? <ul className="barber-visit-list">
          {appointments.map((visit) => <li key={visit.id}>
            <time dateTime={visit.startsAt.toISOString()}>{new Intl.DateTimeFormat("ru-RU", {
              timeZone: visit.barber.timezone, dateStyle: "medium", timeStyle: "short",
            }).format(visit.startsAt)}</time>
            <strong>{visit.service.name}</strong>
            <span>{appointmentStatusLabels[visit.status]}</span>
          </li>)}
        </ul> : <p>На этой странице визитов нет.</p>}
        {(pageNumber > 1 || hasNext) && <nav className="appointment-navigation" aria-label="Страницы истории визитов">
          {pageNumber > 1 && <Link className="barber-profile-link" href={`/barber/clients/${id}?page=${pageNumber - 1}`}>← Назад</Link>}
          {hasNext && <Link className="barber-profile-link" href={`/barber/clients/${id}?page=${pageNumber + 1}`}>Дальше →</Link>}
        </nav>}
      </section>
    </div>
  </main>;
}
