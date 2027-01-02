"use client";

import { useLayoutEffect } from "react";

export function PageHydrated() {
  useLayoutEffect(() => {
    document.documentElement.dataset.hydrated = "1";
    window.dispatchEvent(new Event("ae-hydrated"));
  }, []);

  return null;
}
