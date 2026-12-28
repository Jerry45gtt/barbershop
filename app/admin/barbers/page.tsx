import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAdmin } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { saveBarber } from "./actions";

export const dynamic = "force-dynamic";
type Barber = { id: string; name: string; slug: string; description: string; photoUrl: string | null; timezone: string; sortOrder: number; active: boolean; telegramId: string | null; userId: string | null };
type User = { id: string; email: string; barber: { id: string; name: string } | null };

function BarberForm({ barber, users }: { barber?: Barber; users: User[] }) {
  return <form action={saveBarber} className="service-admin-form">{barber && <input type="hidden" name="id" value={barber.id}/>}<div className="admin-form-grid"><label>ИМЯ<input name="name" required maxLength={100} defaultValue={barber?.name}/></label><label>АДРЕС СТРАНИЦЫ (SLUG)<input name="slug" required maxLength={100} pattern="[A-Za-z0-9]+(-[A-Za-z0-9]+)*" defaultValue={barber?.slug}/></label><label>ЧАСОВОЙ ПОЯС (IANA)<input name="timezone" required defaultValue={barber?.timezone ?? "Asia/Tashkent"}/></label><label>ПОРЯДОК<input name="sortOrder" type="number" min={0} max={2147483647} step={1} required defaultValue={barber?.sortOrder ?? 0}/></label><label>ФОТО: HTTPS-ССЫЛКА<input name="photoUrl" type="url" maxLength={2048} defaultValue={barber?.photoUrl ?? ""}/></label><label>TELEGRAM ID<input name="telegramId" inputMode="numeric" pattern="[1-9][0-9]{0,19}" maxLength={20} defaultValue={barber?.telegramId ?? ""}/></label><label>АККАУНТ МАСТЕРА<select name="userId" defaultValue={barber?.userId ?? ""}><option value="">Не привязан</option>{users.map((user) => <option key={user.id} value={user.id} disabled={Boolean(user.barber && user.barber.id !== barber?.id)}>{user.email}{user.barber && user.barber.id !== barber?.id ? ` — ${user.barber.name}` : ""}</option>)}</select></label><label className="admin-description">ОПИСАНИЕ<textarea name="description" maxLength={2000} rows={4} defaultValue={barber?.description ?? ""}/></label></div><p className="admin-field-help">Используйте существующий аккаунт с ролью BARBER. Фото пока задаётся ссылкой; загрузка файлов и галерея появятся позже.</p><label className="admin-active"><input type="checkbox" name="active" defaultChecked={barber?.active ?? true}/> МАСТЕР АКТИВЕН</label><button className="admin-save" type="submit">{barber ? "СОХРАНИТЬ ИЗМЕНЕНИЯ" : "ДОБАВИТЬ МАСТЕРА"} <span>↗</span></button></form>;
}

export default async function AdminBarbersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if (!await currentAdmin()) redirect("/admin");
  const { status } = await searchParams;
  const messages: Record<string, string> = { invalid: "Проверьте поля формы и попробуйте снова.", saved: "Изменения сохранены.", error: "Не удалось сохранить мастера. Проверьте уникальность slug, Telegram ID и аккаунта." };
  let data: { barbers: Barber[]; users: User[] };
  try {
    const [barbers, users] = await Promise.all([prisma.barber.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }), prisma.user.findMany({ where: { role: "BARBER" }, select: { id: true, email: true, barber: { select: { id: true, name: true } } }, orderBy: { email: "asc" } })]);
    data = { barbers, users };
  } catch {
    return <main className="admin-page"><div className="admin-content"><Link className="barber-profile-link" href="/admin">← В АДМИН-ПАНЕЛЬ</Link><p className="admin-alert">Не удалось загрузить мастеров. Попробуйте позже.</p></div></main>;
  }
  return <main className="admin-page"><header className="admin-header"><Link className="logo" href="/admin">brava<span>✳</span></Link><span>МАСТЕРА / АДМИН</span></header><div className="admin-content"><div className="section-label"><Link href="/admin">← В АДМИН-ПАНЕЛЬ</Link><form action="/api/admin/logout" method="post"><button className="admin-logout" type="submit">ВЫЙТИ ↗</button></form></div><div className="admin-services-heading"><p className="eyebrow">КОМАНДА / BRAVA</p><h1>Мастера<span className="dot">.</span></h1><p>Управляйте профилями, порядком и доступностью мастеров. Отключение сохраняет историю записей.</p></div>{status && messages[status] && <p role="status" className="admin-service-notice">{messages[status]}</p>}<details className="admin-service-item" open={data.barbers.length === 0}><summary><span>НОВЫЙ МАСТЕР</span><strong>Добавить мастера</strong><span>＋</span></summary><BarberForm users={data.users}/></details>{data.barbers.map((barber) => <details className="admin-service-item" key={barber.id}><summary><span>{barber.active ? "АКТИВЕН" : "ОТКЛЮЧЁН"}</span><strong>{barber.name}</strong><span>РЕДАКТИРОВАТЬ ↗</span></summary><Link className="barber-profile-link" href={`/admin/barbers/${barber.id}/schedule`}>НЕДЕЛЬНЫЙ ГРАФИК ↗</Link><BarberForm barber={barber} users={data.users}/></details>)}</div></main>;
}
