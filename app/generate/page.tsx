import { AppHeader } from "@/components/app-header";
import { GenerateStudio } from "@/components/generate-studio";
import { PageContainer, PageHeader } from "@/components/page";
import { getGenerationOptions } from "@/lib/ai-quota";
import { requireServerSession } from "@/lib/session";
import { listGeneratedStoriesForUser } from "@/lib/story-service";

export default async function GeneratePage() {
  const session = await requireServerSession();
  const [recentStories, generationOptions] = await Promise.all([
    listGeneratedStoriesForUser(session.user.id),
    getGenerationOptions(session.user.id),
  ]);

  return (
    <main className="flex-1">
      <AppHeader active="generate" />

      <PageContainer>
        <PageHeader
          title="Generate a story"
          description="Create a Chinese story or series at your reading level."
        />
        <GenerateStudio recentStories={recentStories} generationOptions={generationOptions} />
      </PageContainer>
    </main>
  );
}
