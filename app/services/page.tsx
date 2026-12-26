import Link from "next/link";
import { PageShell } from "../../components/page-shell";
import { services } from "../../lib/catalog";

export default function ServicesPage() {
  return <PageShell><section className="sub-page wrap"><div className="section-label"><span>УСЛУГИ / BRAVA</span><span>ДЛЯ ВАШЕГО РИТМА</span></div><div className="sub-heading"><p className="eyebrow">ВРЕМЯ ДЛЯ СЕБЯ</p><h1>Хорошая форма.<br/><em>На каждый день.</em></h1><p>Выбирайте услугу под настроение и ваш ритм. Внимание к деталям — всегда включено.</p></div><div className="catalog-list">{services.map((service) => <article className="catalog-row" key={service.number}><span className="catalog-number">{service.number}</span><div><h2>{service.name}</h2><p>{service.detail}</p></div><span>{service.duration}</span><strong>{service.price}</strong></article>)}</div><p className="disclaimer dark">ЦЕНЫ И ДЛИТЕЛЬНОСТЬ ПРИВЕДЕНЫ ДЛЯ ПРИМЕРА</p><Link className="page-cta" href="/booking">ПЕРЕЙТИ К ЗАПИСИ <span>↗</span></Link></section></PageShell>;
}

