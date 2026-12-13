"use client";

import { useEffect, useState } from "react";

import { getDemoSummary, getHealth } from "@/services/api";
import type { DemoSummary, HealthStatus } from "@/types/chat";

export type ServiceState = "loading" | "online" | "offline";

export function useDemoStatus() {
  const [summary, setSummary] = useState<DemoSummary | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [state, setState] = useState<ServiceState>("loading");

  useEffect(() => {
    let cancelled = false;
    Promise.all([getDemoSummary(), getHealth()])
      .then(([s, h]) => {
        if (cancelled) return;
        setSummary(s);
        setHealth(h);
        setState("online");
      })
      .catch(() => !cancelled && setState("offline"));
    return () => {
      cancelled = true;
    };
  }, []);

  return { summary, health, state };
}
