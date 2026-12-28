import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "../../../components/page-shell";
import { Portfolio } from "../../../components/portfolio";
import { publicBarber, safePhotoUrl } from "../../../lib/public-barbers";

export const dynamic = "force-dynamic";

export default async function BarberPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let barber;
  try {
    barber = await publicBarber(slug);
  } catch {
    return <PageShell><section className="sub-page wrap"><p role="alert">Не удалось загрузить профиль. Попробуйте позже.</p></section></PageShell>;
  }
  if (!barber) notFound();
  const photo = safePhotoUrl(barber.photoUrl);
  const portfolio = barber.photos.flatMap((item) => {
    const url = safePhotoUrl(item.url);
    return url ? [{ id: item.id, url }] : [];
  });
  return <PageShell><section className="sub-page wrap">
    <div className="section-label"><Link href="/barbers">← ВСЕ МАСТЕРА</Link><span>КОМАНДА BRAVA</span></div>
    <div className="profile-hero">
      <div className="profile-photo barber-photo">{photo && <img src={photo} alt={`Фото мастера ${barber.name}`} />}</div>
      <div className="profile-copy"><p className="eyebrow">ЗНАКОМЬТЕСЬ / БАРБЕР</p><h1>{barber.name}<span className="dot">.</span></h1>
        {barber.description && <p>{barber.description}</p>}
        <Link className="page-cta" href={`/booking?barber=${encodeURIComponent(barber.slug)}`}>К ЗАПИСИ <span>↗</span></Link>
      </div>
    </div>
    <div className="portfolio-heading"><div><p className="eyebrow">ПОРТФОЛИО</p><h2>Работы мастера<span className="dot">.</span></h2></div></div>
    <Portfolio photos={portfolio} />
  </section></PageShell>;
}
