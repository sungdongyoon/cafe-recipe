"use client";

import { useEffect, useOptimistic } from "react";
import Loading from "./loading";

export default function NavigationProgress() {
  // Next dispatches the start hook inside its React transition. Optimistic
  // state resets on commit or interruption, even if the URL stays the same.
  const [pending, setPending] = useOptimistic(false);
  useEffect(() => {
    const start = () => setPending(true);
    window.addEventListener("cafe:navigation-start", start);
    return () => window.removeEventListener("cafe:navigation-start", start);
  }, [setPending]);

  return pending ? <Loading /> : null;
}
