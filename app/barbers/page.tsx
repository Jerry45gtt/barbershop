import Link from "next/link";
import { PageShell } from "../../components/page-shell";
import { barbers } from "../../lib/catalog";

export default function BarbersPage() {
  return <PageShell><section className="sub-page wrap"><div className="section-label"><span>КОМАНДА / BRAVA</span><span>ЛЮДИ, КОТОРЫЕ ЛЮБЯТ СВОЁ ДЕЛО</span></div><div className="sub-heading"><p className="eyebrow">ХОРОШО ЗНАТЬ СВОЕГО МАСТЕРА</p><h1>Свои люди.<br/><em>Хорошие руки.</em></h1><p>У каждого свой подход, но одно общее дело — сделать ваш день немного лучше.</p></div><div className="barber-grid">{barbers.map((barber) => <article className="barber-card" key={barber.slug}><Link className="barber-card-image-link" href={`/barbers/${barber.slug}`} aria-label={`Профиль мастера ${barber.name}`}><div className={`barber-photo ${barber.photo}`} role="img" aria-label={`Демонстрационное фото мастера ${barber.name}`}><span className="barber-number">{barber.number} / КОМАНДА BRAVA</span><span className="barber-star" aria-hidden="true">✳</span></div></Link><div className="barber-info"><div className="barber-meta"><span>{barber.role}</span><span>BRAVA / {barber.number}</span></div><h2>{barber.name}</h2><p>{barber.specialty}</p><Link className="barber-profile-link" href={`/barbers/${barber.slug}`}>ПРОФИЛЬ МАСТЕРА <span>↗</span></Link></div></article>)}</div><p className="disclaimer dark">ФОТОГРАФИИ И КОМАНДА ПРЕДСТАВЛЕНЫ ДЛЯ ПРИМЕРА</p></section></PageShell>;
}

