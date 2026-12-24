import { AppHeader } from "@/components/app-header";
import { AuthForm } from "@/components/auth-form";
import { PageContainer, PageHeader } from "@/components/page";

export function AuthPage({ mode }: { mode: "sign-in" | "sign-up" }) {
  const isSignUp = mode === "sign-up";

  return (
    <main className="flex-1">
      <AppHeader active="auth" />

      <PageContainer width="narrow" className="pt-6 sm:pt-12">
        <section className="mx-auto w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
          <PageHeader
            title={isSignUp ? "Create an account" : "Sign in"}
            description={isSignUp ? "Start your own Chinese story library." : "Open your HanziLane story library."}
            className="pb-5 pt-0 sm:pt-0"
          />
          <AuthForm mode={mode} />
        </section>
      </PageContainer>
    </main>
  );
}
