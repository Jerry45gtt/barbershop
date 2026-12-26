import Link from "next/link";
import { PageShell } from "../../components/page-shell";

export default function ContactsPage() {
  return <PageShell><section className="sub-page wrap"><div className="section-label"><span>КОНТАКТЫ / BRAVA</span><span>БУДЕМ РАДЫ ВСТРЕТИТЬСЯ</span></div><div className="booking-placeholder"><div><p className="eyebrow">ЗАХОДИТЕ В ГОСТИ</p><h1>До встречи<br/><em>в кресле.</em></h1><p>Адрес, телефон и часы работы появятся здесь после настройки салона.</p><Link className="page-cta" href="/">НА ГЛАВНУЮ <span>↗</span></Link></div><div className="contact-photo" role="img" aria-label="Демонстрационная фотография барбершопа"/></div></section></PageShell>;
}

