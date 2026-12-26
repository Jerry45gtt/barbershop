import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAdmin } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { saveService } from "./actions";

export const dynamic = "force-dynamic";

type Barber = { id: string; name: string; active: boolean };
type Service = { id: string; name: string; category: string; durationMinutes: number; priceMinor: number; currency: string; active: boolean; barbers: { barberId: string }[] };

function ServiceForm({ service, barbers }: { service?: Service; barbers: Barber[] }) {
  const selected = new Set(service?.barbers.map(({ barberId }) => barberId));
  return <form action={saveService} className="service-admin-form">{service && <input type="hidden" name="id" value={service.id}/>}<div className="admin-form-grid"><label>НАЗВАНИЕ<input name="name" required maxLength={100} defaultValue={service?.name}/></label><label>КАТЕГОРИЯ<input name="category" required maxLength={80} defaultValue={service?.category}/></label><label>ДЛИТЕЛЬНОСТЬ, МИН<input name="durationMinutes" type="number" required min={1} max={1440} step={1} defaultValue={service?.durationMinutes ?? 60}/></label><label>ЦЕНА В МИНИМАЛЬНЫХ ЕДИНИЦАХ<input name="priceMinor" type="number" required min={0} max={2147483647} step={1} defaultValue={service?.priceMinor ?? 0}/></label><label>КОД ВАЛЮТЫ<input name="currency" required pattern="[A-Za-z]{3}" maxLength={3} defaultValue={service?.currency ?? "UZS"}/></label></div><p className="admin-field-help">Цена хранится в минимальных единицах валюты: например, 100 тийинов = 1 сум.</p><fieldset><legend>МАСТЕРА</legend>{barbers.length ? <div className="admin-check-grid">{barbers.map((barber) => <label key={barber.id}><input name="barberIds" type="checkbox" value={barber.id} defaultChecked={selected.has(barber.id)}/>{barber.name}{!barber.active && " (неактивен)"}</label>)}</div> : <p className="admin-field-help">Мастеров пока нет.</p>}</fieldset><label className="admin-active"><input type="checkbox" name="active" defaultChecked={service?.active ?? true}/> УСЛУГА АКТИВНА</label><button className="admin-save" type="submit">{service ? "СОХРАНИТЬ ИЗМЕНЕНИЯ" : "ДОБАВИТЬ УСЛУГУ"} <span>↗</span></button></form>;
}

export default async function AdminServicesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin");
  const { status } = await searchParams;
  const messages: Record<string, string> = { invalid: "Проверьте поля формы и попробуйте снова.", saved: "Изменения сохранены.", error: "Не удалось сохранить услугу. Проверьте данные и подключение базы." };
  let data: { barbers: Barber[]; services: Service[] };
  try {
    const [barbers, services] = await Promise.all([prisma.barber.findMany({ select: { id: true, name: true, active: true }, orderBy: { name: "asc" } }), prisma.service.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }], include: { barbers: { select: { barberId: true } } } })]);
    data = { barbers, services };
  } catch {
    return <main className="admin-page"><div className="admin-content"><Link className="barber-profile-link" href="/admin">← В АДМИН-ПАНЕЛЬ</Link><p className="admin-alert">Не удалось загрузить услуги. Попробуйте позже.</p></div></main>;
  }
  return <main className="admin-page"><header className="admin-header"><Link className="logo" href="/admin">brava<span>✳</span></Link><span>УСЛУГИ / АДМИН</span></header><div className="admin-content"><div className="section-label"><Link href="/admin">← В АДМИН-ПАНЕЛЬ</Link><form action="/api/admin/logout" method="post"><button className="admin-logout" type="submit">ВЫЙТИ ↗</button></form></div><div className="admin-services-heading"><p className="eyebrow">УПРАВЛЕНИЕ / BRAVA</p><h1>Услуги<span className="dot">.</span></h1><p>Добавляйте услуги, меняйте стоимость, длительность и мастеров. Отключённые услуги сохраняются в истории записей.</p></div>{status && messages[status] && <p role="status" className="admin-service-notice">{messages[status]}</p>}<details className="admin-service-item" open={data.services.length === 0}><summary><span>НОВАЯ УСЛУГА</span><strong>Добавить услугу</strong><span>＋</span></summary><ServiceForm barbers={data.barbers}/></details><div className="admin-service-list">{data.services.map((service) => <details className="admin-service-item" key={service.id}><summary><span>{service.active ? "АКТИВНА" : "ОТКЛЮЧЕНА"}</span><strong>{service.name}</strong><span>РЕДАКТИРОВАТЬ ↗</span></summary><ServiceForm service={service} barbers={data.barbers}/></details>)}</div></div></main>;
}

