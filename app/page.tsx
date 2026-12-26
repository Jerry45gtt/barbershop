const services = [
  { number: "01", name: "Мужская стрижка", detail: "Форма, которая работает каждый день", price: "от 2 000 ₽" },
  { number: "02", name: "Стрижка + борода", detail: "Всё внимание — деталям", price: "от 3 200 ₽" },
  { number: "03", name: "Оформление бороды", detail: "Чёткие линии, свой характер", price: "от 1 400 ₽" },
  { number: "04", name: "Стрижка машинкой", detail: "Коротко и по делу", price: "от 1 200 ₽" },
];

const barbers = [
  { name: "Алексей", role: "БАРБЕР", specialty: "Классические формы и точная работа с деталями.", photo: "barber-photo-alexey", number: "01" },
  { name: "Тимур", role: "БАРБЕР", specialty: "Современные стрижки и оформление бороды.", photo: "barber-photo-timur", number: "02" },
  { name: "Даниил", role: "БАРБЕР", specialty: "Текстурные стрижки и аккуратный фейд.", photo: "barber-photo-daniil", number: "03" },
  { name: "Марк", role: "БАРБЕР", specialty: "Индивидуальный стиль и внимание к каждой детали.", photo: "barber-photo-mark", number: "04" },
];

export default function Home() {
  return <main>
    <div className="notice">ДЕМОНСТРАЦИОННЫЙ ПРОЕКТ <span>✳</span> ДАННЫЕ И ЦЕНЫ ПРИВЕДЕНЫ ДЛЯ ПРИМЕРА</div>
    <header className="header wrap">
      <a className="logo" href="#top" aria-label="BRAVA — на главную">brava<span>✳</span></a>
      <nav aria-label="Основная навигация"><a href="#about">О нас</a><a href="#services">Услуги</a><a href="#team">Мастера</a><a href="#contacts">Контакты</a></nav>
      <a className="header-cta" href="#contacts">Найти нас <span>↗</span></a>
    </header>

    <section className="hero wrap" id="top">
      <div className="hero-top"><span>БАРБЕРШОП ДЛЯ СВОИХ</span><span>СТРИЖКИ / ЛЮДИ / АТМОСФЕРА</span></div>
      <div className="hero-title"><h1>Хорошо<br/><em>выглядеть.</em><br/>Быть собой<span className="dot">.</span></h1><div className="hero-note"><span className="asterisk">✳</span><p>Место, где знают толк<br/>в деталях и просто<br/>рады тебя видеть.</p></div></div>
      <div className="hero-bottom"><a className="round-link" href="#services"><span>СМОТРЕТЬ<br/>УСЛУГИ</span><b>↘</b></a><div className="hero-photo" role="img" aria-label="Атмосфера барбершопа"><div className="photo-label"><span>ХОРОШИЙ ДЕНЬ<br/>НАЧИНАЕТСЯ ЗДЕСЬ.</span><span>01 / 04</span></div></div><div className="vertical">НЕ СПЕШИ. ТЫ УЖЕ НА МЕСТЕ.</div></div>
    </section>

    <div className="ticker" aria-hidden="true"><div>ХОРОШАЯ СТРИЖКА <span>✳</span> ХОРОШИЕ ЛЮДИ <span>✳</span> ХОРОШЕЕ МЕСТО <span>✳</span> ХОРОШАЯ СТРИЖКА <span>✳</span> ХОРОШИЕ ЛЮДИ <span>✳</span></div></div>

    <section className="about section wrap" id="about"><div className="section-label"><span>01 / О НАС</span><span>НЕМНОГО БОЛЬШЕ, ЧЕМ СТРИЖКА</span></div><div className="about-grid"><div><p className="eyebrow">ПРИХОДИ КАК ЕСТЬ</p><h2>Место, в которое<br/><em>хочется вернуться.</em></h2></div><div className="about-copy"><span className="spark">✳</span><p>Без лишнего пафоса и спешки. Просто хорошие мастера, честный разговор и стрижка, в которой ты узнаёшь себя.</p><a className="text-link" href="#team">ПОЗНАКОМИТЬСЯ С КОМАНДОЙ <span>↗</span></a></div></div><div className="about-photos"><div className="about-photo photo-one" role="img" aria-label="Работа барбера"/><div className="photo-caption">ДЕЛАЕМ СВОЁ ДЕЛО<br/>И ЛЮБИМ ЕГО <span>© BRAVA</span></div><div className="about-photo photo-two" role="img" aria-label="Детали барбершопа"/></div></section>

    <section className="services section" id="services"><div className="wrap"><div className="section-label light"><span>02 / УСЛУГИ</span><span>ВСЁ, ЧТО НУЖНО. НИЧЕГО ЛИШНЕГО.</span></div><div className="services-heading"><div><p className="eyebrow">ВРЕМЯ ДЛЯ СЕБЯ</p><h2>По делу.<br/><em>И с душой.</em></h2></div><p>Выбирай то, что нужно сегодня.<br/>Об остальном позаботимся мы.</p></div><div className="service-list">{services.map((service) => <div className="service-row" key={service.number}><span className="service-num">{service.number}</span><div><h3>{service.name}</h3><p>{service.detail}</p></div><span className="price">{service.price}</span><span className="row-arrow">↗</span></div>)}</div><p className="disclaimer">УСЛУГИ И ЦЕНЫ ПРИВЕДЕНЫ ДЛЯ ПРИМЕРА</p></div></section>

    <section className="team section wrap" id="team"><div className="section-label"><span>03 / КОМАНДА</span><span>ЛЮДИ, КОТОРЫЕ ЛЮБЯТ СВОЁ ДЕЛО</span></div><div className="team-intro"><h2>Хорошие руки.<br/><em>Свои люди.</em></h2><p>Можно молчать. Можно рассказывать истории. Главное — быть собой.</p></div><div className="barber-grid">{barbers.map((barber) => <article className="barber-card" key={barber.number}><div className={`barber-photo ${barber.photo}`} role="img" aria-label={`Демонстрационное фото мастера ${barber.name}`}><span className="barber-number">{barber.number} / КОМАНДА BRAVA</span><span className="barber-star" aria-hidden="true">✳</span></div><div className="barber-info"><div className="barber-meta"><span>{barber.role}</span><span>BRAVA / {barber.number}</span></div><h3>{barber.name}</h3><p>{barber.specialty}</p></div></article>)}</div><p className="disclaimer dark">ФОТОГРАФИИ И КОМАНДА ПРЕДСТАВЛЕНЫ ДЛЯ ПРИМЕРА</p></section>

    <section className="quote"><div className="wrap quote-inner"><span className="quote-mark">“</span><blockquote>Пришёл за стрижкой.<br/><em>Нашёл своё место.</em></blockquote><p>ОТЗЫВ ДЛЯ ПРИМЕРА <span>✳</span> BRAVA COMMUNITY</p></div></section>

    <footer className="footer" id="contacts"><div className="wrap"><div className="section-label light"><span>04 / КОНТАКТЫ</span><span>БУДЕМ РАДЫ ВСТРЕТИТЬСЯ</span></div><div className="footer-main"><div><p className="eyebrow">ПРИХОДИ, КОГДА БУДЕШЬ ГОТОВ</p><h2>До встречи<br/><em>в кресле.</em></h2><p className="footer-desc">Адрес и контакты появятся здесь после настройки салона.</p></div><div className="footer-circle">ЗАПИСЬ<br/>СКОРО <span>✳</span></div></div><div className="footer-bottom"><a className="logo footer-logo" href="#top">brava<span>✳</span></a><span>МЕСТО ДЛЯ СВОИХ<br/>СДЕЛАНО С ХАРАКТЕРОМ</span><a href="#top">НАВЕРХ ↑</a><span>© BRAVA 2026</span></div></div></footer>
  </main>;
}



