"use client";

import { useInstalled } from "./platform";

export function InstallHint() {
  if (useInstalled() !== false) return null;
  return (
    <section className="card bg-neutral-100">
      <h2 className="font-bold">Not on your Home Screen yet?</h2>
      <p className="muted">
        In Safari, tap Share, then “Add to Home Screen”. Open ChliLaufe from there before you enter a code.
      </p>
    </section>
  );
}
