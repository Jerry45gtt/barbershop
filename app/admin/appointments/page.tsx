import Link from "next/link";
import { redirect } from "next/navigation";
import { appointmentCalendarZone, appointmentPeriod, appointmentStatusLabels, isAppointmentStatus, nextAppointmentStatuses } from "../../../lib/admin-appointments";
import { currentAdmin } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { updateAppointmentStatus } from "./actions";

export const dynamic = "force-dynamic";

const pageSize = 50;
const time = new Intl.DateTimeFormat("ru-RU", { timeZone: appointmentCalendarZone, hour: "2-digit", minute: "2-digit" });
const dateLabel = new Intl.DateTimeFormat("ru-RU", { timeZone: appointmentCalendarZone, day: "numeric", month: "short" });
const actionLabels = {
  PENDING: "Вернуть на рассмотрение",
  CONFIRMED: "Подтвердить",
  CANCELLED: "Отменить",
  COMPLETED: "Завершить",
  NO_SHOW: "Отметить неявку",
};

const results = new Map([
  ["saved", "Статус обновлён."],
  ["changed", "Запись уже изменилась. Проверьте её текущий статус."],
  ["invalid", "Этот переход статуса недоступен."],
  ["error", "Не удалось обновить статус. Попробуйте ещё раз."],
]);

async function loadAppointments({
  start, end, barber, status, page,
}: {
  start: Date;
  end: Date;
  barber?: string;
  status?: keyof typeof appointmentStatusLabels;
  page: number;
}) {
  const [barbers, appointments] = await Promise.all([
    prisma.barber.findMany({ select: { id: true, name: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    prisma.appointment.findMany({
      where: { startsAt: { gte: start, lt: end }, barberId: barber, status },
      select: {
        id: true, startsAt: true, endsAt: true, status: true,
        barber: { select: { name: true } },
        service: { select: { name: true } },
        client: { select: { id: true, name: true, phone: true } },
      },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize + 1,
    }),
  ]);
  return { barbers, appointments: appointments.slice(0, pageSize), hasNextPage: appointments.length > pageSize };
}

export default async function AdminAppointmentsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!await currentAdmin()) redirect("/admin");
  const params = await searchParams;
  const period = appointmentPeriod(params.date, params.view);
  const barber = typeof params.barber === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(params.barber) ? params.barber : undefined;
  const status = isAppointmentStatus(params.status) ? params.status : undefined;
  const page = typeof params.page === "string" && /^[1-9]\d{0,3}$/.test(params.page) ? Number(params.page) : 1;
  const result = typeof params.result === "string" ? results.get(params.result) : undefined;
  const data = await loadAppointments({ ...period, barber, status, page }).catch((error: unknown) => {
    console.error("Appointment list failed", error instanceof Error ? error.name : "unknown error");
    return null;
  });

  function href(date: string, pageNumber = 1) {
    const query = new URLSearchParams({ date, view: period.view });
    if (barber) query.set("barber", barber);
    if (status) query.set("status", status);
    if (pageNumber > 1) query.set("page", String(pageNumber));
    return `/admin/appointments?${query}`;
  }

  return (
    <main className="admin-page">
      <header className="admin-header"><Link className="logo" href="/admin">brava<span>✳</span></Link><span>ЗАПИСИ / АДМИН</span></header>
      <div className="admin-content">
        <Link className="barber-profile-link" href="/admin">← В АДМИН-ПАНЕЛЬ</Link>
        <div className="admin-services-heading">
          <h1>Записи<span className="dot">.</span></h1>
          <p>Время визитов указано по Ташкенту.</p>
          <Link className="barber-profile-link" href="/admin/appointments/new">СОЗДАТЬ ЗАПИСЬ ↗</Link>
        </div>
        {result && <p className="admin-service-notice" role={params.result === "saved" ? "status" : "alert"}>{result}</p>}
        {data ? <>
          <form method="get" className="service-admin-form">
            <div className="admin-form-grid">
              <label>ДАТА НАЧАЛА<input type="date" name="date" required defaultValue={period.date} /></label>
              <label>ПЕРИОД<select name="view" defaultValue={period.view}><option value="day">Один день</option><option value="week">Семь дней</option></select></label>
              <label>МАСТЕР<select name="barber" defaultValue={barber ?? ""}>
                <option value="">Все мастера</option>
                {data.barbers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                {barber && !data.barbers.some((item) => item.id === barber) && <option value={barber}>Мастер не найден</option>}
              </select></label>
              <label>СТАТУС<select name="status" defaultValue={status ?? ""}>
                <option value="">Все статусы</option>
                {Object.entries(appointmentStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select></label>
            </div>
            <button className="admin-save" type="submit">ПОКАЗАТЬ ЗАПИСИ <span>↗</span></button>
          </form>
          <nav className="appointment-navigation" aria-label="Выбор периода записей">
            <Link className="barber-profile-link" href={href(period.previous)}>← Предыдущий период</Link>
            <Link className="barber-profile-link" href={href(period.today)}>Сегодня</Link>
            <Link className="barber-profile-link" href={href(period.next)}>Следующий период →</Link>
          </nav>
          {data.appointments.length ? (
            <div className="appointment-table-scroll" role="region" aria-label="Список визитов" tabIndex={0}>
              <table className="appointment-table">
                <caption>Визиты за выбранный период</caption>
                <thead><tr><th scope="col">Время</th><th scope="col">Клиент</th><th scope="col">Мастер</th><th scope="col">Услуга</th><th scope="col">Статус</th><th scope="col">Действия</th></tr></thead>
                <tbody>
                  {data.appointments.map((visit) => {
                    const actions = nextAppointmentStatuses(visit.status);
                    return (
                      <tr key={visit.id}>
                        <td><time dateTime={visit.startsAt.toISOString()}>{dateLabel.format(visit.startsAt)} · {time.format(visit.startsAt)}</time><br/><time dateTime={visit.endsAt.toISOString()}>до {time.format(visit.endsAt)}</time></td>
                        <td>{visit.client.name}{visit.client.phone && <><br/>{visit.client.phone}</>}</td>
                        <td>{visit.barber.name}</td>
                        <td>{visit.service.name}</td>
                        <td>{appointmentStatusLabels[visit.status]}</td>
                        <td>{actions.length ? <form action={updateAppointmentStatus.bind(null, visit.id)} className="appointment-actions">
                          <input type="hidden" name="currentStatus" value={visit.status} />
                          <input type="hidden" name="date" value={period.date} />
                          <input type="hidden" name="view" value={period.view} />
                          <input type="hidden" name="barber" value={barber ?? ""} />
                          <input type="hidden" name="status" value={status ?? ""} />
                          <input type="hidden" name="page" value={page} />
                          {actions.map((next) => <button key={next} type="submit" name="nextStatus" value={next}>{actionLabels[next]}</button>)}
                        </form> : "—"}
                          {actions.length > 0 && <Link className="barber-profile-link" href={`/admin/appointments/${visit.id}/reschedule`}>ПЕРЕНЕСТИ ↗</Link>}
                          <Link className="barber-profile-link" href={`/admin/appointments/new?client=${encodeURIComponent(visit.client.id)}`}>ПОВТОРНАЯ ЗАПИСЬ ↗</Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <p role="status">На этой странице нет записей по выбранным фильтрам.</p>}
          {(page > 1 || data.hasNextPage) && <nav className="appointment-navigation" aria-label="Страницы визитов">
            {page > 1 && <Link className="barber-profile-link" href={href(period.date, page - 1)}>← Предыдущая страница</Link>}
            {data.hasNextPage && page < 9999 && <Link className="barber-profile-link" href={href(period.date, page + 1)}>Следующая страница →</Link>}
          </nav>}
        </> : <p className="admin-alert" role="alert">Не удалось загрузить записи. Попробуйте позже.</p>}
      </div>
    </main>
  );
}
