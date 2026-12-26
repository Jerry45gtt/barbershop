import Link from "next/link";
import { authOrigin, currentAdmin } from "../../lib/auth";

const messages: Record<string, string> = { invalid: "Неверный email или пароль.", limited: "Слишком много попыток. Попробуйте через 15 минут.", unavailable: "Не удалось выполнить вход. Проверьте подключение базы и попробуйте позже." };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const configured = Boolean(authOrigin());
  let admin = null;
  let unavailable = false;
  if (configured) {
    try { admin = await currentAdmin(); } catch { unavailable = true; }
  }
  return <main className="admin-page"><header className="admin-header"><Link className="logo" href="/">brava<span>✳</span></Link><span>ПАНЕЛЬ УПРАВЛЕНИЯ</span></header><div className="admin-content">{admin ? <><div className="section-label"><span>АДМИНИСТРИРОВАНИЕ / BRAVA</span><form action="/api/admin/logout" method="post"><button className="admin-logout" type="submit">ВЫЙТИ ↗</button></form></div><div className="admin-heading"><p className="eyebrow">ВЫ ВОШЛИ КАК {admin.email}</p><h1>Всё под<br/><em>контролем.</em></h1><p>Панель управления готовится. Здесь появятся записи, расписание, услуги и команда.</p></div><div className="admin-preview"><div><span>01</span><strong>Записи</strong><small>СКОРО</small></div><div><span>02</span><strong>Расписание</strong><small>СКОРО</small></div><Link className="admin-preview-link" href="/admin/barbers"><span>03</span><strong>Команда</strong><small>ОТКРЫТЬ ↗</small></Link><Link className="admin-preview-link" href="/admin/services"><span>04</span><strong>Услуги</strong><small>ОТКРЫТЬ ↗</small></Link></div></> : <div className="admin-login"><div><p className="eyebrow">ТОЛЬКО ДЛЯ АДМИНИСТРАТОРА</p><h1>Рады<br/><em>видеть вас.</em></h1><p>Войдите в панель управления барбершопом.</p></div><div className="admin-login-box"><span className="spark" aria-hidden="true">✳</span><h2>Вход</h2>{!configured ? <p className="admin-alert">Вход ещё не настроен. Для подключения нужны база данных и настройки сервера.</p> : unavailable ? <p className="admin-alert">База данных недоступна. Попробуйте позже.</p> : <><p>Введите email и пароль администратора.</p>{status && messages[status] && <p className="admin-alert" role="alert">{messages[status]}</p>}<form action="/api/admin/login" method="post"><label htmlFor="admin-email">EMAIL</label><input id="admin-email" name="email" type="email" autoComplete="username" required maxLength={254}/><label htmlFor="admin-password">ПАРОЛЬ</label><input id="admin-password" name="password" type="password" autoComplete="current-password" required maxLength={72}/><button type="submit">ВОЙТИ <span>↗</span></button></form></>}</div></div>}</div></main>;
}


