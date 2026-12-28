import Link from "next/link";
import { DateTime } from "luxon";
import { appointmentStatusLabels } from "../../lib/admin-appointments";
import { currentBarber, roleOrigin } from "../../lib/auth";
import { barberCalendar } from "../../lib/barber-calendar";
import { prisma } from "../../lib/prisma";
import { scheduleExceptionLabels } from "../../lib/schedule-input";
import { setVisitOutcome } from "./actions";

export const dynamic = "force-dynamic";

const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const loginMessages = new Map([
  ["invalid", "Проверьте email и пароль мастера."],
  ["limited", "Слишком много попыток. Попробуйте через 15 минут."],
  ["unavailable", "Не удалось выполнить вход. Попробуйте позже."],
]);
const outcomeMessages = new Map([
  ["saved", "Статус визита обновлён."],
  ["changed", "Запись изменилась или недоступна. Проверьте её текущий статус."],
  ["invalid", "Выберите допустимый статус визита."],
  ["error", "Не удалось обновить статус. Попробуйте ещё раз."],
]);

function visitUrl(view: string, date: string) {
  return `/barber?${new URLSearchParams({ view, date })}`;
}

function wallTime(minutes: number | null) {
  if (minutes === null) return "";
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function Login({ status, unavailable }: { status?: string; unavailable: boolean }) {
  const message = status ? loginMessages.get(status) : undefined;
  return <div className="admin-login">
    <div><h1>Кабинет<br/><em>мастера.</em></h1><p>Войдите, чтобы увидеть свой график и записи клиентов.</p></div>
    <div className="admin-login-box">
      <h2>Вход</h2>
      {!roleOrigin("BARBER") || unavailable ? <p className="admin-alert">
        {unavailable ? "База данных недоступна. Попробуйте позже." : "Вход для мастеров пока не настроен."}
      </p> : <>
        {message && <p className="admin-alert" role="alert">{message}</p>}
        <form action="/api/barber/login" method="post">
          <label htmlFor="barber-email">EMAIL</label>
          <input id="barber-email" name="email" type="email" autoComplete="username" required maxLength={254} />
          <label htmlFor="barber-password">ПАРОЛЬ</label>
          <input id="barber-password" name="password" type="password" autoComplete="current-password" required maxLength={72} />
          <button type="submit">ВОЙТИ <span>↗</span></button>
        </form>
      </>}
    </div>
  </div>;
}

async function loadCalendar(userId: string, rawDay: unknown, rawView: unknown) {
  const profile = await prisma.barber.findUnique({
    where: { userId, active: true },
    select: { id: true, name: true, timezone: true },
  });
  if (!profile) return null;
  const calendar = barberCalendar(profile.timezone, rawDay, rawView);
  const ownedProfile = { userId, active: true };
  const fromDate = new Date(`${calendar.days[0].date}T00:00:00Z`);
  const untilDate = new Date(`${calendar.next}T00:00:00Z`);
  const [visits, schedule, exceptions] = await Promise.all([
    prisma.appointment.findMany({
      where: { barberId: profile.id, barber: ownedProfile, startsAt: { gte: calendar.from, lt: calendar.until } },
      select: { id: true, startsAt: true, endsAt: true, status: true, client: { select: { id: true, name: true } }, service: { select: { name: true } } },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    }),
    prisma.weeklySchedule.findMany({ where: { barberId: profile.id, barber: ownedProfile } }),
    prisma.scheduleException.findMany({
      where: { barberId: profile.id, barber: ownedProfile, date: { gte: fromDate, lt: untilDate } },
      orderBy: [{ date: "asc" }, { startMinute: "asc" }],
    }),
  ]);
  return { profile, calendar, visits, schedule, exceptions };
}

function Calendar({ data, result }: { data: NonNullable<Awaited<ReturnType<typeof loadCalendar>>>; result?: string }) {
  const { profile, calendar, visits, schedule, exceptions } = data;
  const dayFormat = new Intl.DateTimeFormat("ru-RU", { timeZone: "UTC", weekday: "long", day: "numeric", month: "short" });
  const timeFormat = new Intl.DateTimeFormat("ru-RU", { timeZone: profile.timezone, hour: "2-digit", minute: "2-digit" });
  const monthFormat = new Intl.DateTimeFormat("ru-RU", { timeZone: profile.timezone, month: "long", year: "numeric" });
  const visitsByDate = new Map<string, typeof visits>();
  for (const visit of visits) {
    const date = DateTime.fromJSDate(visit.startsAt, { zone: profile.timezone }).toISODate()!;
    const dayVisits = visitsByDate.get(date);
    if (dayVisits) dayVisits.push(visit);
    else visitsByDate.set(date, [visit]);
  }
  const exceptionsByDate = new Map<string, typeof exceptions>();
  for (const exception of exceptions) {
    const date = exception.date.toISOString().slice(0, 10);
    const dayExceptions = exceptionsByDate.get(date);
    if (dayExceptions) dayExceptions.push(exception);
    else exceptionsByDate.set(date, [exception]);
  }
  const periodTabs = [
    { view: "day", label: "Сегодня", date: calendar.today },
    { view: "week", label: "Неделя", date: calendar.selected },
    { view: "month", label: "Календарь", date: calendar.selected },
  ];
  const outcomeMessage = result ? outcomeMessages.get(result) : undefined;

  return <>
    <div className="admin-services-heading">
      <h1>Мои записи<span className="dot">.</span></h1>
      <p>{profile.name} · {profile.timezone}</p>
      <Link className="barber-profile-link" href="/barber/schedule">ИЗМЕНИТЬ ГРАФИК ↗</Link>
      <Link className="barber-profile-link" href="/barber/profile">МОЙ ПРОФИЛЬ ↗</Link>
    </div>
    {outcomeMessage && <p className="admin-service-notice" role={result === "saved" ? "status" : "alert"}>{outcomeMessage}</p>}
    <nav className="appointment-navigation" aria-label="Вид календаря">
      {periodTabs.map(({ view, label, date }) => <Link key={view} className="barber-profile-link" href={visitUrl(view, date)}
        aria-current={view === calendar.view && (view !== "day" || date === calendar.selected) ? "page" : undefined}>{label}</Link>)}
    </nav>
    <nav className="appointment-navigation" aria-label="Период">
      <Link className="barber-profile-link" href={visitUrl(calendar.view, calendar.previous)}>← Предыдущий период</Link>
      <Link className="barber-profile-link" href={visitUrl(calendar.view, calendar.next)}>Следующий период →</Link>
    </nav>
    {calendar.view === "month" ? (
      <section aria-label="Календарь визитов">
        <h2 className="barber-calendar-heading">{monthFormat.format(calendar.from)}</h2>
        <div className="barber-calendar">
          {weekdays.map((day) => <span key={day} className="barber-calendar-weekday">{day}</span>)}
          {calendar.days.map((day, index) => (
            <Link key={day.date} href={visitUrl("day", day.date)} className="barber-calendar-day"
              style={index === 0 ? { gridColumnStart: day.weekday } : undefined}
              aria-current={day.date === calendar.today ? "date" : undefined}
              aria-label={`${dayFormat.format(new Date(`${day.date}T00:00:00Z`))}, визитов: ${visitsByDate.get(day.date)?.length ?? 0}`}>
              <strong>{day.number}</strong>
              <span>{visitsByDate.get(day.date)?.length ?? "—"}</span>
            </Link>
          ))}
        </div>
      </section>
    ) : calendar.days.map((day) => {
      const work = schedule.find((item) => item.weekday === day.weekday);
      const adjustments = exceptionsByDate.get(day.date) ?? [];
      const closing = adjustments.find((item) => item.type === "DAY_OFF" || item.type === "VACATION" || item.type === "SICK_LEAVE");
      const shift = adjustments.find((item) => item.type === "CUSTOM_HOURS");
      const actualWork = shift ?? (work?.isWorking ? work : null);
      const dayVisits = visitsByDate.get(day.date) ?? [];
      const regularBreak = work?.isWorking && work.breakStart !== null && work.breakEnd !== null;
      const extraBreaks = adjustments.filter((item) => item.type === "EXTRA_BREAK");
      return <section key={day.date} className="barber-agenda">
        <h2 className="barber-calendar-heading">{dayFormat.format(new Date(`${day.date}T00:00:00Z`))}</h2>
        <p className="barber-agenda-hours">
          {closing ? scheduleExceptionLabels[closing.type] : actualWork ? `${wallTime(actualWork.startMinute)}–${wallTime(actualWork.endMinute)}` : "Выходной"}
        </p>
        {!closing && actualWork && (regularBreak || extraBreaks.length > 0) && <ul className="barber-agenda-breaks">
          {regularBreak && <li>Перерыв {wallTime(work.breakStart)}–{wallTime(work.breakEnd)}</li>}
          {extraBreaks.map((item) => <li key={item.id}>Дополнительный перерыв {wallTime(item.startMinute)}–{wallTime(item.endMinute)}</li>)}
        </ul>}
        {dayVisits.length ? <ul className="barber-visit-list">
          {dayVisits.map((visit) => <li key={visit.id}>
            <span>{timeFormat.format(visit.startsAt)}–{timeFormat.format(visit.endsAt)}</span>
            <div><strong>{visit.service.name}</strong><br />
              <Link className="barber-client-link" href={`/barber/clients/${visit.client.id}`}>{visit.client.name}</Link>
            </div>
            <div>
              <span>{appointmentStatusLabels[visit.status]}</span>
              {visit.status === "CONFIRMED" && <form className="appointment-actions barber-visit-actions"
                action={setVisitOutcome.bind(null, visit.id, visit.startsAt.toISOString(), calendar.view, calendar.selected)}>
                <button type="submit" name="status" value="COMPLETED">Завершён</button>
                <button type="submit" name="status" value="NO_SHOW">Неявка</button>
              </form>}
            </div>
          </li>)}
        </ul> : <p>Записей нет.</p>}
      </section>;
    })}
  </>;
}

export default async function BarberPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const session = await currentBarber().then((user) => ({ user, unavailable: false }))
    .catch(() => ({ user: null, unavailable: true }));
  const dashboard = session.user
    ? await loadCalendar(session.user.id, params.date, params.view).then((data) => ({ data, unavailable: false }))
      .catch(() => ({ data: null, unavailable: true }))
    : null;
  return <main className="admin-page">
    <header className="admin-header"><Link className="logo" href="/">brava<span>✳</span></Link><span>КАБИНЕТ МАСТЕРА</span></header>
    <div className="admin-content">
      {!session.user ? <Login status={typeof params.status === "string" ? params.status : undefined} unavailable={session.unavailable} /> : <>
        <form action="/api/barber/logout" method="post"><button className="admin-logout" type="submit">ВЫЙТИ ↗</button></form>
        {dashboard?.data ? <Calendar data={dashboard.data} result={typeof params.result === "string" ? params.result : undefined} /> : <p className="admin-alert" role="alert">
          {dashboard?.unavailable ? "Не удалось загрузить график. Попробуйте позже." : "К аккаунту ещё не привязан активный профиль мастера. Обратитесь к администратору."}
        </p>}
      </>}
    </div>
  </main>;
}
