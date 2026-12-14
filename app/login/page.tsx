import { Suspense } from "react";

import { LoginFlow } from "@/components/login/login-flow";

export const metadata = { title: "Sign in — Nanded City AI" };

export default function LoginPage() {
  return (
    <Suspense>
      <LoginFlow />
    </Suspense>
  );
}
