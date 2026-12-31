"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** True when opened from the Home Screen. Null until known. */
export function useInstalled(): boolean | null {
  return useSyncExternalStore(
    never,
    () => window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true,
    () => null,
  );
}
