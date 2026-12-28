import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BookingForm } from "../../../../components/booking-form";
import { currentAdmin } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function NewAppointmentPage({ searchParams }: { searchParams: Promise<{ client?: string | string[] }> }) {
  if (!await currentAdmin()) redirect("/admin");
  const { client } = await searchParams;
  if (client !== undefined && (typeof client !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(client))) notFound();
  const existingClient = client ? await prisma.client.findUnique({ where: { id: client }, select: { id: true, name: true } }) : null;
  if (client && !existingClient) notFound();

  return (
    <main className="admin-page">
      <header className="admin-header"><Link className="logo" href="/admin">brava<span>✳</span></Link><span>ЗАПИСИ / АДМИН</span></header>
      <div className="admin-content">
        <Link className="barber-profile-link" href="/admin/appointments">← К СПИСКУ ЗАПИСЕЙ</Link>
        <div className="admin-services-heading">
          <h1>Новая запись<span className="dot">.</span></h1>
          <p>{existingClient ? `Выберите свободное время для клиента «${existingClient.name}».`
            : "Выберите свободное время и укажите контакты клиента. Запись будет сразу подтверждена."}</p>
        </div>
        <BookingForm mode="admin" existingClient={existingClient ?? undefined} />
      </div>
    </main>
  );
}
