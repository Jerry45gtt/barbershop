import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { RescheduleForm } from "../../../../../components/reschedule-form";
import { currentAdmin } from "../../../../../lib/auth";
import { prisma } from "../../../../../lib/prisma";
import { getVisitForReschedule, VisitChangedError, VisitNotFoundError } from "../../../../../lib/reschedule";

export const dynamic = "force-dynamic";

export default async function ReschedulePage({ params }: { params: Promise<{ id: string }> }) {
  if (!await currentAdmin()) redirect("/admin");
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) notFound();

  const visit = await getVisitForReschedule(prisma, id).catch((error: unknown) => {
    if (error instanceof VisitNotFoundError) notFound();
    if (error instanceof VisitChangedError) return null;
    throw error;
  });
  const current = visit ? new Intl.DateTimeFormat("ru-RU", {
    timeZone: visit.barber.timezone, dateStyle: "long", timeStyle: "short",
  }).format(visit.startsAt) : null;

  return (
    <main className="admin-page">
      <header className="admin-header"><Link className="logo" href="/admin">brava<span>✳</span></Link><span>ЗАПИСИ / АДМИН</span></header>
      <div className="admin-content">
        <Link className="barber-profile-link" href="/admin/appointments">← К СПИСКУ ЗАПИСЕЙ</Link>
        <div className="admin-services-heading">
          <h1>Перенос визита<span className="dot">.</span></h1>
          {visit && <p>{visit.service.name} · {visit.barber.name} · {current} ({visit.barber.timezone})</p>}
        </div>
        {visit ? <RescheduleForm id={id} currentStart={visit.startsAt.toISOString()} timezone={visit.barber.timezone} />
          : <p className="admin-alert" role="alert">Эту запись больше нельзя перенести.</p>}
      </div>
    </main>
  );
}
