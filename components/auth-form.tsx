"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const isSignUp = mode === "sign-up";
  const submitLabel = isSignUp ? "Create account" : "Sign in";
  const pendingLabel = isSignUp ? "Creating account…" : "Signing in…";

  function handleSubmit(formData: FormData) {
    const submittedName = String(formData.get("name") ?? "").trim();
    const submittedEmail = String(formData.get("email") ?? "").trim();
    const submittedPassword = String(formData.get("password") ?? "");
    setError(null);

    startTransition(async () => {
      try {
        const result = isSignUp
          ? await authClient.signUp.email({
              name: submittedName,
              email: submittedEmail,
              password: submittedPassword,
            })
          : await authClient.signIn.email({
              email: submittedEmail,
              password: submittedPassword,
              rememberMe: true,
            });

        if (result.error) {
          setError(result.error.message ?? "Authentication failed.");
          return;
        }

        router.push("/my-library");
        router.refresh();
      } catch {
        setError("Could not connect to HanziLane. Please try again.");
      }
    });
  }

  return (
    <>
      <form action={handleSubmit} aria-label={isSignUp ? "Create an account" : "Sign in"}>
        <fieldset disabled={isPending} className="min-w-0 space-y-4">
          {isSignUp ? (
            <Field label="Name" name="name" type="text" autoComplete="name" value={name} onChange={setName} />
          ) : null}
          <Field label="Email" name="email" type="email" autoComplete="email" value={email} onChange={setEmail} />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            hint={isSignUp ? "Use at least 8 characters." : undefined}
            value={password}
            onChange={setPassword}
          />

          {error ? (
            <p role="alert" className="wrap-break-word rounded-xl bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <Button type="submit" size="lg" disabled={isPending} className="h-11 w-full hover:opacity-90">
            {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {isPending ? pendingLabel : submitLabel}
          </Button>
        </fieldset>
      </form>

      <p className="mt-3 text-center text-sm text-muted-foreground">
        {isSignUp ? "Already have an account?" : "New to HanziLane?"}{" "}
        <Link
          href={isSignUp ? "/sign-in" : "/sign-up"}
          prefetch={false}
          className="inline-flex min-h-9 items-center rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-4 focus-visible:ring-ring/20"
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </>
  );
}

function Field({
  label,
  name,
  type,
  autoComplete,
  hint,
  value,
  onChange,
}: {
  label: string;
  name: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = `auth-${name}`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="h-11 w-full min-w-0 rounded-xl border border-input bg-surface-sunken px-3 text-base outline-none transition-[border-color,box-shadow] focus:border-ring focus:ring-4 focus:ring-ring/20 disabled:opacity-60"
      />
      {hint ? <p id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
