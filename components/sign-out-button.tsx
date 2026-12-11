"use client";

import { Loader2, LogOut } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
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
        // Remove caches written by the old worker while preserving the static offline page.
        if ("caches" in window) {
          await caches.keys().then(async (keys) => {
            const legacyCaches = keys.filter((key) => /^hanzilane-v\d+$/.test(key));
            await Promise.all(legacyCaches.map((key) => caches.delete(key)));
          }).catch(() => undefined);
        }
        window.location.replace("/");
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
