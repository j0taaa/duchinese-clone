import { AppHeader, BrandMark } from "@/components/app-header";
import { AuthForm } from "@/components/auth-form";
import { PageContainer, PageHeader } from "@/components/page";

export function AuthPage({ mode }: { mode: "sign-in" | "sign-up" }) {
  const isSignUp = mode === "sign-up";

  return (
    <main className="flex-1">
      <AppHeader active="auth" mobileTabs={false} />

      <PageContainer width="narrow" className="py-8 sm:py-16">
        <section className="mx-auto w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
          <div className="flex justify-center">
            <div className="scale-125">
              <BrandMark />
            </div>
          </div>
          <PageHeader
            title={isSignUp ? "Create an account" : "Sign in"}
            description={isSignUp ? "Start your own Chinese story library." : "Open your HanziLane story library."}
            className="justify-center pb-6 pt-5 text-center sm:justify-center sm:pt-5"
          />
          <AuthForm mode={mode} />
        </section>
      </PageContainer>
    </main>
  );
}
