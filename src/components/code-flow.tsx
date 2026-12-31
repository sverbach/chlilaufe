"use client";

import Link from "next/link";
import { type FormEvent, useState, useTransition } from "react";
import { type CodeKind, type StepResult, submitCode, submitProfile } from "@/app/actions";
import type { PairingError } from "@/core/pairing";

const text = {
  setup: { title: "Enter your setup code", hint: "It is in the .env file on your server, so only you can claim it.", label: "Setup code" },
  invite: { title: "Enter your invite code", hint: "Your partner can create one in the app.", label: "Invite code" },
};

const errors: Record<PairingError, string> = {
  "wrong-code": "This code doesn't work. Check it for typos. Invite codes work once and expire after 24 hours.",
  "too-many-attempts": "Too many wrong codes. Try again in an hour.",
  "already-set-up": "This server is already set up. Ask your partner for an invite code.",
  "invalid-profile": "Enter a name with up to 30 characters.",
};

export function CodeFlow({ kind }: { kind: CodeKind }) {
  const [step, setStep] = useState<"code" | "profile">("code");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [goal, setGoal] = useState(2);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent, send: () => Promise<StepResult>) => {
    event.preventDefault();
    setError("");
    startTransition(async () => {
      try {
        const result = await send();
        if ("error" in result) {
          setError(errors[result.error]);
          if (result.error !== "invalid-profile") setStep("code");
        } else if (result.next === "profile") {
          setStep("profile");
        } else {
          // A full load, so nothing from before the login stays cached.
          window.location.replace("/");
          await new Promise(() => {});
        }
      } catch {
        setError("No connection. Try again.");
      }
    });
  };

  const errorText = (
    <p role="alert" className="font-semibold empty:hidden">
      {error}
    </p>
  );

  if (step === "code") {
    return (
      <form className="flex flex-1 flex-col gap-5" onSubmit={(e) => submit(e, () => submitCode(kind, code))}>
        <Link href="/welcome" className="flex min-h-11 items-center underline">
          Back
        </Link>
        <h1 className="text-2xl font-bold">{text[kind].title}</h1>
        <p className="muted">{text[kind].hint}</p>
        <label className="flex flex-col gap-1.5 font-semibold">
          {text[kind].label}
          <input
            className="field"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize={kind === "invite" ? "characters" : "none"}
            spellCheck={false}
          />
        </label>
        {errorText}
        <button className="btn btn-primary" disabled={pending}>
          Continue
        </button>
      </form>
    );
  }

  return (
    <form
      className="flex flex-1 flex-col gap-5"
      onSubmit={(e) => submit(e, () => submitProfile(kind, code, { name, goal }))}
    >
      <button type="button" className="min-h-11 self-start underline" onClick={() => setStep("code")}>
        Back
      </button>
      <h1 className="text-2xl font-bold">About you</h1>
      <label className="flex flex-col gap-1.5 font-semibold">
        Your name
        <input
          className="field"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={30}
          autoComplete="given-name"
        />
        <span className="muted text-sm font-normal">Your partner sees this in notifications.</span>
      </label>
      <div className="flex flex-col gap-1.5">
        <span className="font-semibold">Weekly goal</span>
        <div className="flex items-center justify-between">
          <button type="button" className="btn w-12!" aria-label="Fewer runs" disabled={goal <= 1} onClick={() => setGoal(goal - 1)}>
            −
          </button>
          <output className="text-lg font-bold">{goal === 1 ? "1 run" : `${goal} runs`}</output>
          <button type="button" className="btn w-12!" aria-label="More runs" disabled={goal >= 7} onClick={() => setGoal(goal + 1)}>
            +
          </button>
        </div>
        <span className="muted text-sm">Days with a run, Monday to Sunday. You can change it later.</span>
      </div>
      {errorText}
      <div className="flex-1" />
      <button className="btn btn-primary" disabled={pending}>
        Continue
      </button>
    </form>
  );
}
