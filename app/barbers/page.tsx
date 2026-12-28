import Link from "next/link";
import { PageShell } from "../../components/page-shell";
import { listPublicBarbers, safePhotoUrl } from "../../lib/public-barbers";

export const dynamic = "force-dynamic";

export default async function BarbersPage() {
  const barbers = await listPublicBarbers().catch(() => null);
  return <PageShell><section className="sub-page wrap">
    <div className="section-label"><span>КОМАНДА / BRAVA</span><span>ЛЮДИ, КОТОРЫЕ ЛЮБЯТ СВОЁ ДЕЛО</span></div>
    <div className="sub-heading"><p className="eyebrow">ХОРОШО ЗНАТЬ СВОЕГО МАСТЕРА</p><h1>Свои люди.<br/><em>Хорошие руки.</em></h1></div>
    {barbers === null ? <p role="alert">Не удалось загрузить мастеров. Попробуйте позже.</p> :
      barbers.length === 0 ? <p>Активных мастеров пока нет.</p> :
        <div className="barber-grid">{barbers.map((barber) => {
          const photo = safePhotoUrl(barber.photoUrl);
          return <article className="barber-card" key={barber.id}>
            <Link className="barber-card-image-link" href={`/barbers/${encodeURIComponent(barber.slug)}`} aria-label={`Профиль мастера ${barber.name}`}>
              <div className="barber-photo">{photo && <img src={photo} alt="" />}</div>
            </Link>
            <div className="barber-info"><h2>{barber.name}</h2>{barber.description && <p>{barber.description}</p>}
              <Link className="barber-profile-link" href={`/barbers/${encodeURIComponent(barber.slug)}`}>ПРОФИЛЬ МАСТЕРА <span>↗</span></Link>
            </div>
          </article>;
        })}</div>}
  </section></PageShell>;
}
