"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";

type Slots = { timezone: string; slots: { startsAt: string; endsAt: string }[] };
type SavedVisit = { startsAt: string; calendarDate: string };

export function RescheduleForm({ id, currentStart, timezone }: { id: string; currentStart: string; timezone: string }) {
  const [date, setDate] = useState("");
  const [availability, setAvailability] = useState<Slots | null>(null);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [stale, setStale] = useState(false);
  const [revision, setRevision] = useState(0);
  const [saved, setSaved] = useState<SavedVisit | null>(null);

  const endpoint = `/api/admin/appointments/${id}/reschedule`;
  const timeFormat = new Intl.DateTimeFormat("ru-RU", { timeZone: timezone, hour: "2-digit", minute: "2-digit" });
  const dateFormat = new Intl.DateTimeFormat("ru-RU", { timeZone: timezone, dateStyle: "long", timeStyle: "short" });

  useEffect(() => {
    if (!date) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ date });
    fetch(`${endpoint}?${query}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        return data as Slots;
      })
      .then((slots) => { if (!controller.signal.aborted) setAvailability(slots); })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error instanceof Error ? error.message : "Не удалось загрузить время.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [date, endpoint, revision]);

  function refreshSlots() {
    setSelected("");
    setAvailability(null);
    setLoadError("");
    setLoading(true);
    setRevision((value) => value + 1);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || stale || !selected) return;
    setSubmitting(true);
    setSaveError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedStart: currentStart, startsAt: selected }),
      });
      const data = await response.json();
      if (response.ok) {
        setSaved(data as SavedVisit);
      } else {
        setSaveError(data.error || "Не удалось перенести запись.");
        if (data.code === "SLOT_UNAVAILABLE") refreshSlots();
        if (data.code === "VISIT_CHANGED") setStale(true);
      }
    } catch {
      setSaveError("Не удалось получить ответ. Проверьте запись в списке визитов.");
    } finally {
      setSubmitting(false);
    }
  }

  if (saved) {
    return (
      <div>
        <p className="admin-service-notice" role="status">
          Запись перенесена на {dateFormat.format(new Date(saved.startsAt))}.
        </p>
        <Link className="barber-profile-link" href={`/admin/appointments?date=${saved.calendarDate}`}>ОТКРЫТЬ ЗАПИСИ НА ЭТОТ ДЕНЬ ↗</Link>
      </div>
    );
  }

  return (
    <form className="service-admin-form" onSubmit={submit}>
      <fieldset disabled={submitting || stale}>
        <legend>Выберите новое время визита</legend>
        <div className="admin-form-grid">
          <label>ДАТА<input type="date" value={date} onChange={(event) => {
            setDate(event.target.value);
            setAvailability(null);
            setSelected("");
            setLoadError("");
            setSaveError("");
            setLoading(Boolean(event.target.value));
          }} /></label>
        </div>
        {loading && <p className="admin-field-help" role="status">Загружаем свободное время…</p>}
        {loadError && <p className="admin-alert" role="alert">{loadError}</p>}
        {availability && (availability.slots.length ? (
          <div className="slot-grid" role="group" aria-label="Свободное время">
            {availability.slots.map((slot) => (
              <button key={slot.startsAt} type="button" className={selected === slot.startsAt ? "is-selected" : ""}
                aria-pressed={selected === slot.startsAt} onClick={() => { setSelected(slot.startsAt); setSaveError(""); }}>
                {timeFormat.format(new Date(slot.startsAt))}
              </button>
            ))}
          </div>
        ) : <p className="admin-field-help">На эту дату другого свободного времени нет.</p>)}
        {saveError && <p className="admin-alert" role="alert">{saveError}</p>}
        <button className="admin-save" type="submit" disabled={!selected}>{submitting ? "СОХРАНЯЕМ…" : "ПЕРЕНЕСТИ ВИЗИТ"} <span>↗</span></button>
      </fieldset>
      {stale && <a className="barber-profile-link" href={`/admin/appointments/${id}/reschedule`}>ОТКРЫТЬ АКТУАЛЬНУЮ ЗАПИСЬ ↗</a>}
    </form>
  );
}
