import type { Metadata } from "next";
import { PenLine, Sparkles } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { PostForm } from "@/components/admin/PostForm";
import { TopicCampaignWizard } from "@/components/admin/TopicCampaignWizard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata: Metadata = { title: "New Post" };

export default function NewPostPage() {
  return (
    <div>
      <AdminPageHeader
        title="New Post"
        description="Write an article yourself, or let AI plan and schedule posts from a topic."
      />
      <Tabs defaultValue="manual">
        <TabsList>
          <TabsTrigger value="manual" className="gap-1.5">
            <PenLine className="size-4" /> Write manually
          </TabsTrigger>
          <TabsTrigger value="topic" className="gap-1.5">
            <Sparkles className="size-4" /> From topic (AI)
          </TabsTrigger>
        </TabsList>
        <TabsContent value="manual">
          <PostForm />
        </TabsContent>
        <TabsContent value="topic">
          <TopicCampaignWizard />
        </TabsContent>
      </Tabs>
    </div>
  );
}
