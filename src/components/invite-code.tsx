"use client";

import { useSyncExternalStore } from "react";
import { CopyButton } from "./copy-button";

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

/** The code is only in the part of the link after the #, which browsers don't send to the server. */
export function InviteCode() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null);
  if (hash === null) return null;
  const code = /^#([A-Z0-9]{4}-[A-Z0-9]{4})$/.exec(hash)?.[1];
  if (!code) return <p className="card">This link has no code. Ask your partner for a new one.</p>;
  return (
    <section className="card">
      <p className="muted">Your code</p>
      <p className="text-3xl font-bold">{code}</p>
      <CopyButton text={code} label="Copy code" />
    </section>
  );
}
