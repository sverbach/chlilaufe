"use client";

import { useState } from "react";
import { sendTestPush } from "@/app/actions";

/** For milestone 1. Real notifications replace it in milestone 2. */
export function TestPush({ partnerName }: { partnerName: string | null }) {
  const [message, setMessage] = useState("");

  const send = async (to: "me" | "partner") => {
    setMessage("");
    try {
      const sent = await sendTestPush(to);
      setMessage(sent ? "It arrives in about 10 seconds if notifications are on. Close the app now." : "Not sent.");
    } catch {
      setMessage("No connection. Try again.");
    }
  };

  return (
    <section className="card">
      <h2 className="font-bold">Test notifications</h2>
      <button type="button" className="btn" onClick={() => send("me")}>
        Send one to me
      </button>
      {partnerName && (
        <button type="button" className="btn" onClick={() => send("partner")}>
          Send one to {partnerName}
        </button>
      )}
      <p role="status" className="muted empty:hidden">
        {message}
      </p>
    </section>
  );
}
