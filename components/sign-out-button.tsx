"use client";

import { Loader2, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSignOut() {
    setError(null);

    startTransition(async () => {
      try {
        const result = await authClient.signOut();
        if (result.error) {
          setError(result.error.message ?? "Could not sign out. Please try again.");
          return;
        }
        router.push("/");
        router.refresh();
      } catch {
        setError("Could not sign out. Please try again.");
      }
    });
  }

  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" size="lg" onClick={handleSignOut} disabled={isPending}>
        {isPending ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <LogOut aria-hidden="true" />
        )}
        {isPending ? "Signing out…" : "Sign out"}
      </Button>
      {error ? <p role="alert" className="wrap-break-word text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
