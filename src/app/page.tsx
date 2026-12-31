import Link from "next/link";
import { redirect } from "next/navigation";
import { NotificationsCard } from "@/components/notifications-card";
import { TestPush } from "@/components/test-push";
import { getConfig } from "@/core/config";
import { getViewer } from "./session";

export default async function Home() {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const { name, partner } = viewer;

  return (
    <>
      <h1 className="text-2xl font-bold">Hi {name}</h1>
      <NotificationsCard publicKey={getConfig().vapid.publicKey} />
      {partner ? (
        <p>You&apos;re paired with {partner.name}.</p>
      ) : (
        <section className="card">
          <h2 className="font-bold">Invite your partner</h2>
          <p className="muted">Together, your runs earn points for rewards.</p>
          <Link href="/partner" className="btn">
            Invite
          </Link>
        </section>
      )}
      <TestPush partnerName={partner?.name ?? null} />
    </>
  );
}
