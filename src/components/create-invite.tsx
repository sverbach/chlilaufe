"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createInvite } from "@/app/actions";
import { CopyButton } from "./copy-button";

type Invite = NonNullable<Awaited<ReturnType<typeof createInvite>>>;

export function CreateInvite() {
  const router = useRouter();
  const [invite, setInvite] = useState<Invite | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const create = () =>
    startTransition(async () => {
      setError("");
      try {
        const created = await createInvite();
        // Null means that the partner has just joined, or that this phone was logged out.
        if (created) setInvite(created);
        else router.replace("/");
      } catch {
        setError("No connection. Try again.");
      }
    });

  const share = async (link: string) => {
    // Rejects when the person closes the share sheet.
    await navigator.share({ title: "ChliLaufe", url: link }).catch(() => {});
  };

  return (
    <>
      {invite && (
        <>
          <section className="card">
            <p className="muted">Invite code</p>
            <p className="text-3xl font-bold">{invite.code}</p>
            <p className="muted">
              Works once. Expires{" "}
              {invite.expiresAt.toLocaleString("en-GB", { weekday: "long", hour: "2-digit", minute: "2-digit" })}.
            </p>
          </section>
          {"share" in navigator ? (
            <button type="button" className="btn btn-primary" onClick={() => share(invite.link)}>
              Share invite link
            </button>
          ) : (
            <CopyButton key={invite.link} text={invite.link} label="Copy invite link" />
          )}
        </>
      )}
      <p role="alert" className="font-semibold empty:hidden">
        {error}
      </p>
      <button type="button" className={invite ? "btn" : "btn btn-primary"} disabled={pending} onClick={create}>
        {invite ? "Create a new code" : "Create invite code"}
      </button>
      {invite && <p className="muted text-sm">A new code replaces this one.</p>}
    </>
  );
}
