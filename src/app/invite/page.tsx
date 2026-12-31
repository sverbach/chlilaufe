import type { Metadata } from "next";
import { InviteCode } from "@/components/invite-code";

export const metadata: Metadata = { title: "You're invited to ChliLaufe" };

const steps = [
  ["Add it to your Home Screen", "In Safari, tap Share, then “Add to Home Screen”."],
  ["Open ChliLaufe from there", "Not in this browser tab."],
  ["Type this code", "Choose “Join with an invite code”."],
];

/** Opening this page changes nothing, because chat apps open links for previews. */
export default function Invite() {
  return (
    <>
      <h1 className="text-2xl font-bold">You&apos;re invited to ChliLaufe</h1>
      <ol className="flex flex-col gap-5">
        {steps.map(([title, text], i) => (
          <li key={title} className="flex gap-3.5">
            <span className="flex size-8 flex-none items-center justify-center rounded-full border font-bold">
              {i + 1}
            </span>
            <div>
              <p className="font-semibold">{title}</p>
              <p className="muted text-sm">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <InviteCode />
    </>
  );
}
