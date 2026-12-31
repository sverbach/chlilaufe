import Link from "next/link";
import { redirect } from "next/navigation";
import { InstallHint } from "@/components/install-hint";
import { getViewer } from "../session";

export default async function Welcome() {
  if (await getViewer()) redirect("/");
  return (
    <>
      <div className="flex-1" />
      <h1 className="text-2xl font-bold">ChliLaufe</h1>
      <p className="muted text-lg">
        Run more, together. Each of you sets a weekly goal, and your runs earn rewards from each other.
      </p>
      <div className="flex-1" />
      <Link href="/join" className="btn btn-primary">
        Join with an invite code
      </Link>
      <Link href="/setup" className="btn">
        Set up a new server
      </Link>
      <InstallHint />
    </>
  );
}
