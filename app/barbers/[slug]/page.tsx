import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "../../../components/page-shell";
import { Portfolio } from "../../../components/portfolio";
import { barbers } from "../../../lib/catalog";

export function generateStaticParams() { return barbers.map(({ slug }) => ({ slug })); }

export default async function BarberPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const barber = barbers.find((item) => item.slug === slug);
  if (!barber) notFound();
  return <PageShell><section className="sub-page wrap"><div className="section-label"><Link href="/barbers">← ВСЕ МАСТЕРА</Link><span>КОМАНДА BRAVA / {barber.number}</span></div><div className="profile-hero"><div className={`profile-photo barber-photo ${barber.photo}`} role="img" aria-label={`Демонстрационное фото мастера ${barber.name}`}><span className="barber-number">{barber.number} / КОМАНДА BRAVA</span><span className="barber-star" aria-hidden="true">✳</span></div><div className="profile-copy"><p className="eyebrow">ЗНАКОМЬТЕСЬ / {barber.role}</p><h1>{barber.name}<span className="dot">.</span></h1><p>{barber.specialty}</p><p>Внимательный подход и комфортная атмосфера — для стрижки, в которой вы чувствуете себя собой.</p><Link className="page-cta" href={`/booking?barber=${barber.slug}`}>К ЗАПИСИ <span>↗</span></Link></div></div><div className="portfolio-heading"><div><p className="eyebrow">НЕМНОГО ДЕТАЛЕЙ</p><h2>За работой<span className="dot">.</span></h2></div><p>Демонстрационные фотографии для примера оформления портфолио.</p></div><Portfolio/><p className="disclaimer dark">ПРОФИЛЬ И ПОРТФОЛИО ДЕМОНСТРАЦИОННЫЕ</p></section></PageShell>;
}

