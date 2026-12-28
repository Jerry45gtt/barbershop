import type { ScheduleException } from "@prisma/client";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentAdmin } from "../../../../../lib/auth";
import { prisma } from "../../../../../lib/prisma";
import { scheduleExceptionLabels } from "../../../../../lib/schedule-input";
import { removeScheduleException, saveScheduleDay, saveScheduleException } from "./actions";

export const dynamic = "force-dynamic";

const weekdays = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];

const exceptionMessages = new Map([
  ["exception-saved", "Исключение сохранено."],
  ["exception-removed", "Исключение удалено."],
  ["exception-invalid", "Проверьте дату, тип и время. Для смены или перерыва укажите начало и конец."],
  ["exception-duplicate", "На эту дату уже есть разовая смена. Измените её в списке."],
  ["exception-missing", "Исключение больше не существует."],
  ["exception-retry", "График изменился во время сохранения. Проверьте список и повторите действие."],
  ["exception-error", "Не удалось изменить исключение. Попробуйте ещё раз."],
]);

function formatTime(minute?: number | null) {
  if (minute == null) return "";
  const hours = String(Math.floor(minute / 60)).padStart(2, "0");
  const minutes = String(minute % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function ExceptionForm({ barberId, exception }: { barberId: string; exception?: ScheduleException }) {
  const save = saveScheduleException.bind(null, barberId, exception?.id ?? null);
  return (
    <form action={save} className="service-admin-form">
      <fieldset>
        <legend>Исключение на один день</legend>
        <div className="admin-form-grid">
          <label>ДАТА<input name="date" type="date" required defaultValue={exception?.date.toISOString().slice(0, 10)} /></label>
          <label>
            ТИП
            <select name="type" defaultValue={exception?.type ?? "DAY_OFF"}>
              {Object.entries(scheduleExceptionLabels).map(([type, label]) => <option value={type} key={type}>{label}</option>)}
            </select>
          </label>
          <label>НАЧАЛО<input name="start" maxLength={5} placeholder="10:00" defaultValue={formatTime(exception?.startMinute)} /></label>
          <label>КОНЕЦ<input name="end" maxLength={5} placeholder="18:00" defaultValue={formatTime(exception?.endMinute)} /></label>
          <label className="admin-description">ЗАМЕТКА<textarea name="note" rows={2} maxLength={500} defaultValue={exception?.note ?? ""} /></label>
        </div>
        <p className="admin-field-help">Время требуется для разовой смены и дополнительного перерыва. Остальные типы закрывают весь день.</p>
      </fieldset>
      <button className="admin-save" type="submit">{exception ? "СОХРАНИТЬ ИЗМЕНЕНИЯ" : "ДОБАВИТЬ ИСКЛЮЧЕНИЕ"} <span>↗</span></button>
    </form>
  );
}

export default async function BarberSchedulePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  if (!await currentAdmin()) redirect("/admin");
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) notFound();
  const barber = await prisma.barber.findUnique({
    where: { id },
    select: {
      name: true,
      timezone: true,
      schedules: true,
      exceptions: { orderBy: [{ date: "desc" }, { startMinute: "asc" }, { id: "asc" }] },
    },
  });
  if (!barber) notFound();

  const { status } = await searchParams;
  const message = status === "saved" ? "График сохранён."
    : status === "invalid" ? "Проверьте часы работы и перерыва. Перерыв должен целиком попадать в смену."
    : status === "error" ? "Не удалось сохранить график. Попробуйте ещё раз."
    : "";
  const saveDay = saveScheduleDay.bind(null, id);
  const exceptionMessage = status ? exceptionMessages.get(status) : undefined;

  return (
    <main className="admin-page">
      <header className="admin-header"><Link className="logo" href="/admin">brava<span>✳</span></Link><span>ГРАФИК / АДМИН</span></header>
      <div className="admin-content">
        <Link className="barber-profile-link" href="/admin/barbers">← К СПИСКУ МАСТЕРОВ</Link>
        <div className="admin-services-heading">
          <h1>График<span className="dot">.</span></h1>
          <p>{barber.name} · {barber.timezone}. Указывайте местное время в формате ЧЧ:ММ. Конец дня можно указать как 24:00.</p>
        </div>
        {message && <p className="admin-service-notice" role={status === "saved" ? "status" : "alert"}>{message}</p>}
        {weekdays.map((label, index) => {
          const weekday = index + 1;
          const day = barber.schedules.find((row) => row.weekday === weekday);
          return (
            <details className="admin-service-item" key={weekday}>
              <summary>
                <span>{day?.isWorking ? `${formatTime(day.startMinute)}–${formatTime(day.endMinute)}` : "ВЫХОДНОЙ"}</span>
                <strong>{label}</strong>
                <span>РЕДАКТИРОВАТЬ ↗</span>
              </summary>
              <form action={saveDay} className="service-admin-form">
                <input type="hidden" name="weekday" value={weekday} />
                <label className="admin-active"><input type="checkbox" name="isWorking" defaultChecked={day?.isWorking ?? false} /> Рабочий день</label>
                <fieldset>
                  <legend>Часы работы и перерыв</legend>
                  <div className="admin-form-grid">
                    <label>НАЧАЛО СМЕНЫ<input name="start" maxLength={5} placeholder="10:00" defaultValue={formatTime(day?.startMinute)} /></label>
                    <label>КОНЕЦ СМЕНЫ<input name="end" maxLength={5} placeholder="20:00" defaultValue={formatTime(day?.endMinute)} /></label>
                    <label>НАЧАЛО ПЕРЕРЫВА<input name="breakStart" maxLength={5} defaultValue={formatTime(day?.breakStart)} /></label>
                    <label>КОНЕЦ ПЕРЕРЫВА<input name="breakEnd" maxLength={5} defaultValue={formatTime(day?.breakEnd)} /></label>
                  </div>
                </fieldset>
                <button className="admin-save" type="submit">СОХРАНИТЬ ДЕНЬ <span>↗</span></button>
              </form>
            </details>
          );
        })}
        <section id="exceptions" aria-labelledby="exceptions-heading">
          <div className="admin-services-heading">
            <h2 id="exceptions-heading">Исключения</h2>
            <p>Выходной, отпуск и больничный закрывают день целиком, даже если на эту дату задана разовая смена.</p>
          </div>
          {exceptionMessage && (
            <p className="admin-service-notice" role={status === "exception-saved" || status === "exception-removed" ? "status" : "alert"}>
              {exceptionMessage}
            </p>
          )}
          <details className="admin-service-item" open={barber.exceptions.length === 0 || status === "exception-invalid"}>
            <summary><span>НОВОЕ</span><strong>Добавить исключение</strong><span>＋</span></summary>
            <ExceptionForm barberId={id} />
          </details>
          {barber.exceptions.map((exception) => (
            <details className="admin-service-item" key={exception.id}>
              <summary>
                <span>{exception.date.toISOString().slice(0, 10)}</span>
                <strong>{scheduleExceptionLabels[exception.type]}{exception.startMinute !== null ? ` · ${formatTime(exception.startMinute)}–${formatTime(exception.endMinute)}` : ""}</strong>
                <span>РЕДАКТИРОВАТЬ ↗</span>
              </summary>
              <ExceptionForm barberId={id} exception={exception} />
              <form action={removeScheduleException.bind(null, id, exception.id)} className="service-admin-form">
                <button className="admin-save" type="submit">УДАЛИТЬ ИСКЛЮЧЕНИЕ</button>
              </form>
            </details>
          ))}
        </section>
      </div>
    </main>
  );
}
