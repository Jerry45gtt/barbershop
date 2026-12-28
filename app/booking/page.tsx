import { PageShell } from "../../components/page-shell";
import { BookingForm } from "../../components/booking-form";

export default async function BookingPage({ searchParams }: { searchParams: Promise<{ barber?: string }> }) {
  const { barber } = await searchParams;
  return <PageShell><section className="sub-page wrap"><div className="section-label"><span>ЗАПИСЬ / BRAVA</span><span>НАЙДИТЕ ВРЕМЯ ДЛЯ СЕБЯ</span></div><div className="booking-intro"><p className="eyebrow">ВАШ ВИЗИТ НАЧИНАЕТСЯ ЗДЕСЬ</p><h1>Всё просто.<br/><em>Выбирайте своё.</em></h1><p>Выберите услугу, мастера и удобное время. Оставьте контакты, чтобы администратор мог подтвердить визит.</p></div><BookingForm preferredBarber={typeof barber === "string" ? barber : undefined} /></section></PageShell>;
}
