import Link from "next/link";
import { PageShell } from "../../components/page-shell";

export default function BookingPage() {
  return <PageShell><section className="sub-page wrap"><div className="section-label"><span>ЗАПИСЬ / BRAVA</span><span>СКОРО ЗДЕСЬ МОЖНО БУДЕТ ЗАПИСАТЬСЯ</span></div><div className="booking-placeholder"><div><p className="eyebrow">ВРЕМЯ ДЛЯ СЕБЯ</p><h1>Скоро<br/><em>увидимся.</em></h1><p>Онлайн-запись ещё готовится. Здесь можно будет выбрать услугу, мастера и удобное время после подключения расписания.</p><Link className="page-cta" href="/barbers">ПОСМОТРЕТЬ МАСТЕРОВ <span>↗</span></Link></div><div className="booking-symbol" aria-hidden="true">✳</div></div></section></PageShell>;
}

