"use client";

import { useEffect, useState } from "react";
import { isSubscribed, subscribeToPush } from "@/app/actions";
import { useInstalled } from "./platform";

type Status = "checking" | "on" | "off" | "denied" | "unsupported";

const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function readStatus(): Promise<Status> {
  if (!supported()) return "unsupported";
  const registration = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission !== "granted") return "off";
  const subscription = await registration.pushManager.getSubscription();
  // The server drops subscriptions that the push service reports as gone.
  return subscription && (await isSubscribed(subscription.endpoint)) ? "on" : "off";
}

export function NotificationsCard({ publicKey }: { publicKey: string }) {
  const installed = useInstalled();
  const [status, setStatus] = useState<Status>("checking");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== "visible") return;
      // Without a connection, keep showing the last known status.
      readStatus().then(setStatus, () => {});
    };
    check();
    // Also after coming back from the iPhone's Settings.
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);

  const enable = async () => {
    setBusy(true);
    setFailed(false);
    try {
      // First, because iPhones only allow it directly after a tap.
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        return;
      }
      const { pushManager } = await navigator.serviceWorker.ready;
      // Start fresh: an old subscription may have expired or belong to another server key.
      await (await pushManager.getSubscription())?.unsubscribe();
      const subscription = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
      if (!(await subscribeToPush(subscription.toJSON()))) throw new Error("Subscription not saved");
      setStatus("on");
    } catch (error) {
      console.error(error);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (status === "checking") return null;
  if (status === "on") return <p>Notifications are on ✓</p>;
  return (
    <section className="card bg-neutral-100">
      <h2 className="font-bold">Notifications are off</h2>
      {status === "off" && (
        <button type="button" className="btn" disabled={busy} onClick={enable}>
          Enable notifications
        </button>
      )}
      {status === "denied" && (
        <p className="muted">On your iPhone, open Settings, then Notifications, then ChliLaufe, and allow them.</p>
      )}
      {status === "unsupported" && (
        <p className="muted">
          {installed
            ? "This phone doesn't support them. iPhones need iOS 16.4 or later."
            : "Add ChliLaufe to your Home Screen and open it from there to turn them on."}
        </p>
      )}
      {failed && (
        <p role="alert" className="font-semibold">
          That didn&apos;t work. Try again.
        </p>
      )}
    </section>
  );
}
