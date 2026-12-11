import { AppHeader } from "@/components/app-header";
import { GenerateStudio } from "@/components/generate-studio";
import { PageContainer, PageHeader } from "@/components/page";
import { requireServerSession } from "@/lib/session";
import { listGeneratedStoriesForUser } from "@/lib/story-service";

export default async function GeneratePage() {
  const session = await requireServerSession();
  const recentStories = await listGeneratedStoriesForUser(session.user.id);

  return (
    <main className="flex-1">
      <AppHeader active="generate" />

      <PageContainer>
        <PageHeader
          title="Generate a story"
          description="Create a Chinese story or series at your reading level."
        />
        <GenerateStudio recentStories={recentStories} />
      </PageContainer>
    </main>
  );
}
