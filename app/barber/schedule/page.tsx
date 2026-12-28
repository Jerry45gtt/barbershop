import Link from "next/link";
import { redirect } from "next/navigation";
import { currentBarber } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { scheduleExceptionLabels } from "../../../lib/schedule-input";
import { addException, removeException } from "./actions";

export const dynamic = "force-dynamic";

const messages: Record<string, string> = {
  saved: "Изменение добавлено.",
  removed: "Изменение удалено.",
  invalid: "Проверьте дату и время.",
  duplicate: "На этот день уже задана разовая смена.",
  conflict: "На это время уже есть запись. Сначала согласуйте её перенос с администратором.",
  missing: "Профиль или изменение не найдено.",
  error: "Не удалось сохранить изменение. Попробуйте ещё раз.",
};

function time(value: number | null) {
  if (value === null) return "";
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
}

export default async function BarberSchedule({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const user = await currentBarber();
  if (!user) redirect("/barber");
  const profile = await prisma.barber.findFirst({
    where: { userId: user.id, active: true },
    select: { name: true, timezone: true, exceptions: { orderBy: [{ date: "desc" }, { id: "asc" }] } },
  });
  if (!profile) redirect("/barber");
  const { result } = await searchParams;
  const message = result && Object.hasOwn(messages, result) ? messages[result] : "";
  return <main className="admin-page">
    <header className="admin-header"><Link className="logo" href="/barber">brava<span>✳</span></Link><span>ГРАФИК / МАСТЕР</span></header>
    <div className="admin-content">
      <Link className="barber-profile-link" href="/barber">← МОИ ЗАПИСИ И ГРАФИК</Link>
      <div className="admin-services-heading"><h1>Мой график<span className="dot">.</span></h1>
        <p>{profile.name} · {profile.timezone}. Выходной, отпуск и больничный закрывают день целиком.</p>
      </div>
      {message && <p className="admin-service-notice" role={result === "saved" || result === "removed" ? "status" : "alert"}>{message}</p>}
      <form action={addException} className="service-admin-form">
        <fieldset><legend>Добавить изменение на один день</legend>
          <div className="admin-form-grid">
            <label>ДАТА<input name="date" type="date" required /></label>
            <label>ТИП<select name="type">{Object.entries(scheduleExceptionLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
            <label>НАЧАЛО<input name="start" maxLength={5} placeholder="10:00" /></label>
            <label>КОНЕЦ<input name="end" maxLength={5} placeholder="18:00" /></label>
            <label className="admin-description">ЗАМЕТКА<textarea name="note" maxLength={500} rows={2} /></label>
          </div>
          <p className="admin-field-help">Укажите время для разовой смены или дополнительного перерыва. Конец дня можно указать как 24:00.</p>
        </fieldset>
        <button className="admin-save" type="submit">ДОБАВИТЬ <span>↗</span></button>
      </form>
      <section aria-labelledby="exceptions-heading">
        <h2 className="barber-calendar-heading" id="exceptions-heading">Изменения графика</h2>
        {profile.exceptions.length === 0 && <p>Изменений пока нет.</p>}
        {profile.exceptions.map((item) => <div className="barber-agenda" key={item.id}>
          <strong>{item.date.toISOString().slice(0, 10)} · {scheduleExceptionLabels[item.type]}</strong>
          {item.startMinute !== null && <p>{time(item.startMinute)}–{time(item.endMinute)}</p>}
          {item.note && <p>{item.note}</p>}
          <form action={removeException.bind(null, item.id)}><button className="admin-save" type="submit">УДАЛИТЬ</button></form>
        </div>)}
      </section>
    </div>
  </main>;
}
