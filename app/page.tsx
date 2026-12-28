import Link from "next/link";
import { services } from "../lib/catalog";
import { listPublicBarbers, safePhotoUrl } from "../lib/public-barbers";

export const dynamic = "force-dynamic";
export default async function Home() {
  const barbers = await listPublicBarbers().catch(() => null);
  return <main>
    <div className="notice">ДЕМОНСТРАЦИОННЫЙ ПРОЕКТ <span>✳</span> ДАННЫЕ И ЦЕНЫ ПРИВЕДЕНЫ ДЛЯ ПРИМЕРА</div>
    <header className="header wrap">
      <Link className="logo" href="#top" aria-label="BRAVA — на главную">brava<span>✳</span></Link>
      <nav aria-label="Основная навигация"><Link href="#about">О нас</Link><Link href="/services">Услуги</Link><Link href="/barbers">Мастера</Link><Link href="/contacts">Контакты</Link></nav>
      <Link className="header-cta" href="/booking">Записаться <span>↗</span></Link>
    </header>

    <section className="hero wrap" id="top">
      <div className="hero-top"><span>БАРБЕРШОП ДЛЯ СВОИХ</span><span>СТРИЖКИ / ЛЮДИ / АТМОСФЕРА</span></div>
      <div className="hero-title"><h1>Хорошо<br/><em>выглядеть.</em><br/>Быть собой<span className="dot">.</span></h1><div className="hero-note"><span className="asterisk">✳</span><p>Место, где знают толк<br/>в деталях и просто<br/>рады тебя видеть.</p></div></div>
      <div className="hero-bottom"><Link className="round-link" href="#services"><span>СМОТРЕТЬ<br/>УСЛУГИ</span><b>↘</b></Link><div className="hero-photo" role="img" aria-label="Атмосфера барбершопа"><div className="photo-label"><span>ХОРОШИЙ ДЕНЬ<br/>НАЧИНАЕТСЯ ЗДЕСЬ.</span><span>01 / 04</span></div></div><div className="vertical">НЕ СПЕШИ. ТЫ УЖЕ НА МЕСТЕ.</div></div>
    </section>

    <div className="ticker" aria-hidden="true"><div>ХОРОШАЯ СТРИЖКА <span>✳</span> ХОРОШИЕ ЛЮДИ <span>✳</span> ХОРОШЕЕ МЕСТО <span>✳</span> ХОРОШАЯ СТРИЖКА <span>✳</span> ХОРОШИЕ ЛЮДИ <span>✳</span></div></div>

    <section className="about section wrap" id="about"><div className="section-label"><span>01 / О НАС</span><span>НЕМНОГО БОЛЬШЕ, ЧЕМ СТРИЖКА</span></div><div className="about-grid"><div><p className="eyebrow">ПРИХОДИ КАК ЕСТЬ</p><h2>Место, в которое<br/><em>хочется вернуться.</em></h2></div><div className="about-copy"><span className="spark">✳</span><p>Без лишнего пафоса и спешки. Просто хорошие мастера, честный разговор и стрижка, в которой ты узнаёшь себя.</p><Link className="text-link" href="#team">ПОЗНАКОМИТЬСЯ С КОМАНДОЙ <span>↗</span></Link></div></div><div className="about-photos"><div className="about-photo photo-one" role="img" aria-label="Работа барбера"/><div className="photo-caption">ДЕЛАЕМ СВОЁ ДЕЛО<br/>И ЛЮБИМ ЕГО <span>© BRAVA</span></div><div className="about-photo photo-two" role="img" aria-label="Детали барбершопа"/></div></section>

    <section className="services section" id="services"><div className="wrap"><div className="section-label light"><span>02 / УСЛУГИ</span><span>ВСЁ, ЧТО НУЖНО. НИЧЕГО ЛИШНЕГО.</span></div><div className="services-heading"><div><p className="eyebrow">ВРЕМЯ ДЛЯ СЕБЯ</p><h2>По делу.<br/><em>И с душой.</em></h2></div><p>Выбирай то, что нужно сегодня.<br/>Об остальном позаботимся мы.</p></div><div className="service-list">{services.map((service) => <div className="service-row" key={service.number}><span className="service-num">{service.number}</span><div><h3>{service.name}</h3><p>{service.detail}</p></div><span className="price">{service.price}</span><span className="row-arrow">↗</span></div>)}</div><p className="disclaimer">УСЛУГИ И ЦЕНЫ ПРИВЕДЕНЫ ДЛЯ ПРИМЕРА</p></div></section>

    <section className="team section wrap" id="team"><div className="section-label"><span>03 / КОМАНДА</span><span>ЛЮДИ, КОТОРЫЕ ЛЮБЯТ СВОЁ ДЕЛО</span></div><div className="team-intro"><h2>Хорошие руки.<br/><em>Свои люди.</em></h2><p>Можно молчать. Можно рассказывать истории. Главное — быть собой.</p></div>{barbers === null ? <p role="alert">Не удалось загрузить мастеров. Попробуйте позже.</p> : barbers.length === 0 ? <p>Активных мастеров пока нет.</p> : <div className="barber-grid">{barbers.map((barber) => { const photo = safePhotoUrl(barber.photoUrl); return <article className="barber-card" key={barber.id}><Link href={`/barbers/${encodeURIComponent(barber.slug)}`} aria-label={`Профиль мастера ${barber.name}`}><div className="barber-photo">{photo && <img src={photo} alt="" />}</div></Link><div className="barber-info"><h3>{barber.name}</h3>{barber.description && <p>{barber.description}</p>}<Link className="barber-profile-link" href={`/barbers/${encodeURIComponent(barber.slug)}`}>ПРОФИЛЬ МАСТЕРА <span>↗</span></Link></div></article>; })}</div>}</section>

    <section className="quote"><div className="wrap quote-inner"><span className="quote-mark">“</span><blockquote>Пришёл за стрижкой.<br/><em>Нашёл своё место.</em></blockquote><p>ОТЗЫВ ДЛЯ ПРИМЕРА <span>✳</span> BRAVA COMMUNITY</p></div></section>

    <footer className="footer" id="contacts"><div className="wrap"><div className="section-label light"><span>04 / КОНТАКТЫ</span><span>БУДЕМ РАДЫ ВСТРЕТИТЬСЯ</span></div><div className="footer-main"><div><p className="eyebrow">ПРИХОДИ, КОГДА БУДЕШЬ ГОТОВ</p><h2>До встречи<br/><em>в кресле.</em></h2><p className="footer-desc">Адрес и контакты появятся здесь после настройки салона.</p></div><Link className="footer-circle" href="/booking">К ЗАПИСИ <span>↗</span></Link></div><div className="footer-bottom"><Link className="logo footer-logo" href="#top">brava<span>✳</span></Link><span>МЕСТО ДЛЯ СВОИХ<br/>СДЕЛАНО С ХАРАКТЕРОМ</span><nav aria-label="Ссылки в подвале"><Link href="#top">НАВЕРХ ↑</Link><br/><Link href="/barber">КАБИНЕТ МАСТЕРА ↗</Link></nav><span>© BRAVA 2026</span></div></div></footer>
  </main>;
}





