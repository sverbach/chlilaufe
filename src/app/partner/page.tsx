import Link from "next/link";
import { redirect } from "next/navigation";
import { CreateInvite } from "@/components/create-invite";
import { getViewer } from "../session";

export default async function InvitePartner() {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  if (viewer.partner) redirect("/");
  return (
    <>
      <Link href="/" className="flex min-h-11 items-center underline">
        Back
      </Link>
      <h1 className="text-2xl font-bold">Invite your partner</h1>
      <p className="muted">Your partner will see your full run history, including runs from before they joined.</p>
      <CreateInvite />
    </>
  );
}
