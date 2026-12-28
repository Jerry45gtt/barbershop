"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";

type Service = { id: string; name: string; category: string; durationMinutes: number; priceMinor: number; currency: string };
type Barber = { id: string; name: string; slug: string; timezone: string; serviceIds: string[] };
type Catalog = { services: Service[]; barbers: Barber[] };
type Slot = { startsAt: string; endsAt: string };
type Availability = { timezone: string; slots: Slot[] };

function price(service: Service) {
  try {
    const formatter = new Intl.NumberFormat("ru-RU", { style: "currency", currency: service.currency });
    const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
    return formatter.format(service.priceMinor / 10 ** digits);
  } catch { return `${service.priceMinor} (${service.currency}, минимальные единицы)`; }
}

export function BookingForm({ preferredBarber, mode = "public", existingClient }: {
  preferredBarber?: string;
  mode?: "public" | "admin";
  existingClient?: { id: string; name: string };
}) {
  const admin = mode === "admin";
  const returningClient = admin ? existingClient : undefined;
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [retry, setRetry] = useState(0);
  const [serviceId, setServiceId] = useState("");
  const [barberId, setBarberId] = useState("");
  const [date, setDate] = useState("");
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [slotError, setSlotError] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [slotRefresh, setSlotRefresh] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const locked = submitting || submitted;

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/catalog", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => { if (!response.ok) throw new Error(); return response.json() as Promise<Catalog>; })
      .then((result) => { setCatalog(result); setCatalogError(""); })
      .catch(() => { if (!controller.signal.aborted) setCatalogError("Не удалось загрузить услуги и мастеров. Попробуйте позже."); })
      .finally(() => { if (!controller.signal.aborted) setLoadingCatalog(false); });
    return () => controller.abort();
  }, [retry]);

  const eligibleBarbers = useMemo(() => catalog?.barbers.filter((barber) => barber.serviceIds.includes(serviceId)) ?? [], [catalog, serviceId]);
  const selectedBarber = eligibleBarbers.find((barber) => barber.id === barberId);
  const service = catalog?.services.find((item) => item.id === serviceId);

  useEffect(() => {
    if (!serviceId || !barberId || !date) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ serviceId, barberId, date });
    fetch(`/api/slots?${query}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error || "Не удалось загрузить время."); return result as Availability; })
      .then((result) => { if (!controller.signal.aborted) setAvailability(result); })
      .catch((error: unknown) => { if (!controller.signal.aborted) setSlotError(error instanceof Error ? error.message : "Не удалось загрузить время."); })
      .finally(() => { if (!controller.signal.aborted) setLoadingSlots(false); });
    return () => controller.abort();
  }, [serviceId, barberId, date, slotRefresh]);

  function clearSlots() { setAvailability(null); setSlotError(""); setSelectedSlot(""); setLoadingSlots(false); setBookingError(""); }
  function changeService(id: string) {
    setServiceId(id);
    const choices = catalog?.barbers.filter((barber) => barber.serviceIds.includes(id)) ?? [];
    const preferred = choices.find((barber) => barber.slug === preferredBarber);
    setBarberId(preferred?.id ?? ""); setDate(""); clearSlots();
  }
  function changeBarber(id: string) { setBarberId(id); setDate(""); clearSlots(); }
  function changeDate(value: string) { setDate(value); clearSlots(); if (value && serviceId && barberId) setLoadingSlots(true); }
  function displayTime(value: string, timezone: string) { return new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: timezone }).format(new Date(value)); }

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked || !availability?.slots.some((slot) => slot.startsAt === selectedSlot)) return;
    const contact = new FormData(event.currentTarget);
    setSubmitting(true);
    setBookingError("");
    try {
      const response = await fetch(admin ? "/api/admin/appointments" : "/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId, barberId, startsAt: selectedSlot,
          ...(returningClient ? { clientId: returningClient.id } : { name: contact.get("name"), phone: contact.get("phone") }),
        }),
      });
      if (response.status === 201) {
        setSubmitted(true);
        return;
      }
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (response.status === 409) {
        clearSlots();
        setLoadingSlots(true);
        setSlotRefresh((value) => value + 1);
      }
      setBookingError(result?.error || "Не удалось отправить заявку. Попробуйте ещё раз.");
    } catch {
      setBookingError("Не удалось получить ответ. Проверьте подключение и попробуйте ещё раз.");
    } finally {
      setSubmitting(false);
    }
  }

  return <div className="booking-layout"><fieldset className="booking-form" disabled={locked}><div className="booking-stage"><div className="booking-stage-head"><span>01</span><h2>Выберите услугу</h2></div>{loadingCatalog && <p role="status">Загружаем услуги и мастеров…</p>}{catalogError && <div className="booking-message" role="alert"><p>{catalogError}</p><button type="button" className="booking-retry" onClick={() => { setCatalogError(""); setLoadingCatalog(true); setRetry((value) => value + 1); }}>ПОПРОБОВАТЬ СНОВА ↗</button></div>}{catalog && catalog.services.length === 0 && <p>Доступных услуг пока нет.</p>}<div className="booking-choices">{catalog?.services.map((item) => <button type="button" className={`booking-choice ${serviceId === item.id ? "is-selected" : ""}`} key={item.id} aria-pressed={serviceId === item.id} onClick={() => changeService(item.id)}><span><strong>{item.name}</strong><small>{item.category} · {item.durationMinutes} мин</small></span><span>{price(item)}</span></button>)}</div></div>
    <div className="booking-stage"><div className="booking-stage-head"><span>02</span><h2>Выберите мастера</h2></div>{!serviceId ? <p>Сначала выберите услугу.</p> : eligibleBarbers.length === 0 ? <p>Для этой услуги пока нет доступных мастеров.</p> : <div className="booking-choices booking-barbers">{eligibleBarbers.map((barber) => <button type="button" className={`booking-choice ${barberId === barber.id ? "is-selected" : ""}`} key={barber.id} aria-pressed={barberId === barber.id} onClick={() => changeBarber(barber.id)}><strong>{barber.name}</strong><span>↗</span></button>)}</div>}</div>
    <div className="booking-stage"><div className="booking-stage-head"><span>03</span><h2>Выберите время</h2></div>{!selectedBarber ? <p>Сначала выберите мастера.</p> : <><label className="booking-date-label" htmlFor="booking-date">ДАТА ВИЗИТА</label><input id="booking-date" type="date" value={date} onChange={(event) => changeDate(event.target.value)} /><p className="booking-zone">Время указано для часового пояса мастера: {selectedBarber.timezone}</p>{loadingSlots && <p role="status">Ищем свободное время…</p>}{slotError && <p role="alert" className="booking-error">{slotError}</p>}{availability && availability.slots.length === 0 && <p>На этот день свободного времени нет. Выберите другой день или мастера.</p>}{availability && availability.slots.length > 0 && <div className="slot-grid">{availability.slots.map((slot) => <button type="button" key={slot.startsAt} className={selectedSlot === slot.startsAt ? "is-selected" : ""} aria-pressed={selectedSlot === slot.startsAt} onClick={() => setSelectedSlot(slot.startsAt)}>{displayTime(slot.startsAt, availability.timezone)}</button>)}</div>}</>}</div></fieldset>
    <aside className="booking-summary">
      <h2>Ваш визит</h2>
      <dl><div><dt>Услуга</dt><dd>{service?.name ?? "Не выбрана"}</dd></div><div><dt>Мастер</dt><dd>{selectedBarber?.name ?? "Не выбран"}</dd></div><div><dt>Дата</dt><dd>{date || "Не выбрана"}</dd></div><div><dt>Время</dt><dd>{selectedSlot && availability ? displayTime(selectedSlot, availability.timezone) : "Не выбрано"}</dd></div></dl>
      {submitted ? (
        <>
          <p role="status">{admin ? "Запись создана и подтверждена." : "Заявка принята. Запись ожидает подтверждения администратора."}</p>
          <button type="button" onClick={() => {
            setSubmitted(false);
            clearSlots();
            setLoadingSlots(true);
            setSlotRefresh((value) => value + 1);
          }}>{admin ? "СОЗДАТЬ ЕЩЁ ЗАПИСЬ" : "НОВАЯ ЗАЯВКА"} <span>↗</span></button>
        </>
      ) : (
        <form className="booking-contact" onSubmit={submitBooking}>
          <fieldset disabled={submitting}>
            <legend>Контакты для записи</legend>
            {returningClient ? <p>Клиент — {returningClient.name}</p> : <>
              <label>Имя<input name="name" required maxLength={100} autoComplete="name" /></label>
              <label>Телефон<input name="phone" type="tel" required maxLength={40} autoComplete="tel" /></label>
            </>}
            {bookingError && <p role="alert" className="booking-error">{bookingError}</p>}
            <button type="submit" disabled={!selectedSlot}>{submitting ? "СОХРАНЯЕМ…" : admin ? "СОЗДАТЬ ЗАПИСЬ" : "ОТПРАВИТЬ ЗАЯВКУ"} <span>↗</span></button>
          </fieldset>
        </form>
      )}
    </aside></div>;
}

