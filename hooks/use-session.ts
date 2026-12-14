"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { getHealth, getMe, getProfile, logout as apiLogout, setUnauthorizedHandler } from "@/services/api";
import type { AuthMe, CustomerProfile, HealthStatus, LanguageCode } from "@/types/chat";

export type ServiceState = "loading" | "online" | "offline";

/** The signed-in customer (from the server session) plus service status. Redirects to /login when signed out. */
export function useSession(lang: LanguageCode) {
  const router = useRouter();
  const [me, setMe] = useState<AuthMe | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [state, setState] = useState<ServiceState>("loading");

  const toLogin = useCallback(() => router.replace("/login?expired=1"), [router]);

  useEffect(() => {
    setUnauthorizedHandler(toLogin);
    return () => setUnauthorizedHandler(null);
  }, [toLogin]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getMe(), getHealth()])
      .then(([m, h]) => {
        if (cancelled) return;
        setMe(m);
        setHealth(h);
        setState("online");
      })
      .catch(() => !cancelled && setState("offline"));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    getProfile(lang)
      .then((p) => !cancelled && setProfile(p))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [me, lang]);

  const logout = useCallback(async () => {
    try {
      sessionStorage.removeItem("nc_last_conversation");
      await apiLogout();
    } finally {
      router.replace("/login");
    }
  }, [router]);

  return { me, profile, health, state, logout };
}
